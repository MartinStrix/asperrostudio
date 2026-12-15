// ============================================================
//  ODKUD PŘIŠEL NÁVŠTĚVNÍK (pro statistiku poptávek v dashboardu)
// ------------------------------------------------------------
//  Při prvním načtení webu si v paměti stránky (nic se neukládá
//  do prohlížeče ani do cookies) zapamatujeme UTM parametry
//  z odkazu a stránku, ze které člověk přišel. Odešle se to jen
//  spolu s kontaktním formulářem.
//
//  Tip: do bia na Instagramu / TikToku / LinkedInu dej odkaz
//  s UTM, např. https://www.asperrostudio.cz/?utm_source=instagram
// ============================================================

export interface Attribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  click?: string;   // gclid / fbclid / ttclid / li_fat_id – reklamní proklik
  ref?: string;     // doména, ze které přišel (jen cizí weby)
  landing?: string; // první stránka na webu
}

const cut = (v: string | null, n = 80) => (v ? v.trim().slice(0, n) : undefined);

function capture(): Attribution {
  if (typeof window === 'undefined') return {};
  try {
    const q = new URLSearchParams(window.location.search);
    const a: Attribution = {
      utm_source: cut(q.get('utm_source')),
      utm_medium: cut(q.get('utm_medium')),
      utm_campaign: cut(q.get('utm_campaign')),
      click: ['gclid', 'fbclid', 'ttclid', 'li_fat_id', 'msclkid'].find((k) => q.has(k)),
      landing: cut(window.location.pathname, 120),
    };
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (host && host !== window.location.hostname.replace(/^www\./, '')) a.ref = cut(host, 100);
    }
    return a;
  } catch {
    return {};
  }
}

const FIRST = capture();

export const getAttribution = (): Attribution => FIRST;
