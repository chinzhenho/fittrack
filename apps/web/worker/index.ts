// Cloudflare Worker in front of the static site. Only /api/* runs here (see
// wrangler.jsonc run_worker_first); every other path is served from the built assets.
//
// POST /api/food-photo  { image: base64 JPEG, hint?: string }  with the user's Supabase
// access token. `hint` is the user's own short note about the meal (e.g. "half rice").
// 1. The token is checked by Supabase and the limits are checked before any AI call
//    (public.photo_quota_left): 50 answered photos a person a day, 5 tries a person a
//    minute, 1,000 tries for the whole site a day (under the free AI quotas, so the AI is
//    never used past them). The photo is only counted against the person's 50
//    (public.use_photo_quota) once the AI has answered, so a busy AI costs no snap.
//    Until photo_quota_left exists in the database, photos are counted up front.
// 2. Vision models are tried in order until one answers: the Gemini models listed in
//    GEMINI_MODELS (each has its own free daily quota), then Workers AI models (share
//    the account's free 10,000 neurons a day). Before each model, public.use_ai_model
//    counts the call against AI_DAILY_LIMITS (set just under each free quota, in the
//    provider's own day), so no model is ever used past its free quota. Only models whose published input schema
//    takes an image are listed: a text-only model would invent a meal it cannot see.
//    The next model starts as soon as one fails, or beside it after 8 s without an answer;
//    the first good answer is used and the others are stopped. 45 s is the longest wait.
// 3. The answer is validated (normalizeAiResult) before it reaches the browser.
// When no answer comes back, the 503 carries a short `reason` (never a key or a secret,
// e.g. "limit-secret-missing" or "gemini-3.8-flash:429") so the cause can be found.
// The Gemini key is a Worker secret (GEMINI_API_KEY) and never reaches the browser.

import {
  AI_RESPONSE_SCHEMA,
  normalizeAiResult,
  promptWithHint,
  type AiFoodResult,
} from '../src/logic/aiFood';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  AI?: { run(model: string, input: unknown): Promise<unknown> };
  GEMINI_API_KEY?: string | undefined;
  GEMINI_MODELS?: string;
  /** JSON {model: most calls a day}; models not listed are never called. */
  AI_DAILY_LIMITS?: string;
  /** Proves to the limit functions that the call comes from this Worker (secret). */
  AI_LIMIT_SECRET?: string | undefined;
  SUPABASE_URL: string;
  SUPABASE_KEY: string;
}

const MAX_IMAGE_BASE64 = 2_000_000; // about 1.5 MB of JPEG; the app sends ~150 KB
/** Smaller than any real photo. */
const MIN_IMAGE_BASE64 = 1_000;
const DEADLINE_MS = 45_000;
/** A model that has not answered by now gets company: the next one starts beside it. */
const NEXT_AFTER_MS = 8_000;
const JSON_SHAPE =
  'Answer with JSON only, in this shape: {"is_food":true,"confidence":"medium","items":[{"name_zh":"","name_cn":"","grams":0,"unit":"","count":1,"match_id":"","kcal":0,"protein_g":0,"carbs_g":0,"fat_g":0}]}';

/**
 * Thinking level per Gemini model (Gemini API docs, "Thinking"). 'high' made people wait far
 * too long; most calories come from the food database anyway, so a short look is enough.
 * Models not listed keep their default.
 */
const GEMINI_THINKING: Record<string, 'low'> = {
  'gemini-3.8-flash': 'low',
  'gemini-3.6-flash': 'low',
  'gemini-3-flash-preview': 'low',
  'gemini-3.5-flash-lite': 'low',
};

/**
 * Workers AI fallbacks whose input schema accepts image_url (checked against the
 * Cloudflare model schemas on 2026-10-15). Llama 4 Scout and Mistral Small 3.1 were
 * removed: on Workers AI they only take a text prompt.
 */
