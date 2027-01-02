import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { App } from './App';
import { getState, replaceState } from './data/store';
import { emptyState, type Profile } from './data/types';
import { chosenLang, getLang, rememberChoice, setLang } from './lib/i18n';

const profile = (language: 'en' | 'zh') =>
  ({
    sex: 'male',
    birthDate: '1995-05-01',
    heightCm: 175,
    activity: 'light',
    goal: 'maintain',
    language,
  }) as unknown as Profile;
// The account's records arrive after logging in.
const arrive = (language: 'en' | 'zh') =>
  act(() => replaceState({ ...emptyState, profile: profile(language), ownerId: 'u1' }));

afterEach(() => {
  cleanup();
  replaceState(emptyState);
  setLang('en');
});

it('keeps the language tapped before logging in, and saves it with the account', () => {
  setLang('en');
  rememberChoice('en');
  window.history.pushState({}, '', '/legal/credits');
  render(<App />);
  arrive('zh');
  expect(getLang()).toBe('en');
  expect(getState().profile?.language).toBe('en');
  expect(chosenLang()).toBeNull(); // used once
});

it("takes the account's language when none was tapped", () => {
  setLang('en');
  window.history.pushState({}, '', '/legal/credits');
  render(<App />);
  arrive('zh');
  expect(getLang()).toBe('zh');
  expect(getState().profile?.language).toBe('zh');
});
