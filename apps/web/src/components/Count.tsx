import { useLayoutEffect, useRef } from 'react';
import { fmtInt } from '../lib/format';
import { canMove } from '../lib/motion';

/** A number that counts to its new value, so a change is seen and not just swapped. */
export function Count({
  value,
  format = fmtInt,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const text = format(value);
  useLayoutEffect(() => {
    const el = ref.current;
    const from = shown.current;
    shown.current = value;
    if (!el) return;
    // A count that was cut short may have left another number behind.
    el.textContent = text;
    if (from === value || !canMove() || document.hidden) return;
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - began) / 700));
      const at = from + (value - from) * (1 - (1 - p) ** 4);
      shown.current = at;
      el.textContent = p < 1 ? format(at) : text;
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    const finish = () => {
      cancelAnimationFrame(frame);
      shown.current = value;
      el.textContent = text;
    };
    tick(began);
    // Frames can stop coming (page in the background): the true number still appears in time.
    const late = setTimeout(finish, 900);
    return () => {
      clearTimeout(late);
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
    // `format` is a module function in every use.
  }, [value, text]);
  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
