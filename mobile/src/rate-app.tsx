import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { router } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, Modal, Platform, Pressable, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { Button, T } from '@/ui';

const KEY = 'eg_rate_v1';
const STORE_URL = 'https://play.google.com/store/apps/details?id=com.examgadh.app';
const GAP_MS = 45 * 86_400_000; // never nag: at most once in 45 days, at most 3 times, and never again once they rated or declined twice

interface State {
  good: number; // good results seen
  asked: number;
  last: number;
  done: boolean;
}

/**
 * Asks for a Play Store rating at a happy moment: right after a good result, once they have had a few of them.
 * Step 1 is our own question ("Enjoying ExamGadh?"): a yes goes to Google's rating dialog, a no goes to the Help Center instead,
 * so unhappy students reach us and not a 1-star review.
 */
export function RatePrompt({ good }: { good: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!good || Platform.OS !== 'android') return;
    let alive = true;
    (async () => {
      const s: State = { good: 0, asked: 0, last: 0, done: false, ...(JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Partial<State>) };
      s.good += 1;
      const due = !s.done && s.asked < 3 && s.good >= 3 && Date.now() - s.last > GAP_MS;
      if (due) {
        s.asked += 1;
        s.last = Date.now();
      }
      await AsyncStorage.setItem(KEY, JSON.stringify(s));
      if (due && alive) setTimeout(() => alive && setOpen(true), 1800);
    })().catch(() => undefined);
    return () => { alive = false; };
  }, [good]);

  const finish = async () => {
    const s = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Partial<State>;
    await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, done: true })).catch(() => undefined);
  };
  const yes = async () => {
    setOpen(false);
    await finish();
    try {
      if (await StoreReview.hasAction()) await StoreReview.requestReview();
      else await Linking.openURL(STORE_URL);
    } catch {
      await Linking.openURL(STORE_URL).catch(() => undefined);
    }
  };
  const no = () => {
    setOpen(false);
    router.push('/help/new');
  };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(26,26,59,0.5)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 22, gap: 10, alignItems: 'center', ...shadow.lift }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={32} color={C.gold} fill={C.gold} />)}</View>
          <T v="h2" center>{t('rate.title')}</T>
          <T v="body" center>{t('rate.body')}</T>
          <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 8 }}>
            <Button title={t('rate.yes')} onPress={() => void yes()} />
            <Button title={t('rate.no')} variant="soft" onPress={no} />
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button" style={{ padding: 10, alignItems: 'center' }}><T v="small">{t('rate.later')}</T></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
