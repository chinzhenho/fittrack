import { afterEach, describe, expect, it } from 'vitest';
import { BUILT_IN_FOODS } from '../data/foods';
import { EXTRA_FOODS } from '../data/foodsExtra';
import { FOODS_ZH, foodName, mealName, sourceText } from './foodNames';
import { setLang } from './i18n';

afterEach(() => setLang('en'));

describe('food texts', () => {
  it('has Chinese for every shipped name, description and serving', () => {
    const texts = [...BUILT_IN_FOODS, ...EXTRA_FOODS].flatMap((f) => [
      f.name,
      ...(f.description ? [f.description] : []),
      ...(f.servings ?? []).map((s) => s.label),
    ]);
    expect(texts.filter((x) => !FOODS_ZH[x])).toEqual([]);
  });
  it('follows the language and leaves typed names alone', () => {
    const ai = { name: 'Fried chicken', nameZh: '炸鸡' };
    expect(foodName(ai)).toBe('Fried chicken');
    expect(mealName('下午茶')).toBe('Tea time');
    setLang('zh');
    expect(foodName(ai)).toBe('炸鸡');
    expect(foodName({ name: 'Satay sauce' })).toBe('沙爹酱');
    expect(foodName({ name: "Mum's soup" })).toBe("Mum's soup");
    expect(mealName('Tea time')).toBe('下午茶');
    expect(sourceText('SG FoodID F1 (lab analysis, 2025)')).toBe('SG FoodID F1 (实验室分析, 2025)');
  });
});
