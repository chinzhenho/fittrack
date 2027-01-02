import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Confirm } from './Confirm';

afterEach(cleanup);

it('starts on Cancel, closes with Escape and the cross, and acts only on its button', () => {
  const onClose = vi.fn();
  const onAction = vi.fn();
  const ask = (busy: boolean) => (
    <Confirm
      title="Delete all logs?"
      action="Delete logs"
      busyLabel="Deleting…"
      busy={busy}
      onClose={onClose}
      onAction={onAction}
    >
      <p>119 food logs</p>
    </Confirm>
  );
  const { rerender } = render(ask(false));
  expect(screen.getByRole('alertdialog', { name: 'Delete all logs?' })).toBeTruthy();
  expect(document.activeElement?.textContent).toBe('Cancel');
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(onAction).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Delete logs' }));
  expect(onAction).toHaveBeenCalledTimes(1);

  // While the work is going on nothing closes it or starts it again.
  rerender(ask(true));
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Deleting…' }).disabled).toBe(true);
});