const WORKERS_AI_MODELS: { id: string; extra: Record<string, unknown> }[] = [
  { id: '@cf/qwen/qwen3.8-27b', extra: { reasoning_effort: 'medium' } },
  { id: '@cf/google/gemma-4-26b-a4b-it', extra: {} },
];

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/food-photo') return foodPhoto(request, env);
    if (url.pathname.startsWith('/api/')) return json(404, { error: 'not_found' });
    return env.ASSETS.fetch(request);
  },
  /** Daily cron (wrangler.jsonc): keeps the free Supabase project from being paused. */
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/keep_alive`, {
      method: 'POST',
      headers: { apikey: env.SUPABASE_KEY, 'content-type': 'application/json' },
      body: '{}',
    });
    if (!res.ok) console.warn(`keep_alive ${res.status}`);
  },
};

/**
 * Headers for the limit functions: the user's own token, plus the secret that stops
 * people from calling them directly (supabase/migrations/*_worker_only_limits.sql).
 */
function limitHeaders(env: Env, token: string): Record<string, string> {
  return {
    apikey: env.SUPABASE_KEY,
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
    ...(env.AI_LIMIT_SECRET && { 'x-worker-secret': env.AI_LIMIT_SECRET.trim() }),
  };
}

/** Daily call limits per model from AI_DAILY_LIMITS. */
function dailyLimits(env: Env): Record<string, number> {
  try {
    const parsed = JSON.parse(env.AI_DAILY_LIMITS ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (e): e is [string, number] => typeof e[1] === 'number' && e[1] >= 1,
      ),
    );
  } catch {
    return {};
  }
}

/**
 * Asks Supabase (public.use_ai_model) to count one call to `model` for today in the
 * provider's own day: Gemini quotas reset at midnight Pacific time, Workers AI at
 * midnight UTC. Returns true, or a short reason when the model has reached its limit (or has none set), so the
 * Worker never calls a model past its free quota. Before the SQL exists in the
 * database, models are tried as before and the providers' own quotas stop them.
 */
async function reserveModel(
  env: Env,
  token: string,
  model: string,
  limits: Record<string, number>,
): Promise<true | string> {
  const limit = limits[model];
  if (!limit) return 'no-limit-set';
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/use_ai_model`, {
    method: 'POST',
    headers: limitHeaders(env, token),
    body: JSON.stringify({
      p_model: model,
      p_daily_limit: limit,
      p_time_zone: model.startsWith('@cf/') ? 'UTC' : 'America/Los_Angeles',
    }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { code?: string };
    if (err.code === 'PGRST202') return true; // function not created yet
    return `db-${err.code ?? res.status}`;
  }
  return (await res.json()) === true || 'daily-limit';
}

async function foodPhoto(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method' });
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return json(401, { error: 'login' });

  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMAGE_BASE64 + 10_000)
    return json(400, { error: 'bad_image' });

  let image: string;
  let prompt: string;
  try {
    const body = (await request.json()) as { image?: unknown; hint?: unknown };
    // Only a JPEG, which is all the app sends: junk would use up the models' daily calls.
    if (typeof body.image !== 'string' || body.image.length > MAX_IMAGE_BASE64) throw new Error();
    if (!body.image.startsWith('/9j/') || body.image.length < MIN_IMAGE_BASE64) throw new Error();
    image = body.image;
    prompt = promptWithHint(typeof body.hint === 'string' ? body.hint : undefined);
  } catch {
    return json(400, { error: 'bad_image' });
  }

  // Check the daily limit (also proves the token is valid).
  const left = await quotaCall(env, token, 'photo_quota_left');
  let counted = false;
  let remaining: number;
  if (left.kind === 'missing') {
    // Older database without photo_quota_left: count up front as before.
    const used = await quotaCall(env, token, 'use_photo_quota');
    if (used.kind !== 'ok') return quotaError(used);
    counted = true;
    remaining = used.value;
  } else if (left.kind !== 'ok') {
    return quotaError(left);
  } else if (left.value <= 0) {
    return json(429, { error: 'quota' });
  } else {
    remaining = left.value - 1;
  }

  // Count the photo once the AI has answered; a limit hit here (several photos sent
  // at once) still refuses the answer.
  const answer = async (result: AiFoodResult): Promise<Response> => {
    if (!counted) {
      const used = await quotaCall(env, token, 'use_photo_quota');
      if (used.kind !== 'ok') return quotaError(used);
      remaining = used.value;
    }
    return json(200, { result, remaining });
  };

  const models = (env.GEMINI_MODELS ?? '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const limits = dailyLimits(env);
  const geminiKey = env.GEMINI_API_KEY?.trim();
  const reasons: string[] = geminiKey ? [] : ['gemini-key-missing'];
  const tries: Try[] = (geminiKey ? models : []).map((model) => async (signal) => {
    const reserved = await reserveModel(env, token, model, limits);
    const result =
      reserved === true ? await tryGemini(geminiKey ?? '', model, image, prompt, signal) : reserved;
    return typeof result === 'string' ? `${model}:${result}` : result;
  });
  const { AI: ai } = env;
  if (ai)
    for (const model of WORKERS_AI_MODELS)
      tries.push(async () => {
        const name = model.id.split('/').at(-1) ?? model.id;
        const reserved = await reserveModel(env, token, model.id, limits);
        if (reserved !== true) return `${name}:${reserved}`;
        return (await tryWorkersAi(ai, model, image, prompt)) ?? `${name}:failed`;
      });
  const started = Date.now();
  const result = await firstAnswer(tries, reasons);
  if (result) {
    // How long people wait, by model; nothing about the person or the photo.
    console.log(`food photo: ${result.model} after ${Date.now() - started} ms`);
    return answer(result);
  }
  return unavailable(reasons.join(', '));
}

/** One model: its answer, or a short reason why there is none. */
type Try = (signal: AbortSignal) => Promise<AiFoodResult | string>;

