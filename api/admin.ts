import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createCipheriv, createECDH, createHash, createHmac, createPrivateKey, generateKeyPairSync, pbkdf2, randomBytes, randomInt, sign as cryptoSign, timingSafeEqual, type JsonWebKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resend } from 'resend';

/**
 * AsperroStudio – přihlášení do administrace (/admin)
 *
 * Postup přihlášení (dvoufázové):
 *   1) e-mail + heslo  → server pošle na e-mail 6místný kód (platí 10 min)
 *   2) kód z e-mailu   → server nastaví relační cookie a pustí do dashboardu
 *
 *  GET  /admin                     → dashboard (jen s platnou relací, jinak /admin/login)
 *  GET  /admin/login               → přihlašovací stránka
 *  POST /api/admin?action=login    { e, p, r } → ověří heslo, pošle kód (r = neodhlašovat 30 dní)
 *  POST /api/admin?action=verify   { c }     → ověří kód, přihlásí
 *  POST /api/admin?action=resend             → pošle nový kód (max 3×, 1× za 60 s)
 *  POST /api/admin?action=logout             → odhlásí
 *  GET  /api/admin?action=data&since=<v>     → společná data dashboardu (jen přihlášený)
 *  POST /api/admin?action=save  { v, data }  → uloží společná data (jen role správce)
 *  GET  /api/admin?action=backups            → seznam záloh (denní 30 dní, měsíční 13 měsíců)
 *  GET  /api/admin?action=backup&id=den:2026-12-15 | mesic:2026-11 → obsah jedné zálohy
 *  GET  /api/admin?action=gdrive-status      → je připojený Google Disk?
 *  POST /api/admin?action=gdrive-setup       → vytvoří tajný klíč pro skript na Google Disku
 *  POST /api/admin?action=gdrive-connect { url } → uloží adresu skriptu (po zkoušce spojení)
 *  POST /api/admin?action=gdrive-upload { kind, name, year, month, b64, lock } → uloží PDF do archivu (složka rok / měsíc)
 *  POST /api/admin?action=gdrive-rotate      → nový tajný klíč pro skript (starý platí, dokud skript neaktualizuješ)
 *  POST /api/admin?action=gdrive-check       → ověří skript (po aktualizaci); když už má nový klíč, přepne se na něj
 *  POST /api/admin?action=gdrive-folder { client, project, id?, share? } → složka projektu na hotová videa
 *  POST /api/admin?action=gdrive-disconnect  → odpojí
 *  GET  /api/admin?action=chat&since=…       → zprávy týmového chatu (novější než since)
 *  POST /api/admin?action=chat-send { t }    → pošle zprávu (ostatním pípne telefon)
 *  POST /api/admin?action=chat-del { id }    → smaže vlastní zprávu (správce i cizí)
 *  GET  /api/admin?action=me                 → moje soukromá data (rutina, roční cíle) – vidí je jen přihlášený sám
 *  POST /api/admin?action=me-save { data }   → uloží je
 *  GET  /api/admin?action=push-key           → veřejný klíč pro upozornění na telefon
 *  POST /api/admin?action=push-sub   { sub, label } → zapne upozornění na tomto zařízení
 *  POST /api/admin?action=push-unsub { endpoint }   → vypne je
 *  POST /api/admin?action=push-test  { endpoint }   → pošle zkušební upozornění
 *
 * Proměnné prostředí (Vercel → Settings → Environment Variables):
 *  ADMIN_USERS      JSON z generátoru: [{"u":"martin@…","e":"martin@…","n":"Martin Poláček","v":"Martine","h":"pbkdf2_sha256$…"}]
 *  SESSION_SECRET   dlouhý náhodný řetězec z generátoru (změnou odhlásíte všechny)
 *  RESEND_API_KEY   už existuje (kontaktní formulář) – posílá kódy
 *  KV_REST_API_URL + KV_REST_API_TOKEN   (nebo UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
 *                   databáze Upstash Redis z Vercel Storage – hlídá kódy, pokusy a společná data
 *  ADMIN_READONLY   (nepovinné) e-maily oddělené čárkou, které mají jen čtení
 *  ADMIN_OWNER      (nepovinné) e-mail správce. Jen správce smí obnovit zálohu, nastavit Google Disk
 *                   a mazat faktury. Když chybí, správcem je PRVNÍ člověk v ADMIN_USERS.
 *                   např. "vaclav@email.cz, evca@email.cz" – ostatní jsou správci
 *
 * Hesla nikde v kódu nejsou – v proměnné jsou jen jejich otisky (PBKDF2-SHA256 se solí).
 * Kódy se ukládají jen jako otisk (HMAC), nikdy v čitelné podobě.
 */

const COOKIE = '__Host-asperro_admin';
const PENDING = '__Host-asperro_2fa';
const SESSION_DAYS = 30;         // „Neodhlašovat“: přihlášení platí 30 dní
const SESSION_SHORT_H = 12;      // bez zaškrtnutí: do zavření prohlížeče, nejdéle 12 hodin
const CODE_TTL_S = 10 * 60;      // platnost kódu
const CODE_MAX_TRIES = 5;        // pokusů na jeden kód
const RESEND_COOLDOWN_S = 60;    // nový kód nejdřív po minutě
const RESEND_MAX = 3;            // max. nových kódů na jedno přihlášení
const IP_MAX_FAILS = 10;         // špatných hesel z jedné IP za 15 min
const USER_MAX_FAILS = 6;        // špatných hesel na jeden účet za 15 min
const FAIL_WINDOW_S = 15 * 60;
const MAIL_FROM = 'AsperroStudio <noreply@asperrostudio.cz>';
const DATA_KEY = 'adm:data';            // společná data dashboardu (JSON)
const DATA_VER = 'adm:data:v';          // číslo verze – hlídá souběžné úpravy
const DATA_MAX_BYTES = 900_000;         // rezerva pod limitem jednoho požadavku Upstash
const SNAP_TTL_S = 30 * 86400;          // denní zálohy se drží 30 dní
const MONTH_TTL_S = 400 * 86400;        // měsíční zálohy (poslední stav měsíce) se drží 13 měsíců

type User = { u: string; e?: string; n: string; v?: string; h: string };
type Challenge = { u: string; h: string; t: number; r: number; at: number; m?: number };

const b64u = (b: Buffer) => b.toString('base64url');
const fromB64u = (s: string) => Buffer.from(s, 'base64url');
const emailOf = (x: User) => (x.e || x.u).trim().toLowerCase();

