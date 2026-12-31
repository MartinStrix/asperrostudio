import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Resend } from 'resend';
import { createCipheriv, createECDH, createHmac, createPrivateKey, generateKeyPairSync, randomBytes, sign as cryptoSign, type JsonWebKey } from 'node:crypto';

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

// ---------------------------------------------------------------------------
// Upozornění na telefon (Web Push) – bez další knihovny, jen node:crypto.
// Stejný blok je v api/admin.ts i api/contact.ts – při úpravě změň oba.
// Klíče (VAPID) se vytvoří samy při prvním zapnutí a leží v Redis (adm:vapid).
// Odběry zařízení leží v Redis hash adm:push.
// ---------------------------------------------------------------------------
type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };
type Kv = (cmd: (string | number)[]) => Promise<unknown>;
const PUSH_KEY = 'adm:push';
const VAPID_KEY = 'adm:vapid';
const PUSH_SUBJECT = 'mailto:asperro.spoluprace@gmail.com';

async function vapidKeys(kvc: Kv, create: boolean): Promise<{ pub: string; jwk: JsonWebKey } | null> {
  const raw = (await kvc(['GET', VAPID_KEY])) as string | null;
  if (raw) return JSON.parse(raw);
  if (!create) return null;
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = privateKey.export({ format: 'jwk' }) as JsonWebKey;
  const pub = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x!, 'base64url'), Buffer.from(jwk.y!, 'base64url')]).toString('base64url');
  await kvc(['SET', VAPID_KEY, JSON.stringify({ pub, jwk }), 'NX']);
  return JSON.parse((await kvc(['GET', VAPID_KEY])) as string);
}

const hmac256 = (key: Buffer, data: Buffer) => createHmac('sha256', key).update(data).digest();

