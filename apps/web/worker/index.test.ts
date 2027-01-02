import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from './index';

const env = {
  ASSETS: { fetch: () => Promise.resolve(new Response('')) },
  GEMINI_API_KEY: 'k',
  GEMINI_MODELS: 'gemini-test',
  AI_DAILY_LIMITS: '{"gemini-test":18}',
  SUPABASE_URL: 'https://db.example',
  SUPABASE_KEY: 'anon',
  AI_LIMIT_SECRET: 's3cret',
};

const AI_JSON = JSON.stringify({
  is_food: true,
  confidence: 'high',
  items: [
    {
      name_zh: 'Kopi O',
      grams: 250,
      match_id: '',
      kcal: 5,
      protein_g: 0,
      carbs_g: 1,
      fat_g: 0,
    },
  ],
});

/** Fake Supabase and Gemini; records which quota functions were called. */
type Left = number | 'missing' | { raise: string };

function fakeFetch({
  left,
  geminiOk,
  model = true,
}: {
  left: Left;
  geminiOk: boolean;
  /** Answer of use_ai_model: true, false (at its limit) or 'missing' (no SQL yet). */
  model?: boolean | 'missing';
}): {
  calls: string[];
  secretSentTo: string[];
} {
  const calls: string[] = [];
  const secretSentTo: string[] = [];
  vi.stubGlobal('fetch', (input: string, init?: RequestInit) => {
    const url = String(input);
    if (new Headers(init?.headers).get('x-worker-secret') === 's3cret')
      secretSentTo.push(new URL(url).host);
    if (url.includes('/rpc/photo_quota_left')) {
      calls.push('left');
      if (typeof left === 'object')
        // An exception raised by the SQL function (see *_photo_limits.sql).
        return Promise.resolve(
          Response.json({ code: 'P0001', message: left.raise }, { status: 400 }),
        );
      return Promise.resolve(
        left === 'missing'
          ? Response.json({ code: 'PGRST202', message: 'not found' }, { status: 404 })
          : Response.json(left),
      );
    }
    if (url.includes('/rpc/use_ai_model')) {
      calls.push('model');
      return Promise.resolve(
        model === 'missing'
          ? Response.json({ code: 'PGRST202', message: 'not found' }, { status: 404 })
          : Response.json(model),
      );
    }
    if (url.includes('/rpc/keep_alive')) {
      calls.push('keep_alive');
      return Promise.resolve(Response.json(true));
    }
    if (url.includes('/rpc/use_photo_quota')) {
      calls.push('use');
      return Promise.resolve(Response.json(typeof left === 'number' ? left - 1 : 9));
    }
    calls.push('gemini');
    return Promise.resolve(
      geminiOk
        ? Response.json({ candidates: [{ content: { parts: [{ text: AI_JSON }] } }] })
        : new Response('busy', { status: 503 }),
    );
  });
  return { calls, secretSentTo };
}

/** Starts like every JPEG and is as long as a small photo. */
const JPEG = `/9j/${'A'.repeat(2000)}`;

const post = (e: Parameters<typeof worker.fetch>[1] = env, image = JPEG) =>
  worker.fetch(
    new Request('https://app.example/api/food-photo', {
      method: 'POST',
      headers: { authorization: 'Bearer t', 'content-type': 'application/json' },
      body: JSON.stringify({ image }),
    }),
    e,
  );

afterEach(() => vi.unstubAllGlobals());

