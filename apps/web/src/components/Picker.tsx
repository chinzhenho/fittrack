import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Glyph } from './Icons';

const GAP = 6;
const EDGE = 12;
const MOST = 320;

/**
 * A button that opens a list to choose one from, in the app's own look instead of the
 * system's. Focus stays on the button; the arrow keys, Home, End, letters, Enter and Escape
 * work as in any list.
 */
export function Picker<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  disabled = false,
  atEnd = false,
  children,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className: string;
  disabled?: boolean;
  /** Opens under the right end: for a whole row with its value there. */
  atEnd?: boolean;
  /** What the button shows. */
  children: ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [place, setPlace] = useState<CSSProperties>({});

  const show = () => {
    const box = button.current?.getBoundingClientRect();
    if (!box) return;
    const below = window.innerHeight - box.bottom - GAP - EDGE;
    const above = box.top - GAP - EDGE;
    const need = Math.min(MOST, options.length * 44 + 12);
    const up = below < need && above > below;
    // clientWidth leaves out the scroll bar, which fixed boxes do not cover either.
    const width = document.documentElement.clientWidth;
    setPlace({
      ...(up ? { bottom: window.innerHeight - box.top + GAP } : { top: box.bottom + GAP }),
      ...(atEnd || box.left + box.right > width
        ? { right: width - box.right }
        : { left: box.left }),
      maxHeight: Math.min(MOST, up ? above : below),
      transformOrigin: up ? 'bottom' : 'top',
    });
    setAt(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    setOpen(true);
  };
  const choose = (i: number) => {
    const option = options[i];
    setOpen(false);
    if (option && option.value !== value) onChange(option.value);
  };

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      const on = e.target as Node;
      if (!list.current?.contains(on) && !button.current?.contains(on)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', outside);
    // The list does not move along with the page.
    window.addEventListener('scroll', outside, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', outside, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  // The chosen one in the middle when a long list opens; then only as far as needed.
  const opened = useRef(false);
  useLayoutEffect(() => {
    const box = list.current;
    const row = box?.children[at] as HTMLElement | undefined;
    if (open && box && row) {
      if (!opened.current)
        box.scrollTop = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
      else if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop - 6;
      else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight + 6;
    }
    opened.current = open;
  }, [open, at]);

  const onKeyDown = (e: KeyboardEvent) => {
    const { key } = e;
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        e.preventDefault();
        show();
      }
      return;
    }
    const last = options.length - 1;
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: last }[key];
    if (to !== undefined) setAt(Math.min(last, Math.max(0, to)));
    else if (key === 'Enter' || key === ' ') choose(at);
    else if (key === 'Escape') {
      // Only the list closes, not a pop-up it stands in.
      e.nativeEvent.stopImmediatePropagation();
      setOpen(false);
    } else if (key === 'Tab') return setOpen(false);
    else if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      const text = (now - typed.current.at < 700 ? typed.current.text : '') + key.toLowerCase();
      typed.current = { text, at: now };
      const found = options.findIndex((o) => o.label.toLowerCase().startsWith(text));
      if (found >= 0) setAt(found);
    } else return;
    e.preventDefault();
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${at}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={className}
      >
        {children}
      </button>
      {open &&
        createPortal(
          <ul
            ref={list}
            id={id}
            role="listbox"
            aria-label={label}
            style={place}
            className="edge fixed z-[70] min-w-44 animate-pop overflow-y-auto overscroll-contain rounded-2xl bg-card p-1.5 dark:bg-[#2b2b2b] dark:ring-1 dark:ring-white/12 shadow-[0_8px_28px_rgb(0_0_0/0.14)] dark:shadow-[0_8px_28px_rgb(0_0_0/0.5)]"
          >
            {options.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === value}
                // Keeps the focus on the button.
                onPointerDown={(e) => e.preventDefault()}
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={() => i !== at && setAt(i)}
                onClick={() => choose(i)}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-5 rounded-xl px-3 text-base tabular-nums select-none ${i === at ? 'bg-mint' : ''} ${o.value === value ? 'font-semibold text-emerald-strong dark:text-emerald' : ''}`}
              >
                {o.label}
                <Glyph
                  name="tick"
                  className={`size-4.5 shrink-0 ${o.value === value ? '' : 'invisible'}`}
                  strokeWidth={2.4}
                />
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}
