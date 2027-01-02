import { expect, it } from 'vitest';
import { dateMarks } from './dateMarks';

it('always dates the first and the last step, with even gaps', () => {
  expect(dateMarks(30, 4)).toEqual([0, 10, 19, 29]);
  expect(dateMarks(30, 4.9)).toEqual([0, 10, 19, 29]); // room for a part of one
  expect(dateMarks(3, 4)).toEqual([0, 1, 2]);
  expect(dateMarks(1, 4)).toEqual([0]);
  expect(dateMarks(0, 4)).toEqual([]);
  for (let n = 2; n < 400; n++) {
    const marks = dateMarks(n, 5);
    expect([marks[0], marks.at(-1)]).toEqual([0, n - 1]);
    const gaps = marks.slice(1).map((m, i) => m - marks[i]!);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
  }
});
