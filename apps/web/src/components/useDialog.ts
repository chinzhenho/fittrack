import { useEffect, useRef } from 'react';

/**
 * Keyboard behaviour for a pop-up: focus moves into it, Tab stays inside, Escape closes
 * it, and focus returns to the button that opened it. Put the ref on the dialog element; a
 * button marked `data-first` inside it is focused first.
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current;
    (box?.querySelector<HTMLElement>('[data-first]') ?? box)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      // Another dialog opened from this one (the picture cropper) handles its own keys.
      const all = document.querySelectorAll('[role="dialog"], [role="alertdialog"]');
      if (!box || all[all.length - 1] !== box) return;
      if (e.key === 'Escape') return close.current();
      if (e.key !== 'Tab') return;
      const items = [
        ...box.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea'),
      ].filter(
        // Tab only ever stops on the chosen radio button of a group.
        (x) =>
          !x.hasAttribute('disabled') &&
          !(x instanceof HTMLInputElement && x.type === 'radio' && !x.checked),
      );
      const first = items[0];
      const last = items.at(-1);
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === box)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, []);
  return ref;
}
