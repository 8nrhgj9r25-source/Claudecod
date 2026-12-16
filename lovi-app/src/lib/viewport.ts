// Teclado virtual, dirección de navegación y movimiento reducido.
import { useEffect, useState } from 'react';

/** Publica en --kb la altura que ocupa el teclado (iOS no redimensiona el diseño). */
export function installKeyboardInset() {
  const vv = window.visualViewport;
  if (!vv) return () => {};
  const update = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', `${Math.round(kb)}px`);
    document.documentElement.toggleAttribute('data-kb', kb > 80);
  };
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  update();
  return () => {
    vv.removeEventListener('resize', update);
    vv.removeEventListener('scroll', update);
  };
}

export type NavDir = 'push' | 'pop' | 'tab' | 'fade';

export function setNavDir(dir: NavDir) {
  document.documentElement.dataset.nav = dir;
}

/** Al volver atrás con el gesto o el botón del navegador, la transición es la inversa. */
export function installPopDirection() {
  const onPop = () => setNavDir('pop');
  window.addEventListener('popstate', onPop, true);
  return () => window.removeEventListener('popstate', onPop, true);
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return;
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

export function canGoBack() {
  const idx = (window.history.state as { idx?: number } | null)?.idx;
  return typeof idx === 'number' && idx > 0;
}
