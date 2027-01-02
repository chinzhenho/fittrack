import { describe, expect, it } from 'vitest';
import { drawFace } from './drawFace';
import { FACE_OPTIONS, HEADWEAR, HIJAB, randomFace, READY_FACES, type Face } from './face';

const svg = (f: Face) => decodeURIComponent(drawFace(f));

describe('drawn avatars', () => {
  it('every choice can be drawn and looks different from the others', () => {
    // Glasses, a hat and earrings on, so that their colours show.
    const base: Face = { ...READY_FACES[0]!, glasses: 'square', earrings: 'hoop' };
    for (const [key, list] of Object.entries(FACE_OPTIONS)) {
      const from = key === 'headwear' ? { ...base, hair: 'cap' } : base;
      expect(new Set(list.map((v) => svg({ ...from, [key]: v }))).size, key).toBe(list.length);
    }
    expect(new Set(HEADWEAR.map((hair) => svg({ ...base, hair }))).size).toBe(HEADWEAR.length);
  });

  it('uses exactly the chosen colours', () => {
    const f = READY_FACES[0]!;
    for (const key of ['skin', 'hairColor', 'clothesColor', 'background'] as const)
      for (const c of FACE_OPTIONS[key]) expect(svg({ ...f, [key]: c })).toContain(c);
  });

  it('shows no hair, beard or earrings with a hijab', () => {
    const f: Face = { ...READY_FACES[0]!, hair: HIJAB };
    expect(svg(f)).not.toContain(f.hairColor);
    expect(svg({ ...f, beard: 'full', earrings: 'hoop' })).toBe(svg(f));
  });

  it('draws any face put together by chance, small enough to sync', () => {
    for (let i = 0; i < 40; i++) expect(drawFace(randomFace()).length).toBeLessThan(16_000);
  });
});
