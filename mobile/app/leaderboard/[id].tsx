import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { Crown, Lock } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Reveal } from '@/anim';
import { countdown, whenLabel } from '@/lib/clock';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { useServerNow } from '@/use-now';
import { Card, Empty, ErrorBox, Row, Screen, ScreenHeader, Skeleton, T } from '@/ui';

const MEDAL = ['#FFC14D', '#B8BED6', '#E5946B'];

/** A test's ranking. For a live test it opens by itself on the second day; until then this shows when. */
export default function TestLeaderboard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, b, num, lang } = useI18n();
  const { api } = useAuth();
  const test = useQuery({ queryKey: ['test', id], queryFn: () => api.test(id) });
  const q = useQuery({ queryKey: ['test-lb', id], queryFn: () => api.testLeaderboard(id, 50), refetchInterval: (s) => (s.state.data?.released ? false : 30_000) });
  const now = useServerNow(undefined, 1000);
  const d = q.data;
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()} header={<ScreenHeader title={t('lb.title')} subtitle={test.data ? b(test.data.titleEn, test.data.titleHi) : undefined} />} bottomPad={30}>
      {q.isLoading ? <><Skeleton h={120} /><Skeleton /></> : q.isError || !d ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : !d.released ? (
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 28 }}>
          <View style={{ width: 68, height: 68, borderRadius: 24, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Lock size={30} color={C.primary} /></View>
          <T v="h2" center>{t('lb.notyet')}</T>
          {d.resultReleaseAt ? <><T v="muted" center>{whenLabel(d.resultReleaseAt, lang)}</T><Text style={{ fontSize: 30, fontWeight: '900', color: C.primaryDark, fontVariant: ['tabular-nums'] }}>{countdown(Date.parse(d.resultReleaseAt) - now)}</Text></> : null}
        </Card>
      ) : d.entries.length === 0 ? <Empty text={t('lb.empty')} /> : (
        <View style={{ gap: 10 }}>
          {d.me ? (
            <LinearGradient colors={['#8A76FF', '#5A3DF0', '#2B1C86']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 26, padding: 18, ...shadow.lift }}>
              <T v="label" color="rgba(255,255,255,0.8)">{t('lb.you').toUpperCase()}</T>
              <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
                <Text style={{ color: C.white, fontSize: 40, fontWeight: '900' }}>#{num(d.me.rank)}</Text>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: C.white, fontSize: 20, fontWeight: '800' }}>{num(d.me.score, 1)}</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>{t('lb.of', { n: num(d.total) })} · {t('lb.percentile', { n: num(Math.round(d.me.percentile)) })}</Text>
                </View>
              </Row>
            </LinearGradient>
          ) : null}
          {d.entries.map((e, i) => (
            <Reveal key={`${e.rank}-${e.name}`} delay={Math.min(i, 10) * 40}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: e.isMe ? C.primarySoft : C.white, borderRadius: 20, padding: 12, borderWidth: e.isMe ? 2 : 0, borderColor: C.primary, ...shadow.card }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: e.rank <= 3 ? MEDAL[e.rank - 1] : C.primarySofter }}>
                  {e.rank === 1 ? <Crown size={18} color={C.white} /> : <Text style={{ fontWeight: '900', color: e.rank <= 3 ? C.white : C.primaryDark }}>{num(e.rank)}</Text>}
                </View>
                <Text numberOfLines={1} style={{ flex: 1, fontWeight: '800', color: C.ink, fontSize: 15 }}>{e.isMe ? `${e.name} (${t('lb.you')})` : e.name}</Text>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontWeight: '900', color: C.ink, fontSize: 16 }}>{num(e.score, 1)}{e.maxScore ? <Text style={{ fontWeight: '600', color: C.muted, fontSize: 12 }}> / {num(e.maxScore)}</Text> : null}</Text>
                  <T v="small">{Math.floor(e.timeSpentSec / 60)}m {e.timeSpentSec % 60}s</T>
                </View>
              </View>
            </Reveal>
          ))}
        </View>
      )}
    </Screen>
  );
}
