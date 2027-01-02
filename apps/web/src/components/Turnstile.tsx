import { useCallback, useEffect, useRef, useState } from 'react';
import { getLang, t } from '../lib/i18n';

/**
 * Cloudflare Turnstile: a free "are you human?" check on sign-up, log-in and password
 * reset, so scripts can't create accounts or send emails in bulk. Supabase checks the
 * token (Authentication -> Attack Protection). Most people see only a short tick.
 * The site key is public by design; the secret key lives only in Supabase.
 */
const SITE_KEY = '0x4AAAAAAF_LL0Y9AFelVqtQ';
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing'));
    script.onerror = () => {
      loading = null; // allow another try
      script.remove();
      reject(new Error('turnstile failed to load'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

function TurnstileBox({
  onToken,
  onFail,
}: {
  onToken: (token: string | null) => void;
  onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<'wait' | 'ok' | 'failed' | 'address'>('wait');

  useEffect(() => {
    let cancelled = false;
    let id: string | null = null;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !box.current) return;
        id = api.render(box.current, {
          sitekey: SITE_KEY,
          language: getLang() === 'zh' ? 'zh-cn' : 'en',
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
          size: 'flexible',
          appearance: 'interaction-only',
          callback: (token: string) => {
            onToken(token);
            setState('ok');
          },
          'expired-callback': () => {
            onToken(null);
            setState('wait');
          },
          'error-callback': (code?: string) => {
            onToken(null);
            onFail();
            // 110200: this web address is not on the check's list. Trying again cannot help.
            setState(String(code) === '110200' ? 'address' : 'failed');
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState('failed');
        onFail();
      });
    return () => {
      cancelled = true;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [attempt, onToken, onFail]);

  if (state === 'address') {
    return (
      <p role="alert" className="text-center text-sm text-[#c4001a] dark:text-[#ff7b74]">
        {t("The human check isn't set up for this web address yet, so you can't continue here.")}
      </p>
    );
  }
  if (state === 'failed') {
    return (
      <p role="alert" className="text-center text-sm text-[#c4001a] dark:text-[#ff7b74]">
        {t("We couldn't check that you're human. Check your connection, then")}{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            onToken(null);
            setState('wait');
            setAttempt((a) => a + 1);
          }}
        >
          {t('try again')}
        </button>
      </p>
    );
  }
  // Most people never see anything here; the box fills itself when it needs a tap.
  return <div ref={box} />;
}

/**
 * The human check for a form. `token` is null until the check passes; each token works
 * once, so call `reset()` after every failed submit to get a fresh check. It
 * says nothing unless it needs a tap or fails; `wait()` then gives the token as soon as
 * it is there, or null when the check failed.
 */
export function useHumanCheck() {
  const [token, setToken] = useState<string | null>(null);
  const failed = useRef(false);
  const waiting = useRef<((token: string | null) => void)[]>([]);
  const answer = (value: string | null) => {
    waiting.current.forEach((give) => give(value));
    waiting.current = [];
  };
  const onToken = useCallback((next: string | null) => {
    failed.current = false;
    setToken(next);
    if (next) answer(next);
  }, []);
  const onFail = useCallback(() => {
    failed.current = true;
    answer(null);
  }, []);
  const [round, setRound] = useState(0);
  return {
    token,
    widget: <TurnstileBox key={round} onToken={onToken} onFail={onFail} />,
    wait: () =>
      token || failed.current
        ? Promise.resolve(token)
        : new Promise<string | null>((give) => waiting.current.push(give)),
    reset: () => {
      failed.current = false;
      setToken(null);
      setRound((r) => r + 1);
    },
  };
}
