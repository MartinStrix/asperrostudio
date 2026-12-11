export const NAV_LINKS = [
  { label: 'Domů', href: '/' },
  { label: 'Portfolio', href: '/portfolio' },
  { label: 'O nás', href: '/o-nas' },
  { label: 'Ceník', href: '/cenik' },
  { label: 'Kontakt', href: '/kontakt' },
];

export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/asperro.studio?igsh=MTJpb2VxbDF5YTNmNA%3D%3D',
  youtube: 'https://www.youtube.com/@Asperro.Studio',
  tiktok: 'https://www.tiktok.com/@asperro.studio',
};

// ============================================================
//  KONTAKTNÍ A FIREMNÍ ÚDAJE – jedno místo pro celý web
//  Prázdné pole ('') se na webu automaticky nezobrazí.
// ============================================================
export const CONTACT_INFO = {
  // až bude funkční schránka na doméně, přepiš na 'info@asperrostudio.cz'
  email: 'asperro.spoluprace@gmail.com',
  // telefon ve tvaru '+420 777 123 456' – zobrazí se v patičce, Kontaktu i na hlavní stránce
  phone: '',
};

// Povinné údaje podnikatele (§ 435 občanského zákoníku)
export const COMPANY_INFO = {
  owner: 'Martin Poláček',
  ico: '24399949',
  // místo podnikání z živnostenského rejstříku, např. 'Ulice 12, 301 00 Plzeň'
  address: '',
  registry: 'Fyzická osoba podnikající dle živnostenského zákona, zapsaná v živnostenském rejstříku',
  // jsi plátce DPH?  false = NEJSI plátce → „Nejsme plátci DPH, ceny jsou konečné"
  //                  true  = JSI plátce   → „Ceny jsou uvedeny bez DPH"
  //                  null  = DPH se na webu nezmiňuje
  vatPayer: null as boolean | null,
};

export const telHref = (phone: string) => `tel:${phone.replace(/\s+/g, '')}`;
