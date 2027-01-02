import type { Food } from './types';

// Sides, sauces and drinks that a photo often misses, found by the search.
// Not in BUILT_IN_FOODS, because that list goes into the question to the AI. Values per 100 g
// fetched from USDA FoodData Central, SR Legacy (public domain, CC0) on 2027-01-02. Never edit
// a number by hand: re-fetch and update sourceRef instead.
const USDA: Food[] = [
  {
    id: 'usda-171411',
    name: 'Cooking oil',
    nameEn: 'Oil, soybean, salad or cooking',
    aliases: ['油', 'minyak', 'vegetable oil'],
    per100g: { kcal: 884, proteinG: 0, carbsG: 0, fatG: 100, fiberG: 0, sugarG: 0, sodiumMg: 0 },
    source: 'usda',
    sourceRef: 'USDA FDC 171411',
    servings: [{ label: '1 tbsp', grams: 13.6 }],
  },
  {
    id: 'usda-168556',
    name: 'Tomato ketchup',
    nameEn: 'Catsup',
    aliases: ['番茄酱', 'sos tomato', 'sauce'],
    per100g: {
      kcal: 101,
      proteinG: 1.04,
      carbsG: 27.4,
      fatG: 0.1,
      fiberG: 0.3,
      sugarG: 21.27,
      sodiumMg: 907,
    },
    source: 'usda',
    sourceRef: 'USDA FDC 168556',
    servings: [{ label: '1 tbsp', grams: 17 }],
  },
  {
    id: 'usda-174852',
    name: 'Cola',
    nameEn: 'Beverages, carbonated, cola, regular',
    aliases: ['汽水', 'soft drink', 'coke'],
    per100g: {
      kcal: 42,
      proteinG: 0,
      carbsG: 10.36,
      fatG: 0.25,
      fiberG: 0,
      sugarG: 9.94,
      sodiumMg: 3,
    },
    source: 'usda',
    sourceRef: 'USDA FDC 174852',
    // 30.7 g per fl oz in the same record.
    servings: [{ label: '1 can (320 ml)', grams: 332 }],
  },
];

// SG FoodID (see foodsSg.ts for its licence), copied unchanged per 100 g edible portion from the
// database on 2027-01-02. The weight is one serving as it gives it, cucumber excepted: 5 slices.
export const SG_EXTRA_ACCESSED = '2027-01-02';

type Row = [
  crId: string,
  name: string,
  nameEn: string,
  aliases: string,
  serving: string,
  grams: number,
  source: 'lab analysis' | 'calculated' | 'borrowed' | 'label',
  year: number,
  kcal: number,
  protein: number,
  fat: number,
  carbs: number,
];

