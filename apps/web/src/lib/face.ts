/** The choices behind a drawn avatar. Kept with the profile so it can be changed later. */
export interface Face {
  skin: string;
  head: string;
  nose: string;
  hair: string;
  hairColor: string;
  /** Colour of the headscarf, hat or headband. */
  headwear: string;
  eyes: string;
  eyebrows: string;
  mouth: string;
  glasses: string;
  glassesColor: string;
  beard: string;
  earrings: string;
  clothes: string;
  clothesColor: string;
  background: string;
}

/** Glasses, beard or earrings left off. */
export const NONE = 'none';
/** A headscarf over a cap in a darker shade, so that no hair shows. */
export const HIJAB = 'hijab';

/** Everything that can be chosen: names of parts in the "Jonna" drawings, or colours. */
export const FACE_OPTIONS: Record<keyof Face, readonly string[]> = {
  skin: ['#fccca6', '#f2ba8f', '#dea569', '#cd884b', '#b5774a', '#a0643e', '#8f5740', '#7d4a38'],
  head: ['round', 'slim', 'long', 'full', 'square'],
  nose: ['soft', 'button', 'round', 'straight', 'curved', 'broad', 'wide', 'long'],
  hair: [
    'crop',
    'sidePart',
    'swoop',
    'quiff',
    'curtains',
    'mop',
    'buzz',
    'fade',
    'undercut',
    'highTop',
    'curls',
    'receding',
    'balding',
    'bald',
    'bob',
    'bobPart',
    'shag',
    'fringe',
    'long',
    'wavy',
    'halfUp',
    'ponytail',
    'lowBun',
    'topKnot',
    'spaceBuns',
    'braid',
    'twinBraids',
    'curlyBob',
    'curly',
    'afro',
    'puffs',
    'cornrows',
    'boxBraids',
    'coiledKnots',
    'locs',
  ],
  hairColor: [
    '#241d22',
    '#3c231b',
    '#65402a',
    '#9c7443',
    '#d9ad5c',
    '#9b3025',
    '#85818f',
    '#aab3c7',
  ],
  headwear: [
    '#2b824b',
    '#2b3560',
    '#2f67cd',
    '#7e5bd2',
    '#c9527c',
    '#f97d62',
    '#f6aa25',
    '#e8dccb',
    '#3a3a40',
  ],
  eyes: [
    'round',
    'lashes',
    'tapered',
    'upturned',
    'downturned',
    'happy',
    'wink',
    'aside',
    'upward',
    'asleep',
  ],
  eyebrows: ['soft', 'flat', 'bold', 'lifted', 'raised', 'worried'],
  mouth: [
    'smile',
    'content',
    'beam',
    'grin',
    'cheer',
    'laugh',
    'open',
    'smirk',
    'smilingLips',
    'smilingFullLips',
    'lips',
    'fullLips',
    'flat',
    'pout',
    'oh',
  ],
  glasses: [NONE, 'panto', 'square', 'browline', 'catEye', 'pantoShades', 'shades'],
  glassesColor: ['#1c171d', '#2f67cd', '#7e5bd2', '#d42f40', '#f6aa25'],
  beard: [
    NONE,
    'mustache',
    'walrus',
    'goatee',
    'mustacheGoatee',
    'circle',
    'chinCurtain',
    'full',
    'long',
  ],
  earrings: [NONE, 'stud', 'hoop', 'drop', 'bar', 'beads'],
  clothes: [
    'crew',
    'vee',
    'scoop',
    'tank',
    'ringer',
    'polo',
    'shirt',
    'hoodie',
    'turtleneck',
    'cardigan',
    'blazer',
    'tie',
    'bowTie',
    'kurta',
    'wrap',
    'roundCollar',
    'knitVest',
    'varsity',
    'dungarees',
    'apron',
    'scarf',
    'scrubs',
    'workVest',
    'wideStripe',
    'pinstripe',
    'grid',
    'dots',
    'zigzag',
    'block',
  ],
  clothesColor: [
    '#2b824b',
    '#1fa393',
    '#2f67cd',
    '#a4c3fb',
    '#7e5bd2',
    '#f88cb0',
    '#e53a44',
    '#f6aa25',
    '#ffffff',
    '#3a3a40',
  ],
  background: [
    '#d2f0df',
    '#cef0e9',
    '#e1e9fe',
    '#ece6fb',
    '#fde4dc',
    '#feeec5',
    '#f9e7d0',
    '#e7e8ea',
  ],
};

