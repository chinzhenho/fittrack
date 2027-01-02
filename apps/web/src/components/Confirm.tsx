import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../lib/i18n';
import { useExit } from '../lib/motion';
import { Glyph } from './Icons';
import { Button } from './ui';
import { useDialog } from './useDialog';

/**
 * The small window that asks before something is deleted or ended. The title names the action
 * and the thing ("Delete all logs?"), the text says what exactly is affected, and the button
 * repeats the action. Never "Are you sure?", "Yes" or "No". Without `action` the content
 * brings its own buttons.
 */
export function Confirm({
  title,
  action,
  busyLabel,
  busy = false,
  disabled = false,
  error,
  onAction,
  onClose,
  children,
}: {
  title: string;
  action?: string;
  /** Shown on the button while the work is going on. */
  busyLabel?: string;
  busy?: boolean;
  disabled?: boolean;
  error?: string | null;
  onAction?: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const close = () => !busy && onClose();
  const dialog = useDialog(close);
  const backdrop = useExit<HTMLDivElement>();
  return createPortal(
    <div
      ref={backdrop}
      role="presentation"
      onClick={close}
      className="fixed inset-0 z-50 flex animate-fade items-center justify-center overflow-y-auto bg-black/35 p-4"
    >
      <div
        ref={dialog}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={children ? 'confirm-text' : undefined}
        onClick={(e) => e.stopPropagation()}
        data-panel=""
        className="m-auto w-full max-w-md animate-pop rounded-3xl bg-card p-5 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.45)] outline-none sm:p-6"
      >
        <div className="flex items-start gap-3">
          <h2 id="confirm-title" className="flex-1 text-xl leading-snug font-bold">
            {title}
          </h2>
          <button
            type="button"
            aria-label={t('Close')}
            disabled={busy}
            onClick={close}
            className="press -mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center disabled:opacity-40"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
              <Glyph name="close" className="size-4" />
            </span>
          </button>
        </div>
        {children && (
          <div id="confirm-text" className="mt-1.5 text-slate-600 dark:text-slate-300">
            {children}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 font-semibold text-[#c4001a] dark:text-[#ff7b74]">
            {error}
          </p>
        )}
        {action && (
          <div className="mt-6 flex flex-wrap justify-end gap-2.5">
            <Button variant="quiet" data-first="" disabled={busy} onClick={close}>
              {t('Cancel')}
            </Button>
            <Button variant="delete" disabled={busy || disabled} onClick={onAction}>
              {busy ? busyLabel : action}
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** The thing a question is about, so that it stands out in the sentence. */
export const Named = ({ children }: { children: ReactNode }) => (
  <strong className="font-semibold break-words text-navy dark:text-white">{children}</strong>
);
