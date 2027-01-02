import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it } from 'vitest';
import { Picker } from './Picker';

afterEach(cleanup);

const OPTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'].map((x) => ({ value: x, label: x }));

function Meals() {
  const [value, setValue] = useState('Lunch');
  return (
    <Picker label="Meal" value={value} options={OPTIONS} onChange={setValue} className="">
      {value}
    </Picker>
  );
}

it('opens a list, marks the chosen one and closes after a tap', () => {
  render(<Meals />);
  const button = screen.getByRole('combobox', { name: 'Meal' });
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.click(button);
  expect(screen.getByRole('option', { selected: true }).textContent).toBe('Lunch');
  fireEvent.click(screen.getByRole('option', { name: 'Dinner' }));
  expect(button.textContent).toBe('Dinner');
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.click(button);
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole('listbox')).toBeNull();
});

it('works with the keyboard alone', () => {
  render(<Meals />);
  const button = screen.getByRole('combobox', { name: 'Meal' });
  const press = (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(button, { key }));
  press('ArrowDown', 'ArrowDown', 'Enter');
  expect(button.textContent).toBe('Dinner');
  press('ArrowDown', 'Home', 'Escape');
  expect(button.textContent).toBe('Dinner'); // closed without choosing
  press('ArrowDown', 's', 'Enter');
  expect(button.textContent).toBe('Snacks');
});
