import { DEMO, leaveDemo } from './demo';
import { useSyncExternalStore } from 'react';
import { clearHealthRecords } from './actions';
import { getAuth, onAuthChange } from './auth';
import { decideSync, mergeStates } from './merge';
import { getState, replaceState, subscribe } from './store';
import { supabase } from './supabase';
import { emptyState, type AppState } from './types';
import { t } from '../lib/i18n';
import { AI_CONSENT_KEY } from '../lib/aiConsent';
import { REMINDERS_KEY } from '../lib/reminders';

// Keeps the browser copy and the user's cloud row (public.user_state) in step.
// Writes go to the browser first; the cloud is updated 1.5 s after the last change,
// when the connection returns, and before signing out.

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncInfo {
  status: SyncStatus;
  /** False while the first cloud check after sign-in is still running. */
  ready: boolean;
}

const META_KEY = 'fittrack:sync';
let info: SyncInfo = { status: 'off', ready: true };
let userId: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let started = false;
let retry: ReturnType<typeof setTimeout> | undefined;
let wait = 0;

/** After a failure: once more in 15 s, then 30 s, up to every 10 minutes. */
function failed() {
  setInfo({ status: navigator.onLine ? 'error' : 'offline', ready: true });
  wait = Math.min(600_000, wait ? wait * 2 : 15_000);
  clearTimeout(retry);
  retry = setTimeout(() => void reconcile(), wait);
}

function saved() {
  clearTimeout(retry);
  wait = 0;
  setInfo({ status: 'synced' });
}
const listeners = new Set<() => void>();

function setInfo(patch: Partial<SyncInfo>) {
  info = { ...info, ...patch };
  listeners.forEach((l) => l());
}

export function useSync(): SyncInfo {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => info,
    () => info,
  );
}

function readMeta(): { userId: string; syncedAt: string } | null {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) ?? 'null');
  } catch {
    return null;
  }
}

function writeMeta(syncedAt: string) {
  try {
    if (userId) localStorage.setItem(META_KEY, JSON.stringify({ userId, syncedAt }));
  } catch {
    /* private mode: sync still works for this session */
  }
}

function isDirty(): boolean {
  const s = getState();
  if (!s.profile) return false;
  const meta = readMeta();
  return !meta || meta.userId !== userId || s.updatedAt !== meta.syncedAt;
}

async function pull(uid: string): Promise<AppState | null> {
  const { data, error } = await supabase
    .from('user_state')
    .select('state')
    .eq('user_id', uid)
    .maybeSingle();
  if (error) throw error;
  return data ? { ...emptyState, ...(data.state as AppState) } : null;
}

/** Only from reconcile(): saving without looking first could overwrite another device. */
async function push(): Promise<void> {
  const uid = userId;
  const s = getState();
  if (!uid || !s.profile) return;
  clearTimeout(timer);
  setInfo({ status: 'syncing' });
  const { error } = await supabase
    .from('user_state')
    .upsert({ user_id: uid, state: s, updated_at: s.updatedAt || new Date().toISOString() });
  if (uid !== userId) return; // signed out meanwhile
  if (error) return failed();
  writeMeta(s.updatedAt);
  saved();
}

async function reconcile(): Promise<void> {
  const uid = userId;
  if (!uid) return;
  setInfo({ status: 'syncing' });
  let cloud: AppState | null;
  try {
    cloud = await pull(uid);
  } catch {
    if (uid === userId) failed();
    return;
  }
  if (uid !== userId) return; // signed out meanwhile
  const local = getState();
  const meta = readMeta();
  const syncedAt = meta?.userId === uid ? meta.syncedAt : null;
  switch (decideSync(local, cloud, uid, isDirty(), syncedAt)) {
    case 'use_cloud':
      replaceState({ ...cloud!, ownerId: uid });
      writeMeta(cloud!.updatedAt);
      saved();
      break;
    case 'clear':
      clearBrowserCopy();
      saved();
      break;
    case 'push_local':
      if (local.ownerId !== uid) replaceState({ ...local, ownerId: uid });
      await push();
      break;
    case 'merge':
      replaceState({
        ...mergeStates(local, cloud!),
        ownerId: uid,
        updatedAt: new Date().toISOString(),
      });
      await push();
      break;
    case 'nothing':
      if (local.profile && local.ownerId !== uid) replaceState({ ...local, ownerId: uid });
      writeMeta(getState().updatedAt);
      saved();
      break;
  }
  setInfo({ ready: true });
  // Something logged meanwhile. After a failure the timed retry takes over.
  if (info.status === 'synced') schedulePush();
}

