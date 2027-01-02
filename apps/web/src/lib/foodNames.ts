import { getLang, t } from './i18n';
import { ZH } from './zh';

// Foods are stored under their English name. The names, descriptions and servings of the foods
// shipped with the app have a Chinese text here; photos come back from the AI with both names;
// what a person typed stays as typed.
export const FOODS_ZH: Record<string, string> = {
  'Nasi lemak (fried fish set)': '椰浆饭（炸鱼套餐）',
  'Nasi lemak (chicken cutlet set)': '椰浆饭（鸡扒套餐）',
  'Nasi lemak (fried chicken wing set)': '椰浆饭（炸鸡翅套餐）',
  'Nasi lemak (rice only)': '椰浆饭（只有饭）',
  'Roti canai (plain)': '印度煎饼（原味）',
  'Roti telur (with egg)': '鸡蛋印度煎饼',
  'Roti canai (2 pieces with curry)': '印度煎饼（2 片配咖喱）',
  'Hainanese chicken rice (steamed)': '海南鸡饭（白切鸡）',
  'Roast chicken rice': '烧鸡饭',
  'Soy sauce chicken rice': '酱油鸡饭',
  'Chicken rice (rice only)': '鸡油饭（只有饭）',
  'Chicken satay': '鸡肉沙爹',
  'Beef satay': '牛肉沙爹',
  'Mutton satay': '羊肉沙爹',
  'Satay sauce': '沙爹酱',
  'Nasi goreng': '马来炒饭',
  'Fried rice (home style)': '家常炒饭',
  'Nasi pattaya (omelette fried rice)': '蛋包饭（Nasi pattaya）',
  'Char kway teow': '炒粿条',
  'Curry laksa': '咖喱叻沙',
  'Penang assam laksa': '槟城亚参叻沙',
  'Wantan mee (dry)': '干捞云吞面',
  'Wantan mee (soup)': '云吞汤面',
  'Mee goreng mamak': '嘛嘛炒面',
  'Beef rendang': '仁当牛肉',
  'Chicken rendang': '仁当鸡',
  'Mutton rendang': '仁当羊肉',
  'White rice (cooked)': '白饭（熟）',
  'Chicken breast (roasted, skinless)': '鸡胸肉（烤，去皮）',
  'Boiled egg': '水煮蛋',
  'Egg (raw)': '鸡蛋（生）',
  'Firm tofu': '硬豆腐',
  'Salmon (farmed, baked)': '三文鱼（养殖，烤）',
  'Cooking oil': '食用油',
  'Kopi O': '咖啡乌',
  'Kopi (with milk)': '咖啡（加奶）',
  'Teh tarik': '拉茶',
  'Teh O': '茶乌',
  'Iced teh O': '冰茶乌',
  'Iced Milo': '冰美禄',
  Milo: '美禄',
  'Lime juice': '酸柑水',
  'Barley drink': '薏米水',
  'Fried egg': '煎蛋',
  Sambal: '参巴辣椒酱',
  'Ikan bilis and peanuts': '江鱼仔和花生',
  'Curry gravy': '咖喱汁',
  'Dhal curry': '扁豆咖喱',
  'Sambal kangkung': '参巴蕹菜',
  'Stir-fried sawi': '炒菜心',
  Cucumber: '黄瓜',
  'Fried fish ball': '炸鱼丸',
  'Fried wantan': '炸云吞',
  Ketupat: '马来饭团',
  Mayonnaise: '蛋黄酱',
  'French fries': '薯条',
  Coleslaw: '凉拌包菜丝',
  Kaya: '咖椰',
  '1 cup': '1 杯',
  '1 glass': '1 大杯',
  '1 pc': '1 个',
  '5 slices': '5 片',
  'Tomato ketchup': '番茄酱',
  Cola: '可乐汽水',
  '1 can (320 ml)': '1 罐（320 毫升）',
  '1 plate': '1 盘',
  '1 bowl': '1 碗',
  '1 piece': '1 片',
  '1 serving': '1 份',
  '1 stick': '1 串',
  '1 tbsp': '1 汤匙',
  'Coconut rice with fish, fried egg, deep-fried ikan bilis and peanuts, served with sambal':
    '椰浆饭配鱼、煎蛋、炸江鱼仔和花生，附参巴辣椒酱',
  'Coconut rice with deep-fried chicken cutlet, fried egg, deep-fried ikan bilis and peanuts, served with sambal':
    '椰浆饭配炸鸡扒、煎蛋、炸江鱼仔和花生，附参巴辣椒酱',
  'Coconut rice with deep-fried chicken wing, fried egg, deep-fried ikan bilis and peanuts, served with sambal':
    '椰浆饭配炸鸡翅、煎蛋、炸江鱼仔和花生，附参巴辣椒酱',
  'Long grain rice steamed with coconut milk': '用椰浆蒸的长粒米饭',
  'Layered unleavened Indian pan-fried bread, cooked on hot plate, with ghee':
    '用印度酥油在铁板上煎的千层薄饼，不发酵',
  'Indian-style pan-fried flaky bread, made of flour, salt, ghee and egg':
    '用面粉、盐、印度酥油和鸡蛋做的印度酥煎饼',
  'Two pieces of flaky pan-fried Indian flatbread served with curry': '两片印度酥煎饼，配咖喱',
  'Poached chicken meat cooked with ginger slices, green onions, garlic cloves, served with fragrant rice, accompanied by cucumber and chilli':
    '用姜片、青葱和蒜瓣浸煮的鸡肉，配香饭、黄瓜和辣椒',
  'Fragrant rice served with roasted chicken, accompanied by cucumber': '香饭配烧鸡和黄瓜',
  'Rice served with braised chicken in soy sauce': '白饭配酱油焖鸡',
  'Fragrant rice cooked with ginger and garlic, from steamed chicken rice':
    '白切鸡饭的香饭，用姜和蒜煮成',
  'Barbequed, skinless, boneless chicken skewered on stick': '去皮去骨的鸡肉串，炭烤',
  'Grilled marinated beef skewers': '腌过的烤牛肉串',
  'Barbequed skewered mutton meat seasoned in spices': '用香料腌过的烤羊肉串',
  'Rich peanut-based dipping sauce with spices, served with satay skewers':
    '配沙爹吃的浓花生香料蘸酱',
  'Malay-style stir-fried rice with eggs, mixed vegetables, tomato sauce and cucumber':
    '马来式炒饭，加鸡蛋、杂菜、番茄酱和黄瓜',
  'Rice stir-fried with mixed vegetables and basic seasonings': '白饭加杂菜和简单调味炒成',
  'Malay-style fried rice stir-fried with chilli, mutton, prawn, pea, cucumber and mixed vegetable, wrapped in egg omelette':
    '马来式炒饭，加辣椒、羊肉、虾、青豆、黄瓜和杂菜，用蛋皮包着',
  'Mixture of broad, flat rice noodles and yellow noodles stir-fried with cockles, Chinese sausage, sliced fishcake, vegetables and egg in sweet dark soy sauce':
    '粿条和黄面，加血蛤、腊肠、鱼饼、蔬菜和鸡蛋，用甜黑酱油炒成',
  'Boiled thick rice vermicelli served with thick coconut milk soup, beancurd, cockles and fishcake':
    '粗米粉配浓椰浆汤，加豆腐、血蛤和鱼饼',
  'Boiled thick rice noodles with fish in tamarind gravy': '粗米粉配鱼肉和亚参汤汁',
  'Boiled egg noodles with 3 boiled minced pork wanton dumplings, sliced char siew, vegetables, topped with lard':
    '鸡蛋面配 3 粒猪肉云吞、叉烧片和蔬菜，加猪油',
  '3 minced pork wanton dumplings with boiled noodles, sliced char siew and vegetables in soup':
    '汤面配 3 粒猪肉云吞、叉烧片和蔬菜',
  'Yellow noodles stir-fried with egg and tomato sauce, served with cucumber':
    '黄面加鸡蛋和番茄酱炒成，配黄瓜',
  'Malay-style spicy, rich and creamy beef stew made by simmering beef with coconut milk and spices':
    '牛肉用椰浆和香料慢炖，马来式，香浓带辣',
  'Chicken simmered with spices and coconut milk': '鸡肉用香料和椰浆慢煮',
  'Mutton, lean, stewed in a coconut and chilli gravy': '瘦羊肉用椰浆和辣椒汁炖煮',
};

/** A shipped food text (name, description, serving) in the app's language. */
export const foodText = (en: string): string => (getLang() === 'zh' ? (FOODS_ZH[en] ?? en) : en);

/** The name of a food, a logged meal or a photo result in the app's language. */
export function foodName(f: { name: string; nameZh?: string }): string {
  return getLang() === 'zh' ? (FOODS_ZH[f.name] ?? f.nameZh ?? f.name) : f.name;
}

/** Where the numbers come from, e.g. "SG FoodID F05100133 (lab analysis, 2025)". */
export function sourceText(ref: string): string {
  return ref
    .replace('AI photo estimate', t('AI photo estimate'))
    .replace('lab analysis', t('lab analysis'))
    .replace('calculated', t('calculated'));
}

const MEAL_NAMES = ['Tea time', 'Supper', 'Drink', 'Snack', 'Fruit'];

/** A name given to a snack: the ones offered as buttons follow the language. */
export function mealName(label: string): string {
  const en = MEAL_NAMES.find((n) => n === label || ZH[n] === label);
  return en ? t(en) : label;
}
