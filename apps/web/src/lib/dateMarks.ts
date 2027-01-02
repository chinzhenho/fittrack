/**
 * Which of `count` steps along the bottom of a chart get a date: always the first and the
 * last, and the others evenly between them, at most `most` in all.
 */
export function dateMarks(count: number, most: number): number[] {
  const parts = Math.min(Math.max(2, Math.floor(most)), count) - 1;
  if (parts < 1) return count > 0 ? [0] : [];
  return Array.from({ length: parts + 1 }, (_, i) => Math.round((i * (count - 1)) / parts));
}
