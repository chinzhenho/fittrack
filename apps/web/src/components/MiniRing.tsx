import type { ReactNode } from 'react';

/** A small ring filled to `share` (1 = full), with something in the middle. */
export function MiniRing({
  share,
  width,
  stroke = 'stroke-emerald-500',
  track = 'stroke-slate-100 dark:stroke-slate-700',
  className,
  children,
}: {
  share: number;
  /** Line width in % of the ring's size. */
  width: number;
  stroke?: string;
  track?: string;
  className: string;
  children?: ReactNode;
}) {
  const r = 50 - width / 2;
  const fill = Math.min(1, Math.max(0, share)) * 100;
  return (
    <span className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth={width} className={track} />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth={width}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${fill} 200`}
          className={`${stroke} transition-[stroke-dasharray] duration-700 ease-out ${fill === 0 ? 'opacity-0' : ''}`}
        />
      </svg>
      {children && <span className="relative">{children}</span>}
    </span>
  );
}