/** Headscarves and hats. They take the place of the hairstyle. */
export const HEADWEAR = [
  HIJAB,
  'headscarf',
  'turban',
  'headwrap',
  'headband',
  'cap',
  'capLong',
  'beanie',
  'beanieLong',
  'bucketHat',
  'bucketHatBob',
  'beret',
  'sunHat',
] as const;

export const isHeadwear = (hair: string) => (HEADWEAR as readonly string[]).includes(hair);

const base: Face = {
  skin: '#f2ba8f',
  head: 'round',
  nose: 'soft',
  hair: 'crop',
  hairColor: '#241d22',
  headwear: '#2b824b',
  eyes: 'round',
  eyebrows: 'soft',
  mouth: 'smile',
  glasses: NONE,
  glassesColor: '#1c171d',
  beard: NONE,
  earrings: NONE,
  clothes: 'crew',
  clothesColor: '#2b824b',
  background: '#d2f0df',
};

/** Ready to use, or a start for one's own. */
export const READY_FACES: readonly Face[] = [
  base,
  {
    ...base,
    hair: 'long',
    eyes: 'lashes',
    mouth: 'smilingLips',
    clothes: 'roundCollar',
    clothesColor: '#f88cb0',
    background: '#fde4dc',
  },
  {
    ...base,
    skin: '#dea569',
    hair: HIJAB,
    headwear: '#2f67cd',
    eyes: 'lashes',
    clothesColor: '#a4c3fb',
    background: '#e1e9fe',
  },
  {
    ...base,
    skin: '#cd884b',
    hair: 'quiff',
    beard: 'full',
    mouth: 'grin',
    clothes: 'kurta',
    clothesColor: '#f6aa25',
    background: '#feeec5',
  },
  {
    ...base,
    skin: '#fccca6',
    hair: 'bob',
    glasses: 'panto',
    clothes: 'cardigan',
    clothesColor: '#7e5bd2',
    background: '#ece6fb',
  },
  {
    ...base,
    hair: 'curtains',
    glasses: 'square',
    clothes: 'hoodie',
    clothesColor: '#3a3a40',
    background: '#e7e8ea',
  },
  {
    ...base,
    skin: '#a0643e',
    hair: 'curly',
    eyes: 'lashes',
    mouth: 'cheer',
    earrings: 'hoop',
    clothes: 'wrap',
    clothesColor: '#e53a44',
    background: '#f9e7d0',
  },
  {
    ...base,
    skin: '#b5774a',
    hair: 'turban',
    headwear: '#f97d62',
    beard: 'full',
    clothes: 'shirt',
    clothesColor: '#2f67cd',
    background: '#cef0e9',
  },
  {
    ...base,
    hair: 'ponytail',
    hairColor: '#65402a',
    eyes: 'happy',
    mouth: 'cheer',
    clothes: 'tank',
    clothesColor: '#1fa393',
  },
  {
    ...base,
    skin: '#fccca6',
    hair: 'sidePart',
    hairColor: '#aab3c7',
    glasses: 'browline',
    beard: 'mustache',
    clothes: 'knitVest',
    background: '#feeec5',
  },
  {
    ...base,
    skin: '#dea569',
    hair: 'cap',
    headwear: '#2b3560',
    eyes: 'wink',
    mouth: 'grin',
    clothes: 'varsity',
    clothesColor: '#2b3560',
    background: '#e1e9fe',
  },
];

const pick = <T>(list: readonly T[], random: () => number) =>
  list[Math.floor(random() * list.length)]!;

/** A face put together by chance; glasses, hats and beards only now and then. */
export function randomFace(random: () => number = Math.random): Face {
  const face = Object.fromEntries(
    Object.entries(FACE_OPTIONS).map(([k, list]) => [k, pick(list, random)]),
  ) as unknown as Face;
  if (random() < 0.25) face.hair = pick(HEADWEAR, random);
  if (random() < 0.65) face.glasses = NONE;
  if (random() < 0.85) face.beard = NONE;
  if (random() < 0.75) face.earrings = NONE;
  return face;
}