/** Runs the tries in order, overlapping after NEXT_AFTER_MS; the first answer wins. */
function firstAnswer(tries: Try[], reasons: string[]): Promise<AiFoodResult | null> {
  return new Promise((resolve) => {
    const stop = new AbortController();
    let next = 0;
    let running = 0;
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: AiFoodResult | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(end);
      resolve(result);
      stop.abort();
    };
    const end = setTimeout(() => {
      reasons.push('too-slow');
      finish(null);
    }, DEADLINE_MS);
    const start = () => {
      clearTimeout(timer);
      if (done) return;
      const run = tries[next++];
      if (!run) {
        if (running === 0) finish(null);
        return;
      }
      running++;
      void run(stop.signal)
        .catch(() => 'failed')
        .then((r) => {
          running--;
          if (done) return;
          if (typeof r !== 'string') return finish(r);
          reasons.push(r);
          start();
        });
      timer = setTimeout(start, NEXT_AFTER_MS);
    };
    start();
  });
}

function unavailable(reason: string): Response {
  console.warn(`food photo unavailable: ${reason}`);
  return json(503, { error: 'unavailable', reason });
}

type QuotaResult =
  | { kind: 'ok'; value: number }
  | { kind: 'login' | 'limit' | 'rate' | 'site' | 'missing' }
  | { kind: 'error'; reason: string };

/** Calls a quota function in Supabase as the signed-in user. */
async function quotaCall(
  env: Env,
  token: string,
  fn: 'photo_quota_left' | 'use_photo_quota',
): Promise<QuotaResult> {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: limitHeaders(env, token),
    body: '{}',
  });
  if (res.status === 401 || res.status === 403) return { kind: 'login' };
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
    if (err.code === 'PGRST202') return { kind: 'missing' };
    // Messages raised by the SQL functions (supabase/migrations/*_photo_limits.sql).
    if (err.message?.includes('site daily limit')) return { kind: 'site' };
    if (err.message?.includes('rate limit')) return { kind: 'rate' };
    if (err.message?.includes('limit')) return { kind: 'limit' };
    if (err.message?.includes('not signed in')) return { kind: 'login' };
    // Raised by private.require_worker (*_worker_only_limits.sql).
    if (err.message?.includes('worker only'))
      return {
        kind: 'error',
        reason: env.AI_LIMIT_SECRET?.trim() ? 'limit-secret-wrong' : 'limit-secret-missing',
      };
    return { kind: 'error', reason: `db-${err.code ?? res.status}` };
  }
  const value = Number(await res.json());
  return Number.isFinite(value) ? { kind: 'ok', value } : { kind: 'error', reason: 'db-answer' };
}

function quotaError(r: QuotaResult): Response {
  if (r.kind === 'login') return json(401, { error: 'login' });
  if (r.kind === 'limit') return json(429, { error: 'quota' });
  if (r.kind === 'rate') return json(429, { error: 'rate' });
  if (r.kind === 'site') return json(503, { error: 'site_limit' });
  return unavailable(r.kind === 'error' ? r.reason : r.kind);
}

async function tryGemini(
  key: string,
  model: string,
  image: string,
  prompt: string,
  signal: AbortSignal,
): Promise<AiFoodResult | string> {
  const thinking = GEMINI_THINKING[model];
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ inline_data: { mime_type: 'image/jpeg', data: image } }, { text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: AI_RESPONSE_SCHEMA,
            temperature: 0.2,
            ...(thinking && { thinkingConfig: { thinkingLevel: thinking } }),
          },
        }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
      },
    );
    if (!res.ok) {
      // Google's own short code, e.g. API_KEY_INVALID; its message is left out.
      const err = (await res.json().catch(() => ({}))) as {
        error?: { status?: string; details?: { reason?: string }[] };
      };
      const code = err.error?.details?.find((d) => d.reason)?.reason ?? err.error?.status;
      return code ? `${res.status}-${code}` : String(res.status); // 429 = free quota used up: fall through to the next model
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    // With thinking on, the answer is the last text part (earlier parts may be thoughts).
    const text = data.candidates?.[0]?.content?.parts?.filter((p) => p.text).at(-1)?.text;
    return (text && normalizeAiResult(JSON.parse(text), model)) || 'bad-answer';
  } catch (e) {
    console.warn(`gemini ${model} failed`, e);
    return e instanceof Error && e.name === 'TimeoutError' ? 'timeout' : 'failed';
  }
}

/** Pulls the first {...} block out of a free-text answer. */
function parseJsonBlock(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  return JSON.parse(text.slice(start, end + 1));
}

async function tryWorkersAi(
  ai: NonNullable<Env['AI']>,
  model: (typeof WORKERS_AI_MODELS)[number],
  image: string,
  prompt: string,
): Promise<AiFoodResult | null> {
  try {
    const out = (await ai.run(model.id, {
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `${prompt}
${JSON_SHAPE}`,
            },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${image}` } },
          ],
        },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 4000,
      temperature: 0.2,
      ...model.extra,
    })) as {
      response?: unknown;
      choices?: { message?: { content?: unknown } }[];
    };
    // Chat-completions models answer in choices[0].message.content; older ones in
    // `response`, which some return already parsed.
    const answer = out.choices?.[0]?.message?.content ?? out.response;
    const raw = typeof answer === 'string' ? parseJsonBlock(answer) : answer;
    return normalizeAiResult(raw, model.id.replace('@cf/', 'workers-ai/'));
  } catch (e) {
    console.warn(`workers ai ${model.id} failed`, e);
    return null;
  }
}
