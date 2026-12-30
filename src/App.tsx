import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Suspense, lazy, useEffect, useRef } from 'react';
import { PageHeader } from './components/layout/PageHeader';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SkipLink } from './components/common/SkipLink';
import { ScrollToTop } from './components/common/ScrollToTop';
import { CookieBanner } from './components/common/CookieBanner';
import { Footer } from './components/layout/Footer';
import { PerformanceToggle } from './components/common/PerformanceToggle';
import { ScrollProgress } from './components/common/ScrollProgress';
import { MotionConfig } from 'framer-motion';
import { useLowPerf } from './utils/performanceMode';

// Lazy load all page components for code splitting
const Home = lazy(() => import('./pages/Home').then(m => ({ default: m.Home })));
const KontaktPage = lazy(() => import('./pages/KontaktPage').then(m => ({ default: m.KontaktPage })));
const EditorPortfolioPage = lazy(() => import('./pages/EditorPortfolioPage').then(m => ({ default: m.EditorPortfolioPage })));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage').then(m => ({ default: m.PortfolioPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const TeamMemberPage = lazy(() => import('./pages/TeamMemberPage').then(m => ({ default: m.TeamMemberPage })));
const CookiesPage = lazy(() => import('./pages/CookiesPage').then(m => ({ default: m.CookiesPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then(m => ({ default: m.PrivacyPage })));
const OdkazyPage = lazy(() => import('./pages/OdkazyPage').then(m => ({ default: m.OdkazyPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen bg-dark flex items-center justify-center">
    <div className="text-center">
      <div className="w-16 h-16 rounded-full border-4 border-cyan-400/20 border-t-cyan-400 animate-spin mx-auto mb-4" />
      <p className="text-gray-400">Načítání…</p>
    </div>
  </div>
);

// Check for reduced motion preference
const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pageVariants = prefersReducedMotion
  ? {
      initial: {},
      animate: {},
      exit: {},
    }
  : {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.25, ease: 'easeOut' } },
      exit: { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } },
    };

const PageWrapper = ({ children }: { children: React.ReactNode }) => {
  const lowPerf = useLowPerf();
  // bez animací (mobil, tablet, úsporný režim): stránka se ukáže hned, bez prolínání
  if (lowPerf) return <>{children}</>;
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.div>
  );
};

const AnimatedRoutes = () => {
  const location = useLocation();
  const lowPerf = useLowPerf();
  // stránka do bia (jako Linktree) je samostatná – bez menu, patičky a lišt
  const bare = /^\/(odkazy|links)\/?$/.test(location.pathname);
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);

  // Focus management on route change for accessibility
  useEffect(() => {
    if (previousPath.current !== location.pathname) {
      // Focus main content after route transition
      const timer = setTimeout(() => {
        mainRef.current?.focus({ preventScroll: true });
      }, 100);

      previousPath.current = location.pathname;
      return () => clearTimeout(timer);
    }
  }, [location.pathname]);

  return (
    <>
      <SkipLink />
      {!bare && <PageHeader />}
      <main
        ref={mainRef}
        id="main-content"
        tabIndex={-1}
        className="outline-none"
      >
        <Suspense fallback={<PageLoader />}>
          <AnimatePresence mode={lowPerf ? 'sync' : 'wait'} initial={!lowPerf}>
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
              <Route path="/video" element={<Navigate to="/portfolio" replace />} />
              <Route path="/asperrolabs" element={<Navigate to="/" replace />} />
              <Route path="/portfolio" element={<PageWrapper><PortfolioPage /></PageWrapper>} />
              <Route path="/portfolio/:memberId" element={<PageWrapper><EditorPortfolioPage /></PageWrapper>} />
              <Route path="/o-nas" element={<PageWrapper><AboutPage /></PageWrapper>} />
              <Route path="/tym" element={<Navigate to="/o-nas" replace />} />
              <Route path="/tym/:memberId" element={<PageWrapper><TeamMemberPage /></PageWrapper>} />
              <Route path="/cenik" element={<Navigate to="/kontakt" replace />} />
              <Route path="/kontakt" element={<PageWrapper><KontaktPage /></PageWrapper>} />
              <Route path="/cookies" element={<PageWrapper><CookiesPage /></PageWrapper>} />
              <Route path="/ochrana-osobnich-udaju" element={<PageWrapper><PrivacyPage /></PageWrapper>} />
              <Route path="/gdpr" element={<Navigate to="/ochrana-osobnich-udaju" replace />} />
              <Route path="/odkazy" element={<PageWrapper><OdkazyPage /></PageWrapper>} />
              <Route path="/links" element={<Navigate to="/odkazy" replace />} />
              <Route path="*" element={<PageWrapper><NotFoundPage /></PageWrapper>} />
            </Routes>
          </AnimatePresence>
        </Suspense>
        {!bare && (
          <>
            <Footer />
            <SiteProgress />
            <CookieBanner />
            <PerformanceToggle />
          </>
        )}
      </main>
    </>
  );
};

// Čára průběhu scrollu – hlavní stránka má svoji vlastní
const SiteProgress = () => {
  const { pathname } = useLocation();
  if (pathname === '/') return null;
  return <ScrollProgress />;
};

function App() {
  const lowPerf = useLowPerf();
  return (
    <ErrorBoundary>
      <Router>
      <MotionConfig reducedMotion={lowPerf ? 'always' : 'user'}>
      <ScrollToTop />
        <AnimatedRoutes />
        </MotionConfig>
    </Router>
    </ErrorBoundary>
  );
}

export default App;
