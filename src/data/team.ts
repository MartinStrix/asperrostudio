// ============================================================
//  TÝM ASPERROSTUDIO
// ------------------------------------------------------------
//  Jediný soubor, který upravuješ, když chceš změnit editory.
//
//  - Fotku nahraj do  public/team/  (např. martin.jpg)
//    a nastav photo: '/team/martin.jpg'.
//    Dokud je photo: null, zobrazí se kolečko s iniciály.
//  - `instagram` = odkaz na profil editora (zkopíruj z prohlížeče).
//  - Videa: stačí běžný YouTube odkaz.
// ============================================================

export type VideoCategory = 'short' | 'long' | 'motion';
// short  = Krátké formáty (Reels, TikTok, Shorts)
// long   = Dlouhé formáty (YouTube, spoty, filmy)
// motion = Motion grafika (animace, efekty)

export interface TeamVideo {
  title: string;           // Název ukázky (zobrazí se pod videem)
  url: string;             // Odkaz na YouTube
  category: VideoCategory; // 'short' | 'long' | 'motion'
}

export interface TeamMember {
  id: string;                          // použije se v adrese, např. /tym/martin-polacek
  name: string;
  role: string;                        // Postavení ve studiu (zobrazí se pod jménem)
  bio: string;                         // Představení editora (2–4 věty)
  photo: string | null;                // '/team/soubor.jpg' nebo null
  accent: 'cyan' | 'pink' | 'purple';  // Barva profilu
  instagram: string;                   // Odkaz na Instagram
  ico: string | null;                  // IČO editora, např. '12345678' (null = zatím nezobrazovat)
  story?: { title: string; text: string }[]; // Delší představení po kapitolách (nepovinné)
  videos: TeamVideo[];
}

export const teamMembers: TeamMember[] = [
  {
    id: 'martin-polacek',
    name: 'Martin Poláček',
    role: 'Founder · Kamera & střih',
    bio: 'Jsem Martin, zakladatel AsperroStudia z Plzně. Řadu let se věnuji střihu videa a grafickému designu a natáčím sám — s kamerou i dronem. Od první konzultace po předání jsem pro klienty jedním kontaktem a za zajímavým projektem vyrazím prakticky kamkoliv. Navazuji i webem a AI automatizacemi, aby video mělo kam přivést zákazníky.',
    photo: '/team/martin.jpg',
    accent: 'cyan',
    instagram: 'https://www.instagram.com/martinpollacek/',
    ico: '24399949',
    story: [
      {
        title: 'Od Movie Makeru k profesionální postprodukci',
        text: 'Moje cesta ke střihu začala u obyčejného programu Movie Maker. Z něj jsem se posunul ke Camtasia Studiu, ale i to mi po čase přestalo stačit. Nakonec jsem se ocitl na rozcestí a rozhodoval se mezi Adobe Premiere a DaVinci Resolve. Jednoduše řečeno – vybral jsem si DaVinci a této volby zdaleka nelituji. Pracuji v něm již několik let a zjišťuji, že možnosti, které nabízí pro střih i vizuální úpravy, jsou takřka neomezené.',
      },
      {
        title: 'Seberozvoj a čistá hlava',
        text: 'Nebojím se investovat – a to jak do spolehlivé techniky, tak především do sebe samotného. Jsem už nějakou dobu členem komunity The 1% a měl jsem možnost účastnit se hned několika jejich akcí. Neustále studuji, hledám nové postupy a snažím se posouvat dál. Kreativní práce vyžaduje soustředění a balanc, a proto se nedílnou součástí mého každodenního života staly také meditace, které mi pomáhají udržet si čistou mysl.',
      },
    ],
    videos: [
      { title: 'Ukázka – krátký formát', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'short' },
      { title: 'Ukázka – dlouhý formát', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'long' },
      { title: 'Ukázka – motion grafika', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'motion' },
      // další video přidáš takhle:
      // { title: 'Název videa', url: 'https://youtu.be/XXXXXXX', category: 'short' },
    ],
  },
  {
    id: 'evca-havrdova',
    name: 'Evča Havrdová',
    role: 'Editorka',
    bio: 'Jsem Evča, editorka v AsperroStudiu v Plzni. Specializuji se na videa, která udrží pozornost — od YouTube přes krátké formáty pro TikTok a Instagram až po delší videa a podcasty.',
    photo: null,
    accent: 'pink',
    story: [
      {
        title: 'Edit a můj styl',
        text: 'Stavím střih tak, aby divák vydržel až do konce: tempo, napětí a silný začátek. Rozumím platformě YouTube, jejím algoritmům a aktuálním trendům a stejně dobře připravím shorty pro TikTok a Instagram, delší videa i podcasty. Pracuji v DaVinci Resolve — od hrubého střihu po 3D prvky ve Fusionu. Zpětnou vazbu beru jako součást práce: video ladíme, dokud nesedí přesně tak, jak má.',
      },
      {
        title: 'Mimo střih',
        text: 'Mám ráda aktivní životní styl a cestování. Nová místa a kultury jsou pro mě největším zdrojem inspirace, kterou si pak beru zpátky do práce.',
      },
    ],
    instagram: 'https://www.instagram.com/asperro.studio', // ← nahraď Evčiným IG
    ico: '29561876',
    videos: [
      { title: 'Ukázka – krátký formát', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'short' },
      { title: 'Ukázka – dlouhý formát', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'long' },
      { title: 'Ukázka – motion grafika', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'motion' },
    ],
  },
  {
    id: 'vaclav-ivanco',
    name: 'Václav Ivančo',
    role: 'Editor',
    bio: 'Jsem Václav, editor v AsperroStudiu. Pocházím ze Středočeského kraje, kousek od Prahy, a věnuji se střihu videí s důrazem na to, jak dnešní práci s obrazem posouvá AI. Nejsem editor jednoho stylu — v každém projektu hledám rovnováhu mezi pečlivostí a rychlostí.',
    photo: null,
    accent: 'purple',
    story: [
      {
        title: 'Jak jsem se do toho dostal',
        text: 'Ke střihu mě přivedl Martin. Ukázal mi, o co v něm jde, a mě to chytlo natolik, že jsem se mu začal věnovat naplno. Pracuji v DaVinci Resolve a dál se v něm zdokonaluji. Jsem součástí komunity The 1%.',
      },
      {
        title: 'AI jako součást řemesla',
        text: 'AI beru jako přirozenou součást dnešní postprodukce, ne jako zkratku. Obor se v této oblasti posouvá extrémně rychle, proto se průběžně vzdělávám, abych s ním držel krok — klientům to přináší rychlejší cestu k výsledku.',
      },
      {
        title: 'Jak pracuji',
        text: 'Baví mě náročnější zadání, kde se potká kreativita, technika a AI. Ke každé zakázce přistupuji tak, aby výsledek obstál vedle práce velkých produkcí — a aby byl hotový v termínu, na kterém jsme se domluvili.',
      },
    ],
    instagram: 'https://www.instagram.com/asperro.studio', // ← nahraď Václavovým IG
    ico: '24401013',
    videos: [
      { title: 'Ukázka – krátký formát', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'short' },
      { title: 'Ukázka – dlouhý formát', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'long' },
      { title: 'Ukázka – motion grafika', url: 'https://www.youtube.com/watch?v=uTmfflJWOvM', category: 'motion' },
    ],
  },
];
