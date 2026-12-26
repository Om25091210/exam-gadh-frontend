import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { Rocket } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, Modal, Platform, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { Button } from '@/ui';

const SNOOZE_KEY = 'eg_update_snooze';
const SNOOZE_MS = 24 * 3600_000;

interface InAppUpdates {
  startUpdate: (immediate?: boolean) => Promise<boolean>;
}
/** The Play in-app update module is native: when this build does not have it (or it is not installed from Play) we use the store link. */
function inAppUpdates(): InAppUpdates | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('expo-in-app-updates') as { default?: InAppUpdates } & InAppUpdates;
    return m.default ?? m;
  } catch {
    return null;
  }
}

/**
 * Asks the server which build is newest and which is the oldest still allowed (set in the admin panel after each release).
 * Older than the minimum: a full-screen update wall. Older than the newest: a polite sheet that can be dismissed for a day.
 * The Update button runs Google Play's own in-app update; if that is not possible (for example a build installed outside Play)
 * it opens the Play Store page instead.
 */
export function UpdateGate() {
  const { api } = useAuth();
  const { t } = useI18n();
  const current = Number(Constants.expoConfig?.android?.versionCode ?? 1);
  const q = useQuery({ queryKey: ['app-version'], queryFn: () => api.appVersion(), enabled: Platform.OS === 'android', staleTime: 30 * 60_000, retry: 1 });
  const [snoozed, setSnoozed] = useState(true);
  const [busy, setBusy] = useState(false);
  const latest = q.data?.latestVersionCode ?? 0;

  useEffect(() => {
    AsyncStorage.getItem(SNOOZE_KEY)
      .then((v) => {
        const x = v ? (JSON.parse(v) as { code: number; at: number }) : null;
        setSnoozed(!!x && x.code === latest && Date.now() - x.at < SNOOZE_MS);
      })
      .catch(() => setSnoozed(false));
  }, [latest]);

  if (Platform.OS !== 'android' || !q.data) return null;
  const forced = current < q.data.minVersionCode;
  const outdated = current < q.data.latestVersionCode;
  if (!outdated || (!forced && snoozed)) return null;

  const update = async () => {
    setBusy(true);
    try {
      const mod = inAppUpdates();
      const started = mod ? await mod.startUpdate(forced).catch(() => false) : false;
      if (!started) await Linking.openURL(q.data.storeUrl);
    } catch {
      await Linking.openURL(q.data.storeUrl).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  };
  const later = () => {
    setSnoozed(true);
    AsyncStorage.setItem(SNOOZE_KEY, JSON.stringify({ code: latest, at: Date.now() })).catch(() => undefined);
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={forced ? undefined : later}>
      <View style={{ flex: 1, backgroundColor: forced ? C.bg : 'rgba(26,26,59,0.55)', justifyContent: 'flex-end' }}>
        <SafeAreaView edges={['bottom']} style={{ flex: forced ? 1 : undefined, justifyContent: 'center' }}>
          <View style={{ backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderRadius: forced ? 32 : undefined, margin: forced ? 20 : 0, padding: 24, alignItems: 'center', gap: 10, ...shadow.lift }}>
            <LinearGradient colors={['#8A76FF', '#4A2FD1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 84, height: 84, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Rocket size={42} color={C.white} strokeWidth={2.2} />
            </LinearGradient>
            <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '900', color: C.ink, textAlign: 'center', marginTop: 6 }}>{t('update.title')}</Text>
            <Text style={{ fontSize: 15, lineHeight: 22, color: C.muted, textAlign: 'center' }}>{forced ? t('update.force') : t('update.sub', { v: q.data.latestVersionName })}</Text>
            <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 10 }}>
              <Button title={t('update.btn')} loading={busy} onPress={() => void update()} />
              {forced ? null : <Button title={t('update.later')} variant="ghost" onPress={later} />}
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
