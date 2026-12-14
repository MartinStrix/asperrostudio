/* AsperroStudio – obal mobilní aplikace dashboardu (Android). Verze 3 (upozornění na nové poptávky).
   Nic neukládá do mezipaměti: data i stránky jdou vždy čerstvě ze serveru.
   Jen když není signál, ukáže místo chyby offline obrazovku. */
const OFFLINE = `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0a0a0a">
<title>Offline · AsperroStudio</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0a;color:#f4f4f5;
font:15px/1.5 system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
body::before{content:"";position:fixed;inset:0;pointer-events:none;background:radial-gradient(480px 360px at 30% 28%,rgba(34,211,238,.12),transparent 70%),radial-gradient(480px 380px at 72% 74%,rgba(244,114,182,.1),transparent 70%)}
.c{position:relative;max-width:320px}img{width:72px;height:72px;filter:drop-shadow(0 8px 28px rgba(34,211,238,.35))}
.n{font:700 22px/1.1 system-ui,sans-serif;margin-top:16px;letter-spacing:-.02em}
.n span{background:linear-gradient(90deg,#0ce0ff,#5b95fe 38%,#b256f6 68%,#ef3ce8);-webkit-background-clip:text;background-clip:text;color:transparent}
b{display:block;font-size:18px;margin:26px 0 6px}
p{color:#a1a1aa;margin:0 0 22px}button{border:0;border-radius:12px;padding:13px 22px;font:600 15px system-ui;
color:#0a0a0a;background:linear-gradient(90deg,#0ce0ff,#5b95fe 38%,#b256f6 68%,#ef3ce8)}</style>
</head><body><div class="c"><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAVBElEQVR42u2be7BlVX3nP7+11t7nvvve228IrfgAnMaA2tCITkMrVqKRQGXmtk5SZdU4iVOZiczLBw4wlw44PKxUjWFGktQkk9Q4PrpTBi0zDjpKXyBAB0UYQEFUEBVtaPre7nvPc6+1fvPH3vucfc590QhTSdWcqn3345x7zv7+ft/fe23h5XypGgBEIsCOR/WSELnMenYbzw6XMZQEWi7w41rkPtfmi/e9U/43ALNqZoH9+/P/fble8jIBFw5h2SseYMtjell0fMQELnQWbAtcG1wGNkBCvtkGJJ57bJOb7/oN+SLARbPq5q4lIKJ/PwSgahEJAJsf1nP8GNdrjXcbD+44agPRecR5xAVwHmxAnUedx9RSJAlgGnzZLXL1V98nDwHMHFB7cF/+vX83BXBALTNERPSUw7qxtZmPBcvvUaPGAtEFcBFTAMb5YusJIT/P8s8O1zC2QTvJuMU8z423fVCeR1Vm9mEOHnzpBCEvCd3BlFqfekJ/O6T8BxnlND0OEgii2BXBBrAeksp73c91CIlih2tgluKPa5nZ/5l/Jn9asuHADFFeArOQl8rONz2ue7JhPq4jvFWbIC08YEURG/uBr8SAqgCS3rE6T6gJbsiAqce7XcNc9Wf/Ru4EmJ1Vt38/AV68IOQXtfNtj+orGhPMquGf4oAlgkQMgqBgYgG40PYywKsII/HgvJIEsJlq4onDibG2BUnGn8li8/c/dc3IjwBmZtS+WLOQFxvWXvHfdOjE27kis1zJCFPMo6LEQuv5x2IugD7wJQtWBFxe0yoLusdJpsEFNWOpFerxWOrNja1n+MNbbpH27Gx+bycbNuXF0H3yh3pZqHGdjvF6XQRpE0SwJWjISSlV7a9g/9V9UgDvM4WucHTANNTXonWjDmjEh503V+/fL18qzeLa/QR5gWYhJ0P3Ld/V17fGuS4OcZlGoI4XxUrxPaJARfs29jTdMwPFdWIBVnAhB+fUkATpMSLrZ0OyzD9EdZ4wYpyrBTDteJtr+2s+/Ae1RwAOzKjd9wLMYg0BqHAAwz4JO/6PTi1McWVwXMEQQxwnoiBgunLWnisqtb9M81nEqSGtQaJgO5BEcB2QRcV2Ikk0A/TXATYMXMs0Jl4ZTxJDM7RSL59cbC/e9LFbJ+dzIRDXcpKyRmgDEZ18Sn/L1/g4o7xCF4BAQHI7XxW85oBtafsRbDuS1gymobTu+hrNBw4TF46Rjk8xufMCtrzxElJrYDGQqlkVfGkSSUVAhcMMaTB2g7PEZnyKjr/qd/6k9hklx7KaScgq4GX2WvhP7+fWsIEPaBNoF2GN3LuvBp4KeBcKM+hE0iGDf+Qxnrv+39H87v3k/lIKmxEmXns+Z//uHzD9yrPgRCkE7QdfBVyyoeIwE6/qvIYRUjcK+Ib/o+/tcP8S4Nr96EpCkJWSGhXi5JN8PmxhRp/DA0bA9AFfDXysaD+AzSJJagiPf59nfudywonnsOlk7wuKW8g6C9TGNvOWa/+K6VNeg9QDSTQnA77iKzQmnrgpSV1jKfv8zP9I37uaOZgBgRhEwtT3uClsZkafoyOKE8VIXK71dcEHsJoL4ej1VxJOHMHWptHgiy10j9PaNO2lIzz8x1ciIWJVMFGxkXyvxXH5O8VmItio+e8U11wU4xRXb3Q6G9PkPV+cad6w76CEAzPL8C43gc3f1QvbU/xNbOElYgc/U/X0VZs3oSKAcp8FkmFL+67D/OT3Lsck4xBXd8xiLFm2yNs+8lectvMCdDEjrbBg0AckAwlTspwJmgYJ4zjXarUvfOdtI/eyTOMDr8zycbUgAemC155nZ8DTy0paLzbjFSfQ/vZhVDqIyLpBSelw7PHDJAI2aJ+2bVRcXH6tt1/GBDExSE0NSeT6lX6xTwCbH9YLY8JFnEDLjK5L/RXob6qhblD7lS0uzPexZr1XZ3G+H2TQCtBi0x54p4qLVLZcUPl1sc12W4dwF9/5653dawrAJ7xXhhGJxFVBl3SvZHg29Cc83SgQ8xtLJqZOKi0dHp0qhKmF1vvt3sUVBFJlQUVALoILMY6axJjo/8ngb7rqSYQ9mnW52DP+QQHEXp5vi/OuD+gyQTFRsG0Y37mbn5OC6jpJpyKkbHvV+ZgMJEqX0q40h1CeV7Vd3Rdb5X2rSIyKUfasyQCB06UDJiJdkBVtl0XNsvNKoZNrX/PPqIXFyNQ55zHxurfgs3mMS1cEb2xCx8+z/VUXsuOM84l1j1NT5BIF1SubjdrzEX2+Qiu+omCPqoSYYeD0NQXgAmO2AzYgfTV7CXKwiBnYbNA8t69e94pTw2uvuJFkfCud9jHEOsQ4xFjEOIxxtDvzDI9uZc9v3YBTgw2xS/2uNkMPeL+9V+w+9ARU7o0iaMCojq8pAJv36vpA2rByRbeMCUH7Oj5dVqhB6oHJV7yG837/IFOv2UWnM08ne55Olu/b2TxbXvkmLv3XB9l6yhloIyNR06V+FfwyZxfoA94vjCJ3AIwqQlw7Dzj1AY1qKvZf7Ktev+oHjI+YGItkpPAJGGyUrua6/iCL1FKHaQWO3v91jn3nPrITxxgenWb7a3dz+s5LqImFeodETbc8TkJZAcY8q+xmg0oaDGkQ0hVygPJzVnMgokIk6q6vjJtVBbDjfo0qyCB4CtAleAmKiZAMC9b0HJMJQB1MOxSCGHBePq8Gh1OTV4NZryrUesBmKxRCAaz3DGnCuHFdgGkA04Gs2SAJUAtSSY60K4wSpABRVd/4v/oF0BcFbOjVJ4NCKAUgXnGJYC3U77mH+v134Z/7OW54jLEzz2Xz7l9laHyUuOhJMH25gYv5eWxlBB+RKPigSBASla7T6/qRCMYHxt0w7cXj3PP47Tz1zIN02nU2jWzlDdvfyq6tb8USUN/BRVP8r5IUaXOJx3RrjzXCoPMUxWM/9btbUFxNCM8+y9M3f5gT996OkhWuRDkCPLP9DM78wA1s3X0RetzjKkLo2rEaHAanRRKjVWfas3PrAxPJEN957Bv85Vev4tmFJyrEVW7jFnaf9g4+dP6NbEu2EHyLJApJYZI59XuZq1mvHD5rTiNSSX+r2o+KsYqeOMEPPviPaf7oAVy6qVLS5l8XOnVUlF0f+zSnnLcXPVEIIfY02/XsAxEjqZzbrAD/na/zx3/5PlSFWjKKovm9iaCqtP1RTt9wLrde/DmmzQSSZaRBcu0rlXwelKhn377BrB4GBz14JQTaLJI6w5H/cgONH30TN7S1Us2F7rFNRxGERz/1UcLRBVJji7q+B650Yj3g/eCdjwzhaBx/ns995UrAkCajhOiJMRA15McaGEm28uTxb3PrQzcxLkNYH7tVoyGv4QXFoLlQ1gqDpprS+v5YnjqL/8HPmD90G85Oo1ln5WwueGwyRn3hB/zs7i8znAg2C12gpeaTPuDaxwLrI2PW8e1Hv8z80g9J3Qgx+hV/z8cMZ6f46k+/zNML32dMhkBjDlpz0NVt7TxgMK8vGZBFUgOtxx7Et+cR49ZppEYQy7HHDuOyCnBf0bSvdIEHTCApBik//PHfItic9qv9FIoTRzNb4LH5RxgxNSD2GKAUgshZsLYTLKKADMR/8bljigvzqMQX1kxXIVtcwHTAROlmbH32HwecX8mAkN94s7mAIi+okhQiJzrzRW2iGNHubZZYVvoaN5AJghkIewoS8lF2bXQKUfvCSluJDI1OkioErziVSpGifVlkKYyk0jofSmC8NtnLytb5TcUwlUyCamH7VSeoxVfo+ibQdXzVG4wG04Cp08/B1SbRVeyxpw0DGtn+qt2kcWDSU0lwSh/Q3XstzCBSi/C6bbtQQjcwrfxbglfPiJvknPGzyUILhyAF5U0BXnTl5viKPqBvfFUMMKQRmNx+Cqe8+XKycGz1qs44Mr/E+IZXc9Yb3o3Wi+yuDyxdsD3wvfdr0ZA1O+w9/VI2jr6Kjm9gZWW/k5gEH+a5dNu7OHPs1bRDC5uroOL8yiiwDgP6xtcDWxIF6pHXv/djTJ66i3b7CGIspqjqTHGcZXVAedt7b2RidBLT9iRB+ju4YSBnrwrHK2kQpNNhS7qJf/vm/whEWr6OFYcVixWLK47r2RHOGD+Xq1/7EVq+iS0mALkTHIgE67XE+mb4fqC0jWDbysjwJHs/9BlO++VLybJF2tlROtk87ewY7ex5Jjbt4LIPfJozd76NuNghjbaXA1RyfFfVfCmcCkNq0dBpLnHxqe/gExf9Bb80dhotf4yWn6flF2j652n5RS7Z/C4+98a/YGMyhY8dHNLz+t1cgFXzgD7jeuefhyiImEoG2CuC8oajBCVxFgs8++g9/Ow7d9Jc+DlpbYztO87l1Tt/hfGRcXy9TYLpZX7dTFAxPvZK2CJvT8uRWKyEw6CYzDNtJ1hqHOPun3yNR449SDOrs722hT3Tb2HP9FuIGuiEFk5MX/YnhdOTrh9V3X7HxtWrwUv/NBeAVGKoKFjVYl+UwTGvBodqlkSKBKqYCMVmRLIsz/crPTwXwIRIGoVxVyMtBqflPms1MT5Si1LJCXLh2CwwrI5JGSUtB6wihOip+8V8JlG4yq7Xr7T0emFQdeuhjWbNMGikPwzactJbzaiKej8udfBBsSoQFSJ5kRNNr4FZhDjjA2NuGM06PPD4V/j+T+6j0ZhnojbF2dvO582nvp0RGSbz9WIWUOkFRIsNgUY2TzvmYa5UksXk5wPAu+BVe8XNenmACyCynPqmqv2CEXlD1Pa1p/NurPba5FH7StqfPvMo//32D/Pkz7+Zt2ALYv71Q7dy5uY38aELbmbn5E7a7UVStZXIUTRB1HTvT6QKthLqKqClAlqKpuuaPuA9t4RgRIyJVRPojaS6wqh0g/sFUG1hl+AjozblyLPf4xOf+0cstY5SSyZzjShF90VoZQtsqG3i1rd9nrPGzsS3m6RRutHBVTRfatqsoPUcvA62m/OGCMQtc5vtWmFw0UXBBlVbRgI/kKr6/hUc3TFVdSmLh7Tch7wY+vRX/z1LrecYSqaIfVVdXtkNJ1Mcbz/HTfdfk3eGAqRBSQfAl968BN/L+RVTFEFd0L1NLQbRuLReU/TJNG9O6LKub6UrXNLSrRTSQi/U2SwwYWs88dRhnnjmXmpukhCzVau6mpvkoaOHeeDIvUzJKDYLeT+RnjmW2i7ZuKLWS7vX7nuaigP0yTUFkAZzZ0qxPK1P49orZ6sxvdKDW8aI4rNDEX740/uBjPVGg/nbHR46+i1Goi0yuAp4euD7j0vA2rP/ilBUVRMSVLlz7URI+SzNqDbkKzqrWWF1jU5V0/2T2srKjUqHttGcP6nFaMc78xXt0s3ny8yux4De/E6rwLUy08uZYpqhrlH47JoC+KMr5T7T4dBoYsR5DS70Z25Vyjs/SP9e8pJ2PXck9bAhmXzBs0EBppOprgPuc3Lar/XSkVIBXwUuCsQYJuy4ZJrNbbtz2/rjcafmKtsBF0WdV61Ogaoz+UGt9ztEJS0coOnA6zftgpyCa77y6XvKeZNvIGiWFzXaT3tTtfeCAYNal0J4aFSL0UAgiL1q3fH4zAG1n5yVe/2Sv3miZpz1ZCvZftU/JIHllV6ZzweDbzU5b/MFnL35Atp+AWeSVau6tl9g19T57Jl6M3Vfx2IGwNPv5SvvdbUetZL8kG1IN7rjfvETW+/aeo/OqF1nhYjKzAHMwX0Srvlo+PzYsNnXWvLeRowFYyK4atzX6tCy/7jcmxAZlxpPz3+Pf3FohuPtowy5yYHMTGj5BabSTXxh12f5B6Nn0AoNHKYb6kpf0AVa9fZlTqHdxkdENU6lm9189vzBqbu3vocZDAeJgwulZKVe1uxsfj1Z8p8aSdw/jxnETuadYq0i3ZF1FXQpjBUGl8Z7Ju0oTzz/CNc9+FEeXvhWZYFUvj938k3c/LobeMP4Tpb8CRJs7vwqcb4LtCqEsvevxR/VUDOpGzEjHA+Lf7Lh7Vt+l/1lk269VWLVhp7m6wRvvsL/Zmrk4yPGvLLdCkgIIVGxtgq62u8rB5OVgWUSFQmBCTOCDx3uOvJ1vnnsb1nozDOdTLF76jzesWkvwyalkS2Riu0LfVW7L21duvZf4tZgRewGt4F6qD/dVH/V5ru3ffrk1wlWzWEmfzjhht9cmNowOfpRF/lXI8YNtZvtaBUSxfQzoV/7SXUND0AMJBjG7SgJgkTFIaCRRraIasyvVzO+AacnA+BVY0SVyWSDaYZmOyp/+LRv3Hj2fTuO6cwBy8GZKCe9UrT6IEhlze1/fX/77MTY64axl5sAvtPyLqpNVPL1BFosb4/5uKtbOFX6CUYVNHTL7PK9RHqJT18zQ/vtvmSAalSJGkbtsLNiacXOlzLJrp6+c9vDADqjVn6xtcJ9vXe5dha7f3++Wvwz78t+fTjKdWPG/nK7nUHwPok4W1SNtltBVirJwWvoQM+uCny59quhLmoIKYmdsGPUQ+ORzIRrpuY23wagF93hmLv4JVwtXnnNzqq5FpD9Ev/nr2otbsiuSJQrR00yXW831CnRIraq7f79ACOqoF+A9jWGKIJM20lphMZ8RG/6lpz45N6501s6q4b9ILwczwusYRZfmmnsGFI3myLvr+FoZfVgVE2iRrrA0RVZYFZ4byXt53SPccKN2yxmRI1/Xpf2/u1z2586Gbq/xA9NqdxxEXbvXG4Wt/9GY88wyfWj1v3DLPPE0PJGsVZFltN+Oej+8672VWMMQyZ1o2aYpdD4m7boVVsOTc+9GLqvmwmepOx075x4ReXAjNpf+cLInXu+kOxphM5vgz69IR1zBiNovjZWVlpjXOnX9X+zohqDgGxMpp3CTxbC0gc2zE29dcuh6TmdUTvLrJG5vf4XAf+SPjd4YOaAnSlCztcuP75xIg5dmaAfHJFardE5EY2CQ0yf9mEZEyTGKKpM5WGtE9H//Gys33DW3KlHFZWDMwfNvoP7wt/ZJ0er9njfry2dMyz2+hEz9G6JStMvqo0aLYhRFaNS0F/VRFUDZsKOiUNoxdZfL4Vw9S/NTT0IcMdFd7i9c3v934tnhxWVQxcdsuUNP/Cu+mVDYj9iY7xwxAwRQ4bGDNGIRajhSHFksYVR7g34mzd/Y+q2EvjFv6Cd/79/eLoURPEomxSPsj36a81LkqCXGY27jcYdJsYhg7Ssyo+tmMNE/eK2b4x/baX//f+vl+n1fwFP56BUI+qQ+QAAAABJRU5ErkJggg==" alt=""><div class="n">Asperro<span>Studio</span></div><b>Jsi offline</b>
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

// ---------- upozornění na telefon (nová poptávka z webu) ----------
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Nová poptávka', {
      body: d.body || 'Otevři dashboard',
      icon: '/admin-app/logo2-192.png',
      badge: '/admin-app/badge-96.png',
      tag: d.tag || 'lead',
      renotify: true,
      vibrate: [180, 80, 180],
      data: { url: d.url || '/admin#poptavky' },
    }),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/admin#poptavky', self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin + '/admin') && 'focus' in c) {
          return c.focus().then((w) => (w && 'navigate' in w ? w.navigate(url) : w));
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
