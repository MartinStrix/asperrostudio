import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resend } from 'resend';

// Validate API key exists before initializing
const apiKey = process.env.RESEND_API_KEY;
if (!apiKey) {
  console.error('RESEND_API_KEY environment variable is not configured');
}
const resend = new Resend(apiKey);

// Security constants for input validation
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_PHONE_LENGTH = 20;
const MAX_MESSAGE_LENGTH = 5000;

// Rate limiting configuration (in-memory for serverless - resets per cold start)
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_REQUESTS_PER_WINDOW = 5;
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

// CORS allowed origin
const ALLOWED_ORIGIN = 'https://www.asperrostudio.cz';

// ---------------------------------------------------------------------------
// Poptávka z webu → rovnou do admin dashboardu (sekce Poptávky)
// Zapisuje do stejné databáze (Upstash Redis) jako dashboard. Když databáze
// není nastavená nebo neodpoví, e-mail odejde normálně a nic se nerozbije.
// ---------------------------------------------------------------------------
const DATA_KEY = 'adm:data';
const DATA_VER = 'adm:data:v';
const SNAP_TTL_S = 30 * 86400;
const DATA_MAX_BYTES = 900_000;

async function kvCmd(cmd: (string | number)[]): Promise<unknown> {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '');
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('kv-missing');
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error(`kv-${r.status}`);
  const data = (await r.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(`kv-${data.error}`);
  return data.result;
}

// služby z formuláře „Poptávka bez bariér“ → kategorie v dashboardu
const SVC_MAP: Record<string, string> = {
  'Video edit / střih': 'reels',
  'Reels & social videa': 'reels',
  'Pravidelný obsah / správa': 'reels',
  'Reklamní video': 'firemni',
  'Firemní video': 'firemni',
  'Natáčení (kamera + dron)': 'firemni',
  'Svatební video': 'svatby',
  'Web design': 'web',
  'AI řešení & automatizace': 'web',
};

const lineVal = (msg: string, label: string) => {
  const m = msg.match(new RegExp('^\\s*•\\s*' + label.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + ':\\s*(.+)$', 'mi'));
  return m ? m[1].trim().slice(0, 200) : '';
};

/** „5 000 – 10 000 Kč“ → „5–10 tis.“ */
function shortBudget(b: string) {
  if (!b) return '';
  if (/nevím/i.test(b)) return 'zatím neví';
  const t = b.replace(/\s/g, '').replace(/Kč/i, '');
  const m = t.match(/^(do)?(\d+)000(?:[–-](\d+)000)?(\+)?$/);
  if (!m) return b;
  if (m[1]) return `do ${m[2]} tis.`;
  if (m[3]) return `${m[2]}–${m[3]} tis.`;
  return `${m[2]}${m[4] ? '+' : ''} tis.`;
}

function pragueDate() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(new Date());
}

