import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MonthCalendar } from './MonthCalendar';

afterEach(cleanup);
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });

it('jumps to a year and a month from the title, and back to today', () => {
  const onPick = vi.fn();
  const { rerender } = render(
    <MonthCalendar
      value="2027-01-02"
      max="2027-01-02"
      logged={new Set(['2019-10-20'])}
      onPick={onPick}
    />,
  );
  fireEvent.click(button(/^January 2027/));
  expect(button('Feb').disabled).toBe(true);
  fireEvent.click(button('2019')); // the first year with a record
  expect(screen.queryByRole('button', { name: '2018' })).toBeNull();
  fireEvent.click(button('Oct, logged'));
  fireEvent.click(button('20 Oct, logged'));
  expect(onPick).toHaveBeenLastCalledWith('2019-10-20');
  rerender(<MonthCalendar value="2019-10-20" max="2027-01-02" onPick={onPick} />);
  fireEvent.click(button('Today'));
  expect(onPick).toHaveBeenLastCalledWith('2027-01-02');
  expect(button(/^January 2027/)).toBeTruthy();
});

it('never opens a month that has not come yet', () => {
  render(<MonthCalendar value="2026-10-20" max="2027-01-02" onPick={() => {}} />);
  fireEvent.click(button(/^October 2026/));
  fireEvent.click(button('2027'));
  expect(button(/^January 2027/)).toBeTruthy();
});
