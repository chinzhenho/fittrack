import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { ScrollToTop } from './App';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('a new page starts at the top, but a #section link is left alone', () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  render(
    <MemoryRouter initialEntries={['/me']}>
      <ScrollToTop />
      <Link to="/progress">Progress</Link>
      <Link to="/today#weights">Weights</Link>
    </MemoryRouter>,
  );
  expect(scroll).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Progress'));
  expect(scroll).toHaveBeenCalledExactlyOnceWith(0, 0);
  fireEvent.click(screen.getByText('Weights'));
  expect(scroll).toHaveBeenCalledTimes(1);
});
