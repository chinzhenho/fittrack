import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useGoBack } from '../lib/nav';
import { t } from '../lib/i18n';
import { createPortal } from 'react-dom';
import { Glyph, type IconName } from './Icons';
import { Picker } from './Picker';
import { useDialog } from './useDialog';
import { useExit, useGlide } from '../lib/motion';

/** A white card on the grey page. */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`${cardClass} ${className}`}>{children}</section>;
}

export const cardClass = 'edge rounded-2xl bg-card p-4 lg:p-5';

/**
 * Wide screens: two columns with the same dividing line on every page. The wider one is
 * `mainClass`, the other `sideClass`. On phones the parts stand below each other.
 */
export const splitClass = 'grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5';
export const mainClass = 'min-w-0 lg:col-span-7';
export const sideClass = 'min-w-0 lg:col-span-5';

/** A card of rows with a hairline between them. */
export const rowsClass =
  'edge rounded-2xl bg-card px-4 lg:px-5 divide-y divide-slate-200 dark:divide-white/10';

export function CardTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className="text-[1.0625rem] font-semibold">{children}</h2>
      {action}
    </div>
  );
}

/** The heading above a group, with an optional link on the right. */
export function SectionHeader({
  title,
  sub,
  action,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-1 flex min-h-11 flex-wrap items-baseline justify-between gap-x-3">
      <div className="flex min-h-11 min-w-0 flex-col justify-center">
        <h2 className="text-[1.1875rem] leading-tight font-semibold">{title}</h2>
        {sub && <p className="text-sm text-slate-500 dark:text-slate-400">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** A text link in the tint colour, e.g. at the right of a heading. */
export const textLinkClass =
  'press inline-flex min-h-11 shrink-0 items-center text-[1.0625rem] text-emerald-strong hover:opacity-70 dark:text-emerald';

type Variant = 'outline' | 'primary' | 'secondary' | 'ghost' | 'danger' | 'quiet' | 'delete';

const variants: Record<Variant, string> = {
  primary:
    'bg-action text-white hover:brightness-95 active:brightness-90 disabled:bg-slate-200 disabled:text-slate-500 disabled:brightness-100 dark:disabled:bg-slate-700 dark:disabled:text-slate-400',
  secondary:
    'disabled:opacity-40 bg-slate-100 text-emerald-strong hover:bg-slate-200 dark:bg-slate-700 dark:text-emerald dark:hover:bg-slate-600',
  outline:
    'disabled:opacity-40 bg-card text-emerald-strong ring-1 ring-inset ring-emerald-strong dark:text-emerald dark:ring-emerald',
  ghost: 'disabled:opacity-40 text-emerald-strong hover:opacity-60 dark:text-emerald',
  danger:
    'disabled:opacity-40 bg-slate-100 text-[#c4001a] hover:bg-slate-200 dark:bg-slate-700 dark:text-[#ff7b74]',
  // The pair in a question: the safe way out, and the action that cannot be taken back.
  quiet:
    'disabled:opacity-40 bg-card text-navy ring-1 ring-inset ring-slate-300 hover:bg-slate-50 dark:bg-white/6 dark:text-white dark:ring-white/20 dark:hover:bg-white/12',
  delete: 'disabled:opacity-40 bg-[#cf2a20] text-white hover:brightness-95 active:brightness-90',
};

/** The look of a button, for a link that reads as one. */
export const buttonClass = (variant: Variant = 'primary') =>
  `press inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald disabled:cursor-not-allowed ${variants[variant]}`;

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" {...props} className={`${buttonClass(variant)} ${className}`} />;
}

export const inputClass =
  'mt-1.5 block min-h-12 w-full rounded-[14px] bg-card px-4 text-[1.0625rem] text-navy ring-1 ring-slate-400/70 ring-inset placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-strong aria-invalid:ring-2 aria-invalid:ring-[#c4001a] dark:text-white dark:placeholder:text-slate-400 dark:focus:ring-emerald';

export function Field({
  label,
  error,
  hint,
  labelAction,
  children,
}: {
  label: string;
  error?: string | null | undefined;
  hint?: string;
  /** Small link or button shown at the right end of the label row. */
  labelAction?: ReactNode;
  children: (props: {
    id: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
  }) => ReactNode;
}) {
  const id = useId();
  const msgId = `${id}-msg`;
  const describe = error || hint ? { 'aria-describedby': msgId } : {};
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm text-slate-600 dark:text-slate-300">
          {label}
        </label>
        {labelAction}
      </div>
      {children({ id, ...describe, ...(error ? { 'aria-invalid': true } : {}) })}
      {error ? (
        <p id={msgId} className="mt-1 text-sm text-[#c4001a] dark:text-[#ff7b74]">
          {error}
        </p>
      ) : hint ? (
        <p id={msgId} className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** The input inside a FormRow: the row draws the frame, the input only the text. */
const bareInputClass =
  'bare block min-h-12 w-full bg-transparent pr-3 text-[1.0625rem] text-navy placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400';

/** The fields of a form, one grey box each. */
export function FormRows({ children }: { children: ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}

/** One field of FormRows: an icon and the text in a grey box, any message under it. */
export function FormRow({
  label,
  icon,
  error: found,
  now = false,
  hint,
  outlined = false,
  children,
}: {
  label: string;
  icon: IconName;
  /** A white box with a line around it, instead of a grey one. */
  outlined?: boolean;
  error?: string | null | undefined;
  /** Show the error while the field is still being typed in. */
  now?: boolean;
  hint?: ReactNode;
  children: (props: {
    id: string;
    bare: true;
    placeholder: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
  }) => ReactNode;
}) {
  const id = useId();
  // Half an address is not a mistake: say what is wrong once the field is left.
  const [typing, setTyping] = useState(false);
  const error = typing && !now ? null : found;
  const msgId = `${id}-msg`;
  return (
    <div onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div
        className={`flex min-h-13 items-center gap-3 rounded-xl pl-4 transition-shadow ring-inset ${outlined ? 'bg-card ring-1 ring-slate-200 dark:ring-white/15' : 'bg-field'} focus-within:ring-2 focus-within:ring-emerald-strong dark:focus-within:ring-emerald ${error ? '!ring-2 !ring-[#c4001a] dark:!ring-[#ff7b74]' : ''}`}
      >
        <Glyph name={icon} className="size-5.5 shrink-0" />
        <div className="min-w-0 flex-1">
          {children({
            id,
            bare: true,
            placeholder: label,
            ...(error || hint ? { 'aria-describedby': msgId } : {}),
            ...(error ? { 'aria-invalid': true } : {}),
          })}
        </div>
      </div>
      {(error || hint) && (
        <div
          id={msgId}
          className={`mt-1.5 animate-fade px-1 text-xs ${error ? 'text-[#c4001a] dark:text-[#ff7b74]' : 'text-slate-500 dark:text-slate-400'}`}
        >
          {error || hint}
        </div>
      )}
    </div>
  );
}

export function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 py-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-[22px] shrink-0 accent-emerald-strong"
      />
      <span>{children}</span>
    </label>
  );
}

export function Notice({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warn';
  title?: string;
  children: ReactNode;
}) {
  const cls = tone === 'warn' ? 'bg-[#ff9f0a]/15' : 'bg-card';
  return (
    <div className={`rounded-2xl p-4 text-sm leading-relaxed ${cls}`}>
      {title && <p className="mb-1 text-[1.0625rem] font-semibold">{title}</p>}
      {children}
    </div>
  );
}

/**
 * The top of a page, as on iPhone: a large title that scrolls away under a thin bar, where it
 * comes back small. `back` and `right` stay in the bar. Without `back` the title shares the
 * first line with `right`.
 */
export function PageTitle({
  children,
  sub,
  back,
  right,
}: {
  children: ReactNode;
  sub?: ReactNode;
  back?: ReactNode;
  right?: ReactNode;
}) {
  const title = useRef<HTMLHeadingElement & HTMLDivElement>(null);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    if (!title.current || typeof IntersectionObserver === 'undefined') return;
    const el = title.current;
    let io: IntersectionObserver | undefined;
    const watch = () => {
      io?.disconnect();
      // Wide screens have the menu across the top, and this bar below it.
      const menu = parseInt(getComputedStyle(el).getPropertyValue('--bar')) || 0;
      io = new IntersectionObserver(
        ([e]) => e && setSmall(!e.isIntersecting && e.boundingClientRect.top < menu + 100),
        { rootMargin: `-${menu + 48}px 0px 0px 0px` },
      );
      io.observe(el);
    };
    watch();
    // Turning a tablet or resizing the window moves the menu.
    const wide = window.matchMedia?.('(min-width: 64rem)');
    wide?.addEventListener('change', watch);
    return () => {
      io?.disconnect();
      wide?.removeEventListener('change', watch);
    };
  }, []);
  if (back)
    // A deeper page: the title stays small, centred on phones and beside the arrow on wide screens.
    return (
      <>
        <div
          data-small={small}
          className="topbar !mb-0 sticky top-[var(--bar,0px)] z-30 grid min-h-12 grid-cols-[1fr_auto_1fr] items-center gap-2 lg:grid-cols-[auto_1fr_auto] lg:gap-1 pt-[env(safe-area-inset-top)] print:hidden"
        >
          <div className="justify-self-start">{back}</div>
          <h1 className="min-w-0 text-center text-[1.1875rem] leading-tight font-bold lg:text-left lg:text-[1.5rem]">
            {children}
          </h1>
          <div className="justify-self-end">{right}</div>
        </div>
        <div ref={title} aria-hidden="true" className="!mt-0 !mb-0 h-3" />
        {sub && (
          <div className="!mt-0 !mb-5 text-center text-sm text-balance text-slate-500 lg:text-left dark:text-slate-400">
            {sub}
          </div>
        )}
      </>
    );
  return (
    <>
      <div
        data-small={small}
        className="topbar pointer-events-none !mb-0 sticky top-0 z-30 lg:relative grid min-h-11 grid-cols-[1fr_auto_1fr] items-center pt-[env(safe-area-inset-top)] *:pointer-events-auto print:hidden"
      >
        <div />
        <div
          aria-hidden="true"
          className={`max-w-48 truncate text-[1.0625rem] font-semibold transition-opacity duration-200 ${small ? '' : 'opacity-0'}`}
        >
          {children}
        </div>
        <div className="justify-self-end">{right}</div>
      </div>
      <header className="!mt-0 !mb-4">
        <h1
          ref={title}
          className={`text-[1.875rem] leading-[1.2] font-bold -mt-10 ${right ? 'pr-14' : ''}`}
        >
          {children}
        </h1>
        {sub && <div className="mt-1 max-w-[60ch] text-slate-500 dark:text-slate-400">{sub}</div>}
      </header>
    </>
  );
}

/** The card for a page's one main thing. */
export const heroClass = 'edge rounded-2xl bg-card p-5';

/** The pale green card. */
export const mintClass = 'rounded-2xl bg-mint p-4 lg:p-5';

export function Bar({
  value,
  max,
  color,
  track = 'bg-slate-100 dark:bg-slate-700',
}: {
  value: number;
  max: number;
  color: string;
  track?: string;
}) {
  // Past the goal the bar shows the whole amount: full colour up to the goal, lighter after it.
  if (max > 0 && Math.round(value) > Math.round(max))
    return (
      <div className="mt-1.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        <span className={color} style={{ flexGrow: max }} />
        <span className={`opacity-45 ${color}`} style={{ flexGrow: value - max }} />
      </div>
    );
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={`mt-1.5 h-1.5 overflow-hidden rounded-full ${track}`} aria-hidden="true">
      <div className="h-full animate-fill">
        <div
          className={`h-full rounded-full transition-transform duration-700 ease-out ${color}`}
          style={{ transform: `translateX(${pct - 100}%)` }}
        />
      </div>
    </div>
  );
}

export const backButtonClass =
  'press -ml-1.5 inline-flex min-h-11 items-center gap-0.5 pr-3 text-[1.0625rem] text-emerald-strong hover:opacity-70 dark:text-emerald';

export function BackArrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

/** Back to the previous page, or `fallback` when the page was opened directly (lib/nav.ts). */
export function BackButton({
  fallback = '/today',
  label = t('Back'),
  onClick,
}: {
  fallback?: string;
  label?: string;
  /** Closes something on this page instead of leaving it. */
  onClick?: () => void;
}) {
  const goBack = useGoBack(fallback);
  return (
    <button type="button" onClick={onClick ?? goBack} className={backButtonClass}>
      <BackArrow />
      <span className="sr-only">{label}</span>
    </button>
  );
}

/**
 * A pop-up that slides up from the bottom on phones and sits in the middle on wide
 * screens, with Cancel on the left and the main action on the right.
 */
export function Sheet({
  title,
  onClose,
  action,
  actionLabel,
  onAction,
  actionDisabled = false,
  children,
}: {
  title: string;
  onClose: () => void;
  action?: string;
  /** Fuller name for screen readers, e.g. "Save weight". */
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  children: ReactNode;
}) {
  const dialog = useDialog(onClose);
  const backdrop = useExit<HTMLDivElement>();
  // Pull the top of the pop-up down to close it, as on iPhone.
  const pull = useRef<{ y: number; at: number } | null>(null);
  const [offset, setOffset] = useState(0);
  const onDown = (e: PointerEvent) => {
    if ((e.target as Element).closest('button')) return;
    pull.current = { y: e.clientY, at: e.timeStamp };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (pull.current) setOffset(Math.max(0, e.clientY - pull.current.y));
  };
  const onUp = (e: PointerEvent) => {
    if (!pull.current) return;
    const speed = offset / Math.max(1, e.timeStamp - pull.current.at);
    pull.current = null;
    if (offset > 120 || (offset > 24 && speed > 0.5)) onClose();
    else setOffset(0);
  };
  return createPortal(
    <div
      ref={backdrop}
      className="fixed inset-0 z-50 flex animate-fade items-end justify-center bg-black/35 sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        data-panel=""
        style={offset ? { translate: `0 ${offset}px`, transition: 'none' } : undefined}
        className="sheet max-h-[92dvh] w-full max-w-md animate-rise overflow-y-auto overscroll-contain rounded-t-[2rem] bg-mist px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] transition-[translate] duration-300 ease-out outline-none sm:rounded-[2rem]"
      >
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="sticky top-0 z-10 mb-2 grid min-h-16 touch-none grid-cols-[1fr_auto_1fr] items-center gap-2 bg-mist pt-3 select-none"
        >
          <span
            aria-hidden="true"
            className="absolute top-1.5 left-1/2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600"
          />
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 justify-self-start px-1 text-[1.0625rem] text-emerald-strong dark:text-emerald"
          >
            {action ? t('Cancel') : t('Close')}
          </button>
          <h2 className="text-center text-[1.0625rem] font-semibold">{title}</h2>
          {action && (
            <button
              type="button"
              disabled={actionDisabled}
              aria-label={actionLabel}
              onClick={onAction}
              className="min-h-11 justify-self-end px-1 text-[1.0625rem] font-semibold text-emerald-strong disabled:opacity-40 dark:text-emerald"
            >
              {action}
            </button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Password field with a show/hide (eye) toggle. */
/** A person's name, short enough for a nickname. */
export function NameInput({
  value,
  onChange,
  id,
  placeholder,
}: {
  id: string;
  bare: true;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      id={id}
      placeholder={placeholder}
      maxLength={20}
      autoComplete="name"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={bareInputClass}
    />
  );
}

export function PasswordInput({
  value,
  onChange,
  autoComplete,
  bare = false,
  ...field
}: {
  id: string;
  bare?: boolean;
  placeholder?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        {...field}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${bare ? bareInputClass : inputClass} pr-12`}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? t('Hide password') : t('Show password')}
        aria-pressed={show}
        className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 hover:text-emerald-strong dark:text-slate-300"
        style={bare ? undefined : { marginTop: '0.1875rem' }}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {!show && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}

/** Email field. */
export function EmailInput({
  value,
  onChange,
  bare = false,
  placeholder,
  ...field
}: {
  id: string;
  bare?: boolean;
  placeholder?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <input
        {...field}
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        placeholder={placeholder ?? t('you@example.com')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={bare ? bareInputClass : inputClass}
      />
    </div>
  );
}

/**
 * The one password rule, shown under the box: at least 8 characters. Ticks green once
 * met; while too short the field's own red error says it instead.
 */
export function PasswordHint({ value }: { value: string }) {
  if (value.length > 0 && value.length < 8) return null;
  const ok = value.length >= 8;
  return (
    <p
      className={`mt-2 text-xs ${ok ? 'text-emerald-strong dark:text-emerald' : 'text-slate-600 dark:text-slate-300'}`}
    >
      {ok ? '✓ ' : ''}
      {t('At least 8 characters')}
    </p>
  );
}

// iOS-style grouped lists: a label on the left, the value on the right, native pickers
// on tap and switches for on/off. Used for settings and edit screens instead of stacked
// boxed form fields.

/** A titled group of rows, with an optional footer note. */
export function List({
  title,
  footer,
  children,
}: {
  title?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      {title && <h2 className={groupTitleClass}>{title}</h2>}
      <div className={rowsClass}>{children}</div>
      {footer && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{footer}</p>}
    </section>
  );
}

/** The small heading above a list. */
export const groupTitleClass =
  'mb-2 text-[0.9375rem] font-semibold text-slate-500 dark:text-slate-400';

const rowClass = 'relative flex min-h-12 items-center justify-between gap-3 py-2';
const rowLabelClass = 'shrink-0 text-[1.0625rem] text-navy dark:text-white';
const rowValueClass = 'min-w-0 text-right text-[1.0625rem] text-slate-500 dark:text-slate-400';

/** A row showing a value; tapping it opens the choices. */
export function SelectRow<T extends string>({
  icon,
  label,
  value,
  options,
  onChange,
}: {
  icon?: IconName;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const current = options.find((o) => o.value === value)?.label ?? '';
  return (
    <div>
      <Picker
        label={label}
        value={value}
        options={options}
        onChange={onChange}
        atEnd
        className={`${rowClass} w-full rounded-lg text-left transition-opacity hover:opacity-70`}
      >
        <span className={`flex items-center gap-3 ${rowLabelClass}`}>
          {icon && <Glyph name={icon} className="size-5.5" />}
          {label}
        </span>
        <span className={`flex items-center gap-1.5 ${rowValueClass}`}>
          <span className="truncate">{current}</span>
          <Glyph name="chevronDown" className="size-4 shrink-0" strokeWidth={2.2} />
        </span>
      </Picker>
    </div>
  );
}

/** The coloured part behind the chosen option, under the words of all of them. */
const thumbClass =
  'absolute inset-0 -z-1 rounded-full transition-transform duration-200 ease-out group-active/option:scale-95 motion-reduce:scale-100';
/** The words give way a little under the finger. */
const optionTextClass =
  'transition-transform duration-200 ease-out group-active/option:scale-92 motion-reduce:scale-100';

/** A row with two or three short choices side by side: one tap changes it, no menu to open. */
export function SegmentRow<T extends string>({
  icon,
  label,
  value,
  options,
  onChange,
}: {
  icon?: IconName;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  const { ref, leave } = useGlide(value, options.map((o) => o.value).join());
  return (
    <div className={`${rowClass} flex-wrap`}>
      <span aria-hidden="true" className={`flex items-center gap-3 ${rowLabelClass}`}>
        {icon && <Glyph name={icon} className="size-5.5" />}
        {label}
      </span>
      <div
        role="radiogroup"
        aria-label={label}
        className="isolate ml-auto flex shrink-0 rounded-full bg-slate-100 p-0.5 dark:bg-slate-700"
      >
        {options.map((o) => (
          <label
            key={o.value}
            className="group/option relative flex min-h-10 cursor-pointer items-center rounded-full px-2.5 text-sm whitespace-nowrap text-slate-600 transition-colors duration-200 hover:text-navy has-checked:font-semibold has-checked:text-action has-focus-visible:outline-2 has-focus-visible:outline-emerald-600 min-[390px]:px-3.5 lg:min-h-8.5 dark:text-slate-300 dark:hover:text-white dark:has-checked:text-emerald"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => {
                leave();
                onChange(o.value);
              }}
              className="sr-only"
            />
            {value === o.value && (
              <span
                ref={ref}
                aria-hidden="true"
                className={`${thumbClass} bg-mint shadow-[0_1px_3px_rgb(0_0_0/0.12)]`}
              />
            )}
            <span className={optionTextClass}>{o.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

/** A row with a borderless, right-aligned input and an optional unit. */
export function InputRow({
  label,
  unit,
  error,
  ...input
}: {
  label: string;
  unit?: string;
  error?: string | null | undefined;
  ref?: React.Ref<HTMLInputElement>;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <div className={rowClass}>
        <label htmlFor={id} className={rowLabelClass}>
          {label}
        </label>
        <span className="flex min-w-0 items-center justify-end gap-1">
          <input
            id={id}
            {...input}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-err` : undefined}
            className={`w-full min-w-0 bg-transparent text-right text-[1.0625rem] text-slate-600 placeholder:text-slate-400 focus:text-navy focus:outline-none dark:text-slate-300 dark:focus:text-white ${error ? 'text-[#c4001a] dark:text-[#ff7b74]' : ''} ${input.className ?? ''}`}
          />
          {unit && (
            <span className="shrink-0 text-[1.0625rem] text-slate-500 dark:text-slate-400">
              {unit}
            </span>
          )}
        </span>
      </div>
      {error && (
        <p
          id={`${id}-err`}
          className="-mt-1 pb-2 text-right text-xs text-[#c4001a] dark:text-[#ff7b74]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

const switchTrack =
  'relative h-[31px] w-[51px] shrink-0 rounded-full bg-[#787880]/[0.16] transition-colors peer-checked:bg-emerald-500 peer-focus-visible:outline-2 peer-focus-visible:outline-emerald after:absolute after:top-[2px] after:left-[2px] after:size-[27px] after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:duration-300 after:ease-out peer-checked:after:translate-x-5 dark:bg-[#787880]/[0.32]';

/** A standalone iOS-style switch. */
export function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="relative inline-flex cursor-pointer">
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span aria-hidden="true" className={switchTrack} />
    </label>
  );
}

/** An on/off row with an iOS-style switch. */
export function ToggleRow({
  icon,
  label,
  sub,
  checked,
  onChange,
}: {
  icon?: IconName;
  label: ReactNode;
  sub?: ReactNode;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className={`${rowClass} cursor-pointer`}>
      {icon && <Glyph name={icon} className="size-5.5 shrink-0" />}
      <span className="min-w-0 flex-1">
        <span className="block text-[1.0625rem] text-navy dark:text-white">{label}</span>
        {sub && <span className="block text-xs text-slate-500 dark:text-slate-400">{sub}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span aria-hidden="true" className={switchTrack} />
    </label>
  );
}

/** A tappable row that navigates or acts, with a value and chevron on the right. */
export function LinkRowContent({ label, value }: { label: ReactNode; value?: ReactNode }) {
  return (
    <>
      <span className={rowLabelClass}>{label}</span>
      <span className={`flex items-center gap-1.5 ${rowValueClass}`}>
        {value}
        <Glyph name="chevronRight" className="size-4 shrink-0 text-slate-400" />
      </span>
    </>
  );
}
export const linkRowClass = `${rowClass} transition-opacity hover:opacity-70 active:opacity-40`;

// Choices and number steppers for edit screens. A few short options become a segmented
// control; longer ones a list with a tick beside the chosen row.

export interface Choice<T extends string> {
  value: T;
  label: string;
  sub?: string;
}

/** A short set of options side by side; the chosen one is filled in. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
  strong = false,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
  /** The chosen part is solid green: for the tabs of a page. */
  strong?: boolean;
}) {
  const name = useId();
  const { ref, leave } = useGlide(value, options.map((o) => o.value).join());
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`relative isolate flex rounded-full bg-slate-100 p-0.5 dark:bg-slate-700 ${className}`}
    >
      {options.map((o) => (
        <label
          key={o.value}
          className={`group/option relative flex min-h-10 min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center rounded-full px-1 text-center text-sm whitespace-nowrap transition-colors duration-200 has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-emerald-600 ${strong ? 'has-checked:text-white' : ''}`}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => {
              leave();
              onChange(o.value);
            }}
            className="sr-only"
          />
          {value === o.value && (
            <span
              ref={ref}
              aria-hidden="true"
              className={`${thumbClass} ${strong ? 'bg-action' : 'bg-white shadow-[0_1px_4px_rgb(0_0_0/0.14)] dark:bg-slate-500'}`}
            />
          )}
          <span className={optionTextClass}>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

/** Tabs as words with a line under the open one: lighter than Segmented, above a list. */
export function TabRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="mb-2 flex gap-6">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`press relative min-h-11 transition-colors after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-current after:transition-transform after:duration-200 ${value === o.value ? 'font-semibold text-emerald-strong dark:text-emerald' : 'text-slate-500 after:scale-x-0 dark:text-slate-400'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const choiceRowClass =
  'relative flex min-h-12 cursor-pointer items-center justify-between gap-3 py-2.5 transition-opacity active:opacity-50 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-emerald';

function ChoiceText({ label, sub }: { label: string; sub?: string | undefined }) {
  return (
    <span className="min-w-0">
      <span className="block text-[1.0625rem] leading-snug">{label}</span>
      {sub && <span className="block text-sm text-slate-500 dark:text-slate-400">{sub}</span>}
    </span>
  );
}

/** One question with one answer: rows with a round mark, the chosen one in pale green. */
export function Choices<T extends string>({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: { value: T; label: string; sub?: string; tag?: string }[];
  value: T | undefined;
  onPick: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-2.5">
      {options.map((o) => (
        <label
          key={o.value}
          className="flex min-h-15 cursor-pointer items-center gap-3.5 rounded-xl bg-card px-4 py-2.5 ring-1 ring-slate-200 transition-colors ring-inset has-checked:bg-mint has-checked:ring-transparent has-focus-visible:ring-2 has-focus-visible:ring-emerald-strong dark:ring-white/15"
        >
          <input
            type="radio"
            name={label}
            checked={o.value === value}
            onChange={() => onPick(o.value)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="size-5.5 shrink-0 rounded-full ring-[1.5px] ring-slate-400 transition-shadow ring-inset peer-checked:ring-[7px] peer-checked:ring-emerald-strong dark:peer-checked:ring-emerald"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-[1.0625rem] font-medium">{o.label}</span>
            {(o.sub || o.tag) && (
              <span className="block text-sm text-slate-600 dark:text-slate-300">
                {[o.sub, o.tag].filter(Boolean).join(' · ')}
              </span>
            )}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Several on/off choices as rows with switches. */
export function CheckList({
  label,
  hidden = false,
  hint,
  options,
  onToggle,
}: {
  label: string;
  /** The label stands above already and is only for screen readers here. */
  hidden?: boolean;
  hint?: ReactNode;
  options: { key: string; label: string; sub?: string; checked: boolean }[];
  onToggle: (key: string, checked: boolean) => void;
}) {
  return (
    <fieldset>
      <legend className={hidden ? 'sr-only' : groupTitleClass}>{label}</legend>
      <div className={rowsClass}>
        {options.map((o) => (
          <label key={o.key} className={choiceRowClass}>
            <ChoiceText label={o.label} sub={o.sub} />
            <input
              type="checkbox"
              checked={o.checked}
              onChange={(e) => onToggle(o.key, e.target.checked)}
              className="peer sr-only"
            />
            <span aria-hidden="true" className={switchTrack} />
          </label>
        ))}
      </div>
      {hint && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </fieldset>
  );
}

/** Round − / + button used beside a number. */
export const stepButtonClass =
  'press flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl font-medium text-emerald-strong hover:bg-slate-200 dark:bg-slate-700 dark:text-emerald';

/** A row with a number and − / + buttons; the number can also be typed. */
export function Stepper({
  label,
  hint,
  unit,
  value,
  onChange,
  step = 0.1,
  fallback,
  placeholder,
  error,
}: {
  label: string;
  hint?: ReactNode;
  unit: string;
  /** Text so the field can be empty or mid-typing. */
  value: string;
  onChange: (value: string) => void;
  step?: number;
  /** Starting point for − / + when the field is empty. */
  fallback: number;
  placeholder?: string;
  error?: string | null | undefined;
}) {
  const id = useId();
  const n = Number(value);
  const bump = (d: number) => {
    const base = value.trim() === '' || Number.isNaN(n) ? fallback : n;
    const next = Math.round((base + d) / step) * step;
    onChange(String(Math.round(next * 10) / 10));
  };
  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="min-w-0 text-[1.0625rem]">
          {label}
        </label>
        <span className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={t('Decrease {label}', { label })}
            className={stepButtonClass}
            onClick={() => bump(-step)}
          >
            −
          </button>
          <span className="flex items-baseline justify-center">
            <input
              id={id}
              type="number"
              inputMode="decimal"
              step={step}
              value={value}
              placeholder={placeholder}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={error ? true : undefined}
              className="no-spin min-h-11 w-16 bg-transparent text-center text-xl font-semibold tabular-nums placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
            />
            <span className="w-6 text-sm text-slate-500 dark:text-slate-400">{unit}</span>
          </span>
          <button
            type="button"
            aria-label={t('Increase {label}', { label })}
            className={stepButtonClass}
            onClick={() => bump(step)}
          >
            +
          </button>
        </span>
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-sm text-[#c4001a] dark:text-[#ff7b74]">{error}</p>}
    </div>
  );
}
