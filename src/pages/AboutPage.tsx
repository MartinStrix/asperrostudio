import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  VideoCameraIcon,
  ScissorsIcon,
  RocketLaunchIcon,
  IdentificationIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import { Container } from '../components/common/Container';
import { AnimatedBackground } from '../components/common/AnimatedBackground';
import { PageBadge } from '../components/common/PageBadge';
import { teamMembers } from '../data/team';
import { SEO } from '../components/common/SEO';

// ------------------------------------------------------------
// Jak pracujeme – „had" s kroky od konzultace po předání.
// Texty klidně uprav, počet kroků nech sudý (kvůli vlnovce).
// ------------------------------------------------------------
const STEPS = [
  {
    icon: ChatBubbleLeftRightIcon,
    name: 'Konzultace zdarma',
    subtitle: 'Nejdřív cíl, pak kamera',
    desc: 'Krátký hovor nebo schůzka. Zjistíme, co má video způsobit — víc poptávek, nábor, prodej — kde poběží a kdo ho uvidí. Od vás potřebujeme jen znát vaši firmu, zbytek navrhneme my.',
    color: 'text-cyan-400',
    dot: 'from-cyan-400 to-cyan-600 shadow-cyan-500/40',
  },
  {
    icon: DocumentTextIcon,
    name: 'Nabídka s cenou a termínem',
    subtitle: 'Víte přesně, co a kdy dostanete',
    desc: 'Do pár dní pošleme písemnou nabídku: co přesně dostanete, za kolik a do kdy. Žádné „někde mezi“ ani příplatky navíc, které by se objevily až na faktuře.',
    color: 'text-cyan-300',
    dot: 'from-cyan-300 to-cyan-500 shadow-cyan-400/40',
  },
  {
    icon: ClipboardDocumentListIcon,
    name: 'Příprava',
    subtitle: 'Natáčecí den nikdo neimprovizuje',
    desc: 'Připravíme scénář a harmonogram natáčení a pošleme vám je ke schválení. Víte, kdo a kdy bude na place a co od vás budeme potřebovat.',
    color: 'text-purple-400',
    dot: 'from-purple-400 to-purple-600 shadow-purple-500/40',
  },
  {
    icon: VideoCameraIcon,
    name: 'Natáčení',
    subtitle: 'Kamera i dron s sebou',
    desc: 'Přijedeme za vámi s vlastní technikou — pozemní záběry i letecké z dronu. Natáčení vedeme tak, aby co nejméně zdrželo váš provoz.',
    color: 'text-purple-300',
    dot: 'from-purple-300 to-purple-500 shadow-purple-400/40',
  },
  {
    icon: ScissorsIcon,
    name: 'Střih a postprodukce',
    subtitle: 'Náhled ke schválení',
    desc: 'Střih, barvy, zvuk, titulky a grafika. Pošleme vám náhled, vy napíšete připomínky a my je zapracujeme — jedno kolo úprav je vždy v ceně.',
    color: 'text-pink-400',
    dot: 'from-pink-400 to-pink-600 shadow-pink-500/40',
  },
  {
    icon: RocketLaunchIcon,
    name: 'Předání',
    subtitle: 'Ve všech formátech, které potřebujete',
    desc: 'Hotová videa odevzdáme v domluveném termínu — širokou verzi na web i vertikální na Reels, TikTok a Shorts. Připravené k okamžitému zveřejnění.',
    color: 'text-pink-300',
    dot: 'from-pink-300 to-pink-500 shadow-pink-400/40',
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6 },
};

