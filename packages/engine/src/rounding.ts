/** Hides the tiny error of computer sums: 2218.8 + 376.2 comes out as 2594.9999999999995. */
const TINY = 1e-9;

/** Round half up to the nearest `step` (all engine values are non-negative). */
export function roundHalfUp(value: number, step = 1): number {
  return Math.round(value / step + TINY) * step;
}

export function ceilTo(value: number, step: number): number {
  return Math.ceil(value / step - TINY) * step;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