async function addLeadToDashboard(f: { name: string; email: string; phone?: string; message: string; budget?: string }) {
  if (!(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)) return;
  const msg = f.message.slice(0, 4000);
  const fromCenik = /z vašeho ceníku/i.test(msg);
  const picked = lineVal(msg, 'Hledám').split(',').map((x) => SVC_MAP[x.trim()]).filter(Boolean);
  const lead = {
    id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    n: f.name.slice(0, 100),
    f: lineVal(msg, 'Značka / firma'),
    email: f.email.slice(0, 254),
    phone: (f.phone || lineVal(msg, 'Telefon')).slice(0, 30),
    ig: lineVal(msg, 'Instagram'),
    svc: [...new Set(picked)],
    b: f.budget || shortBudget(lineVal(msg, 'Rozpočet zhruba')),
    src: fromCenik ? 'Web · ceník' : 'Web',
    at: pragueDate(),
    st: 'new',
    msg,
    note: '',
  };
  const script =
    "local cur = redis.call('GET', KEYS[2]) or '0' " +
    "if cur ~= ARGV[1] then return {0, cur} end " +
    "local n = tostring(tonumber(cur) + 1) " +
    "redis.call('SET', KEYS[1], ARGV[2]) " +
    "redis.call('SET', KEYS[2], n) " +
    "redis.call('SET', KEYS[3], ARGV[2], 'EX', ARGV[3]) " +
    'return {1, n}';
  // když zrovna někdo v dashboardu ukládá, zkusíme to znovu (max 5×)
  for (let attempt = 0; attempt < 5; attempt++) {
    const v = String((await kvCmd(['GET', DATA_VER])) ?? '0');
    const raw = (await kvCmd(['GET', DATA_KEY])) as string | null;
    const data = raw ? JSON.parse(raw) : { is: null, dash: {} };
    data.dash = data.dash && typeof data.dash === 'object' ? data.dash : {};
    for (const k of ['P', 'LEADS', 'EV', 'NOTES']) if (!Array.isArray(data.dash[k])) data.dash[k] = [];
    data.dash.LEADS.unshift(lead);
    const payload = JSON.stringify(data);
    if (Buffer.byteLength(payload) > DATA_MAX_BYTES) { console.error('lead: data too large'); return; }
    const day = new Date().toISOString().slice(0, 10);
    const r = (await kvCmd(['EVAL', script, 3, DATA_KEY, DATA_VER, `adm:data:snap:${day}`, v, payload, SNAP_TTL_S])) as [number, string];
    if (Number(r[0]) === 1) return;
    await new Promise((ok) => setTimeout(ok, 150 + Math.random() * 250));
  }
  console.error('lead: could not save after retries');
}

/**
 * Sanitizes email address to prevent header injection
 * Removes CRLF characters that could be used for injection
 */
function sanitizeEmailForHeader(email: string): string {
  return email.replace(/[\r\n\t]/g, '').trim();
}

/**
 * Get client IP from Vercel request headers
 */
function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return 'unknown';
}

/**
 * Check rate limit for an IP address
 * Returns true if request is allowed, false if rate limited
 */
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetTime) {
    // First request or window expired - reset
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  entry.count++;
  return true;
}

// TypeScript interface for request body
interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  budget?: string;
  message: string;
  _honeypot?: string; // Honeypot field for spam protection
}

/**
 * Escapes HTML special characters to prevent XSS attacks
 * @param text - The text to escape
 * @returns The escaped text safe for HTML insertion
 */
