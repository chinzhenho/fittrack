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
  fireEvent.click(button('2019'));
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

it('offers ten years back, and more when a record is older', () => {
  const { unmount } = render(
    <MonthCalendar value="2027-01-02" max="2027-01-02" onPick={() => {}} />,
  );
  fireEvent.click(button(/^January 2027/));
  expect(button('2017')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '2016' })).toBeNull();
  expect(screen.queryByRole('button', { name: '2028' })).toBeNull();
  expect(button('Earlier years')).toBeTruthy();
  unmount();
  render(
    <MonthCalendar
      value="2027-01-02"
      max="2027-01-02"
      logged={new Set(['2014-05-01'])}
      onPick={() => {}}
    />,
  );
  fireEvent.click(button(/^January 2027/));
  expect(button('2014')).toBeTruthy();
});
