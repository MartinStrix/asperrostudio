// ============================================================
//  ÚSPORNÝ REŽIM (web bez animací)
//  - na mobilu a tabletu platí VŽDY (rychlejší, plynulý scroll,
//    šetří baterii) – přepínač se tam neukazuje
//  - na počítači si ho návštěvník zapne sám, volba se ukládá
//    do localStorage a přežije obnovení stránky
//  - zapíná třídu "low-perf" na <html>, na kterou reagují styly,
//    a vypíná animace knihovny framer-motion
// ============================================================
import { useEffect, useState } from 'react';
import { MotionGlobalConfig } from 'framer-motion';

const STORAGE_KEY = 'asperro-usporny-rezim';
const EVENT = 'asperro:performance-mode-changed';

/** Telefony a tablety: úzká obrazovka nebo dotykové ovládání bez myši.
 *  Stejná podmínka je i v index.html (nastaví třídu ještě před načtením webu). */
export const MOBILE_QUERY = '(max-width: 1023px), (hover: none) and (pointer: coarse)';

export const isMobileDevice = (): boolean => {
  try {
    return window.matchMedia(MOBILE_QUERY).matches;
  } catch {
    return false;
  }
};

const isStoredLowPerf = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

export const isLowPerf = (): boolean => isMobileDevice() || isStoredLowPerf();

export const applyLowPerfClass = (enabled: boolean): void => {
  document.documentElement.classList.toggle('low-perf', enabled);
  document.documentElement.classList.toggle('is-mobile', isMobileDevice());
  // framer-motion: všechny animace skončí okamžitě (obsah se rovnou ukáže)
  MotionGlobalConfig.skipAnimations = enabled;
};

const notify = () => {
  const enabled = isLowPerf();
  applyLowPerfClass(enabled);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: enabled }));
};

/** Zapne/vypne úsporný režim (na mobilu zůstává vždy zapnutý) */
export const setLowPerf = (enabled: boolean): void => {
  try {
    if (enabled) {
      localStorage.setItem(STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // úložiště nedostupné – režim bude platit jen do obnovení stránky
  }
  notify();
};

// hned při načtení skriptu (ještě před prvním vykreslením)
if (typeof window !== 'undefined') {
  applyLowPerfClass(isLowPerf());
  try {
    // otočení tabletu / změna velikosti okna
    window.matchMedia(MOBILE_QUERY).addEventListener('change', notify);
  } catch {
    // starší prohlížeče – režim se určí při dalším načtení
  }
}

/** React hook – aktuální stav úsporného režimu */
export const useLowPerf = (): boolean => {
  const [enabled, setEnabled] = useState(isLowPerf);

  useEffect(() => {
    applyLowPerfClass(isLowPerf());
    const onChange = (e: Event) =>
      setEnabled((e as CustomEvent<boolean>).detail ?? isLowPerf());
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);

  return enabled;
};

/** React hook – je to mobil/tablet? (přepínač animací se tam neukazuje) */
export const useIsMobileDevice = (): boolean => {
  const [mobile, setMobile] = useState(isMobileDevice);
  useEffect(() => {
    const onChange = () => setMobile(isMobileDevice());
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  return mobile;
};
