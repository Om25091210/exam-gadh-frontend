import { router } from 'expo-router';
import { ChevronRight, ClipboardList, Clock, Lock, Radio, ScrollText, Target, Zap, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import type { TestListItem } from '@eg/api';
import { useI18n } from '@/lib/i18n';
import type { Tone } from '@/theme';
import { Badge, Card, Row, Sticker, T } from '@/ui';

const KIND: Record<string, { icon: LucideIcon; tone: Tone }> = { pyq: { icon: ScrollText, tone: 'lilac' }, topic: { icon: Target, tone: 'mint' }, daily: { icon: Zap, tone: 'gold' }, live: { icon: Radio, tone: 'pink' } };

/** One test in a list: title, length, free/paid and the student's best score. */
export function TestRow({ test }: { test: TestListItem }) {
  const { t, b } = useI18n();
  const k = KIND[test.kind] ?? (test.live ? KIND.live : { icon: ClipboardList, tone: 'indigo' as Tone });
  return (
    <Card style={{ marginBottom: 10 }} onPress={() => router.push(`/test/${test.id}`)}>
      <Row>
        <Sticker icon={test.locked ? Lock : k.icon} tone={test.locked ? 'gold' : k.tone} size={52} />
        <View style={{ flex: 1, gap: 3 }}>
          <T v="h3" numberOfLines={2}>{b(test.titleEn, test.titleHi)}</T>
          <Row gap={6}>
            <Clock size={13} color="#565A7C" />
            <T v="small">{t('app.tests.min', { n: test.durationMin })} · {t('app.tests.q', { n: test.questionCount })}</T>
          </Row>
          <Row gap={6}>
            {test.live ? <Badge text={t('app.tests.live')} tone="red" /> : null}
            {test.pricePaise ? <Badge text={test.purchased ? t('test.owned') : `₹${test.pricePaise / 100}`} tone={test.purchased ? 'mint' : 'gold'} /> : <Badge text={test.access === 'free' ? t('app.free') : t('app.paid')} tone={test.access === 'free' ? 'mint' : 'gold'} />}
            {test.mine.attempts > 0 ? <Badge text={`✓ ${test.mine.bestScore ?? ''}`} tone="indigo" /> : null}
          </Row>
        </View>
        <ChevronRight size={20} color="#B4B7D0" />
      </Row>
    </Card>
  );
}
