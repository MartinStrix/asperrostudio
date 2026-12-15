import { Link } from 'react-router-dom';
import { Container } from '../common/Container';
import { openCookieSettings } from '../../utils/cookieConsent';
import { useLowPerf, setLowPerf, useIsMobileDevice } from '../../utils/performanceMode';
import { NAV_LINKS, SOCIAL_LINKS, CONTACT_INFO, COMPANY_INFO, telHref } from '../../utils/constants';

export const Footer = () => {
  const currentYear = new Date().getFullYear();
  const lowPerf = useLowPerf();
  const isMobile = useIsMobileDevice();

  return (
    <footer className="relative z-10 bg-dark-50 border-t border-white/10">
      <Container>
        <div className="py-5 md:py-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-6 md:gap-8">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <Link to="/" className="inline-flex items-center mb-3" aria-label="AsperroStudio – domů">
                <img
                  src="/brand/asperro-lockup.png"
                  alt="AsperroStudio"
                  width={706}
                  height={120}
                  loading="lazy"
                  className="h-9 w-auto select-none"
                  draggable={false}
                />
              </Link>
              <p className="text-gray-400 text-sm">
                Videoprodukce z Plzně pro firmy, podnikatele i ty, kdo
                s podnikáním teprve začínají. Natočíme, sestříháme a dodáme
                videa, která prodávají.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-semibold text-white mb-2 text-sm">Rychlé odkazy</h4>
              <ul className="grid grid-cols-3 gap-x-4 gap-y-1.5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-gray-400 hover:text-cyan-400 transition-colors text-sm"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact & Social */}
            <div>
              <h4 className="font-semibold text-white mb-2 text-sm">Kontakt</h4>
              <ul className="space-y-2 text-sm text-gray-400 mb-6">
                <li>
                  <a href={`mailto:${CONTACT_INFO.email}`} className="hover:text-cyan-400 transition-colors break-all">
                    {CONTACT_INFO.email}
                  </a>
                </li>
                {CONTACT_INFO.phone && (
                  <li>
                    <a href={telHref(CONTACT_INFO.phone)} className="hover:text-cyan-400 transition-colors">
                      {CONTACT_INFO.phone}
                    </a>
                  </li>
                )}
              </ul>

              {/* Social Icons */}
              <div className="flex gap-4">
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative w-10 h-10 rounded-xl bg-white/5 overflow-hidden flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                  aria-label="Instagram"
                >
                  <span aria-hidden="true" className="absolute inset-0 bg-brand-br opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <svg className="relative w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>
                <a
                  href={SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative w-10 h-10 rounded-xl bg-white/5 overflow-hidden flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                  aria-label="YouTube"
                >
                  <span aria-hidden="true" className="absolute inset-0 bg-brand-br opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <svg className="relative w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>
                <a
                  href={SOCIAL_LINKS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative w-10 h-10 rounded-xl bg-white/5 overflow-hidden flex items-center justify-center text-gray-400 hover:text-white transition-colors"
                  aria-label="TikTok"
                >
                  <span aria-hidden="true" className="absolute inset-0 bg-brand-br opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <svg className="relative w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <p className="mt-5 text-center text-xs text-gray-400 leading-relaxed">
            Provozovatel: {COMPANY_INFO.owner} · IČO {COMPANY_INFO.ico}
            {COMPANY_INFO.address && <> · {COMPANY_INFO.address}</>}
            <br />
            {COMPANY_INFO.registry}
          </p>
          <div className="mt-3 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-sm text-gray-500 text-center">
            <p>&copy; {currentYear} AsperroStudio. Všechna práva vyhrazena.</p>
            <span className="hidden sm:inline text-gray-700">•</span>
            <Link to="/ochrana-osobnich-udaju" className="hover:text-white transition-colors">
              Ochrana osobních údajů
            </Link>
            <span className="hidden sm:inline text-gray-700">•</span>
            <Link to="/cookies" className="hover:text-white transition-colors">
              Zásady cookies
            </Link>
            <span className="hidden sm:inline text-gray-700">•</span>
            <button
              type="button"
              onClick={openCookieSettings}
              className="hover:text-white transition-colors"
            >
              Nastavení cookies
            </button>
            {!isMobile && (<>
            <span className="hidden sm:inline text-gray-700">•</span>
            <button
              type="button"
              onClick={() => setLowPerf(!lowPerf)}
              className="hover:text-white transition-colors"
            >
              {lowPerf ? 'Zapnout animace' : 'Verze bez animací'}
            </button>
            </>)}
          </div>
        </div>
      </Container>
    </footer>
  );
};
