import { useCallback, useLayoutEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** The router numbers the pages it has opened in this tab: 0 is the first one. */
const position = () => (window.history.state as { idx?: number } | null)?.idx ?? 0;

/** What was open at each position, to tell whether a page is right behind the present one. */
const visited: string[] = [];

export function useRememberPages() {
  const { pathname, search, key } = useLocation();
  useLayoutEffect(() => {
    visited[position()] = pathname + search;
  }, [pathname, search, key]);
}

/** Where the link that led here was, for a page that has no page behind it. */
export interface FromState {
  from?: string;
}

/**
 * Back to the page that was open before, at the place where it was left. Without one (the page
 * was opened directly) it goes to the page whose link leads here, or to `fallback`.
 */
export function useGoBack(fallback: string) {
  const navigate = useNavigate();
  const from = (useLocation().state as FromState | null)?.from;
  return useCallback(() => {
    if (position() > 0) return void navigate(-1);
    // Opened in a tab of its own from one of our pages: closing it shows that page again.
    if (window.history.length === 1 && document.referrer.startsWith(window.location.origin))
      window.close();
    void navigate(from ?? fallback, { replace: true });
  }, [navigate, from, fallback]);
}

/**
 * On to `path` when this page is finished with. It never stays behind the next one, so going
 * back does not open it again.
 */
export function useFinish() {
  const navigate = useNavigate();
  return useCallback(
    (path: string) =>
      position() > 0 && visited[position() - 1] === path
        ? void navigate(-1)
        : void navigate(path, { replace: true }),
    [navigate],
  );
}
