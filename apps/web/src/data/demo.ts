import type { User } from '@supabase/supabase-js';
import { t } from '../lib/i18n';
import type { AiFoodResult } from '../logic/aiFood';
import { sampleState } from './sampleState';

// The sample account: opening /demo (or logging in as demo / demo) shows the app filled with
// invented records. It lives in this browser tab only (sessionStorage), starts fresh each time and
// never touches the person's own records, their login or the database.
// The name and password open nothing but that; there is no such account on the server.

const FLAG = 'eathealthee:demo';
const STATE = 'fittrack:v1';

function start(): boolean {
  try {
    if (window.location.pathname === '/demo') {
      sessionStorage.setItem(STATE, JSON.stringify(sampleState(new Date())));
      sessionStorage.setItem(FLAG, '1');
      window.history.replaceState(null, '', '/today');
    }
    return sessionStorage.getItem(FLAG) === '1';
  } catch {
    return false; // storage blocked: no sample account
  }
}

/** True while this tab shows the sample account; changes only with a page load. */
export const DEMO = start();

export const isDemoLogin = (name: string, password: string) =>
  name.trim().toLowerCase() === 'demo' && password.trim().toLowerCase() === 'demo';

export function enterDemo() {
  window.location.assign('/demo');
}

/** Back to the person's own records, or to the welcome page. */
export function leaveDemo() {
  sessionStorage.removeItem(FLAG);
  sessionStorage.removeItem(STATE);
  window.location.assign('/today');
}

export const demoUser = {
  id: 'demo',
  email: 'demo',
  user_metadata: {},
  app_metadata: {},
  aud: '',
  created_at: '',
} as User;

/** What the camera gives in the sample account: always the same plate, without asking the AI. */
export async function demoPhoto(): Promise<{ ok: true; result: AiFoodResult; remaining: number }> {
  await new Promise((r) => setTimeout(r, 5000));
  const item = (
    name: string,
    nameZh: string,
    grams: number,
    unit: { unit?: 'bowl' | 'piece'; count?: number },
    n: [number, number, number, number],
  ) => ({
    name,
    nameZh,
    grams,
    ...unit,
    nutrients: { kcal: n[0], proteinG: n[1], carbsG: n[2], fatG: n[3] },
  });
  return {
    ok: true,
    remaining: 49,
    result: {
      isFood: true,
      confidence: 'high',
      model: t('sample'),
      items: [
        item('White rice', '白饭', 200, { unit: 'bowl', count: 1 }, [260, 5.4, 56, 0.6]),
        item('Fried chicken', '炸鸡', 120, { unit: 'piece', count: 1 }, [312, 26, 12, 18]),
        item('Stir-fried kangkung', '炒空心菜', 90, {}, [95, 2.6, 5, 7.2]),
      ],
    },
  };
}