/** Zašifruje zprávu pro jedno zařízení (RFC 8291, aes128gcm). */
function encryptPush(sub: PushSub, text: string): Buffer {
  const uaPub = Buffer.from(sub.keys.p256dh, 'base64url');
  const auth = Buffer.from(sub.keys.auth, 'base64url');
  const ecdh = createECDH('prime256v1');
  const asPub = ecdh.generateKeys();
  const shared = ecdh.computeSecret(uaPub);
  const prkKey = hmac256(auth, shared);
  const ikm = hmac256(prkKey, Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub, Buffer.from([1])]));
  const salt = randomBytes(16);
  const prk = hmac256(salt, ikm);
  const cek = hmac256(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16);
  const nonce = hmac256(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
  const c = createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([c.update(Buffer.concat([Buffer.from(text, 'utf8'), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head, 0);
  head.writeUInt32BE(4096, 16);
  head.writeUInt8(asPub.length, 20);
  return Buffer.concat([head, asPub, body]);
}

function vapidAuth(endpoint: string, keys: { pub: string; jwk: JsonWebKey }): string {
  const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const aud = new URL(endpoint).origin;
  const unsigned = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: PUSH_SUBJECT })}`;
  const key = createPrivateKey({ key: keys.jwk, format: 'jwk' });
  const sig = cryptoSign('sha256', Buffer.from(unsigned), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `vapid t=${unsigned}.${sig}, k=${keys.pub}`;
}

/** Pošle upozornění na všechna zapnutá zařízení. Vrátí počet doručených. Neplatné odběry smaže. */
async function pushAll(kvc: Kv, msg: { title: string; body: string; url?: string; tag?: string }, only?: string, skipUser?: string): Promise<number> {
  const keys = await vapidKeys(kvc, false);
  if (!keys) return 0;
  const flat = ((await kvc(['HGETALL', PUSH_KEY])) as string[] | null) || [];
  const text = JSON.stringify(msg);
  let sent = 0;
  const jobs: Promise<void>[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    const id = flat[i];
    if (only && id !== only) continue;
    let sub: PushSub;
    try {
      const rec = JSON.parse(flat[i + 1]) as { sub: PushSub; u?: string };
      if (skipUser && rec.u === skipUser) continue; // odesílateli (např. zprávy v chatu) nepípat
      sub = rec.sub;
    } catch { continue; }
    jobs.push((async () => {
      try {
        const r = await fetch(sub.endpoint, {
          method: 'POST',
          headers: {
            Authorization: vapidAuth(sub.endpoint, keys),
            'Content-Encoding': 'aes128gcm',
            'Content-Type': 'application/octet-stream',
            TTL: '86400',
            Urgency: 'high',
          },
          body: encryptPush(sub, text),
        });
        if (r.status === 404 || r.status === 410) await kvc(['HDEL', PUSH_KEY, id]);
        else if (r.ok) sent++;
        else console.error('push', r.status, (await r.text()).slice(0, 200));
      } catch (e) {
        console.error('push', e instanceof Error ? e.message : e);
      }
    })());
  }
  await Promise.all(jobs);
  return sent;
}
// --------------------------- konec bloku Web Push ---------------------------

// služby z formuláře „Poptávka bez bariér“ → kategorie v dashboardu
const SVC_MAP: Record<string, string> = {
  'Video edit / střih': 'reels',
  'Reels & social videa': 'reels',
  'Pravidelný obsah / správa': 'reels',
  'Reklamní video': 'firemni',
  'Firemní video': 'firemni',
  'Natáčení (kamera + dron)': 'firemni',
  'Svatební video': 'svatby',
  'Dron & letecké záběry': 'dron',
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

// služby z výběru v kontaktním formuláři (stejné zkratky jako dashboard)
const FORM_SVC: Record<string, string> = {
  firemni: 'Firemní & reklamní video',
  reels: 'Reels & social videa',
  web: 'Web design & AI řešení',
  dron: 'Dron & letecké záběry',
  jine: 'Jiné',
};

type Attr = { utm_source?: string; utm_medium?: string; utm_campaign?: string; click?: string; ref?: string; landing?: string };

function cleanAttr(a: unknown): Attr {
  const o = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>;
  const out: Attr = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'click', 'ref', 'landing'] as const) {
    const v = o[k];
    if (typeof v === 'string' && v.trim()) out[k] = v.trim().replace(/[\u0000-\u001f<>]/g, '').slice(0, k === 'landing' ? 120 : 80);
  }
  return out;
}

/** Odkud poptávka přišla – „Instagram“, „Google“, „LinkedIn“, „Přímo“… */
function sourceLabel(a: Attr): string {
  const NAMES: [RegExp, string][] = [
    [/^(ig|insta(gram)?)$|instagram/, 'Instagram'],
    [/^(fb|facebook)$|facebook|^fb\./, 'Facebook'],
    [/^(tt|tiktok)$|tiktok/, 'TikTok'],
    [/^(li|linkedin|lnkd)$|linkedin|lnkd\.in/, 'LinkedIn'],
    [/youtube|youtu\.be/, 'YouTube'],
    [/^google$|(^|\.)google\./, 'Google'],
    [/seznam/, 'Seznam'],
    [/bing/, 'Bing'],
    [/chatgpt|openai/, 'ChatGPT'],
    [/perplexity/, 'Perplexity'],
    [/firmy\.cz/, 'Firmy.cz'],
  ];
  const name = (v?: string) => {
    if (!v) return '';
    const l = v.toLowerCase();
    for (const [re, n] of NAMES) if (re.test(l)) return n;
    return '';
  };
  if (a.utm_source) {
    const n = name(a.utm_source) || a.utm_source.charAt(0).toUpperCase() + a.utm_source.slice(1, 30);
    return /cpc|ppc|paid|ads?$/i.test(a.utm_medium || '') ? `${n} (reklama)` : n;
  }
  if (a.click) return { gclid: 'Google (reklama)', fbclid: 'Facebook / Instagram', ttclid: 'TikTok (reklama)', li_fat_id: 'LinkedIn (reklama)', msclkid: 'Bing (reklama)' }[a.click] || 'Reklama';
  if (a.ref) return name(a.ref) || a.ref;
  return 'Přímo';
}

/** Jeden řádek textu bez řídicích znaků, omezená délka */
const line = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]+/g, ' ').trim().slice(0, max) : '');

/** Profil na síti → odkaz, kde to jde („TikTok“ + „@firma“ → https://www.tiktok.com/@firma) */
const NET_URL: Record<string, string> = {
  Instagram: 'https://www.instagram.com/',
  TikTok: 'https://www.tiktok.com/@',
  Facebook: 'https://www.facebook.com/',
  YouTube: 'https://www.youtube.com/@',
};
function socialLink(net: string, v: string): string {
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\/\S*$/i.test(v)) return 'https://' + v;
  if (/^(www\.)?(instagram|tiktok|facebook|youtube|linkedin)\.com$/i.test(v)) return 'https://' + v; // jen adresa sítě bez profilu
  const h = v.replace(/^@/, '');
  if (NET_URL[net] && /^[\w.\-]+$/.test(h)) return NET_URL[net] + h;
  return `${net || 'Síť'}: ${v}`;
}

function pragueDate() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(new Date());
}

async function addLeadToDashboard(f: { name: string; email: string; phone?: string; message: string; budget?: string; services?: string[]; attr?: Attr; company?: string; social?: string; serviceOther?: string; consentAt?: string }) {
  if (!(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)) return null;
  const msg = f.message.slice(0, 4000);
  const fromCenik = /z vašeho ceníku/i.test(msg);
  const picked = lineVal(msg, 'Hledám').split(',').map((x) => SVC_MAP[x.trim()]).filter(Boolean);
  const lead = {
    id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    n: f.name.slice(0, 100),
    f: f.company || lineVal(msg, 'Značka / firma'),
    email: f.email.slice(0, 254),
    phone: (f.phone || lineVal(msg, 'Telefon')).slice(0, 30),
    ig: f.social || lineVal(msg, 'Instagram'),
    svc: [...new Set([...(f.services || []), ...picked])],
    b: f.budget || shortBudget(lineVal(msg, 'Rozpočet zhruba')),
    src: fromCenik ? 'Web · ceník' : `Web · ${sourceLabel(f.attr || {})}`,
    utm: f.attr && Object.keys(f.attr).length ? f.attr : undefined,
    at: pragueDate(),
    st: 'new',
    msg,
    own: f.serviceOther || undefined,     // vlastní odpověď u „Jiné“
    gdpr: f.consentAt || undefined,       // kdy potvrdil zpracování údajů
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
    if (Buffer.byteLength(payload) > DATA_MAX_BYTES) { console.error('lead: data too large'); return lead; }
    const day = new Date().toISOString().slice(0, 10);
    const r = (await kvCmd(['EVAL', script, 3, DATA_KEY, DATA_VER, `adm:data:snap:${day}`, v, payload, SNAP_TTL_S])) as [number, string];
    if (Number(r[0]) === 1) return lead;
    await new Promise((ok) => setTimeout(ok, 150 + Math.random() * 250));
  }
  console.error('lead: could not save after retries');
  return lead;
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
  services?: unknown;
  attr?: unknown;
  company?: unknown;
  socials?: unknown;
  social?: unknown; // starší verze formuláře (jedna síť)
  socialNet?: unknown;
  serviceOther?: unknown;
  consent?: unknown;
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
    const services = Array.isArray(req.body.services) ? [...new Set(req.body.services.filter((x: unknown) => typeof x === 'string' && Object.prototype.hasOwnProperty.call(FORM_SVC, x)) as string[])] : [];
    const attr = cleanAttr(req.body.attr);
    const source = sourceLabel(attr);
    // víc sítí najednou; v dashboardu jsou v jednom políčku oddělené čárkou
    const rawSocials = Array.isArray(req.body.socials) ? req.body.socials : [{ net: req.body.socialNet, value: req.body.social }];
    const socials = [...new Set(
      rawSocials.slice(0, 6)
        .map((x: { net?: unknown; value?: unknown } | null) => socialLink(line(x?.net, 20), line(x?.value, 150)))
        .map((x: string) => (/^https?:/i.test(x) ? x.replace(/,/g, '%2C') : x.replace(/\s*,\s*/g, ' ')))
        .filter(Boolean),
    )] as string[];
    const social = socials.join(', ');
    const company = line(req.body.company, 100);
    const serviceOther = line(req.body.serviceOther, 200);
    const consentAt = req.body.consent === true
      ? new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', dateStyle: 'medium', timeStyle: 'short' }).format(new Date())
      : '';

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
    const safeSocial = socials.map((x) => (/^https?:/i.test(x) ? `<a href="${escapeHtml(x)}">${escapeHtml(x)}</a>` : escapeHtml(x))).join('<br>') || 'Neuvedeny';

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
            <p style="margin: 10px 0;"><strong>Značka / firma:</strong> ${company ? escapeHtml(company) : 'Neuvedena'}</p>
            <p style="margin: 10px 0;"><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
            <p style="margin: 10px 0;"><strong>Telefon:</strong> ${safePhone}</p>
            <p style="margin: 10px 0;"><strong>Sociální sítě:</strong> ${safeSocial}</p>
            <p style="margin: 10px 0;"><strong>Služby:</strong> ${services.length ? services.map((x) => escapeHtml(FORM_SVC[x])).join(', ') : 'Nevybráno'}${serviceOther ? ` · „${escapeHtml(serviceOther)}“` : ''}</p>
            <p style="margin: 10px 0;"><strong>Rozpočet:</strong> ${budget ? escapeHtml(budget) : 'Neuveden'}</p>
            <p style="margin: 10px 0;"><strong>Odkud přišel:</strong> ${escapeHtml(source)}${attr.utm_campaign ? ` · kampaň ${escapeHtml(attr.utm_campaign)}` : ''}${attr.landing && attr.landing !== '/kontakt' ? ` · vstoupil na ${escapeHtml(attr.landing)}` : ''}</p>
            <p style="margin: 10px 0;"><strong>Zpracování osobních údajů:</strong> ${consentAt ? `potvrzeno ${consentAt}` : 'nepotvrzeno'}</p>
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
      const lead = await addLeadToDashboard({ name, email, phone, message, budget, services, attr, company, social, serviceOther, consentAt });
      // pípnutí na telefony týmu (jen pokud si někdo v dashboardu zapnul upozornění)
      if (lead) {
        const SVC_NAME: Record<string, string> = { reels: 'Reels & social', firemni: 'Firemní video', web: 'Web & AI', dron: 'Dron', svatby: 'Svatba', jine: 'Jiné' };
        const bits = [lead.f, lead.b, lead.svc.map((x) => SVC_NAME[x] || x).join(', '), lead.own].filter(Boolean).join(' · ');
        await Promise.race([
          pushAll(kvCmd, { title: `Nová poptávka: ${lead.n}`, body: bits || lead.msg.slice(0, 120), url: '/admin#poptavky', tag: lead.id }),
          new Promise((ok) => setTimeout(ok, 5000)),
        ]);
      }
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