// ---------------------------------------------------------------------------
// Konfigurace
// ---------------------------------------------------------------------------
// Evča: ve Vercelu (ADMIN_USERS) i ve starších datech může být ještě jako Eva – zobrazujeme všude Evča.
const OLD_NAME = 'Eva Havrdová';
const NEW_NAME = 'Evča Havrdová';
const nameNow = (n?: string) => (n === OLD_NAME ? NEW_NAME : n);
/** Autor u nabídek, poznámek a cíle ve společných datech (klientů a faktur se netýká). */
const authorsNow = (raw: string) =>
  raw.replaceAll(`"by":"${OLD_NAME}"`, `"by":"${NEW_NAME}"`).replaceAll(`"by":{"n":"${OLD_NAME}"`, `"by":{"n":"${NEW_NAME}"`);

function users(): User[] | null {
  const raw = process.env.ADMIN_USERS;
  if (!raw) return null;
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return list
      .filter((x): x is User => x && typeof x.u === 'string' && typeof x.h === 'string' && typeof x.n === 'string')
      .map((x) => (x.n === OLD_NAME ? { ...x, n: NEW_NAME, v: 'Evčo' } : x));
  } catch {
    return null;
  }
}

function isReadOnly(u: User): boolean {
  const list = (process.env.ADMIN_READONLY || '')
    .split(/[,;\s]+/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(emailOf(u));
}

/** Správce dashboardu (obnova záloh, Google Disk, mazání faktur). */
function isOwner(u: User): boolean {
  if (isReadOnly(u)) return false;
  const env = (process.env.ADMIN_OWNER || '').split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (env.length) return env.includes(emailOf(u));
  const list = users();
  return !!list && list.length > 0 && list[0].u === u.u;
}
function ownerName(): string {
  const list = users() || [];
  const env = (process.env.ADMIN_OWNER || '').split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
  const o = env.length ? list.find((x) => env.includes(emailOf(x))) : list[0];
  return o ? o.n : '';
}
const OWNER_ONLY = () => `Tohle smí jen správce dashboardu${ownerName() ? ` (${ownerName()})` : ''}.`;

/** Přesný důvod, proč přihlášení není nastavené (bez prozrazení hodnot). */
function configProblem(): string | null {
  const raw = process.env.ADMIN_USERS;
  if (!raw || !raw.trim()) return 'Ve Vercelu chybí proměnná ADMIN_USERS (nebo není pro Production).';
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    const t = raw.trim();
    return `ADMIN_USERS není platný seznam z generátoru (začíná „${t.slice(0, 2)}…“, má začínat „[{“). Vlož ho znovu tlačítkem Kopírovat.`;
  }
  if (!Array.isArray(list)) return 'ADMIN_USERS musí začínat „[“ – vlož celý obsah pole z generátoru.';
  const valid = users() || [];
  if (!valid.length) return 'ADMIN_USERS neobsahuje žádného platného uživatele – vygeneruj ho znovu.';
  const s = process.env.SESSION_SECRET;
  if (!s || !s.trim()) return 'Ve Vercelu chybí proměnná SESSION_SECRET (nebo není pro Production).';
  if (s.trim().startsWith('[')) return 'SESSION_SECRET obsahuje seznam uživatelů – hodnoty ADMIN_USERS a SESSION_SECRET jsou nejspíš prohozené.';
  if (s.length < 32) return `SESSION_SECRET je moc krátký (${s.length} znaků, potřeba aspoň 32) – vlož ho znovu z generátoru.`;
  return null;
}

