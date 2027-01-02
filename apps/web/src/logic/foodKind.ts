// The kind of a food, read from its name: it decides how the food is counted (bowls, cups, pieces).

export type FoodKind =
  | 'plate'
  | 'rice'
  | 'noodles'
  | 'soup'
  | 'flatbread'
  | 'toast'
  | 'bun'
  | 'dumplings'
  | 'hotDrink'
  | 'coldDrink'
  | 'fruit'
  | 'veg'
  | 'chicken'
  | 'satay'
  | 'meat'
  | 'fish'
  | 'egg'
  | 'tofu'
  | 'cake';

/** First match wins, so the more particular names come first. English, Malay and Chinese. */
const RULES: [RegExp, FoodKind][] = [
  [/nasi lemak|椰浆饭|banana leaf|nasi kerabu/i, 'rice'],
  [/fried rice|nasi goreng|炒饭|biryani|briyani|claypot rice/i, 'rice'],
  [/porridge|congee|oat|cereal|yogh?urt|粥|麦片|酸奶/i, 'soup'],
  [/satay|沙爹|沙嗲|skewer|kebab/i, 'satay'],
  [
    /roti|canai|prata|thosai|tosai|dosa|chapati|naan|murtabak|pancake|pizza|煎饼|印度煎饼/i,
    'flatbread',
  ],
  [/laksa|soup|sup |soto|ramen|tom ?yam|prawn mee|bak kut teh|叻沙|汤|拉面|肉骨茶/i, 'soup'],
  [/burger|sandwich|汉堡|三明治|\bbun\b|bread roll/i, 'bun'],
  [/pau\b|bao\b|dumpling|dim ?sum|siew mai|wan ?ton$|包子|饺|点心|烧卖/i, 'dumplings'],
  [
    /noodle|\bmee\b|mee |mi goreng|maggi|kway teow|kuey teow|bee ?hoon|hor fun|pasta|spaghetti|面|粿条|河粉|米粉/i,
    'noodles',
  ],
  [/toast|kaya|bread|多士|吐司|面包/i, 'toast'],
  [
    /\biced?\b|\bais\b|\bpeng\b|cola|juice|soda|bubble|milo|soy ?a? milk|smoothie|冰|汁|可乐|奶茶|豆浆/i,
    'coldDrink',
  ],
  [/kopi|coffee|\bteh\b|\btea\b|latte|cappuccino|milk|咖啡|茶|牛奶/i, 'hotDrink'],
  [
    /chicken rice|duck rice|char siew rice|economy rice|mixed rice|nasi |rice with|鸡饭|鸭饭|叉烧饭|杂饭|经济饭/i,
    'rice',
  ],
  [
    /kuih|cake|cookie|biscuit|chocolate|ice cream|pudding|tart|donut|doughnut|cendol|kacang|蛋糕|糕|饼|巧克力|布丁/i,
    'cake',
  ],
  [/tofu|tauhu|tempeh|bean ?curd|豆腐/i, 'tofu'],
  [/chicken|ayam|duck|wing|鸡|鸭/i, 'chicken'],
  [/salmon|fish|ikan|tuna|prawn|sotong|squid|seafood|鱼|虾|海鲜/i, 'fish'],
  [/egg|telur|omelet|蛋/i, 'egg'],
  [/beef|pork|mutton|lamb|steak|rendang|sausage|daging|\bmeat|牛|猪|羊|肉/i, 'meat'],
  [/salad|vegetable|kangkung|sayur|spinach|broccoli|cabbage|rojak|ulam|菜|沙拉/i, 'veg'],
  [
    /fruit|apple|banana|orange|mango|papaya|watermelon|grape|durian|berry|pisang|水果|苹果|香蕉|橙|芒果|西瓜|榴莲/i,
    'fruit',
  ],
  [/rice|nasi|饭/i, 'rice'],
];

export function foodKind(name: string): FoodKind {
  return RULES.find(([re]) => re.test(name))?.[1] ?? 'plate';
}
