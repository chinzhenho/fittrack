import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DEMO, leaveDemo } from '../data/demo';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { isPersistent } from '../data/store';
import { dayFromUrl, localToday } from '../lib/dates';
import { mealForHour } from '../logic/nutrition';
import { loadDraw } from './FaceMaker';
import { Glyph } from './Icons';
import { Logo } from './Logo';
import { SnapButton } from './SnapButton';
import { t, tr } from '../lib/i18n';
import { canMove, EASE } from '../lib/motion';

const NAV = tr([
  { to: '/today', label: 'Today', icon: 'home' },
  { to: '/progress', label: 'Progress', icon: 'bars' },
  { to: '/me', label: 'Me', icon: 'person' },
] as const);

/** A tap answers at once: the icon gives a little, and the open tab goes back to its top. */
function answerTap(link: HTMLElement, open: boolean) {
  const move = canMove();
  if (open) window.scrollTo({ top: 0, behavior: move ? 'smooth' : 'auto' });
  if (move)
    link
      .querySelector('svg')
      ?.animate(
        [
          { transform: 'scale(0.8)' },
          { transform: 'scale(1.12)', offset: 0.55 },
          { transform: 'none' },
        ],
        { duration: 360, easing: EASE },
      );
}

/** Where the pill behind the open page's name stands, in the list's own pixels. */
function useLine(at: number) {
  const list = useRef<HTMLUListElement>(null);
  const [line, setLine] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const place = () => {
      const link = el.children[at] as HTMLElement | undefined;
      setLine(link ? { left: link.offsetLeft, width: link.offsetWidth } : null);
    };
    place();
    // The names change their width with the language's font and the window.
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(place);
    watch.observe(el);
    return () => watch.disconnect();
  }, [at]);
  return { list, line };
}

/** Three places: a bar at the bottom on phones, one across the top on wide screens. */
export function AppShell() {
  const meal = mealForHour(new Date().getHours());
  const { pathname, search } = useLocation();
  const at = NAV.findIndex((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
  const { list, line } = useLine(at);
  // An earlier day open on Today is the day the food goes to.
  const date =
    pathname === '/today'
      ? dayFromUrl(new URLSearchParams(search).get('date'), localToday())
      : undefined;
  // The avatars, once everything else is there.
  useEffect(() => {
    const later = setTimeout(() => void loadDraw().catch(() => {}), 3000);
    return () => clearTimeout(later);
  }, []);
  return (
    <div className="min-h-dvh lg:pt-[var(--bar)] lg:[--bar:68px] print:pt-0">
      <div className="pb-40 lg:pb-16">
        {DEMO && (
          <p className="flex items-center justify-center gap-3 bg-mint px-4 text-sm">
            {t('Sample account: invented data')}
            <button
              type="button"
              onClick={leaveDemo}
              className="min-h-11 px-1 font-semibold text-emerald-strong dark:text-emerald"
            >
              {t('Exit')}
            </button>
          </p>
        )}
        {!isPersistent() && (
          <p className="bg-navy px-5 py-2 text-center text-sm text-white">
            {t(
              "This browser can't save data (maybe private browsing). Your logs will be lost when you close the page.",
            )}
          </p>
        )}
        {/* Me and its pages are lists and forms: one column in the middle, under the menu. */}
        <main
          className={`isolate mx-auto max-w-2xl px-4 pt-2 sm:px-6 lg:px-8 lg:pt-6 ${at === 2 ? 'lg:max-w-[46rem]' : 'lg:max-w-5xl'}`}
        >
          <Outlet />
        </main>
      </div>

      {/* Adding food is one task with its own button at the bottom, so phones hide the bar there. */}
      <nav
        aria-label={t('Main menu')}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-card pb-[env(safe-area-inset-bottom)] lg:top-0 lg:bottom-auto lg:border-t-0 lg:border-b lg:pb-0 dark:border-white/10 print:hidden ${pathname.startsWith('/diary/add') ? 'max-lg:hidden' : ''}`}
      >
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:grid lg:h-[var(--bar)] lg:max-w-5xl lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:px-8">
          <Link
            to="/today"
            className="hidden items-center justify-self-start gap-2.5 text-[1.0625rem] font-semibold lg:flex"
          >
            <Logo className="size-7" />
            {t('EatHealthee')}
          </Link>
          <ul ref={list} className="relative flex lg:gap-1">
            {NAV.map((n) => (
              <li key={n.to} className="min-w-0 flex-1 lg:flex-none">
                <NavLink
                  to={n.to}
                  onClick={(e) => answerTap(e.currentTarget, pathname === n.to)}
                  className={({ isActive }) =>
                    `relative z-1 flex min-h-15 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium transition-colors duration-150 lg:min-h-10 lg:rounded-full lg:px-5 lg:text-[0.9375rem] ${isActive ? 'text-emerald-strong dark:text-emerald' : 'text-slate-500 lg:hover:text-navy dark:text-slate-400 dark:lg:hover:text-white'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Glyph name={n.icon} className="size-5.5 lg:hidden" filled={isActive} />
                      {n.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
            {/* Wide screens: one pale green pill that glides behind the open page's name. */}
            {line && (
              <li
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 hidden rounded-full bg-mint transition-[translate,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block"
                style={{ width: line.width, translate: `${line.left}px` }}
              />
            )}
          </ul>
          <div className="hidden justify-self-end lg:block">
            <SnapButton
              meal={meal}
              {...(date && { date })}
              label={t('Log food')}
              className="press flex h-10 items-center gap-1.5 rounded-[10px] bg-action pr-4 pl-3 text-[0.9375rem] font-semibold text-white hover:brightness-105"
            >
              <Glyph name="plus" strokeWidth={2.2} className="size-4.5" />
              {t('Log food')}
            </SnapButton>
          </div>
        </div>
      </nav>

      {/* Phones: adding food is an action, not a place, so it floats above the three tabs,
          with its edge on the edge of the cards. Not on Me, where it would cover the settings. */}
      {(pathname === '/today' || pathname === '/progress') && (
        <SnapButton
          meal={meal}
          {...(date && { date })}
          label={t('Log food')}
          className="press fixed right-[max(1rem,calc(50vw-19.5rem))] bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-action text-white shadow-[0_3px_12px_rgb(0_0_0/0.18)] lg:hidden print:hidden"
        >
          <Glyph name="plus" strokeWidth={2.2} className="size-6" />
        </SnapButton>
      )}
    </div>
  );
}
