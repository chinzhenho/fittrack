import { expect, it } from 'vitest';
import { authErrorMessage } from './auth';

it('says why a password was refused', () => {
  const m = (code: string, message: string, reasons?: string[]) =>
    authErrorMessage({ code, message, reasons });
  // The old password again, with and without its code.
  const same = 'New password should be different from the old password.';
  expect(m('same_password', same)).toMatch(/different from the old/);
  expect(m('', same)).toMatch(/different from the old/);
  expect(m('weak_password', 'Password is known to be weak and easy to guess', ['pwned'])).toMatch(
    /data leak/,
  );
  expect(m('weak_password', 'Password should be at least 10 characters.', ['length'])).toBe(
    'The password needs at least 10 characters.',
  );
  expect(
    m(
      'weak_password',
      'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789.',
      ['characters'],
    ),
  ).toBe('The password also needs: a lowercase letter, a capital letter, a number.');
});