function escapeHtml(text: string): string {
  const htmlEscapeMap: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  };

  return text.replace(/[&<>"'/]/g, (char) => htmlEscapeMap[char] || char);
}

/**
 * Validates that the request body is a valid object with expected fields
 * @param body - The request body to validate
 * @returns true if valid, false otherwise
 */
function isValidRequestBody(body: any): body is ContactFormData {
  return (
    body !== null &&
    typeof body === 'object' &&
    !Array.isArray(body)
  );
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Metoda není povolena',
    });
  }

  // Check rate limit
  const clientIp = getClientIp(req);
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      success: false,
      message: 'Příliš mnoho požadavků. Zkuste to prosím později.',
    });
  }

  // Check if API key is configured
  if (!apiKey) {
    return res.status(500).json({
      success: false,
      message: 'Služba je dočasně nedostupná.',
    });
  }

  // Validate Content-Type header
  const contentType = req.headers['content-type'];
  if (!contentType || !contentType.includes('application/json')) {
    return res.status(400).json({
      success: false,
      message: 'Neplatný Content-Type. Očekává se application/json.',
    });
  }

  try {
    // Validate request body is a valid object
    if (!isValidRequestBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Neplatný formát dat.',
      });
    }

    let { name, email, phone, message, _honeypot } = req.body;
    const budget = typeof req.body.budget === 'string' ? req.body.budget.trim().slice(0, 60) : '';

    // Honeypot spam protection - silently succeed if filled
    if (_honeypot) {
      // Bot detected - return success without sending email
      return res.status(200).json({
        success: true,
        message: 'Zpráva byla úspěšně odeslána!',
      });
    }

    // Trim whitespace from inputs
    name = name?.trim();
    email = email?.trim();
    phone = phone?.trim();
    message = message?.trim();

    // Server-side validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Vyplňte prosím všechna povinná pole.',
      });
    }

    // Input length validation
    if (name.length > MAX_NAME_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Jméno je příliš dlouhé (maximum ${MAX_NAME_LENGTH} znaků).`,
      });
    }

    if (email.length > MAX_EMAIL_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `E-mail je příliš dlouhý (maximum ${MAX_EMAIL_LENGTH} znaků).`,
      });
    }

    if (phone && phone.length > MAX_PHONE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Telefon je příliš dlouhý (maximum ${MAX_PHONE_LENGTH} znaků).`,
      });
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Zpráva je příliš dlouhá (maximum ${MAX_MESSAGE_LENGTH} znaků).`,
      });
    }

    // Email validation with stricter regex
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Zadejte prosím platnou e-mailovou adresu.',
      });
    }

    // Additional email part length validation (RFC 5321)
    const [localPart, domain] = email.split('@');
    if (localPart && localPart.length > 64) {
      return res.status(400).json({
        success: false,
        message: 'Zadejte prosím platnou e-mailovou adresu.',
      });
    }
    if (domain && domain.length > 253) {
      return res.status(400).json({
        success: false,
        message: 'Zadejte prosím platnou e-mailovou adresu.',
      });
    }

    // Phone format validation (if provided)
    if (phone) {
      const phoneRegex = /^[+]?[\d\s\-()]{7,20}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({
          success: false,
          message: 'Zadejte prosím platné telefonní číslo.',
        });
      }
    }

    // Escape all user inputs to prevent XSS
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safePhone = phone ? escapeHtml(phone) : 'Neuveden';
    const safeMessage = escapeHtml(message);

    // Send email using Resend with sanitized content
    const { error } = await resend.emails.send({
      from: 'AsperroStudio <noreply@asperrostudio.cz>',
      to: ['asperro.spoluprace@gmail.com'],
      replyTo: sanitizeEmailForHeader(email), // Sanitized email for reply functionality
      subject: `Nová zpráva od ${safeName} - AsperroStudio`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333; border-bottom: 2px solid #06b6d4; padding-bottom: 10px;">
            Nová zpráva z kontaktního formuláře
          </h2>

          <div style="margin: 20px 0;">
            <p style="margin: 10px 0;"><strong>Jméno:</strong> ${safeName}</p>
            <p style="margin: 10px 0;"><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
            <p style="margin: 10px 0;"><strong>Telefon:</strong> ${safePhone}</p>
            <p style="margin: 10px 0;"><strong>Rozpočet:</strong> ${budget ? escapeHtml(budget) : 'Neuveden'}</p>
          </div>

          <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Zpráva:</h3>
            <p style="white-space: pre-wrap; line-height: 1.6;">${safeMessage}</p>
          </div>

          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;" />

          <p style="color: #999; font-size: 12px; text-align: center;">
            Tato zpráva byla odeslána z kontaktního formuláře na
            <a href="https://www.asperrostudio.cz" style="color: #06b6d4;">www.asperrostudio.cz</a>
          </p>
        </div>
      `,
    });

    if (error) {
      console.error('Resend error:', error);
      return res.status(500).json({
        success: false,
        message: 'Nepodařilo se odeslat zprávu. Zkuste to prosím znovu.',
      });
    }

    // poptávka se zapíše i do admin dashboardu (když to nevyjde, e-mail už stejně odešel)
    try {
      await addLeadToDashboard({ name, email, phone, message, budget });
    } catch (e) {
      console.error('lead → dashboard:', e instanceof Error ? e.message : e);
    }

    return res.status(200).json({
      success: true,
      message: 'Zpráva byla úspěšně odeslána!',
    });
  } catch (error) {
    console.error('Server error:', error);
    return res.status(500).json({
      success: false,
      message: 'Došlo k chybě serveru. Zkuste to prosím později.',
    });
  }
}
