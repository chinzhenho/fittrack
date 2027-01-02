import { describe, expect, it } from 'vitest';
import { foodKind } from './foodKind';

describe('food kinds', () => {
  it('reads the kind from the food name, English or Chinese', () => {
    expect(foodKind('Coca-Cola (medium)')).toBe('coldDrink');
    expect(foodKind('Kopi O, no sugar')).toBe('hotDrink');
    expect(foodKind('Char kway teow')).toBe('noodles');
    expect(foodKind('Roti canai (plain)')).toBe('flatbread');
    expect(foodKind('Sirloin steak')).toBe('meat'); // not tea
    expect(foodKind('Mi goreng')).toBe('noodles');
    expect(foodKind('虾饺')).toBe('dumplings');
    expect(foodKind('麦香鸡汉堡')).toBe('bun');
    expect(foodKind('Something new')).toBe('plate');
  });
});
