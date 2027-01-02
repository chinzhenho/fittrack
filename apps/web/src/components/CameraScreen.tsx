import { useEffect, useRef, useState } from 'react';
import type { MealType } from '../data/types';
import { Glyph } from './Icons';
import { MEAL_LABELS, MEAL_TYPES } from '../logic/nutrition';
import type { PhotoSource } from '../data/pendingPhoto';
import { t, tr } from '../lib/i18n';

/** One-tap additions to the optional note. */
export const NOTE_CHIPS = tr(['Less rice', 'No sugar', 'Ate half', 'Less oil', 'Extra egg']);

const roundClass = 'press flex size-11 items-center justify-center rounded-full bg-black/35';
const pillClass =
  'press flex min-h-11 items-center gap-2 rounded-full bg-black/45 px-4 text-sm font-medium';

type CamState = 'starting' | 'live' | 'unavailable';

/** Adds a chip to the note unless it is already there. */
export function addChip(note: string, chip: string): string {
  if (note.toLowerCase().includes(chip.toLowerCase())) return note;
  const base = note.trim();
  return (base ? `${base}, ${chip.toLowerCase()}` : chip).slice(0, 120);
}

/**
 * Full-screen in-app camera: the picture fills the screen with a corner frame around the
 * meal, the shutter in the middle, album on its left and the other camera on its right (light
 * and flip only where the phone has them). Above: the meal, an optional note for the AI
 * ("what is this?") and manual entry. Falls back to the system camera / album picker when the
 * live camera is not available (no permission, no camera, or an old browser).
 */
