import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Smooth scrolling (Lenis): the wheel glides to rest instead of stepping.
 * It scrolls the page itself, so sticky sections and scroll-driven
 * animations keep working. Off for visitors who ask for reduced motion.
 * Every scroll the site starts goes through scrollToY / scrollToEl, so it
 * moves with the same feel and never fights Lenis.
 */

let lenis: Lenis | null = null;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** height of the fixed nav, so sections land below it */
const navOffset = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;

// a soft ease-out: quick to start, long gentle landing
const glide = (t: number) => 1 - Math.pow(1 - t, 4);

export function startSmoothScroll() {
  if (lenis || reducedMotion()) return () => {};

  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.09, // how much of the remaining distance each frame covers: lower is softer
    wheelMultiplier: 1,
    smoothWheel: true,
    // touch screens already scroll smoothly; leave them native
    syncTouch: false,
  });

  // in-page links (#buy, #about…) glide to their section; #checkout and the like stay routes
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href')!.slice(1);
    const target = id === 'top' ? document.body : id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    if (id === 'top') scrollToY(0);
    else scrollToEl(target);
  };
  document.addEventListener('click', onClick);

  // while the bag or the phone menu is open the page must not move
  const sync = () => (document.body.classList.contains('no-scroll') ? lenis?.stop() : lenis?.start());
  const mo = new MutationObserver(sync);
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  return () => {
    document.removeEventListener('click', onClick);
    mo.disconnect();
    lenis?.destroy();
    lenis = null;
  };
}

/** Scroll the page to a y position. `immediate` jumps without animating. */
export function scrollToY(y: number, opts: { immediate?: boolean; duration?: number } = {}) {
  if (lenis) {
    lenis.scrollTo(y, {
      immediate: opts.immediate,
      force: true,
      duration: opts.duration ?? Math.min(1.6, 0.7 + Math.abs(window.scrollY - y) / 6000),
      easing: glide,
    });
    return;
  }
  window.scrollTo({ top: y, behavior: opts.immediate || reducedMotion() ? 'auto' : 'smooth' });
}

/** Scroll so an element's top sits just under the nav. */
export function scrollToEl(el: Element | string, opts: { immediate?: boolean } = {}) {
  const node = typeof el === 'string' ? document.querySelector(el) : el;
  if (!node) return;
  const y = node.getBoundingClientRect().top + window.scrollY - navOffset();
  scrollToY(Math.max(0, y), opts);
}

/** True while Lenis is driving the page (false with reduced motion). */
export const isSmooth = () => !!lenis;
