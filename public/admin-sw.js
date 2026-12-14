/* AsperroStudio – obal mobilní aplikace dashboardu (Android).
   Nic neukládá do mezipaměti: data i stránky jdou vždy čerstvě ze serveru.
   Jen když není signál, ukáže místo chyby offline obrazovku. */
const OFFLINE = `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0a0a0a">
<title>Offline · AsperroStudio</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0a;color:#f4f4f5;
font:15px/1.5 system-ui,sans-serif;text-align:center;padding:24px}
.c{max-width:320px}b{display:block;font-size:20px;margin:16px 0 6px}
p{color:#a1a1aa;margin:0 0 22px}button{border:0;border-radius:12px;padding:13px 22px;font:600 15px system-ui;
color:#0a0a0a;background:linear-gradient(90deg,#22d3ee,#c084fc,#f472b6)}
.i{width:64px;height:64px;margin:0 auto;border-radius:16px;background:#16161c;display:grid;place-items:center;font-size:30px}</style>
</head><body><div class="c"><div class="i">📡</div><b>Jsi offline</b>
<p>Dashboard potřebuje připojení k internetu. Jakmile se signál vrátí, data se načtou.</p>
<button onclick="location.reload()">Zkusit znovu</button></div></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return; // API a soubory jdou normálně přes síť
  e.respondWith(
    fetch(e.request).catch(
      () => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    ),
  );
});
