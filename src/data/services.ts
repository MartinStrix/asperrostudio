import {
  VideoCameraIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';

// ============================================================
//  NAŠE SLUŽBY – jediné místo, kde se definují
// ------------------------------------------------------------
//  Používá je Portfolio i kontaktní formulář („S čím vám pomůžeme?“).
//  Hlavní stránka má stejné 4 služby (Home.tsx, sekce #sluzby)
//  a dashboard je zná pod stejnými zkratkami (id).
//  Když službu přidáš nebo přejmenuješ, uprav i tahle dvě místa
//  a SVC_MAP v api/contact.ts.
// ============================================================

export interface Service {
  id: 'firemni' | 'reels' | 'web' | 'dron'; // stejné zkratky jako v dashboardu
  icon: typeof VideoCameraIcon;
  title: string;
  description: string;
  accent: 'cyan' | 'purple' | 'pink';
}

export const services: Service[] = [
  {
    id: 'firemni',
    icon: VideoCameraIcon,
    title: 'Firemní & reklamní video',
    description: 'Video na web, do kampaně nebo na veletrh. Postavené tak, aby vedlo k poptávce — ne jen k pochvale od kolegů.',
    accent: 'cyan',
  },
  {
    id: 'reels',
    icon: DevicePhoneMobileIcon,
    title: 'Reels & social videa',
    description: 'Krátká vertikální videa v sérii. Titulky, rytmus a hook v prvních vteřinách — obsah, který můžete pravidelně publikovat.',
    accent: 'purple',
  },
  {
    id: 'web',
    icon: ComputerDesktopIcon,
    title: 'Web design & AI řešení',
    description: 'Web, na který vaše video přivede zákazníky, a chytré automatizace, které vám ušetří rutinu.',
    accent: 'pink',
  },
  {
    id: 'dron',
    icon: PaperAirplaneIcon,
    title: 'Dron & letecké záběry',
    description: 'Nemovitosti, areály, akce i krajina. Samostatně, nebo jako doplněk k pozemnímu natáčení.',
    accent: 'cyan',
  },
];

// Ve formuláři je navíc možnost „Jiné“ (není samostatná služba na webu)
export const OTHER_SERVICE = { id: 'jine', title: 'Jiné' } as const;
