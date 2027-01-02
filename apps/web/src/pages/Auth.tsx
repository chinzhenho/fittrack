import { DEMO, enterDemo, isDemoLogin } from '../data/demo';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import {
  BackButton,
  Button,
  Check,
  FormRow,
  FormRows,
  EmailInput,
  NameInput,
  Notice,
  PageTitle,
  PasswordInput,
} from '../components/ui';
import { AgreeText } from '../components/AgreeText';
import { Glyph } from '../components/Icons';
import { Logo } from '../components/Logo';
import { authErrorMessage, googleEnabled, useAuth } from '../data/auth';
import { supabase } from '../data/supabase';
import { useHumanCheck } from '../components/Turnstile';
import { rememberChoice, setLang, t, useLang, type Lang } from '../lib/i18n';
import { useFinish, useGoBack } from '../lib/nav';
import { useToast } from '../components/Toast';

/** Arrow back, logo, title, form: one quiet column, in the middle on wide screens. */
function AuthLayout({
  title,
  subtitle,
  back = true,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="paper mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="flex min-h-11 items-center">{back && <BackButton fallback="/" />}</div>
      <header className="pt-2 pb-8 text-center">
        <Logo className="mx-auto size-22" />
        <h1 className="mt-5 text-[1.75rem] leading-tight font-bold">{title}</h1>
        {subtitle && (
          <p className="mx-auto mt-1.5 max-w-[34ch] text-balance text-slate-600 dark:text-slate-300">
            {subtitle}
          </p>
        )}
      </header>
      <div className="space-y-5">{children}</div>
      {footer && <p className="mt-5 text-center">{footer}</p>}
      <div className="mt-auto pt-6">
        <LanguageChoice />
      </div>
    </main>
  );
}

const footerLinkClass =
  'press inline-flex min-h-11 items-center font-semibold text-emerald-strong dark:text-emerald';

// Waiting for the form keeps the button green, only paler.
const submitClass =
  'min-h-13 w-full text-[1.0625rem] disabled:!bg-action disabled:!text-white disabled:opacity-45';

const quietLinkClass =
  'press inline-flex min-h-11 items-center font-medium text-emerald-strong dark:text-emerald';

function FormError({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="animate-pop text-center text-sm text-[#c4001a] dark:text-[#ff7b74]">
      {children}
    </p>
  );
}

const linkClass = 'text-emerald-strong underline underline-offset-2 dark:text-emerald';

const LANGUAGES = [
  { value: 'en', label: 'English', tag: 'en' },
  { value: 'zh', label: '中文', tag: 'zh-Hans' },
] as const;

// Changing the language builds the page anew. What was typed is handed over to the new one, in
// memory only and only for that moment.
const typed = new Map<string, unknown>();
let handedOver: ReadonlyMap<string, unknown> | null = null;

function useTyped<T>(name: string, initial: T) {
  const [value, setValue] = useState<T>(() =>
    handedOver?.has(name) ? (handedOver.get(name) as T) : initial,
  );
  useEffect(() => {
    typed.set(name, value);
    return () => void typed.delete(name);
  }, [name, value]);
  return [value, setValue] as const;
}

function switchLang(lang: Lang) {
  handedOver = new Map(typed);
  setLang(lang);
  rememberChoice(lang); // stays after logging in, also when the account had the other one
  setTimeout(() => (handedOver = null));
}