export function CameraScreen({
  meal: initialMeal,
  onPhoto,
  onManual,
  onClose,
}: {
  meal: MealType;
  onPhoto: (file: File, meal: MealType, note: string, source: PhotoSource) => void;
  onManual: (meal: MealType) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CamState>('starting');
  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [note, setNote] = useState('');
  const [flash, setFlash] = useState(false);
  const [noting, setNoting] = useState(false);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [canFlip, setCanFlip] = useState(false);
  // The phone's lamp: null when this camera has none.
  const [light, setLight] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      setState('unavailable');
      return;
    }
    media
      .getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
        setState('live');
        const track = stream.getVideoTracks()[0];
        const can = track?.getCapabilities?.() as { torch?: boolean } | undefined;
        setLight(can?.torch ? false : null);
        void media
          .enumerateDevices?.()
          .then(
            (list) =>
              !cancelled && setCanFlip(list.filter((d) => d.kind === 'videoinput').length > 1),
          )
          .catch(() => undefined);
      })
      .catch(() => {
        if (!cancelled) setState('unavailable');
      });
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing]);

  const toggleLight = () => {
    const on = !light;
    void streamRef.current
      ?.getVideoTracks()[0]
      ?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] })
      .then(() => setLight(on))
      .catch(() => setLight(null));
  };

  // Escape closes; the page behind must not scroll while the camera is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const shoot = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d')?.drawImage(v, 0, 0);
    setFlash(true);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        onPhoto(new File([blob], 'meal.jpg', { type: 'image/jpeg' }), meal, note, 'camera');
      },
      'image/jpeg',
      0.9,
    );
  };

  const fileInput = (capture: boolean) => (
    <input
      type="file"
      accept="image/*"
      {...(capture && { capture: 'environment' as const })}
      className="sr-only"
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) onPhoto(f, meal, note, capture ? 'camera' : 'album');
      }}
    />
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Snap your food')}
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
    >
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover ${state === 'live' ? '' : 'hidden'} ${facing === 'user' ? '-scale-x-100' : ''}`}
      />
      {flash && <div className="pointer-events-none absolute inset-0 bg-white/60" />}

      {/* Top bar */}
      <div className="relative flex items-center justify-between px-4 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        {state === 'live' && light !== null ? (
          <button
            type="button"
            aria-label={t('Light')}
            aria-pressed={light}
            onClick={toggleLight}
            className={`${roundClass} ${light ? '!bg-white !text-black' : ''}`}
          >
            <Glyph name="bolt" className="size-6" />
          </button>
        ) : (
          <span className="size-11" />
        )}
        <button
          type="button"
          aria-label={t('Close camera')}
          onClick={onClose}
          className={roundClass}
        >
          <Glyph name="close" className="size-5" />
        </button>
      </div>

      {/* Viewfinder */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-8">
        {state === 'live' ? (
          <>
            <span aria-hidden="true" className="relative aspect-square max-h-full w-full max-w-sm">
              {[
                'top-0 left-0 border-t-3 border-l-3 rounded-tl-xl',
                'top-0 right-0 border-t-3 border-r-3 rounded-tr-xl',
                'bottom-0 left-0 border-b-3 border-l-3 rounded-bl-xl',
                'right-0 bottom-0 border-r-3 border-b-3 rounded-br-xl',
              ].map((c) => (
                <span key={c} className={`absolute size-11 border-white ${c}`} />
              ))}
            </span>
            <p className="absolute inset-x-6 bottom-1 text-center text-sm font-semibold [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">
              {t('Fit the whole meal in, with the plate if you can')}
            </p>
          </>
        ) : state === 'starting' ? (
          <p className="text-sm text-white/80" role="status">
            {t('Opening the camera…')}
          </p>
        ) : (
          <div className="max-w-xs space-y-4 text-center">
            <p className="text-sm leading-relaxed text-white/85">
              {t(
                "Can't open the camera here (camera permission may be off). Use the button below to take a photo, or pick one from your album.",
              )}
            </p>
            <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-white font-semibold text-black has-focus-visible:outline-2 has-focus-visible:outline-white">
              {t('Use the phone camera')}
              {fileInput(true)}
            </label>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="relative space-y-3 bg-linear-to-t from-black/80 via-black/55 to-transparent px-5 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-sm justify-center gap-2">
          <button
            type="button"
            aria-expanded={noting}
            onClick={() => setNoting((v) => !v)}
            className={pillClass}
          >
            <Glyph name={note.trim() ? 'tick' : 'plus'} className="size-4" strokeWidth={2.2} />
            {t('Note for the AI')}
          </button>
          <button type="button" onClick={() => onManual(meal)} className={pillClass}>
            <Glyph name="pencil" className="size-4" />
            {t('Manual')}
          </button>
        </div>
        <div className={noting ? 'mx-auto max-w-sm space-y-2' : 'hidden'}>
          <div className="flex items-center gap-2 rounded-[12px] bg-white/15 px-4 focus-within:ring-2 focus-within:ring-white">
            <input
              value={note}
              aria-label={t('What is it? (optional)')}
              maxLength={120}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('What is it? (optional) e.g. kopi O, half rice')}
              className="min-h-12 w-full bg-transparent text-base text-white placeholder:text-white/70 focus:outline-none"
            />
            {note && (
              <button
                type="button"
                aria-label={t('Clear note')}
                onClick={() => setNote('')}
                className="-mr-3 flex size-11 shrink-0 items-center justify-center text-white/80"
              >
                <Glyph name="close" className="size-4" />
              </button>
            )}
          </div>
          <div
            className="flex gap-2 overflow-x-auto [scrollbar-width:none]"
            role="group"
            aria-label={t('Quick notes')}
          >
            {NOTE_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNote((n) => addChip(n, c))}
                className="min-h-11 shrink-0 rounded-full bg-white/15 px-4 text-sm whitespace-nowrap"
              >
                + {c}
              </button>
            ))}
          </div>
        </div>
        <div
          className="mx-auto grid max-w-sm grid-cols-4 gap-2"
          role="group"
          aria-label={t('Meal')}
        >
          {MEAL_TYPES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={meal === m}
              onClick={() => setMeal(m)}
              className={`min-h-11 px-1 text-center text-[0.9375rem] font-semibold ${meal === m ? 'text-[#ffd60a]' : 'text-white'}`}
            >
              {MEAL_LABELS[m]}
            </button>
          ))}
        </div>
        <div className="mx-auto grid max-w-sm grid-cols-3 items-center">
          <label className="press flex size-14 cursor-pointer items-center justify-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-white">
            <Glyph name="image" className="size-8" />
            <span className="sr-only">{t('Album')}</span>
            {fileInput(false)}
          </label>
          <button
            type="button"
            aria-label={t('Take photo')}
            disabled={state !== 'live'}
            onClick={shoot}
            className="flex size-20 items-center justify-center justify-self-center rounded-full border-4 border-white transition active:scale-95 disabled:opacity-40"
          >
            <span className="size-16 rounded-full bg-white" />
          </button>
          {state === 'live' && canFlip && (
            <button
              type="button"
              aria-label={t('Switch camera')}
              onClick={() => setFacing((v) => (v === 'user' ? 'environment' : 'user'))}
              className="press flex size-14 items-center justify-center justify-self-end rounded-full"
            >
              <Glyph name="flip" className="size-8" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
