import { useSyncExternalStore } from 'react';
import { localToday } from './dates';

function subscribe(check: () => void) {
  const timer = setInterval(check, 30_000);
  document.addEventListener('visibilitychange', check);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', check);
  };
}

/** Today's date, which moves on by itself when the app stays open past midnight. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, () => localToday());
}
