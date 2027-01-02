import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FACE_OPTIONS,
  HEADWEAR,
  HIJAB,
  isHeadwear,
  NONE,
  randomFace,
  READY_FACES,
  type Face,
} from '../lib/face';
import { t } from '../lib/i18n';
import { Sheet } from './ui';

export type Draw = (face: Face) => string;

let loaded: Draw | null = null;

/**
 * Fetches the drawing code, which is a file of its own. The app does this in the background soon
 * after it opens: a page left open while a new version goes online no longer finds its old file.
 */
export async function loadDraw(): Promise<Draw> {
  loaded ??= (await import('../lib/drawFace')).drawFace;
  return loaded;
}

/** The drawing code; null while it loads, false when that failed. `again` has another go. */
export function useDraw(): { draw: Draw | null | false; again: () => void } {
  const [draw, setDraw] = useState<Draw | null | false>(() => loaded);
  const open = useRef(true);
  const load = () => {
    loadDraw().then(
      (d) => open.current && setDraw(() => d),
      () => open.current && setDraw(false),
    );
  };
  useEffect(() => {
    open.current = true;
    if (!loaded) load();
    return () => {
      open.current = false;
    };
  }, []);
  return {
    draw,
    again: () => {
      // Online, the file is gone because the app was updated: only the new version has it.
      if (navigator.onLine) window.location.reload();
      else load();
    },
  };
}

interface Part {
  key: keyof Face;
  label: string;
  values: readonly string[];
  /** What the small pictures are zoomed in on. */
  zoom?: 'face' | 'clothes';
}

/** Built when shown, so it follows the chosen language. */
const tabs = (face: Face): { label: string; colors?: Part; parts: Part[] }[] => {
  // Nothing of these shows under a hijab.
  const covered = face.hair === HIJAB;
  const part = (key: keyof Face, label: string, zoom?: Part['zoom']): Part => ({
    key,
    label,
    ...(zoom && { zoom }),
    values: FACE_OPTIONS[key],
  });
  return [
    {
      label: t('Face'),
      colors: part('skin', t('Skin colour')),
      parts: [part('head', t('Face shape'), 'face'), part('nose', t('Nose'), 'face')],
    },
    {
      label: t('Hair'),
      colors: part('hairColor', t('Hair colour')),
      parts: [part('hair', t('Hairstyle'))],
    },
    {
      label: t('Headscarf & hats'),
      colors: part('headwear', t('Colour')),
      parts: [{ key: 'hair', label: t('Headscarf & hats'), values: HEADWEAR }],
    },
    {
      label: t('Eyes'),
      parts: [part('eyes', t('Eyes'), 'face'), part('eyebrows', t('Eyebrows'), 'face')],
    },
    { label: t('Mouth'), parts: [part('mouth', t('Mouth'), 'face')] },
    {
      label: t('Glasses'),
      ...(face.glasses !== NONE && { colors: part('glassesColor', t('Colour')) }),
      parts: [part('glasses', t('Glasses'), 'face')],
    },
    ...(covered
      ? []
      : [
          { label: t('Beard'), parts: [part('beard', t('Beard'), 'face')] },
          { label: t('Earrings'), parts: [part('earrings', t('Earrings'), 'face')] },
        ]),
    {
      label: t('Clothes'),
      colors: part('clothesColor', t('Colour')),
      parts: [part('clothes', t('Clothes'), 'clothes')],
    },
    { label: t('Background'), colors: part('background', t('Background')), parts: [] },
  ];
};

const ZOOM = {
  face: 'origin-[46%_42%] scale-[1.75]',
  clothes: 'origin-bottom scale-[1.6]',
};

const ring = 'ring-[2.5px] ring-emerald-strong dark:ring-emerald';

