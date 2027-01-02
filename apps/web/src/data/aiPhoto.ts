import { DEMO, demoPhoto } from './demo';
import type { AiFoodResult } from '../logic/aiFood';
import { supabase } from './supabase';
import { tr } from '../lib/i18n';

// Sends a food photo to our Worker (/api/food-photo), which asks a vision model.
// The photo is shrunk to at most 896 px and re-encoded as JPEG first (~60-130 KB),
// which also strips location and other metadata.

export type AiPhotoError =
  'login' | 'quota' | 'rate' | 'site_limit' | 'unavailable' | 'network' | 'bad_image';

export const AI_ERROR_TEXT: Record<AiPhotoError, string> = tr({
  login: 'Please log in to use AI food snaps (free).',
  quota: "You've used today's 50 AI snaps. They reset tomorrow; you can add food manually for now.",
  rate: 'Too many photos in a minute. Please wait a minute and try again.',
  site_limit:
    "AI snaps have reached today's limit for everyone. They're back tomorrow; you can add food manually for now.",
  unavailable:
    "We couldn't analyze your photo right now. Please try again or add your food manually.",
  network: 'Connection problem. Please check and try again.',
  bad_image: "Can't read this image. Please try another one.",
});

const MAX_SIDE = 896;
/** A little more than the longest the server takes. */
const GIVE_UP_MS = 60_000;

export async function shrinkToJpegBase64(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.8));
  if (!blob) throw new Error('encode');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

export async function analyzeFoodPhoto(
  file: Blob,
  hint?: string,
  signal?: AbortSignal,
): Promise<
  | { ok: true; result: AiFoodResult; remaining: number }
  | { ok: false; error: AiPhotoError; reason?: string | undefined }
> {
  if (DEMO) return demoPhoto();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: 'login' };
  let image: string;
  try {
    image = await shrinkToJpegBase64(file);
  } catch {
    return { ok: false, error: 'bad_image' };
  }
  let res: Response;
  // By hand: AbortSignal.any does not exist on iPhones before iOS 17.4.
  const gate = new AbortController();
  const stop = () => gate.abort();
  const timer = setTimeout(stop, GIVE_UP_MS);
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop);
  try {
    res = await fetch('/api/food-photo', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      signal: gate.signal,
      body: JSON.stringify({ image, ...(hint?.trim() && { hint: hint.trim().slice(0, 120) }) }),
    });
  } catch {
    clearTimeout(timer);
    return { ok: false, error: 'network' };
  }
  const body = (await res.json().catch(() => ({}))) as {
    result?: AiFoodResult;
    remaining?: number;
    error?: AiPhotoError;
    reason?: string;
  };
  clearTimeout(timer);
  if (res.ok && body.result) {
    return { ok: true, result: body.result, remaining: body.remaining ?? 0 };
  }
  const known: AiPhotoError[] = [
    'login',
    'quota',
    'rate',
    'site_limit',
    'unavailable',
    'bad_image',
  ];
  return {
    ok: false,
    error: body.error && known.includes(body.error) ? body.error : 'unavailable',
    reason: body.reason ?? (body.error ? undefined : `http-${res.status}`),
  };
}
