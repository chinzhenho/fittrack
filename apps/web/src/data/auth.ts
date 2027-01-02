import { DEMO, demoUser } from './demo';
import type { User } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { logInSettings, supabase } from './supabase';
import { t } from '../lib/i18n';

export type AuthState =
  { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; user: User };

let auth: AuthState = DEMO ? { status: 'signedIn', user: demoUser } : { status: 'loading' };
const listeners = new Set<() => void>();

function set(next: AuthState) {
  auth = next;
  listeners.forEach((l) => l());
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (DEMO) return; // the person's own login waits until they leave the sample account
  set(session?.user ? { status: 'signedIn', user: session.user } : { status: 'signedOut' });
});

export function getAuth(): AuthState {
  return auth;
}

export function onAuthChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAuth(): AuthState {
  return useSyncExternalStore(onAuthChange, getAuth, getAuth);
}

let google: Promise<boolean> | null = null;

/** Whether people can log in with Google; no when it is off or cannot be asked. */
export function googleEnabled(): Promise<boolean> {
  google ??= logInSettings().then(
    (s) => s.external?.google === true,
    () => {
      google = null; // ask again next time
      return false;
    },
  );
  return google;
}

/** The name given at sign-up (or by Google), short enough for a nickname. */
export function givenName(state: AuthState): string {
  if (state.status !== 'signedIn') return '';
  const m: Record<string, unknown> = state.user.user_metadata ?? {};
  const name = [m.nickname, m.full_name, m.name].find((x) => typeof x === 'string' && x.trim());
  return typeof name === 'string' ? name.trim().slice(0, 20) : '';
}

/** What exactly is missing. The server's own text names the length and the kinds of characters. */
function weakPasswordMessage(message: string, reasons: readonly string[]): string {
  if (reasons.includes('pwned') || /leak|breach|known to be weak|easy to guess/i.test(message))
    return t(
      'This password has appeared in a data leak elsewhere, so it is easy to guess. Please choose another one.',
    );
  const kinds = [
    message.includes('abcdefghij') && t('a lowercase letter'),
    message.includes('ABCDEFGHIJ') && t('a capital letter'),
    message.includes('0123456789') && t('a number'),
    /[!@#$%^&*]{3}/.test(message) && t('a symbol such as ! or ?'),
  ].filter((k) => k !== false);
  const needs = kinds.length
    ? t('The password also needs: {list}.', { list: kinds.join(t(', ')) })
    : '';
  const length = /at least (\d+) characters/i.exec(message)?.[1];
  const short = length ? t('The password needs at least {n} characters.', { n: length }) : '';
  return (
    [short, needs].filter(Boolean).join(' ') ||
    t('This password is too easy to guess. Please try a longer one.')
  );
}

/** Supabase error messages in plain words. */
export function authErrorMessage(
  error: {
    message?: string | undefined;
    code?: string | undefined;
    /** Why a password was refused: 'length', 'characters', 'pwned'. */
    reasons?: readonly string[] | undefined;
  } | null,
): string {
  if (!error) return '';
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials'))
    return t('Wrong email or password.');
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed'))
    return t('Please click the confirmation link in your email first, then log in.');
  if (code === 'user_already_exists' || msg.includes('already registered'))
    return t('This email is already registered. Please log in.');
  // Before the weak ones: its text, "New password should be different", looks like them.
  if (code === 'same_password' || msg.includes('should be different'))
    return t('The new password must be different from the old one.');
  if (msg.includes('longer than 72')) return t('A password can have at most 72 characters.');
  if (code === 'weak_password' || msg.includes('password should'))
    return weakPasswordMessage(error.message ?? '', error.reasons ?? []);
  if (code === 'over_request_rate_limit')
    return t('Too many tries. Please wait a few minutes, then try again.');
  if (
    ['reauthentication_needed', 'session_expired', 'session_not_found', 'bad_jwt'].includes(code) ||
    msg.includes('session missing')
  )
    return t('Your login has expired. Please log out, log in again, and then try once more.');
  // Supabase: "For security purposes, you can only request this after 47 seconds."
  const wait = /after (\d+) seconds?/.exec(msg)?.[1];
  if (wait) return t('Please wait {n} seconds, then try again.', { n: wait });
  if (code === 'over_email_send_rate_limit' || msg.includes('rate limit'))
    return t('Too many emails sent. Please try again in an hour.');
  if (code === 'email_address_invalid' || msg.includes('is invalid'))
    return t("This email address can't be used. Please check it, or try another one.");
  if (code === 'email_address_not_authorized' || msg.includes('not authorized'))
    return t("We can't send email to this address yet. Please try again later.");
  if (msg.includes('sending confirmation') || msg.includes('sending magic link'))
    return t("We couldn't send the confirmation email. Please try again later.");
  if (code === 'captcha_failed' || msg.includes('captcha'))
    return t("We couldn't confirm you're human. Please try again.");
  if (code === 'signup_disabled') return t('New sign-ups are closed at the moment.');
  if (msg.includes('failed to fetch') || msg.includes('network'))
    return t("Can't reach the server. Please check your connection.");
  // Unknown: show the code so the problem can be looked up.
  return code
    ? t('Something went wrong ({code}). Please try again later.', { code })
    : t('Something went wrong. Please try again later.');
}