/** How often an open page looks for changes made on another device. */
const LOOK_EVERY_MS = 5_000;
let looking = false;

/**
 * Asks only for the time of the cloud copy, a few bytes, and fetches the copy when another
 * device changed it. Hidden pages do not ask; they look once when they are opened again.
 */
async function lookForChanges(): Promise<void> {
  const uid = userId;
  // After a failure the timed retry looks again, and a save under way looks by itself.
  if (!uid || looking || info.status !== 'synced' || document.visibilityState !== 'visible') return;
  looking = true;
  try {
    const { data } = await supabase
      .from('user_state')
      .select('at:state->>updatedAt')
      .eq('user_id', uid)
      .maybeSingle();
    const at = (data as { at?: string | null } | null)?.at;
    if (at && uid === userId && info.status === 'synced' && at !== readMeta()?.syncedAt)
      await reconcile();
  } catch {
    /* the next look tries again */
  } finally {
    looking = false;
  }
}

function schedulePush() {
  if (!userId || !info.ready || !isDirty()) return;
  clearTimeout(timer);
  timer = setTimeout(() => void reconcile(), 1500);
}

/** Call once at startup. */
export function startSync() {
  if (started || DEMO) return;
  started = true;
  onAuthChange(() => {
    const a = getAuth();
    const next = a.status === 'signedIn' ? a.user.id : null;
    if (next === userId) return;
    userId = next;
    clearTimeout(retry);
    wait = 0;
    if (next) {
      setInfo({ ready: false });
      // Someone else's records are gone from the screen before this account opens.
      const owner = getState().ownerId;
      if (owner !== null && owner !== next) clearBrowserCopy();
      void reconcile();
    } else {
      setInfo({ status: 'off', ready: true });
    }
  });
  subscribe(schedulePush);
  window.addEventListener('online', () => {
    // Another device may have saved something meanwhile, so look before saving.
    if (userId) void reconcile();
  });
  setInterval(() => void lookForChanges(), LOOK_EVERY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && userId && info.ready) void reconcile();
  });
}

/**
 * Saves pending changes, signs out and clears this browser's copy. When the changes cannot be
 * saved, nothing happens and the reason is returned: signing out would lose them.
 */
export async function signOut(): Promise<string | null> {
  if (DEMO) {
    leaveDemo();
    return null;
  }
  clearTimeout(timer);
  if (isDirty()) await reconcile();
  if (isDirty())
    return t(
      "Your latest logs aren't saved to your account yet. Connect to the internet, then log out.",
    );
  // Only here: the person's other devices stay logged in.
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) return t('Something went wrong. Please try again later.');
  clearBrowserCopy();
  return null;
}

function clearBrowserCopy() {
  replaceState(emptyState);
  try {
    // Also what the next person on this device must decide for themselves.
    for (const key of [META_KEY, REMINDERS_KEY, AI_CONSENT_KEY]) localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/**
 * Deletes all health records but keeps the account, profile and plan. Signed in, the
 * cloud copy is updated first; the browser copy changes only when that succeeded, so a
 * failure never shows as deleted.
 */
export async function deleteHealthRecords(): Promise<string | null> {
  const next: AppState = { ...clearHealthRecords(getState()), updatedAt: new Date().toISOString() };
  if (!userId) {
    replaceState(next);
    return null;
  }
  clearTimeout(timer);
  const { error } = await supabase
    .from('user_state')
    .upsert({ user_id: userId, state: next, updated_at: next.updatedAt });
  if (error)
    return t('Delete failed. Check your connection and try again. Your records were not deleted.');
  writeMeta(next.updatedAt);
  replaceState(next);
  setInfo({ status: 'synced' });
  return null;
}

/**
 * Permanently deletes the account and all its cloud data (public.delete_my_account,
 * supabase/migrations/20261014000000_delete_account.sql), then clears this browser.
 */
export async function deleteAccount(): Promise<string | null> {
  if (DEMO) {
    leaveDemo();
    return null;
  }
  if (!userId) return t('Not logged in.');
  clearTimeout(timer);
  const { error } = await supabase.rpc('delete_my_account');
  if (error) {
    return error.code === 'PGRST202'
      ? t(
          'Account deletion is not enabled on the server yet. Your account and data were not deleted.',
        )
      : t(
          'Delete failed. Check your connection and try again. Your account and data were not deleted.',
        );
  }
  // The user no longer exists, so the server may refuse the sign-out call; the local
  // session is removed either way.
  await supabase.auth.signOut({ scope: 'local' });
  clearBrowserCopy();
  return null;
}
