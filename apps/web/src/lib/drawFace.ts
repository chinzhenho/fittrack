import { Avatar, Style } from '@dicebear/core/lite';
import jonna from '@dicebear/styles/jonna.json';
import { HIJAB, NONE, type Face } from './face';

// Loaded only when someone changes their picture; the finished drawing is kept as a picture.
const style = new Style(jonna as unknown as ConstructorParameters<typeof Style>[0]);

const darker = (hex: string) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.76)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** The face as an SVG picture address (about 8 KB). */
export function drawFace(f: Face): string {
  const covered = f.hair === HIJAB;
  const shown = (part: string) => (part === NONE ? 0 : 100);
  return new Avatar(style, {
    seed: 'eathealthee',
    bustVariant: 'medium',
    headVariant: f.head,
    skinColor: f.skin,
    noseVariant: f.nose,
    hairVariant: covered ? 'headscarf' : f.hair,
    hairColor: covered ? darker(f.headwear) : f.hairColor,
    headwearColor: f.headwear,
    eyesVariant: f.eyes,
    eyebrowsVariant: f.eyebrows,
    mouthVariant: f.mouth,
    ...(f.glasses !== NONE && { glassesVariant: f.glasses }),
    glassesProbability: shown(f.glasses),
    glassesColor: f.glassesColor,
    // Beards take the hair colour, which is cloth here.
    ...(f.beard !== NONE && { facialHairVariant: f.beard }),
    facialHairProbability: covered ? 0 : shown(f.beard),
    ...(f.earrings !== NONE && { earringsVariant: f.earrings }),
    earringsProbability: covered ? 0 : shown(f.earrings),
    earringsColor: '#f6aa25',
    clothesVariant: f.clothes,
    clothesColor: f.clothesColor,
    accentColor: f.clothesColor === '#ffffff' ? '#b4c4ba' : '#ffffff',
    backgroundColor: f.background,
    detailsProbability: 0,
    hearingAidProbability: 0,
  }).toDataUri();
}
