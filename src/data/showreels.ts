// ============================================================
//  SHOWREELY na hlavní stránce (sekce „Podívejte se, jak to vypadá“)
//  Do `url` vlož odkaz na YouTube video, např.
//    url: 'https://www.youtube.com/watch?v=XXXXXXXXXXX',
//  Dokud je url prázdné (''), zobrazí se políčko „připravujeme“.
//  Název a popisek můžeš klidně přepsat.
// ============================================================

export interface Showreel {
  title: string;
  subtitle: string;
  url: string;
}

export const SHOWREELS: { main: Showreel; more: Showreel[] } = {
  // velký hlavní showreel
  main: { title: 'Showreel 2026', subtitle: 'Výběr z naší práce', url: '' },

  // tři menší pod ním
  more: [
    { title: 'Firemní & reklamní', subtitle: 'Image videa, spoty, veletrhy', url: '' },
    { title: 'Reels & social', subtitle: 'Krátká vertikální videa', url: '' },
    { title: 'Dron & letecké záběry', subtitle: 'Areály, nemovitosti, akce', url: '' },
  ],
};
