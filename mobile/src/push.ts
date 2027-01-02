import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { useAuth } from '@/lib/auth';

/**
 * Push notifications through Firebase Cloud Messaging.
 * Once signed in, the phone asks for permission, gets its FCM token and gives it to the server, which then pushes the
 * daily-quiz announcement, the 10 AM message, results and so on. A tap opens the right screen.
 * Everything is best effort: no permission, no Firebase config or no network simply means "no push", never an error.
 */
type Notifications = typeof import('expo-notifications');
let mod: Notifications | null | undefined;
function load(): Notifications | null {
  if (mod !== undefined) return mod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('expo-notifications') as Notifications;
  } catch {
    mod = null;
  }
  return mod;
}

/** Where a notification's `screen` value lands. Unknown values open the inbox. */
const SCREENS: Record<string, string> = {
  battle: '/battle',
  help: '/help',
  planner: '/(tabs)/planner',
  tests: '/(tabs)/tests',
  'daily-quiz': '/(tabs)/index',
  'current-affairs': '/ca',
  mistakes: '/mistakes',
  home: '/(tabs)',
  notes: '/notes',
  plans: '/plans',
  notifications: '/notifications',
  announcements: '/announcements',
  live: '/live',
};

/**
 * The screen a notification leads to, or null when it has no target (then tapping it only marks it as read).
 * Works for a push tapped in the tray and for a row in the in-app inbox: same rules for both.
 */
export function routeFor(kind: string | undefined, data: Record<string, unknown> | null | undefined): string | null {
  const str = (k: string) => (typeof data?.[k] === 'string' && data[k] ? (data[k] as string) : '');
  const screen = str('screen');
  const attemptId = str('attemptId');
  const testId = str('testId');
  const doubtId = str('doubtId');
  if (kind === 'result_ready' && attemptId) return `/result/${attemptId}`;
  if (kind === 'doubt_answered') return doubtId ? `/doubts/${doubtId}` : '/doubts';
  if (kind === 'ticket_reply') return '/help';
  if (kind === 'plan_expiring') return '/plans';
  if (kind === 'study_plan_ready' || kind === 'study_time') return '/(tabs)/planner';
  if (kind === 'daily_quiz') return '/(tabs)/index';
  if (kind === 'announcement') return '/announcements';
  if ((kind === 'live_test' || kind === 'test_new') && testId) return `/test/${testId}`;
  if (kind === 'live_new') return '/live';
  if (screen === 'test') return testId ? `/test/${testId}` : '/(tabs)/tests';
  if (screen && SCREENS[screen]) return SCREENS[screen];
  if (testId) return `/test/${testId}`;
  return null;
}

function open(data: Record<string, unknown> | null | undefined) {
  try {
    // a tapped push always opens something: its own screen, or the inbox when it has none
    router.push((routeFor(typeof data?.kind === 'string' ? data.kind : undefined, data) ?? '/notifications') as never);
  } catch {
    /* the app is not ready to navigate yet */
  }
}

let registered: string | null = null;
let sentAt = 0;
const RESEND_MS = 6 * 3600_000; // re-announce the phone now and then so the server knows it is still in use

/**
 * Registers this phone for push. Runs after sign-in and again every time the app comes to the foreground, so a phone
 * that was offline, had the permission switched on later, or got a fresh token is picked up without any user action.
 */
export function usePushNotifications() {
  const { status, api } = useAuth();
  useEffect(() => {
    if (status !== 'authed' || Platform.OS === 'web') return;
    const N = load();
    if (!N) return;
    let off = false;
    const subs: Array<{ remove: () => void }> = [];
    const send = async (token: string) => {
      if (token === registered && Date.now() - sentAt < RESEND_MS) return;
      await api.registerDevice(token, Platform.OS === 'ios' ? 'ios' : 'android');
      registered = token;
      sentAt = Date.now();
    };
    const sync = async () => {
      try {
        if (Platform.OS === 'android') {
          await N.setNotificationChannelAsync('general', { name: 'ExamGadh updates', importance: N.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 250, 150, 250], lightColor: '#5A3DF0' });
        }
        let perm = await N.getPermissionsAsync();
        if (!perm.granted && perm.canAskAgain) perm = await N.requestPermissionsAsync();
        if (!perm.granted || off) return;
        const t = await N.getDevicePushTokenAsync(); // the FCM registration token on Android
        if (!off && typeof t.data === 'string') await send(t.data);
      } catch {
        /* no Firebase config in this build, or no network: the in-app inbox still works */
      }
    };
    void sync();
    const app = AppState.addEventListener('change', (st) => { if (st === 'active') void sync(); });
    subs.push({ remove: () => app.remove() });
    subs.push(N.addPushTokenListener((nt) => { if (typeof nt.data === 'string') void send(nt.data).catch(() => undefined); }));
    // a tap on a notification (app open, in background, or launched by it)
    subs.push(N.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data)));
    void N.getLastNotificationResponseAsync().then((r) => { if (r && !off) open(r.notification.request.content.data); }).catch(() => undefined);
    return () => {
      off = true;
      subs.forEach((x) => x.remove());
    };
  }, [status, api]);
}

/** Whether notifications are allowed on this phone, for the "turn on notifications" prompt. `enable` asks, or opens the system settings if the phone will not ask again. */
export function usePushPermission() {
  const [state, setState] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const check = useCallback(async () => {
    const N = load();
    if (!N || Platform.OS === 'web') return setState('granted'); // nothing to ask
    try {
      const p = await N.getPermissionsAsync();
      setState(p.granted ? 'granted' : 'denied');
    } catch {
      setState('granted');
    }
  }, []);
  useEffect(() => {
    void check();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') void check(); });
    return () => sub.remove();
  }, [check]);
  const enable = useCallback(async () => {
    const N = load();
    if (!N) return;
    const p = await N.getPermissionsAsync();
    if (p.canAskAgain) await N.requestPermissionsAsync().catch(() => undefined);
    else await Linking.openSettings().catch(() => undefined);
    await check();
  }, [check]);
  return { state, enable };
}

/** Called on sign-out so the next person on this phone does not get the previous user's notifications. */
export async function forgetPushToken(api: { unregisterDevice: (t: string) => Promise<unknown> }) {
  const token = registered;
  registered = null;
  if (token) await api.unregisterDevice(token).catch(() => undefined);
}
