import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/** Movement is wanted: the browser can animate and the person has not asked for less motion. */
export function canMove(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    typeof Element.prototype.animate === 'function'
  );
}

export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const depth = (path: string) => path.split('/').filter(Boolean).length;

/**
 * New pages arrive the way they do on iPhone: deeper pages slide in from the right, going back
 * slides in from the left, and switching tabs is a short fade.
 */
export function usePageMotion() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const before = useRef(pathname);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = pathname;
    if (from === pathname || !canMove()) return;
    const step = type === 'POP' ? -1 : Math.sign(depth(pathname) - depth(from));
    document
      .querySelector('main')
      ?.animate(
        [{ opacity: 0, transform: step ? `translateX(${step * 32}px)` : 'none' }, { opacity: 1 }],
        { duration: step ? 340 : 200, easing: EASE },
      );
  }, [pathname, type]);
}

/** Slides content sideways when `key` changes: forward in time from the right, back from the left. */
export function useSlide<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null);
  const before = useRef(key);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = key;
    if (from === key || !canMove()) return;
    ref.current?.animate(
      [{ opacity: 0, transform: `translateX(${key > from ? 28 : -28}px)` }, { opacity: 1 }],
      { duration: 320, easing: EASE },
    );
  }, [key]);
  return ref;
}

/**
 * Lets a pop-up leave as it came. React removes it at once, so a still copy (no events, hidden
 * from screen readers) plays the way out: the backdrop fades and the panel slides down.
 */
export function useExit<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    return () => {
      if (!el || !canMove()) return;
      queueMicrotask(() => {
        if (el.isConnected) return;
        const copy = el.cloneNode(true) as HTMLElement;
        copy.setAttribute('aria-hidden', 'true');
        copy.inert = true;
        copy.style.pointerEvents = 'none';
        copy.style.animation = 'none';
        const panel = copy.querySelector<HTMLElement>('[data-panel]');
        panel?.removeAttribute('role');
        if (panel) panel.style.animation = 'none';
        document.body.append(copy);
        panel?.animate([{ translate: panel.style.translate || '0 0' }, { translate: '0 100%' }], {
          duration: 260,
          easing: 'cubic-bezier(0.4, 0, 1, 1)',
          fill: 'forwards',
        });
        copy.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 260,
          fill: 'forwards',
        });
        // A timer, not the animation's end: a page in the background pauses animations.
        setTimeout(() => copy.remove(), 280);
      });
    };
  }, []);
  return ref;
}

/** Where the coloured part stood when another choice was tapped. */
let left: { choices: string; from: number; width: number; at: number } | null = null;

/**
 * The coloured part behind the chosen option glides from the last choice to the new one, also
 * when tapped again on its way. Where it stood is kept outside the component, because changing
 * the language builds the page anew. Call `leave` just before the choice changes.
 */
export function useGlide(value: string, choices: string) {
  const ref = useRef<HTMLSpanElement>(null);
  const place = () => {
    const track = ref.current?.closest('[role=radiogroup]')?.getBoundingClientRect();
    const box = ref.current?.getBoundingClientRect();
    return track && box && { from: box.left - track.left, width: box.width };
  };
  const leave = () => {
    const p = place();
    left = p ? { ...p, choices, at: performance.now() } : null;
  };
  useLayoutEffect(() => {
    const was = left;
    if (was?.choices !== choices || performance.now() - was.at > 1000 || !canMove()) return;
    ref.current?.getAnimations().forEach((a) => a.cancel());
    const now = place();
    if (!now?.width) return;
    const start = was.from - now.from;
    const end = now.from + now.width - (was.from + was.width);
    ref.current?.animate(
      [
        { left: `${start}px`, right: `${end}px` },
        { left: '0px', right: '0px' },
      ],
      // A short way ends with a small spring; on a long one it would leave the track.
      { duration: 420, easing: Math.abs(start) > 110 ? EASE : 'cubic-bezier(0.3, 1.25, 0.5, 1)' },
    );
  }, [value]);
  return { ref, leave };
}
