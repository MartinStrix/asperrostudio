// ============================================================
//  REFERENCE KLIENTŮ
//  Dokud je pole prázdné, sekce se na hlavní stránce nezobrazí.
//  Používej jen SKUTEČNÉ reference se souhlasem klienta.
// ============================================================
export interface Testimonial {
  quote: string;    // citace klienta (1–3 věty)
  name: string;     // jméno, např. 'Jana Nováková'
  company: string;  // firma / role, např. '· Kavárna U Mostu'
  result?: string;  // volitelný měřitelný výsledek, např. '+40 % poptávek'
}

export const TESTIMONIALS: Testimonial[] = [
  // { quote: 'Video nám přivedlo nové zákazníky už první týden.', name: 'Jana Nováková', company: '· Kavárna U Mostu', result: '+40 % poptávek' },
];
