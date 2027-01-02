import { addDays } from '@fittrack/engine';
import { localToday } from '../lib/dates';
import { nutrientsFor } from '../logic/nutrition';
import { planFor, targetFromPlan } from '../logic/targets';
import { BUILT_IN_FOODS } from './foods';
import { emptyState, type AppState, type MealItem, type MealType, type Profile } from './types';

const DAYS = 150;

type Dish = [
  name: string,
  nameZh: string,
  grams: number,
  kcal: number,
  p: number,
  c: number,
  f: number,
];

// Everyday things that are not in the food list: rough figures for a portion, only for show.
const BREAKFAST: Dish[] = [
  ['Kaya toast with half-boiled eggs', '咖椰吐司配半生熟蛋', 170, 380, 15, 41, 17],
  ['Oats with milk and banana', '牛奶香蕉燕麦', 320, 340, 13, 58, 7],
  ['Wholemeal sandwich with egg', '全麦鸡蛋三明治', 160, 330, 16, 32, 15],
  ['Soya milk and youtiao', '豆浆油条', 330, 350, 12, 38, 16],
];
const LIGHT: Dish[] = [
  ['Sliced fish soup with rice', '鱼片汤配饭', 520, 420, 32, 56, 7],
  ['Economy rice (chicken, two vegetables)', '杂菜饭（鸡肉、两样菜）', 430, 560, 30, 66, 19],
  ['Yong tau foo soup', '酿豆腐汤', 480, 380, 24, 34, 16],
  ['Grilled chicken salad', '烤鸡沙拉', 330, 360, 34, 18, 17],
  ['Tomato egg with rice', '番茄炒蛋饭', 400, 510, 19, 70, 16],
];
const SNACKS: Dish[] = [
  ['Teh tarik', '拉茶', 250, 150, 4, 22, 5],
  ['Kopi O', '咖啡乌', 240, 50, 0.5, 12, 0],
  ['Apple', '苹果', 180, 94, 0.5, 25, 0.3],
  ['Papaya', '木瓜', 200, 86, 1, 22, 0.5],
  ['Curry puff', '咖喱角', 80, 250, 5, 25, 14],
  ['Greek yogurt', '希腊酸奶', 150, 146, 13, 6, 7.5],
];
const LOCAL = [
  'sg-F05100133',
  'sg-F05060020',
  'sg-F05060073',
  'sg-F05100085',
  'sg-F05060134',
  'sg-F05100083',
  'sg-F05060093',
  'sg-F05100112',
  'sg-F05030010',
];

/** Five months of invented records up to `now`, ending in the middle of today. */
export function sampleState(now: Date): AppState {
  // The same numbers every time, so two visits can be compared.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)]!;

  const today = localToday(now);
  const first = addDays(today, -DAYS);
  const at = (date: string, time: string) => new Date(`${date}T${time}:00`).toISOString();

  const profile: Profile = {
    nickname: 'Demo',
    formulaSex: 'female',
    birthDate: `${Number(today.slice(0, 4)) - 29}-04-12`,
    heightCm: 163,
    activityLevel: 'light',
    goal: 'fat_loss',
    ratePctPerWeek: 0.5,
    targetWeightKg: 58,
    goalStartDate: first,
    dietTags: [],
    screening: { pregnantOrLactating: false, eatingDisorderHistory: false, kidneyDisease: false },
    hideNumbers: false,
    consentedAt: at(first, '08:00'),
  };

  const meals: MealItem[] = [];
  const add = (date: string, meal: MealType, time: string, dish: Dish | string, label?: string) => {
    const base = {
      id: `sample-${meals.length}`,
      date,
      meal,
      createdAt: at(date, time),
      ...(label && { label }),
    };
    if (typeof dish === 'string') {
      const food = BUILT_IN_FOODS.find((f) => f.id === dish)!;
      const grams = Math.round((food.servings?.[0]?.grams ?? 100) * pick([0.75, 1, 1]));
      meals.push({
        ...base,
        foodId: food.id,
        name: food.name,
        grams,
        nutrients: nutrientsFor(food.per100g, grams),
        sourceRef: food.sourceRef,
      });
      return;
    }
    const [name, nameZh, usual, kcal, p, c, f] = dish;
    const k = pick([1, 1.1, 1.2, 1.35]);
    meals.push({
      ...base,
      foodId: `ai-${name}`,
      name,
      nameZh,
      grams: Math.round(usual * k),
      nutrients: { kcal: kcal * k, proteinG: p * k, carbsG: c * k, fatG: f * k },
      sourceRef: 'AI photo estimate (sample)',
    });
  };

  const weights: AppState['weights'] = [];
  const weightOn = (i: number) => 68.4 - 6.1 * (i / DAYS) ** 0.85;
  for (let i = 0; i <= DAYS; i++) {
    const date = addDays(first, i);
    const isToday = i === DAYS;
    // Forgotten days now and then, but none in the last twelve.
    if (i < DAYS - 12 && random() < 0.08) continue;
    add(date, 'breakfast', '08:10', pick(BREAKFAST));
    if (random() < 0.4) add(date, 'breakfast', '08:15', SNACKS[1]!);
    if (!isToday || now.getHours() >= 12)
      add(date, 'lunch', '12:40', random() < 0.55 ? pick(LOCAL) : pick(LIGHT));
    if (!isToday) {
      if (random() < 0.6) add(date, 'snack', '16:00', pick(SNACKS), 'Tea time');
      add(date, 'dinner', '19:20', random() < 0.2 ? pick(LOCAL) : pick(LIGHT));
      if (random() < 0.35) add(date, 'dinner', '19:40', pick(SNACKS.slice(2, 4)));
    }
    if (i === 0 || (i % 3 === 1 && !isToday)) {
      weights.push({
        id: `sample-w${i}`,
        date,
        measuredAt: at(date, '07:20'),
        weightKg: Math.round((weightOn(i) + (random() - 0.5) * 0.7) * 10) / 10,
        ...(i % 15 === 1 && { waistCm: Math.round((82 - 6 * (i / DAYS)) * 2) / 2 }),
      });
    }
  }

  // The plan is worked out again every 50 days, as the app suggests after 2 kg.
  const targets = [0, 50, 100].flatMap((i) => {
    const date = addDays(first, i);
    const kg = Math.round(weightOn(i) * 10) / 10;
    const r = planFor(profile, kg, date);
    return r.ok
      ? [
          targetFromPlan(
            r.plan,
            {
              id: `sample-t${i}`,
              effectiveFrom: date,
              createdAt: at(date, '08:00'),
              reason: i ? 'profile_change' : 'initial',
            },
            kg,
          ),
        ]
      : [];
  });

  return {
    ...emptyState,
    updatedAt: now.toISOString(),
    ownerId: 'demo',
    profile,
    meals,
    weights,
    targets,
    customFoods: [
      {
        id: 'sample-food',
        name: 'Protein shake',
        nameZh: '蛋白奶昔',
        nameEn: 'Protein shake',
        aliases: [],
        per100g: { kcal: 62, proteinG: 9.5, carbsG: 3.6, fatG: 1.1 },
        source: 'user',
        sourceRef: 'User entry (food label)',
        servings: [{ label: '1 serving', grams: 300 }],
      },
    ],
    monthlyJoined: [today.slice(0, 7)],
  };
}