function secret(): string | null {
  const s = process.env.SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

function kv(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

// ---------------------------------------------------------------------------
// Upstash Redis přes REST (bez další knihovny)
// ---------------------------------------------------------------------------
async function redis(cmd: (string | number)[]): Promise<unknown> {
  const c = kv();
  if (!c) throw new Error('kv-missing');
  const r = await fetch(c.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error(`kv-${r.status}`);
  const data = (await r.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(`kv-${data.error}`);
  return data.result;
}

/** Zvýší čítač s expirací a vrátí novou hodnotu. */
async function bump(key: string, ttl: number): Promise<number> {
  const n = Number(await redis(['INCR', key]));
  if (n === 1) await redis(['EXPIRE', key, ttl]);
  return n;
}
async function count(key: string): Promise<number> {
  return Number((await redis(['GET', key])) || 0);
}

// ---------------------------------------------------------------------------
// Podpisy, relace, cookies
// ---------------------------------------------------------------------------
function sign(payload: string, key: string) {
  return b64u(createHmac('sha256', key).update(payload).digest());
}

function makeSession(u: string, key: string, remember: boolean) {
  const ms = remember ? SESSION_DAYS * 864e5 : SESSION_SHORT_H * 36e5;
  const payload = b64u(Buffer.from(JSON.stringify({ u, exp: Date.now() + ms })));
  return `${payload}.${sign(payload, key)}`;
}

function codeHash(code: string, id: string, key: string) {
  return sign(`2fa|${id}|${code}`, key);
}

function readCookie(req: VercelRequest, name: string): string | null {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

/** maxAge = null → cookie jen do zavření prohlížeče */
function cookie(name: string, value: string, maxAge: number | null) {
  // SameSite=Lax: přihlášení se pošle i při spuštění aplikace z plochy telefonu
  // (se Strict ho Android při otevření z ikony neposlal → odhlášení). Proti
  // podvrženým požadavkům chrání dál kontrola původu (sameOrigin) u všech POST.
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax` + (maxAge === null ? '' : `; Max-Age=${maxAge}`);
}

function safeEq(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Vrátí přihlášeného uživatele, nebo null. Uživatel smazaný z ADMIN_USERS je okamžitě odhlášen. */
function currentUser(req: VercelRequest): User | null {
  const key = secret();
  const list = users();
  const tok = readCookie(req, COOKIE);
  if (!key || !list || !tok) return null;
  const [payload, sig] = tok.split('.');
  if (!payload || !sig || !safeEq(sig, sign(payload, key))) return null;
  try {
    const data = JSON.parse(fromB64u(payload).toString('utf8'));
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return list.find((x) => x.u === data.u) || null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Hesla
// ---------------------------------------------------------------------------
function pbkdf2Async(pass: string, salt: Buffer, iter: number, len: number) {
  return new Promise<Buffer>((res, rej) => pbkdf2(pass, salt, iter, len, 'sha256', (e, k) => (e ? rej(e) : res(k))));
}

/** Formát otisku: pbkdf2_sha256$<iterace>$<sůl base64url>$<hash base64url> */
async function checkPassword(pass: string, stored: string | null): Promise<boolean> {
  const parts = (stored || '').split('$');
  const ok = parts.length === 4 && parts[0] === 'pbkdf2_sha256';
  const iter = ok ? Math.min(Math.max(parseInt(parts[1], 10) || 0, 10000), 2000000) : 210000;
  const salt = ok ? fromB64u(parts[2]) : randomBytes(16);
  const want = ok ? fromB64u(parts[3]) : randomBytes(32);
  const got = await pbkdf2Async(pass, salt, iter, want.length || 32); // počítá se vždy – stejná doba odpovědi
  return ok && got.length === want.length && timingSafeEqual(got, want);
}

// ---------------------------------------------------------------------------
// E-mail s kódem
// ---------------------------------------------------------------------------
async function sendCode(to: string, name: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('mail-missing');
  const resend = new Resend(apiKey);
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  const { error } = await resend.emails.send({
    from: MAIL_FROM,
    to: [to],
    subject: `${spaced} – přihlašovací kód AsperroStudio`,
    text:
      `Ahoj ${name},\n\ntvůj přihlašovací kód do administrace AsperroStudio je:\n\n${spaced}\n\n` +
      `Kód platí 10 minut. Pokud ses nepřihlašoval(a), tento e-mail ignoruj a dej vědět Martinovi.\n`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:28px;background:#0b0b0f;color:#e5e7eb;border-radius:14px">
  <p style="margin:0 0 6px;font-size:13px;color:#22d3ee;letter-spacing:2px;text-transform:uppercase">AsperroStudio · Administrace</p>
  <p style="margin:0 0 22px">Ahoj ${name.replace(/[<>&"]/g, '')}, tvůj přihlašovací kód je:</p>
  <p style="margin:0 0 22px;font-size:36px;font-weight:700;letter-spacing:10px;font-family:'Courier New',monospace;color:#fff">${spaced}</p>
  <p style="margin:0;font-size:13px;color:#9ca3af">Kód platí 10 minut. Pokud ses nepřihlašoval(a), tento e-mail ignoruj a dej vědět Martinovi.</p>
</div>`,
  });
  if (error) throw new Error('mail-failed');
}

function newCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

function maskEmail(e: string) {
  const [name, domain] = e.split('@');
  if (!domain) return e;
  return `${name.slice(0, 2)}${'•'.repeat(Math.max(1, name.length - 2))}@${domain}`;
}

// ---------------------------------------------------------------------------
// Pomocné odpovědi
// ---------------------------------------------------------------------------
function clientIp(req: VercelRequest) {
  const f = req.headers['x-forwarded-for'];
  return (typeof f === 'string' ? f.split(',')[0] : req.socket?.remoteAddress || '?').trim();
}

function sameOrigin(req: VercelRequest) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function page(file: string) {
  return readFileSync(join(process.cwd(), 'private', 'admin', file), 'utf8');
}

/** Otisk aktuální verze dashboardu – když se po nasazení změní, aplikace nabídne aktualizaci. */
let BUILD_ID = '';
function buildId() {
  if (!BUILD_ID) {
    try { BUILD_ID = createHash('sha256').update(page('dashboard.html')).digest('hex').slice(0, 12); }
    catch { BUILD_ID = 'dev'; }
  }
  return BUILD_ID;
}

function noStore(res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function redirect(res: VercelResponse, to: string) {
  noStore(res);
  res.statusCode = 302;
  res.setHeader('Location', to);
  res.end();
}

function json(res: VercelResponse, code: number, body: unknown) {
  noStore(res);
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function html(res: VercelResponse, body: string) {
  noStore(res);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(body);
}

async function readBody(req: VercelRequest): Promise<Record<string, unknown>> {
  const b = (req as { body?: unknown }).body;
  if (b && typeof b === 'object') return b as Record<string, unknown>;
  if (typeof b === 'string') {
    try {
      return JSON.parse(b);
    } catch {
      return {};
    }
  }
  return {};
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Archiv na Google Disku – přes malý skript (Google Apps Script) na Martinově
// Disku. Server mu posílá soubory s tajným klíčem; skript je uloží do složky
// „AsperroStudio – archiv“. Nastavení leží v Redis (adm:gdrive).
// ---------------------------------------------------------------------------
const GD_KEY = 'adm:gdrive';
type GDrive = { secret?: string; next?: string; url?: string; root?: string; at?: number; by?: string; v?: number };
type KvFn = (cmd: (string | number)[]) => Promise<unknown>;
async function gdGet(kvc: KvFn): Promise<GDrive> {
  try { return JSON.parse(((await kvc(['GET', GD_KEY])) as string) || '{}'); } catch { return {}; }
}
async function gdCall(url: string, body: Record<string, unknown>, ms = 25000): Promise<Record<string, unknown>> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl.signal });
    const txt = await r.text();
    try { return JSON.parse(txt); } catch { return { ok: false, error: r.ok ? 'Skript odpověděl nečekaně – je nasazený jako „Webová aplikace“ s přístupem „Kdokoli“?' : `Google odpověděl ${r.status}` }; }
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === 'AbortError' ? 'Google Disk neodpověděl včas.' : 'Google Disk není dostupný.' };
  } finally { clearTimeout(t); }
}
/** Volání skriptu s aktuálním klíčem. Když skript už má nový klíč (nasazený, ale neověřený v dashboardu),
 *  zkusí to s ním a server se na něj rovnou přepne – nahrávání se tak nikdy nezasekne. */
async function gdSend(kvc: KvFn, gd: GDrive, body: Record<string, unknown>, ms?: number): Promise<Record<string, unknown>> {
  const r = await gdCall(gd.url!, { ...body, secret: gd.secret }, ms);
  if (r.ok || r.error !== 'bad secret' || !gd.next) return r;
  const next = gd.next;
  const r2 = await gdCall(gd.url!, { ...body, secret: next }, ms);
  if (r2.ok) {
    const fresh = await gdGet(kvc);
    if (fresh.next === next) await kvc(['SET', GD_KEY, JSON.stringify({ ...fresh, secret: next, next: undefined })]);
    gd.secret = next;
    delete gd.next;
  }
  return r2;
}
const CZ_MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
/** „2027“, 1 → ['2027', '01 – leden 2027'] (čísla na začátku, ať se měsíce řadí správně) */
const gdMonthPath = (year: string, month: number) => [year, `${String(month).padStart(2, '0')} – ${CZ_MONTHS[month - 1]} ${year}`];
const GD_SCRIPT_V = 3; // verze skriptu, kterou dashboard očekává (v3 = starší verze faktur se nemažou, složky jen v projektech)
const GD_URL_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/;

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
      if (skipUser && nameNow(rec.u) === skipUser) continue; // odesílateli (např. zprávy v chatu) nepípat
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

const pushId = (endpoint: string) => createHash('sha256').update(endpoint).digest('base64url').slice(0, 22);

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const url = new URL(req.url || '/', 'http://x');
  const q = (k: string) => {
    const v = (req.query && req.query[k]) ?? url.searchParams.get(k);
    return Array.isArray(v) ? v[0] : v || '';
  };
  const action = q('action');
  const view = q('view') || (/\/login\/?$/.test(url.pathname) ? 'login' : '');

  // ---------- POST akce ----------
  if (action === 'login' || action === 'verify' || action === 'resend') {
    if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Použijte POST.' });
    if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'Neplatný původ požadavku.' });
    const list = users();
    const key = secret();
    if (!list || !list.length || !key)
      return json(res, 503, { ok: false, error: configProblem() || 'Přihlašování není na serveru nastavené (ADMIN_USERS / SESSION_SECRET).' });
    if (!kv())
      return json(res, 503, { ok: false, error: 'Chybí databáze pro ověřovací kódy (Upstash Redis ve Vercel Storage).' });
    if (!process.env.RESEND_API_KEY)
      return json(res, 503, { ok: false, error: 'Chybí RESEND_API_KEY – kód nelze poslat e-mailem.' });

    try {
      // ----- krok 1: e-mail + heslo -----
      if (action === 'login') {
        const ip = clientIp(req);
        if ((await count(`adm:fail:ip:${ip}`)) >= IP_MAX_FAILS)
          return json(res, 429, { ok: false, error: 'Příliš mnoho pokusů. Zkus to za 15 minut.' });

        const body = await readBody(req);
        const e = String(body.e ?? body.u ?? '').trim().toLowerCase().slice(0, 120);
        const p = String(body.p ?? '').slice(0, 256);
        if (e && (await count(`adm:fail:u:${e}`)) >= USER_MAX_FAILS)
          return json(res, 429, { ok: false, error: 'Účet je dočasně zablokovaný kvůli pokusům. Zkus to za 15 minut.' });

        const user = list.find((x) => emailOf(x) === e) || null;
        const ok = !!e && !!p && (await checkPassword(p, user ? user.h : null));
        if (!ok || !user) {
          await bump(`adm:fail:ip:${ip}`, FAIL_WINDOW_S);
          if (e) await bump(`adm:fail:u:${e}`, FAIL_WINDOW_S);
          await sleep(400 + Math.random() * 300);
          return json(res, 401, { ok: false, error: 'Nesprávný e-mail nebo heslo.' });
        }

        const id = b64u(randomBytes(24));
        const code = newCode();
        const remember = body.r === true || body.r === 1 || body.r === '1';
        const ch: Challenge = { u: user.u, h: codeHash(code, id, key), t: 0, r: 0, at: Date.now(), m: remember ? 1 : 0 };
        await redis(['SET', `adm:2fa:${id}`, JSON.stringify(ch), 'EX', CODE_TTL_S]);
        await sendCode(emailOf(user), user.v || user.n, code);
        res.setHeader('Set-Cookie', cookie(PENDING, id, CODE_TTL_S));
        return json(res, 200, { ok: true, step: 'code', to: maskEmail(emailOf(user)) });
      }

      // společné pro verify / resend: rozpracované přihlášení
      const id = readCookie(req, PENDING) || '';
      const raw = id ? ((await redis(['GET', `adm:2fa:${id}`])) as string | null) : null;
      if (!raw) {
        res.setHeader('Set-Cookie', cookie(PENDING, '', 0));
        return json(res, 410, { ok: false, restart: true, error: 'Kód vypršel. Přihlas se prosím znovu.' });
      }
      const ch = JSON.parse(raw) as Challenge;
      const user = list.find((x) => x.u === ch.u);
      if (!user) {
        await redis(['DEL', `adm:2fa:${id}`]);
        return json(res, 410, { ok: false, restart: true, error: 'Účet už neexistuje.' });
      }
      const ttl = Math.max(1, Number(await redis(['TTL', `adm:2fa:${id}`])) || 1);

      // ----- nový kód -----
      if (action === 'resend') {
        const wait = Math.ceil((ch.at + RESEND_COOLDOWN_S * 1000 - Date.now()) / 1000);
        if (wait > 0) return json(res, 429, { ok: false, error: `Nový kód půjde poslat za ${wait} s.` });
        if (ch.r >= RESEND_MAX)
          return json(res, 429, { ok: false, restart: true, error: 'Kódů už bylo dost. Přihlas se prosím znovu.' });
        const code = newCode();
        const next: Challenge = { u: ch.u, h: codeHash(code, id, key), t: 0, r: ch.r + 1, at: Date.now(), m: ch.m };
        await redis(['SET', `adm:2fa:${id}`, JSON.stringify(next), 'EX', CODE_TTL_S]);
        await sendCode(emailOf(user), user.v || user.n, code);
        res.setHeader('Set-Cookie', cookie(PENDING, id, CODE_TTL_S));
        return json(res, 200, { ok: true, to: maskEmail(emailOf(user)) });
      }

      // ----- krok 2: ověření kódu -----
      const body = await readBody(req);
      const c = String(body.c ?? '').replace(/\D/g, '');
      if (c.length !== 6) return json(res, 400, { ok: false, error: 'Kód má 6 číslic.' });

      if (!safeEq(codeHash(c, id, key), ch.h)) {
        const tries = ch.t + 1;
        if (tries >= CODE_MAX_TRIES) {
          await redis(['DEL', `adm:2fa:${id}`]);
          res.setHeader('Set-Cookie', cookie(PENDING, '', 0));
          return json(res, 401, { ok: false, restart: true, error: 'Příliš mnoho špatných kódů. Přihlas se prosím znovu.' });
        }
        await redis(['SET', `adm:2fa:${id}`, JSON.stringify({ ...ch, t: tries }), 'EX', ttl]);
        await sleep(300 + Math.random() * 300);
        const left = CODE_MAX_TRIES - tries;
        return json(res, 401, { ok: false, error: `Nesprávný kód. Zbývá pokusů: ${left}.` });
      }

      await redis(['DEL', `adm:2fa:${id}`]);
      await redis(['DEL', `adm:fail:u:${emailOf(user)}`]);
      res.setHeader('Set-Cookie', [
        ch.m ? cookie(COOKIE, makeSession(user.u, key, true), SESSION_DAYS * 86400) : cookie(COOKIE, makeSession(user.u, key, false), null),
        cookie(PENDING, '', 0),
      ]);
      return json(res, 200, { ok: true });
    } catch (err) {
      const m = err instanceof Error ? err.message : '';
      if (m.startsWith('mail'))
        return json(res, 502, { ok: false, error: 'Kód se nepodařilo odeslat e-mailem. Zkus to prosím za chvíli.' });
      return json(res, 503, { ok: false, error: 'Ověřovací služba teď neodpovídá. Zkus to prosím za chvíli.' });
    }
  }

  // ---------- odhlášení ----------
  if (action === 'logout') {
    res.setHeader('Set-Cookie', [cookie(COOKIE, '', 0), cookie(PENDING, '', 0)]);
    if (req.method === 'POST') return json(res, 200, { ok: true });
    return redirect(res, '/admin/login');
  }

  // ---------- společná data dashboardu ----------
  if (action === 'data' || action === 'save') {
    const me = currentUser(req);
    if (!me) return json(res, 401, { ok: false, auth: false, error: 'Přihlášení vypršelo. Přihlas se prosím znovu.' });
    if (!kv()) return json(res, 503, { ok: false, error: 'Chybí databáze (Upstash Redis).' });
    try {
      if (action === 'data') {
        if (req.method !== 'GET') return json(res, 405, { ok: false, error: 'Použijte GET.' });
        const v = Number((await redis(['GET', DATA_VER])) || 0);
        const since = q('since');
        if (since !== '' && Number(since) === v) return json(res, 200, { ok: true, same: true, v, b: buildId() });
        const raw = (await redis(['GET', DATA_KEY])) as string | null;
        return json(res, 200, { ok: true, v, b: buildId(), data: raw ? JSON.parse(authorsNow(raw)) : null });
      }

      // save
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Použijte POST.' });
      if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'Neplatný původ požadavku.' });
      if (isReadOnly(me)) return json(res, 403, { ok: false, readonly: true, error: 'Máš přístup jen pro čtení.' });
      const body = await readBody(req);
      const base = String(Number(body.v ?? -1));
      const data = body.data;
      if (!data || typeof data !== 'object') return json(res, 400, { ok: false, error: 'Chybí data.' });
      const payload = JSON.stringify(data);
      if (Buffer.byteLength(payload) > DATA_MAX_BYTES)
        return json(res, 413, { ok: false, error: 'Data jsou příliš velká. Ozvi se prosím Martinovi.' });
      // faktury smí mazat jen správce (obnova zálohy nebo import, který by faktury ubral, taky)
      if (!isOwner(me)) {
        const curRaw = (await redis(['GET', DATA_KEY])) as string | null;
        if (curRaw) {
          const ids = (d: unknown) => {
            const inv = (d as { is?: { invoices?: unknown } })?.is?.invoices;
            return new Set(Array.isArray(inv) ? inv.map((x) => String((x as { id?: unknown })?.id ?? '')).filter(Boolean) : []);
          };
          const now = ids(data);
          const gone = [...ids(JSON.parse(curRaw))].filter((id) => !now.has(id));
          if (gone.length) return json(res, 403, { ok: false, owner: true, error: `Fakturu smí smazat jen správce dashboardu${ownerName() ? ` (${ownerName()})` : ''}. Změna se neuložila.` });
        }
      }

      // uloží jen tehdy, když nikdo mezitím neuložil novější verzi (atomicky v Redis)
      const script =
        "local cur = redis.call('GET', KEYS[2]) or '0' " +
        "if cur ~= ARGV[1] then return {0, cur} end " +
        "local n = tostring(tonumber(cur) + 1) " +
        "redis.call('SET', KEYS[1], ARGV[2]) " +
        "redis.call('SET', KEYS[2], n) " +
        "redis.call('SET', KEYS[3], ARGV[2], 'EX', ARGV[3]) " +
        "redis.call('SET', KEYS[4], ARGV[2], 'EX', ARGV[4]) " +
        "return {1, n}";
      const day = new Date().toISOString().slice(0, 10);
      const r = (await redis(['EVAL', script, 4, DATA_KEY, DATA_VER, `adm:data:snap:${day}`, `adm:data:month:${day.slice(0, 7)}`, base, payload, SNAP_TTL_S, MONTH_TTL_S])) as [number, string];
      if (Number(r[0]) !== 1) {
        const raw = (await redis(['GET', DATA_KEY])) as string | null;
        return json(res, 409, { ok: false, conflict: true, v: Number(r[1]), data: raw ? JSON.parse(raw) : null,
          error: 'Mezitím uložil změny někdo jiný.' });
      }
      // jednou denně pošle zálohu všech dat i na Google Disk (když je připojený)
      try {
        const gd = await gdGet(redis);
        if (gd.url && gd.secret && (await redis(['SET', 'adm:gdrive:day', day, 'NX', 'EX', 90000])) === 'OK') {
          const up = await gdSend(redis, gd, { path: ['Zálohy dashboardu', ...gdMonthPath(day.slice(0, 4), Number(day.slice(5, 7)))], name: `asperro-zaloha-${day}.json`, mime: 'application/json', b64: Buffer.from(payload).toString('base64') }, 8000);
          if (!up.ok) await redis(['DEL', 'adm:gdrive:day']);
        }
      } catch { /* záloha na Disk není nutná pro uložení */ }
      return json(res, 200, { ok: true, v: Number(r[1]) });
    } catch {
      return json(res, 503, { ok: false, error: 'Databáze teď neodpovídá. Zkus to prosím za chvíli.' });
    }
  }

  // ---------- zálohy (jen čtení; obnovení = běžné uložení z dashboardu) ----------
  if (action === 'backups' || action === 'backup') {
    const me = currentUser(req);
    if (!me) return json(res, 401, { ok: false, auth: false, error: 'Přihlášení vypršelo. Přihlas se prosím znovu.' });
    if (!isOwner(me)) return json(res, 403, { ok: false, error: OWNER_ONLY() });
    if (!kv()) return json(res, 503, { ok: false, error: 'Chybí databáze (Upstash Redis).' });
    try {
      if (action === 'backups') {
        const keys: string[] = [];
        for (const pat of ['adm:data:snap:*', 'adm:data:month:*']) {
          let cur = '0';
          for (let i = 0; i < 20; i++) {
            const r = (await redis(['SCAN', cur, 'MATCH', pat, 'COUNT', 200])) as [string, string[]];
            keys.push(...(r[1] || []));
            cur = String(r[0]);
            if (cur === '0') break;
          }
        }
        const list = keys
          .map((k) => (k.startsWith('adm:data:snap:') ? { id: 'den:' + k.slice(14), t: 'den', d: k.slice(14) } : { id: 'mesic:' + k.slice(15), t: 'mesic', d: k.slice(15) }))
          .filter((x) => /^\d{4}-\d{2}(-\d{2})?$/.test(x.d))
          .sort((a, b) => b.d.localeCompare(a.d));
        return json(res, 200, { ok: true, list });
      }
      const m = /^(den|mesic):(\d{4}-\d{2}(?:-\d{2})?)$/.exec(q('id'));
      if (!m || (m[1] === 'den') !== (m[2].length === 10)) return json(res, 400, { ok: false, error: 'Neplatná záloha.' });
      const raw = (await redis(['GET', (m[1] === 'den' ? 'adm:data:snap:' : 'adm:data:month:') + m[2]])) as string | null;
      if (!raw) return json(res, 404, { ok: false, error: 'Záloha už neexistuje.' });
      return json(res, 200, { ok: true, data: JSON.parse(raw) });
    } catch {
      return json(res, 503, { ok: false, error: 'Databáze teď neodpovídá. Zkus to prosím za chvíli.' });
    }
  }

  // ---------- týmový chat ----------
  if (action === 'chat' || action === 'chat-send' || action === 'chat-del' || action === 'chat-photo' || action === 'chat-img') {
    const me = currentUser(req);
    if (!me) return json(res, 401, { ok: false, auth: false, error: 'Přihlášení vypršelo. Přihlas se prosím znovu.' });
    if (!kv()) return json(res, 503, { ok: false, error: 'Chybí databáze (Upstash Redis).' });
    const CHAT = 'adm:chat';
    type Msg = { id: string; u: string; n: string; t: string; at: number; del?: 1; p?: { w: number; h: number } };
    // Fotky leží v databázi zvlášť (ne v seznamu zpráv) a samy zmizí po 45 dnech.
    const IMG = 'adm:chat:img:';
    const IMG_LIST = 'adm:chat:imgs';
    const IMG_TTL = 45 * 86400;       // 45 dní
    const IMG_MAX = 400_000;          // největší fotka po zmenšení (bajty)
    const IMG_KEEP = 300;             // pojistka místa: víc fotek najednou nedržíme, nejstarší jdou pryč
    const parse = (x: string): Msg | null => { try { return JSON.parse(x) as Msg; } catch { return null; } };
    try {
      if (action === 'chat') {
        const since = Number(q('since')) || 0;
        const raw = ((await redis(['LRANGE', CHAT, -300, -1])) as string[] | null) || [];
        const list = raw.map(parse).filter((m): m is Msg => !!m && (m.at > since)).map((m) => ({ ...m, n: nameNow(m.n) || m.n }));
        return json(res, 200, { ok: true, me: me.u, list, now: Date.now(), b: buildId() });
      }
      if (action === 'chat-img') {
        const id = String(q('id') || '');
        const b64 = /^[\w-]{6,24}$/.test(id) ? ((await redis(['GET', IMG + id])) as string | null) : null;
        if (!b64) return json(res, 404, { ok: false, error: 'Fotka už je smazaná.' });
        res.statusCode = 200;
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'private, max-age=86400, immutable');
        res.end(Buffer.from(b64, 'base64'));
        return;
      }
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Použijte POST.' });
      if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'Neplatný původ požadavku.' });
      const body = await readBody(req);
      if (action === 'chat-send' || action === 'chat-photo') {
        const t = String(body.t ?? '').replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 2000);
        const photo = action === 'chat-photo';
        if (!t && !photo) return json(res, 400, { ok: false, error: 'Prázdná zpráva.' });
        const msg: Msg = { id: randomBytes(6).toString('base64url'), u: me.u, n: me.n, t, at: Date.now() };
        if (photo) {
          const b64 = String(body.img ?? '');
          if (b64.length > IMG_MAX * 1.4) return json(res, 413, { ok: false, error: 'Fotka je moc velká.' });
          const buf = Buffer.from(b64, 'base64');
          if (buf.length > IMG_MAX) return json(res, 413, { ok: false, error: 'Fotka je moc velká.' });
          if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return json(res, 400, { ok: false, error: 'Tohle není platná fotka.' });
          const dim = (v: unknown) => Math.min(4000, Math.max(1, Math.round(Number(v)) || 1));
          msg.p = { w: dim(body.w), h: dim(body.h) };
          await redis(['SET', IMG + msg.id, buf.toString('base64'), 'EX', IMG_TTL]);
          let n = Number(await redis(['RPUSH', IMG_LIST, msg.id])) || 0;
          for (; n > IMG_KEEP; n--) {
            const old = (await redis(['LPOP', IMG_LIST])) as string | null;
            if (!old) break;
            await redis(['DEL', IMG + old]);
          }
        }
        await redis(['RPUSH', CHAT, JSON.stringify(msg)]);
        await redis(['LTRIM', CHAT, -1000, -1]);
        // ostatním z týmu pípne telefon (jen kdo má zapnutá upozornění); odesílateli ne
        try {
          await Promise.race([
            pushAll(redis, { title: `💬 ${me.n}`, body: (photo ? '📷 ' + (t ? '' : 'Poslal/a fotku') : '') + (t.length > 140 ? t.slice(0, 137) + '…' : t), url: '/admin#chat', tag: 'chat' }, undefined, me.n),
            sleep(4000),
          ]);
        } catch { /* upozornění nejsou nutná */ }
        return json(res, 200, { ok: true, msg });
      }
      // chat-del: vlastní zprávu může smazat autor, cizí jen správce
      const id = String(body.id ?? '');
      const raw = ((await redis(['LRANGE', CHAT, -1000, -1])) as string[] | null) || [];
      const len = raw.length;
      for (let i = len - 1; i >= 0; i--) {
        const m = parse(raw[i]);
        if (!m || m.id !== id) continue;
        if (m.u !== me.u && !isOwner(me)) return json(res, 403, { ok: false, error: 'Smazat můžeš jen svou zprávu.' });
        if (m.p) await redis(['DEL', IMG + m.id]);
        await redis(['LSET', CHAT, i - len, JSON.stringify({ ...m, p: undefined, t: '', del: 1, at: Date.now() })]);
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { ok: false, error: 'Zpráva už neexistuje.' });
    } catch {
      return json(res, 503, { ok: false, error: 'Chat teď neodpovídá. Zkus to prosím za chvíli.' });
    }
  }

  // ---------- moje rutina (soukromá data každého člověka) ----------
  if (action === 'me' || action === 'me-save') {
    const me = currentUser(req);
    if (!me) return json(res, 401, { ok: false, auth: false, error: 'Přihlášení vypršelo. Přihlas se prosím znovu.' });
    if (!kv()) return json(res, 503, { ok: false, error: 'Chybí databáze (Upstash Redis).' });
    const key = 'adm:me:' + createHash('sha256').update(String(me.u).toLowerCase()).digest('base64url').slice(0, 24);
    try {
      if (action === 'me') {
        const raw = (await redis(['GET', key])) as string | null;
        return json(res, 200, { ok: true, data: raw ? JSON.parse(raw) : null });
      }
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Použijte POST.' });
      if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'Neplatný původ požadavku.' });
      const body = await readBody(req);
      const payload = JSON.stringify(body.data ?? {});
      if (Buffer.byteLength(payload) > 200_000) return json(res, 413, { ok: false, error: 'Rutina je moc velká.' });
      await redis(['SET', key, payload]);
      return json(res, 200, { ok: true });
    } catch {
      return json(res, 503, { ok: false, error: 'Databáze teď neodpovídá. Zkus to prosím za chvíli.' });
    }
  }

  // ---------- archiv na Google Disku ----------
  if (action.startsWith('gdrive-')) {
    const me = currentUser(req);
    if (!me) return json(res, 401, { ok: false, auth: false, error: 'Přihlášení vypršelo. Přihlas se prosím znovu.' });
    if (!kv()) return json(res, 503, { ok: false, error: 'Chybí databáze (Upstash Redis).' });
    try {
      const gd = await gdGet(redis);
      const own = isOwner(me);
      if (action === 'gdrive-status') {
        // tajný klíč jen správci a jen když ho potřebuje (připojení nebo aktualizace skriptu)
        const needKey = own && !gd.url;
        return json(res, 200, { ok: true, connected: !!gd.url, v: gd.v || 1, need: GD_SCRIPT_V, own, root: own ? gd.root || '' : '', secret: needKey ? gd.secret || '' : '' });
      }
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Použijte POST.' });
      if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'Neplatný původ požadavku.' });
      if (isReadOnly(me)) return json(res, 403, { ok: false, readonly: true, error: 'Máš přístup jen pro čtení.' });
      if (['gdrive-setup', 'gdrive-connect', 'gdrive-disconnect', 'gdrive-check', 'gdrive-rotate'].includes(action) && !own) return json(res, 403, { ok: false, error: OWNER_ONLY() });
      const body = await readBody(req);
      if (action === 'gdrive-setup') {
        const next: GDrive = { ...gd, secret: gd.secret && !body.fresh ? gd.secret : randomBytes(24).toString('base64url') };
        if (body.fresh) delete next.url;
        await redis(['SET', GD_KEY, JSON.stringify(next)]);
        return json(res, 200, { ok: true, secret: next.secret });
      }
      if (action === 'gdrive-connect') {
        const url = String(body.url ?? '').trim();
        if (!GD_URL_RE.test(url)) return json(res, 400, { ok: false, error: 'Tohle nevypadá jako adresa webové aplikace (má začínat https://script.google.com/macros/s/ a končit /exec).' });
        if (!gd.secret) return json(res, 400, { ok: false, error: 'Nejdřív si zkopíruj skript (krok 1).' });
        const ping = await gdCall(url, { secret: gd.secret, ping: true });
        if (!ping.ok) return json(res, 502, { ok: false, error: ping.error === 'bad secret' ? 'Skript má jiný klíč – zkopíruj ho prosím znovu z kroku 1 a nasaď novou verzi.' : String(ping.error || 'Spojení se nepovedlo.') });
        await redis(['SET', GD_KEY, JSON.stringify({ ...gd, url, root: String(ping.root || ''), v: Number(ping.v) || 1, at: Date.now(), by: me.n })]);
        return json(res, 200, { ok: true, root: ping.root || '', v: Number(ping.v) || 1 });
      }
      if (action === 'gdrive-rotate') {
        if (!gd.url || !gd.secret) return json(res, 409, { ok: false, off: true, error: 'Google Disk není připojený.' });
        const next = gd.next || randomBytes(24).toString('base64url');
        if (!gd.next) await redis(['SET', GD_KEY, JSON.stringify({ ...gd, next })]);
        return json(res, 200, { ok: true, secret: next });
      }
      if (action === 'gdrive-check') {
        if (!gd.url || !gd.secret) return json(res, 409, { ok: false, off: true, error: 'Google Disk není připojený.' });
        // skript už má nový klíč? → přepnout (starý klíč tím přestane platit)
        if (gd.next) {
          const pn = await gdCall(gd.url, { secret: gd.next, ping: true });
          if (pn.ok) {
            const v = Number(pn.v) || 1;
            await redis(['SET', GD_KEY, JSON.stringify({ ...gd, secret: gd.next, next: undefined, v, root: String(pn.root || gd.root || '') })]);
            return json(res, 200, { ok: true, v, rotated: true });
          }
        }
        const ping = await gdCall(gd.url, { secret: gd.secret, ping: true });
        if (!ping.ok) return json(res, 502, { ok: false, error: String(ping.error || 'Skript neodpovídá.') });
        const v = Number(ping.v) || 1;
        await redis(['SET', GD_KEY, JSON.stringify({ ...gd, v, root: String(ping.root || gd.root || '') })]);
        return json(res, 200, { ok: true, v, rotated: false, pending: !!gd.next });
      }
      if (action === 'gdrive-folder') {
        if (!gd.url || !gd.secret) return json(res, 409, { ok: false, off: true, error: 'Google Disk není připojený.' });
        let v = gd.v || 1;
        if (v < GD_SCRIPT_V) {
          const ping = await gdSend(redis, gd, { ping: true });
          v = Number(ping.v) || 1;
          if (v >= GD_SCRIPT_V) await redis(['SET', GD_KEY, JSON.stringify({ ...gd, v })]);
        }
        if (v < GD_SCRIPT_V) return json(res, 409, { ok: false, update: true, error: `Na Disku je starší verze skriptu. ${own ? 'V Nastavení → Google Disk' : 'Správce musí v Nastavení → Google Disk'} klikni na „Aktualizovat skript“.` });
        const clean = (x: unknown, def: string) => String(x ?? '').replace(/[\\/\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || def;
        const id = /^[\w-]{10,100}$/.test(String(body.id ?? '')) ? String(body.id) : '';
        const r = await gdSend(redis, gd, { op: 'folder', path: [clean(body.client, 'Bez klienta'), clean(body.project, 'Projekt'), 'Hotová videa'], id, share: body.share === true });
        if (!r.ok) return json(res, 502, { ok: false, error: String(r.error || 'Složku se nepodařilo připravit.') });
        return json(res, 200, { ok: true, id: r.id, url: r.url, shared: !!r.shared, files: Array.isArray(r.files) ? r.files.slice(0, 50) : [] });
      }
      if (action === 'gdrive-disconnect') {
        await redis(['SET', GD_KEY, JSON.stringify({ secret: gd.secret })]);
        return json(res, 200, { ok: true });
      }
      if (action === 'gdrive-upload') {
        if (!gd.url || !gd.secret) return json(res, 409, { ok: false, off: true, error: 'Google Disk není připojený.' });
        const kind = body.kind === 'nabidka' ? 'Nabídky' : body.kind === 'faktura' ? 'Faktury' : '';
        const name = String(body.name ?? '');
        const year = String(body.year ?? '');
        const month = Number(body.month);
        const b64 = String(body.b64 ?? '');
        if (!kind || !/^[\w.\-]{3,140}\.pdf$/.test(name) || !/^\d{4}$/.test(year) || !(month >= 1 && month <= 12) || !b64 || b64.length > 4_000_000)
          return json(res, 400, { ok: false, error: 'Neplatný soubor.' });
        // když stejný soubor zrovna nahrává někdo jiný z týmu, nebudeme ho posílat dvakrát
        const lock = String(body.lock ?? '').slice(0, 80);
        if (lock && (await redis(['SET', `adm:gdrive:lock:${lock}`, '1', 'NX', 'EX', 120])) !== 'OK') return json(res, 200, { ok: true, skipped: true });
        const up = await gdSend(redis, gd, { path: [kind, ...gdMonthPath(year, month)], name, mime: 'application/pdf', b64 });
        if (!up.ok) {
          if (lock) await redis(['DEL', `adm:gdrive:lock:${lock}`]);
          return json(res, 502, { ok: false, error: String(up.error || 'Nahrání se nepovedlo.') });
        }
        return json(res, 200, { ok: true, id: up.id, url: up.url });
      }
      return json(res, 400, { ok: false, error: 'Neznámá akce.' });
    } catch {
      return json(res, 503, { ok: false, error: 'Databáze teď neodpovídá. Zkus to prosím za chvíli.' });
    }
  }

  // ---------- upozornění na telefon (nová poptávka) ----------
  if (action.startsWith('push-')) {
    const me = currentUser(req);
    if (!me) return json(res, 401, { ok: false, auth: false, error: 'Přihlášení vypršelo. Přihlas se prosím znovu.' });
    if (!kv()) return json(res, 503, { ok: false, error: 'Chybí databáze (Upstash Redis).' });
    try {
      if (action === 'push-key') {
        const k = await vapidKeys(redis, true);
        return json(res, 200, { ok: true, key: k?.pub || '' });
      }
      if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Použijte POST.' });
      if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'Neplatný původ požadavku.' });
      const body = await readBody(req);
      if (action === 'push-sub') {
        const sub = body.sub as PushSub | undefined;
        const okSub = sub && typeof sub.endpoint === 'string' && /^https:\/\//.test(sub.endpoint) && sub.endpoint.length < 1000 &&
          sub.keys && typeof sub.keys.p256dh === 'string' && typeof sub.keys.auth === 'string';
        if (!okSub) return json(res, 400, { ok: false, error: 'Neplatný odběr.' });
        const clean: PushSub = { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh.slice(0, 200), auth: sub.keys.auth.slice(0, 100) } };
        const label = String(body.label ?? '').slice(0, 80);
        await redis(['HSET', PUSH_KEY, pushId(clean.endpoint), JSON.stringify({ sub: clean, u: me.n, label, at: Date.now() })]);
        const n = Number(await redis(['HLEN', PUSH_KEY])) || 0;
        return json(res, 200, { ok: true, devices: n });
      }
      const endpoint = String(body.endpoint ?? '');
      if (action === 'push-unsub') {
        if (endpoint) await redis(['HDEL', PUSH_KEY, pushId(endpoint)]);
        return json(res, 200, { ok: true });
      }
      if (action === 'push-test') {
        if (!endpoint) return json(res, 400, { ok: false, error: 'Chybí zařízení.' });
        const n = await pushAll(redis, { title: 'Upozornění fungují ✓', body: 'Takhle ti pípne nová poptávka z webu i zpráva v týmovém chatu.', url: '/admin#poptavky', tag: 'test' }, pushId(endpoint));
        return json(res, n ? 200 : 502, n ? { ok: true } : { ok: false, error: 'Upozornění se nepodařilo doručit. Zkus je vypnout a znovu zapnout.' });
      }
      return json(res, 400, { ok: false, error: 'Neznámá akce.' });
    } catch {
      return json(res, 503, { ok: false, error: 'Databáze teď neodpovídá. Zkus to prosím za chvíli.' });
    }
  }

  // ---------- stránky ----------
  const me = currentUser(req);

  if (view === 'login') {
    if (me) return redirect(res, '/admin');
    return html(res, page('login.html'));
  }

  if (!me) return redirect(res, '/admin/login');

  const who = JSON.stringify({ u: me.u, n: me.n, v: me.v || '', r: isReadOnly(me) ? 'view' : 'admin', o: isOwner(me) ? 1 : 0, on: ownerName() }).replace(/</g, '\\u003c');
  const doc = page('dashboard.html').replace('</head>', () => `<script>window.ASPERRO_USER=${who};window.ASPERRO_BUILD=${JSON.stringify(buildId())}</script></head>`);
  return html(res, doc);
}
