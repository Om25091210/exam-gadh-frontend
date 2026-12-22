import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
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

function open(data: Record<string, unknown> | null | undefined) {
  const screen = typeof data?.screen === 'string' ? data.screen : '';
  const attemptId = typeof data?.attemptId === 'string' ? data.attemptId : '';
  try {
    if (attemptId && data?.kind === 'result_ready') router.push(`/result/${attemptId}`);
    else router.push((SCREENS[screen] ?? '/notifications') as never);
  } catch {
    /* the app is not ready to navigate yet */
  }
}

let registered: string | null = null;

export function usePushNotifications() {
  const { status, api } = useAuth();
  useEffect(() => {
    if (status !== 'authed' || Platform.OS === 'web') return;
    const N = load();
    if (!N) return;
    let off = false;
    const subs: Array<{ remove: () => void }> = [];
    (async () => {
      try {
        if (Platform.OS === 'android') {
          await N.setNotificationChannelAsync('general', { name: 'ExamGadh updates', importance: N.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 250, 150, 250], lightColor: '#5A3DF0' });
        }
        const cur = await N.getPermissionsAsync();
        const ok = cur.granted || (await N.requestPermissionsAsync()).granted;
        if (!ok || off) return;
        const send = async (token: string) => {
          if (token === registered) return;
          await api.registerDevice(token, Platform.OS === 'ios' ? 'ios' : 'android');
          registered = token;
        };
        const t = await N.getDevicePushTokenAsync(); // the FCM registration token on Android
        if (!off && typeof t.data === 'string') await send(t.data);
        subs.push(N.addPushTokenListener((nt) => { if (typeof nt.data === 'string') void send(nt.data).catch(() => undefined); }));
      } catch {
        /* no Firebase config in this build, or permission refused: the in-app inbox still works */
      }
    })();
    // a tap on a notification (app open, in background, or launched by it)
    subs.push(N.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data)));
    void N.getLastNotificationResponseAsync().then((r) => { if (r && !off) open(r.notification.request.content.data); }).catch(() => undefined);
    return () => {
      off = true;
      subs.forEach((x) => x.remove());
    };
  }, [status, api]);
}

/** Called on sign-out so the next person on this phone does not get the previous user's notifications. */
export async function forgetPushToken(api: { unregisterDevice: (t: string) => Promise<unknown> }) {
  const token = registered;
  registered = null;
  if (token) await api.unregisterDevice(token).catch(() => undefined);
}
