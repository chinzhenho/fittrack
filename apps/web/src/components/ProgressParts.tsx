import { type ReactNode } from 'react';

export const cardTitleClass = 'text-[1.0625rem] font-semibold';

/** A page section with its heading and an optional action beside it. */
export function Section({
  id,
  title,
  sub,
  action,
  children,
}: {
  id: string;
  title: string;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-[calc(3.5rem+var(--bar,0px))]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[1.375rem] leading-tight font-semibold">{title}</h2>
          {sub && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{sub}</p>}
        </div>
        {action && <div className="-mt-2.5 shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