// prettier-ignore
const SG: Row[] = [
  ['D09010039', 'Kopi O', 'Kopi O', 'black coffee,咖啡', '1 cup', 250, 'calculated', 2026, 31, 0.23, 0, 7.57],
  ['D09010035', 'Kopi (with milk)', 'Kopi', 'coffee,咖啡', '1 cup', 250, 'calculated', 2026, 77, 0.65, 2.18, 13.73],
  ['D09020075', 'Teh tarik', 'Teh Tarik', 'milk tea,奶茶', '1 cup', 150, 'lab analysis', 2023, 48, 0.6, 1.56, 7.88],
  ['D09020071', 'Teh O', 'Teh O', 'black tea,红茶', '1 cup', 250, 'calculated', 2026, 19, 0, 0, 4.85],
  ['D09020133', 'Iced teh O', 'Iced Teh O', 'teh o ais,iced tea,冰红茶', '1 glass', 400, 'calculated', 2026, 15, 0, 0, 3.76],
  ['D04020015', 'Iced Milo', 'Iced Milo', 'milo ais', '1 glass', 400, 'calculated', 2026, 72, 1.24, 1.89, 12.66],
  ['D04020016', 'Milo', 'Milo', 'hot milo', '1 cup', 250, 'calculated', 2026, 93, 1.6, 2.44, 16.32],
  ['D03070018', 'Lime juice', 'Lime juice/calamansi drink', 'limau,calamansi,酸柑', '1 glass', 250, 'label', 2025, 45, 0.06, 0.01, 11.35],
  ['D05010003', 'Barley drink', 'Barley drink', 'barli,薏米', '1 glass', 400, 'calculated', 2026, 32, 0.13, 0, 7.78],
  ['F01050005', 'Fried egg', 'Fried egg', 'telur mata,荷包蛋', '1 pc', 39, 'lab analysis', 2025, 234, 15.75, 18.15, 1.22],
  ['F10050008', 'Sambal', 'Sambal chilli sauce (Nasi lemak)', 'chilli,辣椒酱', '1 serving', 31, 'lab analysis', 2025, 218, 3.51, 9.5, 27.63],
  ['F07020045', 'Ikan bilis and peanuts', 'Ikan bilis and peanuts (Nasi lemak)', 'anchovies,kacang,江鱼仔', '1 serving', 29, 'lab analysis', 2025, 391, 24.25, 29.2, 4.29],
  ['F10040003', 'Curry gravy', 'Chicken curry gravy', 'kuah kari,咖喱', '1 serving', 47, 'lab analysis', 2025, 105, 3.95, 8.8, 2],
  ['F09010009', 'Dhal curry', 'Dhal curry', 'dal,扁豆', '1 serving', 100, 'lab analysis', 2025, 93, 3.79, 5, 6.43],
  ['F14080026', 'Sambal kangkung', 'Sambal kangkong', 'kangkong,kangkung belacan,蕹菜', '1 serving', 100, 'lab analysis', 2010, 132, 3.1, 10.3, 6.6],
  ['F14080045', 'Stir-fried sawi', 'Stir fried chye sim', 'sawi,vegetables,青菜', '1 serving', 100, 'lab analysis', 2010, 140, 2.82, 13.01, 3.45],
  ['F14040005', 'Cucumber', 'Cucumber', 'timun', '5 slices', 30, 'borrowed', 2025, 15, 0.65, 0.11, 3.63],
  ['F03040010', 'Fried fish ball', 'Fried fish ball', 'bebola ikan', '1 pc', 36, 'lab analysis', 2026, 75, 10.3, 1.4, 5.38],
  ['F03060014', 'Fried wantan', 'Fried wanton (pork & prawn)', 'wonton,wanton', '1 pc', 20, 'lab analysis', 2010, 424, 11.7, 29.9, 26.9],
  ['F05100063', 'Ketupat', 'Ketupat', 'nasi himpit', '1 pc', 95, 'lab analysis', 2010, 92, 2.3, 0, 20.8],
  ['F10030001', 'Mayonnaise', 'Mayonnaise, regular', 'mayo,沙拉酱', '1 tbsp', 15, 'borrowed', 2025, 371, 0.9, 32.3, 19.9],
  ['F14060007', 'French fries', 'French fries', 'chips,kentang goreng', '1 serving', 115, 'lab analysis', 2025, 327, 4.12, 19.8, 31.13],
  ['F14080009', 'Coleslaw', 'Coleslaw', 'salad', '1 serving', 100, 'lab analysis', 2018, 115, 0.75, 9.62, 6.41],
  ['F10010007', 'Kaya', 'Kaya jam', 'jam', '1 tbsp', 15, 'lab analysis', 2010, 315, 3.88, 11.98, 47.85],
];

export const EXTRA_FOODS: Food[] = [
  ...USDA,
  ...SG.map(
    ([
      crId,
      name,
      nameEn,
      aliases,
      label,
      grams,
      from,
      year,
      kcal,
      proteinG,
      fatG,
      carbsG,
    ]): Food => ({
      id: `sg-${crId}`,
      name,
      nameEn,
      aliases: aliases.split(','),
      per100g: { kcal, proteinG, carbsG, fatG },
      source: 'sgfoodid',
      sourceRef: `SG FoodID ${crId} (${from === 'borrowed' || from === 'label' ? '' : `${from}, `}${year})`,
      servings: [{ label, grams }],
    }),
  ),
];