export const AboutPage = () => {
  return (
    <>
      <SEO
        title="O nás"
        description="AsperroStudio – tříčlenný tým videotvůrců z Plzně. Kompletní videoprodukce od konzultace a natáčení po střih a předání v domluveném termínu."
      />
      <div className="min-h-screen bg-dark text-white pt-28 pb-20">
        <AnimatedBackground />

        <Container className="relative z-10">
          {/* ===== Náš tým ===== */}
          <motion.div className="text-center max-w-2xl mx-auto mb-12" {...fadeUp}>
            <PageBadge icon={<IdentificationIcon className="w-4 h-4" />} label="O nás" />
            <h1 className="text-4xl md:text-5xl font-bold font-display mb-3">
              Náš{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
                tým
              </span>
            </h1>
            <p className="text-gray-400">
              Za každým videem stojí konkrétní člověk. Klikněte na profil.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-6 max-w-3xl mx-auto mb-20">
            {teamMembers.map((member, index) => {
              const initials = member.name
                .split(' ')
                .map((part) => part[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              const accentText =
                member.accent === 'cyan'
                  ? 'text-cyan-400'
                  : member.accent === 'pink'
                    ? 'text-pink-400'
                    : 'text-purple-400';
              const avatarGradient =
                member.accent === 'cyan'
                  ? 'from-cyan-400 to-cyan-600 shadow-cyan-500/25'
                  : member.accent === 'pink'
                    ? 'from-pink-400 to-pink-600 shadow-pink-500/25'
                    : 'from-purple-400 to-purple-600 shadow-purple-500/25';
              return (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.5, delay: Math.min(index * 0.1, 0.2) }}
                >
                  <Link to={`/tym/${member.id}`} className="group block text-center">
                    <span className="relative inline-block">
                      {/* Dekorativní prstenec s animací po najetí */}
                      <span
                        aria-hidden="true"
                        className="absolute -inset-2 rounded-full border-2 border-dashed border-white/20 group-hover:border-cyan-400/70 group-hover:-inset-3 group-hover:rotate-180 transition-all duration-700 ease-out"
                      />
                      {member.photo ? (
                        <img
                          src={member.photo}
                          alt={`Fotka – ${member.name}`}
                          loading="lazy"
                          className="relative w-36 h-36 md:w-40 md:h-40 mx-auto rounded-full object-cover border-2 border-white/15 shadow-xl transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className={`relative w-36 h-36 md:w-40 md:h-40 mx-auto rounded-full flex items-center justify-center text-3xl font-bold font-display text-white bg-gradient-to-br ${avatarGradient} border-2 border-white/15 shadow-xl transition-transform duration-300 group-hover:scale-105`}
                        >
                          {initials}
                        </div>
                      )}
                    </span>
                    <h3 className="text-lg md:text-xl font-bold font-display mt-5">
                      {member.name}
                    </h3>
                    <p className={`${accentText} text-sm font-medium`}>{member.role}</p>
                    <span className="inline-flex items-center gap-1.5 mt-2 text-sm text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      Zobrazit profil →
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          {/* ===== Kdo jsme? ===== */}
          <motion.div className="text-center max-w-3xl mx-auto mb-10" {...fadeUp}>
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
              Kdo jsme?
            </h2>
            <p className="text-xl md:text-2xl font-display font-semibold bg-gradient-to-r from-cyan-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
              Kreativci, kteří nedělají průměrný obsah.
            </p>
          </motion.div>

          <motion.div
            className="max-w-3xl mx-auto space-y-5 text-gray-200 text-base md:text-lg leading-relaxed mb-20"
            {...fadeUp}
          >
            <p>
              Nejsme jen továrna na rychlý střih. AsperroStudio je sehraný
              tříčlenný tým, který věří, že v dnešní záplavě obsahu přežije jen
              to video, které dokáže diváka okamžitě zastavit.
            </p>
            <p>
              Propojujeme precizní natáčení s pokročilou postprodukcí. Od
              dynamických vertikálních formátů pro sociální sítě až po vizuálně
              promakaná promo videa s perfektním sound designem a VFX efekty.
              Nezáleží na tom, jestli zrovna letíme s dronem, chytáme stabilní
              záběry s kamerou, nebo sedíme u motion grafiky – náš cíl je
              vždy stejný: odvyprávět příběh vaší značky tak, aby rezonoval a
              prodával.
            </p>
            <p>
              Mluvíme lidsky a bez frází. Zakládáme si na moderním vizuálu,
              osobním přístupu, spolehlivosti a energii, kterou dáváme do
              každého záběru.
            </p>
            <p className="font-semibold text-white">
              Jsme AsperroStudio. Tvoříme obsah, který má drive.
            </p>
          </motion.div>

          {/* ===== Kompletní videoprodukce ===== */}
          <motion.div
            className="max-w-3xl mx-auto rounded-3xl bg-white/5 border border-white/10 p-7 md:p-10 mb-20"
            {...fadeUp}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 shrink-0 flex items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 text-white shadow-lg shadow-cyan-500/25">
                <VideoCameraIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-bold font-display">
                  Kompletní videoprodukce
                </h2>
                <p className="text-cyan-400 font-medium">
                  Nejen stříháme, my váš příběh i natočíme
                </p>
              </div>
            </div>
            <p className="text-gray-200 text-base md:text-lg leading-relaxed">
              Nečekáme jen u počítačů na to, až nám někdo pošle natočený
              materiál. AsperroStudio zajišťuje kompletní produkci přímo na
              place. Od prvotní kreativy přes samotnou akci až po finální
              export. Náš sehraný tříčlenný tým je připraven vyrazit za vámi a
              zachytit váš brand v tom nejlepším možném světle – ať už jde o
              rychlé formáty na sítě, nebo atmosférické promo.
            </p>
          </motion.div>

          {/* ===== Jak pracujeme ===== */}
          <motion.div className="text-center max-w-2xl mx-auto mb-14" {...fadeUp}>
            <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">
              Jak{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
                pracujeme
              </span>
            </h2>
            <p className="text-gray-400">
              Šest kroků od prvního hovoru k hotovému videu. U každého víte, co se děje a co bude dál.
            </p>
          </motion.div>

          {/* Zakroucený had – vlnovka s kartami střídavě po stranách */}
          <div className="relative max-w-4xl mx-auto">
            {/* Vlnitá čára v pozadí (jen na větších obrazovkách) */}
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full hidden md:block"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="waveGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
              <path
                d="M 50 0
                   C 85 8, 85 25.3, 50 33.3
                   C 15 41.3, 15 58.6, 50 66.6
                   C 85 74.6, 85 92, 50 100"
                fill="none"
                stroke="url(#waveGradient)"
                strokeWidth="0.5"
                strokeDasharray="2 1.5"
                opacity="0.5"
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
              />
            </svg>

            {/* Svislá čára pro mobil */}
            <div
              aria-hidden="true"
              className="absolute left-6 top-0 bottom-0 w-px bg-brand-b opacity-60 md:hidden"
            />

            <ol className="relative space-y-10 md:space-y-0">
              {STEPS.map((page, index) => {
                const Icon = page.icon;
                const isLeft = index % 2 === 0;
                return (
                  <motion.li
                    key={page.name}
                    className={`relative md:w-[46%] md:py-6 ${
                      isLeft ? 'md:mr-auto' : 'md:ml-auto'
                    }`}
                    initial={{ opacity: 0, y: 30, rotate: isLeft ? -2 : 2 }}
                    whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.55 }}
                  >
                    {/* Bod na čáře – jen mobil */}
                    <div
                      aria-hidden="true"
                      className={`absolute left-6 top-8 -translate-x-1/2 w-4 h-4 rounded-full bg-gradient-to-br ${page.dot} shadow-lg ring-4 ring-dark md:hidden`}
                    />

                    <div
                      className={`ml-14 md:ml-0 relative rounded-3xl bg-dark-50/80 backdrop-blur border border-white/10 hover:border-white/25 transition-colors p-6 md:p-7 pt-10 md:pt-12 text-center`}
                    >
                      {/* Ikona v bublině přesahující kartu */}
                      <div
                        className={`absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-2xl rotate-45 bg-gradient-to-br ${page.dot} shadow-lg flex items-center justify-center`}
                      >
                        <Icon className="w-6 h-6 -rotate-45 text-white" />
                      </div>

                      <span className="text-xs uppercase tracking-[0.25em] text-gray-500">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-xl md:text-2xl font-bold font-display mt-1">
                        {page.name}
                      </h3>
                      <p className={`${page.color} text-sm font-medium mt-1 mb-3`}>
                        {page.subtitle}
                      </p>
                      <p className="text-gray-200 text-base leading-relaxed text-left">
                        {page.desc}
                      </p>
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          </div>

          {/* ===== Slib termínu ===== */}
          <motion.div
            className="max-w-3xl mx-auto rounded-3xl bg-white/5 border border-white/10 p-7 md:p-10 mt-20"
            {...fadeUp}
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 shrink-0 flex items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-pink-600 text-white shadow-lg shadow-pink-500/25">
                <CalendarDaysIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-bold font-display">
                  Termín, na který se dá spolehnout
                </h2>
                <p className="text-pink-400 font-medium">Co slíbíme v nabídce, to platí</p>
              </div>
            </div>
            <p className="text-gray-200 text-base md:text-lg leading-relaxed">
              Datum odevzdání domluvíme hned na začátku a napíšeme ho do nabídky.
              Kdyby se cokoliv měnilo — počasí na natáčení s dronem, posun na vaší
              straně — ozveme se vám sami a dřív, než byste se museli ptát.
            </p>
          </motion.div>

          {/* ===== CTA ===== */}
          <motion.div className="text-center mt-20" {...fadeUp}>
            <p className="text-gray-300 mb-5">
              Chcete video, které má drive? Zarezervujte si konzultaci —
              je zdarma a nezávazná.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/kontakt"
                className="w-full sm:w-72 inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold text-lg text-white bg-brand hover:shadow-xl hover:shadow-pink-500/30 hover:brightness-110 active:scale-[0.98] transition-all"
              >
                Chci konzultaci zdarma
                <ArrowRightIcon className="w-5 h-5" />
              </Link>
              <Link
                to={'/portfolio'}
                className="w-full sm:w-72 inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold text-lg border-2 border-white/20 text-white hover:border-cyan-400 hover:text-cyan-400 active:scale-[0.98] transition-all"
              >
                Prohlédnout portfolio
              </Link>
            </div>
          </motion.div>
        </Container>
      </div>
    </>
  );
};