describe('food photo quota', () => {
  it('counts the photo only after the AI answers', async () => {
    const { calls } = fakeFetch({ left: 5, geminiOk: true });
    const res = await post();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ remaining: 4 });
    expect(calls).toEqual(['left', 'model', 'gemini', 'use']);
  });

  it('sends the Worker secret to Supabase only, never to the AI', async () => {
    const { calls, secretSentTo } = fakeFetch({ left: 5, geminiOk: true });
    await post();
    expect(calls).toContain('gemini');
    expect(secretSentTo).toEqual(['db.example', 'db.example', 'db.example']);
  });

  it('does not count a photo when the AI is busy', async () => {
    const { calls } = fakeFetch({ left: 5, geminiOk: false });
    const res = await post();
    expect(res.status).toBe(503);
    expect(calls).toEqual(['left', 'model', 'gemini']);
  });

  it('refuses anything but a JPEG before a model is asked', async () => {
    for (const image of ['', 'aGk=', 'iVBOR' + 'A'.repeat(2000)]) {
      const { calls } = fakeFetch({ left: 5, geminiOk: true });
      expect((await post(env, image)).status).toBe(400);
      expect(calls).not.toContain('model');
      expect(calls).not.toContain('gemini');
    }
  });

  it('refuses before calling the AI when no snaps are left', async () => {
    const { calls } = fakeFetch({ left: 0, geminiOk: true });
    const res = await post();
    expect(res.status).toBe(429);
    expect(calls).toEqual(['left']);
  });

  it.each([
    ['daily photo limit reached', 429, 'quota'],
    ['photo rate limit reached', 429, 'rate'],
    ['site daily limit reached', 503, 'site_limit'],
  ])('stops before calling the AI when "%s"', async (raise, status, error) => {
    const { calls } = fakeFetch({ left: { raise }, geminiOk: true });
    const res = await post();
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error });
    expect(calls).toEqual(['left']); // the AI is never asked
  });

  it.each([
    ['s3cret', 'limit-secret-wrong'],
    [undefined, 'limit-secret-missing'],
  ])('says why when the database refuses the Worker (secret %s)', async (secret, reason) => {
    const { calls } = fakeFetch({ left: { raise: 'worker only' }, geminiOk: true });
    const res = await post({ ...env, AI_LIMIT_SECRET: secret });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'unavailable', reason });
    expect(calls).toEqual(['left']);
  });

  it('asks the next model beside a slow one and takes the first answer', async () => {
    vi.useFakeTimers();
    try {
      const { calls } = fakeFetch({ left: 5, geminiOk: true });
      const quick = globalThis.fetch;
      let stopped = false;
      vi.stubGlobal('fetch', (input: string, init?: RequestInit) =>
        String(input).includes('gemini-slow')
          ? new Promise((_, reject) =>
              init!.signal!.addEventListener('abort', () => {
                stopped = true;
                reject(new Error('aborted'));
              }),
            )
          : quick(input, init),
      );
      const res = post({
        ...env,
        GEMINI_MODELS: 'gemini-slow,gemini-test',
        AI_DAILY_LIMITS: '{"gemini-slow":18,"gemini-test":18}',
      });
      await vi.advanceTimersByTimeAsync(7_900);
      expect(calls).toEqual(['left', 'model']);
      await vi.advanceTimersByTimeAsync(200);
      expect(await (await res).json()).toMatchObject({ result: { model: 'gemini-test' } });
      expect(stopped).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('says why when the AI gives no answer, without the key', async () => {
    fakeFetch({ left: 5, geminiOk: false });
    expect(await (await post()).json()).toEqual({
      error: 'unavailable',
      reason: 'gemini-test:503',
    });
    const none = await post({ ...env, GEMINI_API_KEY: undefined });
    expect(await none.json()).toMatchObject({ reason: 'gemini-key-missing' });
  });

  it('never calls a model that reached its free daily limit', async () => {
    const { calls } = fakeFetch({ left: 5, geminiOk: true, model: false });
    const res = await post();
    expect(res.status).toBe(503);
    expect(calls).toEqual(['left', 'model']); // no 'gemini': the model was skipped
  });

  it('never calls a model without a configured limit', async () => {
    const { calls } = fakeFetch({ left: 5, geminiOk: true });
    const res = await worker.fetch(
      new Request('https://app.example/api/food-photo', {
        method: 'POST',
        headers: { authorization: 'Bearer t', 'content-type': 'application/json' },
        body: JSON.stringify({ image: JPEG }),
      }),
      { ...env, AI_DAILY_LIMITS: '{}' },
    );
    expect(res.status).toBe(503);
    expect(calls).toEqual(['left']);
  });

  it('tries the models as before while the per-model SQL is not set up', async () => {
    const { calls } = fakeFetch({ left: 5, geminiOk: true, model: 'missing' });
    const res = await post();
    expect(res.status).toBe(200);
    expect(calls).toEqual(['left', 'model', 'gemini', 'use']);
  });

  it('counts up front when the database has no photo_quota_left yet', async () => {
    const { calls } = fakeFetch({ left: 'missing', geminiOk: true });
    const res = await post();
    expect(res.status).toBe(200);
    expect(calls).toEqual(['left', 'use', 'model', 'gemini']);
  });
});

describe('daily keep-alive', () => {
  it('runs a tiny Supabase query so the free project is not paused', async () => {
    const { calls } = fakeFetch({ left: 5, geminiOk: true });
    await worker.scheduled({}, env);
    expect(calls).toEqual(['keep_alive']);
  });
});
