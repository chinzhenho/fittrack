import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';
import { ToastProvider } from './components/Toast';
import { getState, replaceState } from './data/store';
import { emptyState } from './data/types';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </MemoryRouter>,
  );
}

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }));
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
/** The birth date in the calendar: a year, a month, then the day. */
const born = (year: string, month: string, day: string) => {
  expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
  for (const name of [year, month, `${day} ${month} ${year}`])
    fireEvent.click(screen.getByRole('button', { name }));
};
const agree = () => {
  fireEvent.click(screen.getByLabelText("I'm 18 or older"));
  fireEvent.click(screen.getByLabelText(/I agree that EatHealthee uses/));
};

beforeEach(() => replaceState(emptyState));
afterEach(cleanup);

describe('app flow', () => {
  it('sends new visitors to the welcome page with sign-up, log-in and guest options', async () => {
    renderAt('/today');
    expect(await screen.findByRole('heading', { name: 'EatHealthee' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Get started' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'I already have an account' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Try it without an account/ })).toBeTruthy();
  });

  it('validates the sign-up form before contacting the server', async () => {
    // Stand-in for Cloudflare's human check, still waiting for its answer.
    window.turnstile = { render: () => 'widget', remove: () => {} };
    renderAt('/signup');
    const submit = (await screen.findByRole('button', {
      name: 'Sign up',
    })) as HTMLButtonElement;
    change('Email', 'not-an-email');
    change('Password', 'short');
    expect(screen.getByText('Enter a valid email.')).toBeTruthy();
    expect(screen.getByText('At least 8 characters')).toBeTruthy();
    expect(submit.disabled).toBe(true);
    change('Email', 'a@example.com');
    change('Password', 'longenough1');
    change('Confirm password', 'different1');
    expect(screen.getByText("The passwords don't match.")).toBeTruthy();
    change('Confirm password', 'longenough1');
    expect(submit.disabled).toBe(true); // consent not given yet
    fireEvent.click(screen.getByLabelText(/I agree to the/));
    // The human check runs by itself and never holds the button back.
    expect(submit.disabled).toBe(false);
    delete window.turnstile;
  });

  it('requires consent before continuing', () => {
    renderAt('/onboarding');
    const button = screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    agree();
    expect(button.disabled).toBe(false);
  });

  it('completes onboarding with spec case A and logs a food', async () => {
    renderAt('/onboarding');
    agree();
    next();
    pick('Lose fat');
    next();
    pick('Male');
    next();
    born('1996', 'Jan', '1');
    next();
    change('Height (cm)', '175');
    next();
    change('Weight (kg)', '75');
    next();
    pick(/^Lightly/);
    next();
    tap('Skip'); // target weight
    pick(/0.5% of body weight a week/);
    next();
    tap('None of these');
    expect(screen.getAllByText(/1,920/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));

    const s = getState();
    expect(s.profile?.goal).toBe('fat_loss');
    expect(s.targets[0]).toMatchObject({
      caloriesKcal: 1920,
      proteinG: 120,
      fatG: 53,
      carbsG: 241,
      reason: 'initial',
    });
    expect(s.weights[0]?.weightKg).toBe(75);
    expect(screen.getByText(/left today/)).toBeTruthy();

    cleanup();
    renderAt('/diary/add?meal=lunch');
    // Manual entry from a nutrition label (tofu, per 100 g), then 150 g logged.
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }));
    change('Name', 'Firm tofu');
    change('Calories', '144');
    change('Protein', '17.3');
    change('Carbs', '2.78');
    change('Fat', '8.72');
    fireEvent.click(screen.getByRole('button', { name: 'Save and choose' }));
    change('Amount', '150');
    fireEvent.click(screen.getByRole('button', { name: 'Add to Lunch' }));
    const meal = getState().meals[0];
    expect(meal).toMatchObject({ meal: 'lunch', grams: 150, name: 'Firm tofu' });
    expect(meal?.nutrients.kcal).toBeCloseTo(216, 10);

    // The food now appears under Recently eaten and can be logged again in one tap.
    cleanup();
    renderAt('/diary/add?meal=dinner');
    fireEvent.click(screen.getByRole('button', { name: /^Firm tofu/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add to Dinner' }));
    expect(getState().meals.filter((m) => m.name === 'Firm tofu')).toHaveLength(2);
  });

  it('shows the safety refusal for an underweight fat-loss goal', () => {
    renderAt('/onboarding');
    agree();
    next();
    pick('Lose fat');
    next();
    pick('Female');
    next();
    born('2000', 'May', '5');
    next();
    change('Height (cm)', '169.6');
    next();
    change('Weight (kg)', '51.5');
    next();
    pick(/^Sedentary/);
    next();
    tap('Skip');
    pick(/0.5% of body weight a week/);
    next();
    tap('None of these');
    expect(screen.getByText('Fat loss is not recommended right now')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Get started' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('asks for neither a target weight nor a pace when the weight should stay', () => {
    renderAt('/onboarding');
    agree();
    next();
    expect(screen.getByText('1 / 10')).toBeTruthy();
    pick('Maintain weight');
    expect(screen.getByText('1 / 8')).toBeTruthy();
  });

  it('does not let anyone under 18 go on', () => {
    renderAt('/onboarding');
    agree();
    next();
    pick('Maintain weight');
    next();
    pick('Prefer not to say');
    next();
    born('2015', 'Jan', '1');
    expect(screen.getByText(/age must be 18 to 100/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('opens the privacy policy and the terms', () => {
    renderAt('/legal/privacy');
    expect(screen.getByRole('heading', { name: 'Privacy at a glance' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/diet preferences/i);
    cleanup();
    renderAt('/legal/terms');
    expect(screen.getByRole('heading', { name: /Not medical advice/ })).toBeTruthy();
  });
});