/** The languages at the foot of a page, each in its own name. The browser's language is the start. */
function LanguageChoice() {
  const lang = useLang();
  return (
    <div
      role="group"
      aria-label={t('Language')}
      className="flex items-center justify-center text-sm text-slate-500 dark:text-slate-400"
    >
      <Glyph name="globe" className="mr-1 size-4.5" />
      {LANGUAGES.map((l, i) => (
        <button
          key={l.value}
          type="button"
          lang={l.tag}
          aria-pressed={lang === l.value}
          onClick={() => switchLang(l.value)}
          className={`relative min-h-11 px-3 press hover:text-navy aria-pressed:font-semibold aria-pressed:text-navy dark:hover:text-white dark:aria-pressed:text-white ${i ? 'before:absolute before:inset-y-4 before:left-0 before:w-px before:bg-slate-300 dark:before:bg-slate-600' : ''}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

/** The first screen: the name, one line, a look at the app, and the ways in. */
export function Welcome() {
  return (
    <main className="paper mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] text-center">
      <div className="flex flex-1 flex-col items-center justify-evenly gap-5 py-3">
        <div className="animate-enter">
          <Logo className="mx-auto size-24" />
          <h1 className="mt-3 text-[2.25rem] leading-tight font-bold tracking-tight text-emerald-strong dark:text-white">
            {t('EatHealthee')}
          </h1>
          <p className="text-[1.0625rem] text-emerald-strong dark:text-emerald">
            {t('Snap · Track · Be Healthier')}
          </p>
          <p className="mt-4">{t('Eat better, live healthier.')}</p>
        </div>
        <AppPreview />
      </div>
      <div className="animate-enter [animation-delay:160ms]">
        <Link
          to="/signup"
          className="press flex min-h-13 items-center justify-center rounded-xl bg-action text-[1.0625rem] font-semibold text-white hover:brightness-105"
        >
          {t('Get started')}
        </Link>
        <Link
          to="/login"
          className="press mt-3 flex min-h-13 items-center justify-center rounded-xl text-[1.0625rem] font-semibold text-emerald-strong ring-[1.5px] ring-emerald-strong ring-inset hover:bg-mint dark:text-emerald dark:ring-emerald"
        >
          {t('I already have an account')}
        </Link>
        <Link
          to="/onboarding"
          className="press mt-2 inline-flex min-h-11 items-center text-sm text-slate-600 dark:text-slate-300"
        >
          {t('Try it without an account')}
        </Link>
        <LanguageChoice />
      </div>
    </main>
  );
}

/** A bowl seen from above: greens, chicken, half an egg and tomatoes. */
function Bowl() {
  const leaf = 'M0 0C-9-6-11-19 0-29 11-19 9-6 0 0z';
  return (
    <svg viewBox="0 0 120 120" className="size-24">
      <circle cx="60" cy="60" r="56" fill="#fff" />
      <circle cx="60" cy="60" r="47" fill="#dfe6df" />
      <circle cx="60" cy="60" r="45" fill="#f4ecd8" />
      <g>
        {[-78, -52, -26, 0, 26].map((turn, i) => (
          <path
            key={turn}
            d={leaf}
            fill={i % 2 ? '#7dbb6a' : '#4f9a58'}
            transform={`translate(56 56) rotate(${turn}) scale(1.35)`}
          />
        ))}
      </g>
      <g fill="#d9975a" stroke="#b97439" strokeWidth="1.5">
        {[0, 1, 2, 3].map((n) => (
          <rect
            key={n}
            x="-6"
            y="-15"
            width="12"
            height="30"
            rx="6"
            transform={`translate(${38 + n * 11} ${80 + n * 2}) rotate(14)`}
          />
        ))}
      </g>
      <ellipse cx="85" cy="54" rx="14" ry="17" fill="#fff" transform="rotate(18 85 54)" />
      <circle cx="85" cy="56" r="8" fill="#f5b638" />
      <circle cx="30" cy="62" r="7" fill="#dc5a45" />
      <circle cx="42" cy="58" r="6" fill="#e8705a" />
    </svg>
  );
}

/** A phone with a meal just photographed, and the calories found in it. */
function AppPreview() {
  const leaf = 'M0 100C0 40 40 0 100 0c0 60-40 100-100 100z';
  const corner = 'absolute size-5 border-emerald-strong dark:border-emerald';
  return (
    <div
      aria-hidden="true"
      className="relative h-60 w-full max-w-80 animate-enter [animation-delay:80ms] [@media(max-height:740px)]:[zoom:0.68] [@media(max-height:660px)]:hidden"
    >
      <svg viewBox="0 0 100 100" className="absolute top-2 left-0 size-36 -scale-x-100 fill-mint">
        <path d={leaf} />
      </svg>
      <svg viewBox="0 0 100 100" className="absolute right-0 bottom-0 size-40 fill-mint">
        <path d={leaf} />
      </svg>
      <div className="absolute inset-y-1 left-1/2 w-38 -translate-x-[60%] rotate-6 rounded-[1.75rem] border-[5px] border-emerald-strong bg-card p-2.5 shadow-xl dark:border-emerald-600">
        <span className="mx-auto block h-1.5 w-10 rounded-full bg-emerald-strong/25 dark:bg-white/25" />
        <div className="relative mt-3 flex h-28 items-center justify-center rounded-2xl bg-mint">
          <span className={`${corner} top-2 left-2 rounded-tl-lg border-t-2 border-l-2`} />
          <span className={`${corner} top-2 right-2 rounded-tr-lg border-t-2 border-r-2`} />
          <span className={`${corner} bottom-2 left-2 rounded-bl-lg border-b-2 border-l-2`} />
          <span className={`${corner} right-2 bottom-2 rounded-br-lg border-r-2 border-b-2`} />
          <Bowl />
        </div>
        <div className="mt-3.5 space-y-2.5">
          <span className="block h-2 w-4/5 rounded-full bg-protein" />
          <span className="block h-2 w-3/5 rounded-full bg-carbs" />
          <span className="block h-2 w-2/5 rounded-full bg-fat" />
        </div>
      </div>
      <div className="absolute top-32 left-1/2 flex translate-x-[12%] items-center gap-2 rounded-xl bg-card px-3.5 py-2.5 text-[1.0625rem] font-bold text-emerald-strong shadow-lg dark:bg-[#2c2c2e] dark:text-white">
        <Glyph name="flame" className="size-5" />
        670 kcal
      </div>
    </div>
  );
}

function useEmailPassword() {
  const [email, setEmail] = useTyped('email', '');
  const [password, setPassword] = useTyped('password', '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return { email, setEmail, password, setPassword, busy, setBusy, error, setError };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Login() {
  const f = useEmailPassword();
  const human = useHumanCheck();
  const sample = isDemoLogin(f.email, f.password);
  const navigate = useNavigate();
  const auth = useAuth();
  if (auth.status === 'signedIn') return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sample) return enterDemo();
    f.setError('');
    f.setBusy(true);
    const captchaToken = await human.wait();
    if (!captchaToken) return f.setBusy(false); // the check says itself what went wrong
    const { error } = await supabase.auth.signInWithPassword({
      email: f.email.trim(),
      password: f.password,
      options: { captchaToken },
    });
    f.setBusy(false);
    if (error) {
      f.setError(authErrorMessage(error));
      human.reset(); // each check works once
    } else navigate('/', { replace: true });
  };

  return (
    <AuthLayout
      title={t('Welcome back')}
      subtitle={t('Log in to continue')}
      footer={
        <>
          {t("Don't have an account?")}{' '}
          <Link to="/signup" replace className={footerLinkClass}>
            {t('Sign up')}
          </Link>
        </>
      }
    >
      <form noValidate className="space-y-4" onSubmit={submit}>
        <div>
          <FormRows>
            <FormRow outlined label={t('Email')} icon="mail">
              {(p) => <EmailInput {...p} value={f.email} onChange={f.setEmail} />}
            </FormRow>
            <FormRow outlined label={t('Password')} icon="lock">
              {(p) => (
                <PasswordInput
                  {...p}
                  autoComplete="current-password"
                  value={f.password}
                  onChange={f.setPassword}
                />
              )}
            </FormRow>
          </FormRows>
          <p className="text-right">
            <Link to="/reset-password" className={quietLinkClass}>
              {t('Forgot password?')}
            </Link>
          </p>
        </div>
        <FormError>{f.error}</FormError>
        {human.widget}
        <Button
          type="submit"
          className={submitClass}
          disabled={f.busy || !f.email.trim() || !f.password}
        >
          {f.busy ? t('Logging in…') : t('Log in')}
        </Button>
      </form>
      <GoogleButton onError={f.setError} />
    </AuthLayout>
  );
}

/** Shown only once Google log-in is switched on in the project's Supabase settings. */
function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let here = true;
    void googleEnabled().then((yes) => here && setOn(yes));
    return () => {
      here = false;
    };
  }, []);
  if (!on) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        onError('');
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: `${window.location.origin}/` },
        });
        if (error) onError(authErrorMessage(error));
      }}
      className="press edge flex min-h-13 w-full items-center justify-center gap-3 rounded-xl bg-white text-[1.0625rem] font-semibold text-[#1c1c1e]"
    >
      <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      {t('Continue with Google')}
    </button>
  );
}

export function Signup() {
  const f = useEmailPassword();
  const [name, setName] = useTyped('name', '');
  const [confirm, setConfirm] = useTyped('confirm', '');
  const [agree, setAgree] = useTyped('agree', false);
  const [sentTo, setSentTo] = useTyped('sentTo', '');
  const human = useHumanCheck();
  const auth = useAuth();
  if (auth.status === 'signedIn') return <Navigate to="/" replace />;

  const emailOk = EMAIL_RE.test(f.email.trim());
  const passwordOk = f.password.length >= 8;
  const matches = f.password === confirm;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!emailOk || !passwordOk || !matches || !agree) return;
    f.setError('');
    f.setBusy(true);
    const captchaToken = await human.wait();
    if (!captchaToken) return f.setBusy(false); // the check says itself what went wrong
    const email = f.email.trim();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: f.password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        captchaToken,
        // Becomes the nickname at the end of the set-up.
        ...(name.trim() && { data: { nickname: name.trim() } }),
      },
    });
    f.setBusy(false);
    if (error) {
      human.reset(); // each check works once
      return f.setError(authErrorMessage(error));
    }
    // Supabase returns a user with no identities when the email is already registered.
    if (data.user && data.user.identities?.length === 0) {
      human.reset();
      return f.setError(authErrorMessage({ code: 'user_already_exists' }));
    }
    if (!data.session) setSentTo(email);
  };

  if (sentTo) {
    return (
      <AuthLayout title={t('Confirm your email')} back={false}>
        <Notice title={t('Confirmation email sent')}>
          {t('We sent a confirmation email to')} <strong>{sentTo}</strong>
          {t(". Open it and click the link, and you'll be logged in.")}
        </Notice>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {t("Didn't get it? Check your spam folder, or try again in a few minutes.")}
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t('Create account')}
      subtitle={t('Join EatHealthee today')}
      footer={
        <>
          {t('Already have an account?')}{' '}
          <Link to="/login" replace className={footerLinkClass}>
            {t('Log in')}
          </Link>
        </>
      }
    >
      <form noValidate className="space-y-4" onSubmit={submit}>
        <FormRows>
          <FormRow outlined label={t('Name (optional)')} icon="person">
            {(p) => <NameInput {...p} value={name} onChange={setName} />}
          </FormRow>
          <FormRow
            outlined
            label={t('Email')}
            icon="mail"
            error={f.email && !emailOk ? t('Enter a valid email.') : null}
          >
            {(p) => <EmailInput {...p} value={f.email} onChange={f.setEmail} />}
          </FormRow>
          <FormRow
            outlined
            icon="lock"
            label={t('Password')}
            hint={<Rule met={passwordOk}>{t('At least 8 characters')}</Rule>}
          >
            {(p) => (
              <PasswordInput
                {...p}
                autoComplete="new-password"
                value={f.password}
                onChange={f.setPassword}
              />
            )}
          </FormRow>
          <FormRow
            outlined
            label={t('Confirm password')}
            icon="lock"
            error={confirm && !matches ? t("The passwords don't match.") : null}
            now={!f.password.startsWith(confirm)}
          >
            {(p) => (
              <PasswordInput
                {...p}
                autoComplete="new-password"
                value={confirm}
                onChange={setConfirm}
              />
            )}
          </FormRow>
        </FormRows>
        <Check checked={agree} onChange={setAgree}>
          <AgreeText before={t('I agree to the')} />
        </Check>
        {human.widget}
        <FormError>{f.error}</FormError>
        <Button
          type="submit"
          className={submitClass}
          disabled={f.busy || !emailOk || !passwordOk || !matches || !agree}
        >
          {f.busy ? t('Signing up…') : t('Sign up')}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function ResetPassword() {
  const finish = useFinish();
  const auth = useAuth();
  const signedIn = auth.status === 'signedIn';
  const [email, setEmail] = useTyped('email', signedIn ? (auth.user.email ?? '') : '');
  const [sent, setSent] = useTyped('sent', false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const human = useHumanCheck();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const captchaToken = await human.wait();
    if (!captchaToken) return setBusy(false); // the check says itself what went wrong
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/update-password`,
      captchaToken,
    });
    setBusy(false);
    // Same message whether or not the email exists, so accounts cannot be probed.
    // No status means the request never arrived.
    if (
      error &&
      (!error.status ||
        error.code === 'over_email_send_rate_limit' ||
        error.code === 'captcha_failed')
    ) {
      setError(authErrorMessage(error));
      human.reset(); // each check works once
    } else setSent(true);
  };

  return (
    <AuthLayout
      title={t('Reset password')}
      subtitle={t("Enter the email you signed up with and we'll send you a reset link.")}
      footer={
        !signedIn && (
          <button type="button" onClick={() => finish('/login')} className={quietLinkClass}>
            {t('Back to log in')}
          </button>
        )
      }
    >
      {sent ? (
        <Notice>
          {t(
            "If this email is registered, you'll get a reset email. Click the link in it to set a new password.",
          )}
        </Notice>
      ) : (
        <form noValidate className="space-y-4" onSubmit={submit}>
          <FormRows>
            <FormRow outlined label={t('Your account email')} icon="mail">
              {(p) => <EmailInput {...p} value={email} onChange={setEmail} />}
            </FormRow>
          </FormRows>
          {human.widget}
          <FormError>{error}</FormError>
          <Button
            type="submit"
            className={submitClass}
            disabled={busy || !EMAIL_RE.test(email.trim())}
          >
            {t('Send reset link')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

/** One rule of a password, ticked as soon as it is met. */
function Rule({ met, children }: { met: boolean; children: string }) {
  return (
    <span
      className={`flex items-center gap-1.5 transition-colors ${met ? 'text-emerald-strong dark:text-emerald' : ''}`}
    >
      {met ? (
        <Glyph name="check" className="size-4 animate-pop" strokeWidth={2.4} />
      ) : (
        <span aria-hidden="true" className="size-4 rounded-full ring-1 ring-slate-400 ring-inset" />
      )}
      {children}
      {met && <span className="sr-only">{t('Done')}</span>}
    </span>
  );
}

/** The new password twice, with the rule said before anything is typed. */
function useNewPassword() {
  const [password, setPassword] = useTyped('new', '');
  const [again, setAgain] = useTyped('again', '');
  // Why the server refused the password; gone once it is changed.
  const [refused, setRefused] = useState('');
  const long = password.length >= 8;
  return {
    password,
    ok: long && password === again,
    refuse: setRefused,
    fields: (
      <>
        <FormRow
          outlined
          label={t('New password')}
          icon="lock"
          hint={<Rule met={long}>{t('At least 8 characters')}</Rule>}
          error={refused || null}
          now
        >
          {(p) => (
            <PasswordInput
              {...p}
              autoComplete="new-password"
              value={password}
              onChange={(v) => {
                setPassword(v);
                setRefused('');
              }}
            />
          )}
        </FormRow>
        <FormRow
          outlined
          label={t('Confirm new password')}
          icon="lock"
          error={again && password !== again ? t("The passwords don't match.") : null}
          // The first half of the right password is not a mistake yet; a wrong letter is.
          now={!password.startsWith(again)}
        >
          {(p) => (
            <PasswordInput {...p} autoComplete="new-password" value={again} onChange={setAgain} />
          )}
        </FormRow>
      </>
    ),
  };
}

/** Problems with the new password itself; they are shown under its field. */
const aboutPassword = (error: { code?: string | undefined }) =>
  error.code === 'same_password' || error.code === 'weak_password';

/** Opened from the link in a password-reset email: the old password is not known. */
export function UpdatePassword() {
  const auth = useAuth();
  const navigate = useNavigate();
  const next = useNewPassword();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (DEMO) return <Navigate to="/me" replace />;
  if (auth.status === 'loading') return <Loading />;
  if (auth.status === 'signedOut') {
    return (
      <AuthLayout title={t('Link expired')}>
        <p className="text-center">
          {t('This reset link has been used or has expired. Please request a new one.')}
        </p>
        <Link to="/reset-password" className={linkClass}>
          {t('Send a new reset link')}
        </Link>
      </AuthLayout>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!next.ok) return;
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.updateUser({ password: next.password });
    setBusy(false);
    if (error) return (aboutPassword(error) ? next.refuse : setError)(authErrorMessage(error));
    void navigate('/', { replace: true });
  };

  return (
    <AuthLayout title={t('Set a new password')}>
      <form noValidate className="space-y-4" onSubmit={submit}>
        <FormRows>{next.fields}</FormRows>
        <FormError>{error}</FormError>
        <Button type="submit" className={submitClass} disabled={busy || !next.ok}>
          {t('Save new password')}
        </Button>
      </form>
    </AuthLayout>
  );
}

/** Me → Change password: the current one is checked first. */
export function ChangePassword() {
  const toast = useToast();
  const goBack = useGoBack('/me');
  const auth = useAuth();
  const human = useHumanCheck();
  const next = useNewPassword();
  const [current, setCurrent] = useState('');
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (auth.status === 'loading') return <Loading />;
  if (DEMO || auth.status === 'signedOut') return <Navigate to="/me" replace />;
  const email = auth.user.email ?? '';
  const ready = current !== '' && next.ok;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    const captchaToken = await human.wait();
    if (!captchaToken) return setBusy(false); // the check says itself what went wrong
    const check = await supabase.auth.signInWithPassword({
      email,
      password: current,
      options: { captchaToken },
    });
    const { error } = check.error
      ? check
      : await supabase.auth.updateUser({ password: next.password, current_password: current });
    setBusy(false);
    if (error) {
      human.reset(); // each check works once
      if (error.code === 'invalid_credentials') setWrong(true);
      else (aboutPassword(error) ? next.refuse : setError)(authErrorMessage(error));
      return;
    }
    toast({ text: t('Password updated. Your other devices are logged out.') });
    goBack();
  };

  return (
    <div className="space-y-6">
      <PageTitle back={<BackButton fallback="/me" />}>{t('Change password')}</PageTitle>
      <form noValidate className="space-y-4" onSubmit={submit}>
        <div>
          <FormRow
            outlined
            label={t('Current password')}
            icon="key"
            now
            error={wrong ? t('Your current password is not right.') : null}
          >
            {(p) => (
              <PasswordInput
                {...p}
                autoComplete="current-password"
                value={current}
                onChange={(v) => {
                  setCurrent(v);
                  setWrong(false);
                }}
              />
            )}
          </FormRow>
          <Link to="/reset-password" className={`${quietLinkClass} px-1 text-sm`}>
            {t('Forgot password?')}
          </Link>
        </div>
        <FormRows>{next.fields}</FormRows>
        {human.widget}
        <FormError>{error}</FormError>
        <Button type="submit" className={submitClass} disabled={busy || !ready}>
          {busy ? t('Saving…') : t('Save new password')}
        </Button>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t('Saving logs you out on your other devices.')}
        </p>
      </form>
    </div>
  );
}

/** No words to see: the account's language is only known once its data is here. */
export function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status">
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        className="size-10 animate-spin [animation-duration:1s]"
        fill="none"
        strokeWidth="4"
      >
        <circle cx="24" cy="24" r="20" className="stroke-mint" />
        <circle
          cx="24"
          cy="24"
          r="20"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="28 100"
          className="stroke-emerald-500"
        />
      </svg>
      <span className="sr-only">{t('Loading your data…')}</span>
    </div>
  );
}
