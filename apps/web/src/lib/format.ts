const int = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 0 });
const one = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 1 });

// + 0 turns a "-0" left by rounding into 0.
export const fmtInt = (n: number) => int.format(Math.round(n) + 0);
export const fmt1 = (n: number) => one.format(Math.round(n * 10) / 10 + 0);
