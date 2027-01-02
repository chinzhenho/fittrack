import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ToastProvider } from '../components/Toast';
import { supabase } from '../data/supabase';
import { ChangePassword } from './Auth';

vi.mock('../data/auth', async (load) => ({
  ...(await load<object>()),
  useAuth: () => ({ status: 'signedIn', user: { id: 'u', email: 'a@example.com' } }),
}));
vi.mock('../components/Turnstile', () => ({
  useHumanCheck: () => ({
    token: null,
    widget: null,
    wait: () => Promise.resolve('token'),
    reset: () => undefined,
  }),
}));

const signIn = vi.spyOn(supabase.auth, 'signInWithPassword');
const change = vi.spyOn(supabase.auth, 'updateUser');
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => screen.getByRole('button', { name: 'Save new password' }) as HTMLButtonElement;

beforeEach(() => {
  signIn.mockResolvedValue({ data: {}, error: null } as never);
  change.mockResolvedValue({ data: {}, error: null } as never);
  render(
    <MemoryRouter initialEntries={['/me/password']}>
      <ToastProvider>
        <Routes>
          <Route path="/me/password" element={<ChangePassword />} />
          <Route path="/me" element={<p>me page</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const fill = (current: string, next: string) => {
  type('Current password', current);
  type('New password', next);
  type('Confirm new password', next);
};

it('can be saved only when every field is right, and says at once what is not', () => {
  type('Current password', 'oldoldold');
  type('New password', 'longenough');
  const confirm = screen.getByLabelText('Confirm new password');
  fireEvent.focus(confirm);
  type('Confirm new password', 'long');
  expect(screen.queryByText("The passwords don't match.")).toBeNull();
  type('Confirm new password', 'lonk');
  expect(screen.getByText("The passwords don't match.")).toBeTruthy();
  expect(save().disabled).toBe(true);
  type('Confirm new password', 'longenough');
  expect(save().disabled).toBe(false);
});

it('checks the current password, saves and goes back', async () => {
  fill('oldoldold', 'longenough');
  fireEvent.click(save());
  await screen.findByText('me page');
  expect(change).toHaveBeenCalledWith({ password: 'longenough', current_password: 'oldoldold' });
  expect(screen.getByText(/Password updated/)).toBeTruthy();
});

it('changes nothing when the current password is wrong', async () => {
  signIn.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials' } } as never);
  fill('wrong', 'longenough');
  fireEvent.click(save());
  await screen.findByText('Your current password is not right.');
  expect(change).not.toHaveBeenCalled();
});

it('says under the field that the new password is the old one', async () => {
  change.mockResolvedValue({ data: {}, error: { code: 'same_password' } } as never);
  fill('oldoldold', 'oldoldold');
  fireEvent.click(save());
  await waitFor(() =>
    expect(screen.getByLabelText('New password').getAttribute('aria-invalid')).toBe('true'),
  );
  expect(screen.getByText('The new password must be different from the old one.')).toBeTruthy();
});
