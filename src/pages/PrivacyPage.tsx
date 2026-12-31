import { motion } from 'framer-motion';
import { LockClosedIcon } from '@heroicons/react/24/outline';
import { Container } from '../components/common/Container';
import { AnimatedBackground } from '../components/common/AnimatedBackground';
import { PageBadge } from '../components/common/PageBadge';
import { SEO } from '../components/common/SEO';
import { CONTACT_INFO, COMPANY_INFO } from '../utils/constants';

// ============================================================
//  ZÁSADY ZPRACOVÁNÍ OSOBNÍCH ÚDAJŮ (GDPR)
//  Informace pro lidi, kteří nám napíšou přes kontaktní formulář.
//  Texty klidně uprav; datum poslední aktualizace dole změň,
//  kdykoliv zásady upravíš.
// ============================================================

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mb-10">
    <h2 className="text-xl md:text-2xl font-bold font-display mb-3">{title}</h2>
    <div className="text-gray-300 leading-relaxed space-y-3">{children}</div>
  </div>
);

const Mail = () => (
  <a href={`mailto:${CONTACT_INFO.email}`} className="text-cyan-400 hover:text-cyan-300 underline transition-colors">
    {CONTACT_INFO.email}
  </a>
);

export const PrivacyPage = () => {
  return (
    <>
      <SEO
        title="Ochrana osobních údajů"
        description="Jak AsperroStudio zpracovává osobní údaje z kontaktního formuláře – kdo je správcem, proč údaje zpracováváme, jak dlouho a jaká máte práva."
      />
      <div className="min-h-screen bg-dark text-white pt-28 pb-20">
        <AnimatedBackground />

        <Container className="relative z-10">
          <motion.div
            className="max-w-3xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <PageBadge icon={<LockClosedIcon className="w-4 h-4" />} label="Ochrana osobních údajů" />
            <h1 className="text-4xl md:text-5xl font-bold font-display mb-10">
              Zásady zpracování{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
                osobních údajů
              </span>
            </h1>

            <Section title="Kdo je správcem">
              <p>
                Správcem osobních údajů je {COMPANY_INFO.owner}, IČO {COMPANY_INFO.ico}
                {COMPANY_INFO.address ? `, ${COMPANY_INFO.address}` : ''}, provozovatel
                AsperroStudia a webu www.asperrostudio.cz. S čímkoliv ohledně vašich
                údajů nám napište na <Mail />.
              </p>
            </Section>

            <Section title="Jaké údaje zpracováváme">
              <p>
                Jen ty, které nám sami pošlete přes kontaktní formulář: <b>jméno,
                e-mail, telefon a profil na sociální síti</b> (nepovinné), <b>služby, o které máte zájem</b>, <b>rozpočet</b>{' '}
                a <b>text zprávy</b>. S formulářem se odešle i informace, odkud jste na web
                přišli (např. z Instagramu nebo z Googlu), abychom věděli, které kanály fungují.
                Do vašeho prohlížeče kvůli tomu nic neukládáme.
                Pokud spolu začneme spolupracovat, doplní se fakturační údaje
                (firma, adresa, IČO, DIČ).
              </p>
            </Section>

            <Section title="Proč a na jakém základě">
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <b>Vyřízení vaší poptávky</b> – abychom vám mohli odpovědět,
                  připravit nabídku a domluvit konzultaci. Právním základem je
                  jednání o smlouvě na vaši žádost (čl. 6 odst. 1 písm. b) GDPR).
                </li>
                <li>
                  <b>Plnění smlouvy</b> – pokud spolu natočíme video nebo jiný projekt.
                </li>
                <li>
                  <b>Zákonné povinnosti</b> – vystavení a uchování faktur a daňových dokladů
                  (čl. 6 odst. 1 písm. c) GDPR).
                </li>
              </ul>
              <p>Údaje nepoužíváme k reklamě a nikomu je neprodáváme.</p>
              <p>
                Pokud po odeslání poptávky vyplníte i nepovinný brief (formulář Google Forms), zpracujeme
                údaje z něj stejně a ze stejného důvodu – k přípravě nabídky a projektu.
              </p>
            </Section>

            <Section title="Jak dlouho údaje uchováváme">
              <ul className="list-disc pl-5 space-y-2">
                <li>Poptávka, ze které spolupráce nevznikne: nejdéle <b>12 měsíců</b>, pak ji smažeme.</li>
                <li>Pokud spolupráce vznikne: po dobu spolupráce a poté jen to, co musíme uchovat podle zákona (faktury a daňové doklady až 10 let).</li>
              </ul>
            </Section>

            <Section title="Kdo k údajům má přístup">
              <p>
                Náš tříčlenný tým a služby, které nám pomáhají web a komunikaci provozovat:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li><b>Vercel</b> – hosting webu,</li>
                <li><b>Resend</b> – doručení zprávy z formuláře do naší e-mailové schránky,</li>
                <li><b>Google (Gmail)</b> – naše e-mailová schránka,</li>
                <li><b>Google Disk</b> – archiv dokladů (faktury, nabídky) a předávání hotových videí,</li>
                <li><b>Google Forms</b> – nepovinný dotazník (brief) k projektu, pokud ho po odeslání poptávky vyplníte,</li>
                <li><b>Upstash</b> – zabezpečená databáze našeho interního systému.</li>
              </ul>
              <p>
                Některé z těchto služeb sídlí v USA. Přenos údajů probíhá na základě
                záruk podle GDPR (standardní smluvní doložky Evropské komise, případně
                rámec ochrany údajů EU–USA).
              </p>
            </Section>

            <Section title="Vaše práva">
              <p>
                Máte právo na přístup ke svým údajům, jejich opravu nebo výmaz, omezení
                zpracování, přenositelnost a právo vznést námitku. Stačí napsat na <Mail />{' '}
                – odpovíme nejpozději do 30 dnů. Máte také právo podat stížnost u Úřadu
                pro ochranu osobních údajů (www.uoou.gov.cz).
              </p>
            </Section>

            <p className="text-sm text-gray-500">Poslední aktualizace: 31. prosince 2026</p>
          </motion.div>
        </Container>
      </div>
    </>
  );
};
