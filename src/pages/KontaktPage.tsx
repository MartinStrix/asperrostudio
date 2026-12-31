import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { EnvelopeIcon, PhoneIcon, CheckCircleIcon, ExclamationCircleIcon, EllipsisHorizontalCircleIcon, MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { Container } from '../components/common/Container';
import { AnimatedBackground } from '../components/common/AnimatedBackground';
import { PageBadge } from '../components/common/PageBadge';
import { Button } from '../components/common/Button';
import { CONTACT_INFO, SOCIAL_LINKS, telHref } from '../utils/constants';
import { SelectBox } from '../components/common/SelectBox';
import { useContactForm, OWN_BUDGET } from '../hooks/useContactForm';
import { services, OTHER_SERVICE } from '../data/services';
import { SEO } from '../components/common/SEO';

// Odkaz na klientský brief (Google Forms) – při změně dotazníku stačí
// vyměnit tuto adresu. Musí jít o veřejný odkaz na VYPLNĚNÍ (viewform).
const BRIEF_URL =
  'https://docs.google.com/forms/d/1AylluyBt8YmB8UlxnC2shfoI_b53uukYSyaKdaBNWnw/viewform';

// Rozpočet v kontaktním formuláři (rozbalovací výběr)
const BUDGETS = [
  'do 10 000 Kč',
  '10–30 tis. Kč',
  '30–60 tis. Kč',
  '60–100 tis. Kč',
  '100 tis. Kč a více',
  'Zatím nevím',
];
const BUDGET_OPTIONS = [...BUDGETS.map((b) => ({ value: b, label: b })), { value: OWN_BUDGET, label: 'Napsat vlastní…' }];

// S čím pomůžeme – stejné služby jako na webu + „Jiné“ s vlastním textem
const SERVICE_OPTIONS = [
  ...services.map((s) => ({ value: s.id as string, label: s.title, icon: s.icon })),
  { value: OTHER_SERVICE.id as string, label: 'Jiné – napíšu vlastní', icon: EllipsisHorizontalCircleIcon },
];

const NETWORKS = ['Instagram', 'TikTok', 'Facebook', 'YouTube', 'LinkedIn', 'Jiná síť'].map((n) => ({ value: n, label: n }));

const INPUT =
  'contact-input w-full px-4 py-3 rounded-xl border text-white placeholder-gray-500 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors';

export const KontaktPage = () => {
  const [briefHidden, setBriefHidden] = useState(false);
  const { formData, formState, handleChange, handleSubmit, setMessage, patch, prefillContact } = useContactForm();

  // sociální sítě: víc řádků, nový dostane první ještě nepoužitou síť
  const setSocial = (i: number, data: { net?: string; value?: string }) =>
    patch({ socials: formData.socials.map((row, k) => (k === i ? { ...row, ...data } : row)) });
  const addSocial = () => {
    const free = NETWORKS.find((n) => !formData.socials.some((row) => row.net === n.value)) || NETWORKS[NETWORKS.length - 1];
    patch({ socials: [...formData.socials, { net: free.value, value: '' }] });
  };

  // poděkování je nahoře nad formulářem – po odeslání k němu stránku posuneme
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (formState.isSuccess) {
      setBriefHidden(false);
      top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }, [formState.isSuccess]);

  // Předvyplnění zprávy z cenové kalkulačky (/cenik)
  const location = useLocation();
  useEffect(() => {
    const st = location.state as { prefill?: string; name?: string; email?: string; phone?: string } | null;
    const prefill = st?.prefill;
    if (typeof prefill === 'string' && prefill.trim()) {
      setMessage(prefill);
    }
    // jméno, e-mail a telefon z ceníku – ať je návštěvník nemusí psát dvakrát
    if (st && (st.name || st.email || st.phone)) {
      prefillContact({ name: st.name, email: st.email, phone: st.phone });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Compute aria-describedby based on form state
  const getAriaDescribedBy = () => {
    if (formState.isError) return 'form-error';
    if (formState.isSuccess) return 'form-success';
    return undefined;
  };

  return (
    <>
      <SEO
        title="Kontakt – Spojte se s námi"
        description="Máte projekt na mysli? Kontaktujte AsperroStudio a domluvte si nezávaznou konzultaci zdarma. Odpovíme do 48 hodin."
      />
      <div className="min-h-screen bg-dark text-white">
        <AnimatedBackground />

      {/* Main Content */}
      <main className="relative z-10 py-16 md:py-24">
        <Container>
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <PageBadge icon={<EnvelopeIcon className="w-4 h-4" />} label="Kontakt" />
            <h1 className="text-4xl md:text-5xl font-bold font-display mb-4">
              Pojďme <span className="bg-brand bg-clip-text text-transparent">spolupracovat</span>
            </h1>
            <p className="text-gray-400 text-lg max-w-xl mx-auto">
              Máte projekt na mysli? Rádi si o něm promluvíme.
            </p>

          </motion.div>

          <motion.div
            className="grid lg:grid-cols-2 gap-12 max-w-5xl mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            {/* Contact Form */}
            <div ref={top} className="p-6 md:p-8 rounded-2xl bg-white/5 border border-white/10 scroll-mt-24">
              {/* Success Message */}
              {formState.isSuccess && (
                <motion.div
                  id="form-success"
                  role="alert"
                  aria-live="polite"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3"
                >
                  <CheckCircleIcon className="w-6 h-6 text-green-400 flex-shrink-0" aria-hidden="true" />
                  <p className="text-green-400">
                    Děkujeme za vaši zprávu! Ozveme se vám do 48 hodin.
                  </p>
                </motion.div>
              )}

              {/* Klientský brief – nabídka po úspěšném odeslání */}
              {formState.isSuccess && !briefHidden && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="mb-6 p-5 rounded-xl bg-white/5 border border-cyan-400/30"
                >
                  <p className="font-semibold font-display mb-1">
                    Chcete přípravu urychlit? 🚀
                  </p>
                  <p className="text-gray-400 text-sm mb-4">
                    Vyplňte krátký klientský brief s podrobnostmi k vašemu
                    videu — až se ozveme, budeme mít rovnou připravenou
                    nabídku na míru.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={BRIEF_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-xl text-sm font-semibold text-white bg-brand hover:brightness-110 hover:shadow-lg hover:shadow-pink-500/25 active:scale-[0.98] transition-all"
                    >
                      Vyplnit klientský brief
                    </a>
                    <button
                      type="button"
                      onClick={() => setBriefHidden(true)}
                      className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-xl text-sm font-semibold border-2 border-white/20 text-white hover:border-white/50 active:scale-[0.98] transition-all"
                    >
                      Počkám na kontakt
                    </button>
                  </div>
                </motion.div>
              )}

              <form
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-describedby={getAriaDescribedBy()}
                noValidate
              >
                {/* Honeypot field - hidden from users, catches bots */}
                <div
                  aria-hidden="true"
                  style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}
                >
                  <label htmlFor="_honeypot">Nevyplňujte toto pole</label>
                  <input
                    type="text"
                    id="_honeypot"
                    name="_honeypot"
                    value={formData._honeypot || ''}
                    onChange={handleChange}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
                    Jméno *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    aria-required="true"
                    aria-invalid={formState.isError && !formData.name.trim()}
                    className="contact-input w-full px-4 py-3 rounded-xl border text-white placeholder-gray-500 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors"
                    placeholder="Vaše jméno"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                    E-mail *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    aria-required="true"
                    aria-invalid={formState.isError && !formData.email.trim()}
                    className="contact-input w-full px-4 py-3 rounded-xl border text-white placeholder-gray-500 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors"
                    placeholder="vas@email.cz"
                  />
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-300 mb-2">
                    Telefon
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="contact-input w-full px-4 py-3 rounded-xl border text-white placeholder-gray-500 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors"
                    placeholder="+420 XXX XXX XXX"
                  />
                </div>

                <div>
                  <span id="social-label" className="block text-sm font-medium text-gray-300 mb-2">
                    Sociální sítě <span className="text-gray-400 font-normal">(nepovinné)</span>
                  </span>
                  <div className="space-y-4 sm:space-y-2">
                    {formData.socials.map((row, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-[160px_minmax(0,1fr)] gap-2">
                          <SelectBox
                            id={`social-net-${i}`}
                            labelId="social-label"
                            options={NETWORKS}
                            value={[row.net]}
                            onChange={([net]) => setSocial(i, { net })}
                          />
                          <input
                            type="text"
                            id={`social-${i}`}
                            aria-label={`Váš profil – ${row.net}`}
                            value={row.value}
                            onChange={(e) => setSocial(i, { value: e.target.value })}
                            maxLength={150}
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            className={INPUT}
                            placeholder="@vasprofil nebo odkaz"
                          />
                        </div>
                        {formData.socials.length > 1 && (
                          <button
                            type="button"
                            onClick={() => patch({ socials: formData.socials.filter((_, k) => k !== i) })}
                            aria-label={`Odebrat síť ${row.net}`}
                            title="Odebrat"
                            className="contact-input flex-none w-[50px] h-[50px] rounded-xl border flex items-center justify-center text-gray-400 hover:text-red-400 hover:border-red-400/60 transition-colors"
                          >
                            <MinusIcon className="w-5 h-5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {formData.socials.length < NETWORKS.length && (
                    <button
                      type="button"
                      onClick={addSocial}
                      className="mt-1 -ml-2 inline-flex items-center gap-2 px-2 py-2.5 rounded-lg text-sm font-medium text-cyan-400 hover:text-white transition-colors"
                    >
                      <PlusIcon className="w-5 h-5" aria-hidden="true" />
                      Přidat další síť
                    </button>
                  )}
                </div>

                <div>
                  <span id="services-label" className="block text-sm font-medium text-gray-300 mb-2">
                    S čím vám můžeme pomoct? * <span className="text-gray-400 font-normal">(můžete vybrat víc)</span>
                  </span>
                  <SelectBox
                    id="services"
                    labelId="services-label"
                    multiple
                    options={SERVICE_OPTIONS}
                    value={formData.services}
                    onChange={(v) => patch({ services: v })}
                    placeholder="Vyberte službu"
                    invalid={formState.isError && !formData.services.length}
                  />
                  {formData.services.includes(OTHER_SERVICE.id) && (
                    <input
                      type="text"
                      name="serviceOther"
                      aria-label="S čím vám můžeme pomoct – vlastní odpověď"
                      value={formData.serviceOther}
                      onChange={handleChange}
                      maxLength={200}
                      className={`${INPUT} mt-2`}
                      placeholder="Napište vlastními slovy, co potřebujete"
                    />
                  )}
                </div>

                <div>
                  <span id="budget-label" className="block text-sm font-medium text-gray-300 mb-2">
                    Váš rozpočet *
                  </span>
                  <SelectBox
                    id="budget"
                    labelId="budget-label"
                    options={BUDGET_OPTIONS}
                    value={formData.budget ? [formData.budget] : []}
                    onChange={([v]) => patch({ budget: v })}
                    placeholder="Vyberte rozpočet"
                    invalid={formState.isError && !formData.budget}
                  />
                  {formData.budget === OWN_BUDGET && (
                    <input
                      type="text"
                      name="budgetOther"
                      aria-label="Vlastní rozpočet"
                      value={formData.budgetOther}
                      onChange={handleChange}
                      maxLength={60}
                      className={`${INPUT} mt-2`}
                      placeholder="např. 45 000 Kč nebo 8 000 Kč měsíčně"
                    />
                  )}
                  <p className="mt-2 text-xs text-gray-400">Pomůže nám navrhnout řešení, které dává smysl. Nic se tím nezavazujete.</p>
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-2">
                    Zpráva *
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    aria-required="true"
                    aria-invalid={formState.isError && !formData.message.trim()}
                    rows={5}
                    className="contact-input w-full px-4 py-3 rounded-xl border text-white placeholder-gray-500 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors resize-none"
                    placeholder="Popište svůj projekt…"
                  />
                </div>

                <label className="flex items-start gap-3 cursor-pointer text-sm text-gray-300 leading-relaxed">
                  <input
                    type="checkbox"
                    name="consent"
                    checked={formData.consent}
                    onChange={(e) => patch({ consent: e.target.checked })}
                    required
                    aria-required="true"
                    aria-invalid={formState.isError && !formData.consent}
                    className="mt-0.5 w-5 h-5 flex-none cursor-pointer accent-cyan-400"
                  />
                  <span>
                    Potvrzuji, že jsem se seznámil(a) se{' '}
                    <Link to="/ochrana-osobnich-udaju" target="_blank" className="text-cyan-400 underline hover:text-white transition-colors">
                      zásadami zpracování osobních údajů
                    </Link>
                    , a beru na vědomí, že údaje použijete k vyřízení mé poptávky. *
                  </span>
                </label>

                {/* Error Message */}
                {formState.isError && (
                  <motion.div
                    id="form-error"
                    role="alert"
                    aria-live="assertive"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-3"
                  >
                    <ExclamationCircleIcon className="w-6 h-6 text-red-400 flex-shrink-0" aria-hidden="true" />
                    <p className="text-red-400">{formState.errorMessage}</p>
                  </motion.div>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  isLoading={formState.isLoading}
                >
                  Odeslat zprávu
                </Button>
                <p className="text-sm text-gray-400 text-center">Na všechny zprávy odpovídáme do 48 hodin.</p>
              </form>
            </div>

            {/* Contact Info */}
            <div className="space-y-8">
              {/* Email */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-brand-br flex items-center justify-center flex-shrink-0">
                  <EnvelopeIcon className="w-6 h-6 text-white" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-semibold text-white mb-1">E-mail</h4>
                  <a
                    href={`mailto:${CONTACT_INFO.email}`}
                    className="text-gray-400 hover:text-cyan-400 transition-colors"
                  >
                    {CONTACT_INFO.email}
                  </a>
                </div>
              </div>

              {/* Telefon (zobrazí se, až bude vyplněný v constants.ts) */}
              {CONTACT_INFO.phone && (
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-brand-br flex items-center justify-center flex-shrink-0">
                    <PhoneIcon className="w-6 h-6 text-white" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white mb-1">Telefon</h4>
                    <a
                      href={telHref(CONTACT_INFO.phone)}
                      className="text-gray-400 hover:text-cyan-400 transition-colors"
                    >
                      {CONTACT_INFO.phone}
                    </a>
                    <p className="text-gray-500 text-xs mt-0.5">Konzultaci klidně rovnou po telefonu.</p>
                  </div>
                </div>
              )}

              {/* Social Links */}
              <div>
                <h4 className="font-semibold text-white mb-4">Sledujte nás</h4>
                <div className="flex gap-4">
                  <a
                    href={SOCIAL_LINKS.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative w-12 h-12 rounded-xl bg-white/5 overflow-hidden flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                    aria-label="Instagram"
                  >
                    <span aria-hidden="true" className="absolute inset-0 bg-brand-br opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <svg className="relative w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </a>
                  <a
                    href={SOCIAL_LINKS.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative w-12 h-12 rounded-xl bg-white/5 overflow-hidden flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                    aria-label="YouTube"
                  >
                    <span aria-hidden="true" className="absolute inset-0 bg-brand-br opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <svg className="relative w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </a>
                  <a
                    href={SOCIAL_LINKS.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative w-12 h-12 rounded-xl bg-white/5 overflow-hidden flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                    aria-label="TikTok"
                  >
                    <span aria-hidden="true" className="absolute inset-0 bg-brand-br opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <svg className="relative w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                    </svg>
                  </a>
                </div>
              </div>

              {/* Response time */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <h4 className="font-semibold text-white mb-2">Rychlá odpověď</h4>
                <p className="text-gray-400 text-sm">
                  Na všechny zprávy odpovídáme do 48 hodin.
                </p>
              </div>

              {/* Konzultace zdarma */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <span className="inline-block px-3.5 py-1.5 rounded-full text-sm font-semibold text-white bg-brand mb-3">
                  Konzultace zdarma
                </span>
                <p className="text-gray-400 text-sm">
                  Vyplněním formuláře si nezávazně rezervujete konzultaci —
                  analýza, možnosti i vlastní návrhy. Neplatíte nic.
                </p>
              </div>
            </div>
          </motion.div>
        </Container>
      </main>

      </div>
    </>
  );
};