/** Put a face together from parts and see it straight away. */
export function FaceMaker({
  start,
  draw,
  onCancel,
  onDone,
}: {
  start: Face | undefined;
  draw: Draw;
  onCancel: () => void;
  onDone: (face: Face, picture: string) => void;
}) {
  const [face, setFace] = useState<Face>(start ?? READY_FACES[0]!);
  const [open, setOpen] = useState('');
  const strip = useRef<HTMLDivElement>(null);
  const all = tabs(face);
  // By name, because tabs come and go with a hijab.
  const tab = Math.max(
    0,
    all.findIndex((a) => a.label === open),
  );
  const { colors, parts } = all[tab]!;
  const picture = useMemo(() => draw(face), [draw, face]);
  const set = (key: keyof Face, value: string) => setFace((f) => ({ ...f, [key]: value }));

  // Keep the open tab in view in the row that slides sideways.
  useEffect(() => {
    const row = strip.current;
    const on = row?.children[tab] as HTMLElement | undefined;
    if (row && on)
      row.scrollTo?.({
        left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2,
        behavior: 'smooth',
      });
  }, [tab]);

  return (
    <Sheet
      title={t('Make your avatar')}
      onClose={onCancel}
      action={t('Done')}
      onAction={() => onDone(face, picture)}
    >
      <div className="sticky top-16 z-10 -mx-4 bg-mist pb-3">
        <div className="relative flex justify-center pb-4">
          <img
            src={picture}
            alt={t('Your avatar')}
            className="size-32 rounded-full ring-1 ring-black/5"
          />
          <button
            type="button"
            onClick={() => setFace(randomFace())}
            className="absolute right-4 bottom-4 min-h-11 rounded-full bg-slate-100 px-4 text-sm font-semibold text-emerald-strong dark:bg-slate-700 dark:text-emerald"
          >
            {t('Random')}
          </button>
        </div>
        <div
          ref={strip}
          role="group"
          aria-label={t('Parts')}
          className="relative flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-0.5"
        >
          {all.map((x, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === tab}
              onClick={() => setOpen(x.label)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-[0.9375rem] font-medium ${i === tab ? 'bg-emerald-strong text-white' : 'bg-slate-100 dark:bg-slate-700'}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-[calc(92dvh-19rem)] space-y-5 pt-1">
        {colors && (
          <div role="group" aria-label={colors.label} className="flex flex-wrap gap-x-1 gap-y-1">
            {colors.values.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-label={`${colors.label} ${i + 1}`}
                aria-pressed={face[colors.key] === c}
                onClick={() => set(colors.key, c)}
                className="flex size-11 items-center justify-center"
              >
                <span
                  className={`size-8 rounded-full border border-black/10 ring-offset-2 ring-offset-mist ${face[colors.key] === c ? ring : ''}`}
                  style={{ backgroundColor: c }}
                />
              </button>
            ))}
          </div>
        )}
        {parts.map((p) => (
          <section key={p.label} aria-label={p.label}>
            {parts.length > 1 && (
              <h3 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                {p.label}
              </h3>
            )}
            <div className="grid grid-cols-4 gap-2.5">
              {p.values.map((v, i) => (
                <button
                  key={v}
                  type="button"
                  aria-label={v === NONE ? t('None') : `${p.label} ${i + 1}`}
                  aria-pressed={face[p.key] === v}
                  onClick={() => set(p.key, v)}
                  className={`aspect-square overflow-hidden rounded-2xl ${face[p.key] === v ? ring : ''}`}
                >
                  <img
                    src={draw({
                      ...face,
                      // Hair and scarves would hide the collar.
                      ...(p.zoom === 'clothes' && { hair: 'buzz', beard: NONE }),
                      [p.key]: v,
                    })}
                    alt=""
                    className={`size-full ${p.zoom ? ZOOM[p.zoom] : ''}`}
                  />
                </button>
              ))}
            </div>
            {p.key === 'hair' && p.values === HEADWEAR && isHeadwear(face.hair) && (
              <button
                type="button"
                onClick={() => set('hair', FACE_OPTIONS.hair[0]!)}
                className="mt-3 min-h-11 text-[1.0625rem] text-emerald-strong dark:text-emerald"
              >
                {t('Take it off')}
              </button>
            )}
          </section>
        ))}
      </div>
    </Sheet>
  );
}
