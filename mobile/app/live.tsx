import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { CalendarClock, CheckCircle2, Clock, FileQuestion, Lock, Radio, Star, Trophy } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import type { LiveItem } from '@eg/api';
import { Reveal } from '@/anim';
import { countdown, whenLabel } from '@/lib/clock';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { useServerNow } from '@/use-now';
import { Badge, Button, Card, Empty, ErrorBox, ProgressBar, Row, Screen, ScreenHeader, Skeleton, T } from '@/ui';

function Meta({ item }: { item: LiveItem }) {
  const { t, num } = useI18n();
  return (
    <Row gap={14} style={{ flexWrap: 'wrap' }}>
      <Row gap={5}><Clock size={14} color={C.muted} /><T v="small">{t('app.tests.min', { n: item.durationMin })}</T></Row>
      <Row gap={5}><FileQuestion size={14} color={C.muted} /><T v="small">{t('app.tests.q', { n: item.questionCount })}</T></Row>
      <Row gap={5}><Star size={14} color={C.muted} /><T v="small">{t('app.tests.marks', { n: num(item.maxScore) })}</T></Row>
    </Row>
  );
}

/** One live test: its state, the countdown that matters right now, and the one thing the student can do. */
function LiveCard({ item, now }: { item: LiveItem; now: number }) {
  const { t, b, lang } = useI18n();
  const starts = item.startsAt ? Date.parse(item.startsAt) : null;
  const finish = item.finishAt ? Date.parse(item.finishAt) : null;
  const closes = item.entryClosesAt ? Date.parse(item.entryClosesAt) : null;
  const title = b(item.titleEn, item.titleHi);

  if (item.state === 'open') {
    const left = finish ? finish - now : 0;
    const total = starts && finish ? finish - starts : 0;
    return (
      <Reveal>
        <LinearGradient colors={['#FF6B8A', '#E5486C', '#9B2257']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 18, overflow: 'hidden', ...shadow.lift }}>
          <View style={{ position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.12)' }} />
          <Row gap={8}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.white }} />
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 11, letterSpacing: 1 }}>{t('live.now')}</Text>
            </View>
          </Row>
          <Text style={{ color: C.white, fontSize: 20, fontWeight: '900', marginTop: 10, lineHeight: 26 }}>{title}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '800', letterSpacing: 0.8, marginTop: 14 }}>{(finish ? t('live.endsIn') : t('live.open')).toUpperCase()}</Text>
          {finish ? <Text accessibilityLabel={`${t('live.endsIn')} ${countdown(left)}`} style={{ color: C.white, fontSize: 40, fontWeight: '900', letterSpacing: 1, fontVariant: ['tabular-nums'] }}>{countdown(left)}</Text> : null}
          {total > 0 ? <View style={{ marginTop: 6, marginBottom: 12 }}><ProgressBar value={Math.max(0, total - left)} max={total} tone={C.white} /></View> : <View style={{ height: 12 }} />}
          {closes && finish && closes < finish - 60_000 ? <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13, marginBottom: 10 }}>{t('live.entryCloses', { t: countdown(closes - now) })}</Text> : null}
          {item.mine ? (
            item.mine.submitted ? (
              <Row gap={8} style={{ backgroundColor: 'rgba(255,255,255,0.18)', padding: 12, borderRadius: 16 }}>
                <CheckCircle2 size={20} color={C.white} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.white, fontWeight: '800' }}>{t('live.done')}</Text>
                  {item.leaderboardAt ? <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12 }}>{t('live.lbAt', { when: whenLabel(item.leaderboardAt, lang) })}</Text> : null}
                </View>
              </Row>
            ) : <Button title={t('app.test.resume')} variant="white" onPress={() => router.push(`/attempt/${item.mine!.attemptId}`)} />
          ) : item.locked ? (
            <Button title={item.pricePaise ? t('test.buy', { n: item.pricePaise / 100 }) : t('pm.badge')} variant="white" icon={Lock} onPress={() => router.push(item.pricePaise ? `/test/${item.id}` : '/plans')} />
          ) : (
            <>
              <Button title={t('live.start')} variant="white" onPress={() => router.push(`/test/${item.id}`)} />
              <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12, textAlign: 'center', marginTop: 8 }}>{t('live.one')}</Text>
            </>
          )}
        </LinearGradient>
      </Reveal>
    );
  }

  if (item.state === 'upcoming') {
    return (
      <Reveal>
        <Card style={{ gap: 10 }}>
          <Row>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}><CalendarClock size={22} color={C.primary} /></View>
            <View style={{ flex: 1 }}>
              <T v="h3" numberOfLines={2}>{title}</T>
              <T v="small">{t('live.startsAt', { when: whenLabel(item.startsAt, lang) })}</T>
            </View>
            <Badge text={t('live.upcoming')} tone="indigo" />
          </Row>
          {starts ? (
            <View style={{ backgroundColor: C.primarySofter, borderRadius: 18, padding: 14, alignItems: 'center' }}>
              <T v="label">{t('live.startsIn').toUpperCase()}</T>
              <Text style={{ fontSize: 32, fontWeight: '900', color: C.primaryDark, fontVariant: ['tabular-nums'] }}>{countdown(starts - now)}</Text>
            </View>
          ) : null}
          <Meta item={item} />
          <T v="small">{t('live.one')}</T>
        </Card>
      </Reveal>
    );
  }

  // ended
  return (
    <Reveal>
      <Card style={{ gap: 10 }}>
        <Row>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: item.leaderboardOpen ? C.goldSoft : C.lilacSoft, alignItems: 'center', justifyContent: 'center' }}><Trophy size={22} color={item.leaderboardOpen ? '#B45309' : C.primary} /></View>
          <View style={{ flex: 1 }}>
            <T v="h3" numberOfLines={2}>{title}</T>
            <T v="small">{item.mine?.submitted ? t('live.done') : t('live.missed')}</T>
          </View>
          <Badge text={t('live.ended')} tone="gray" />
        </Row>
        {item.leaderboardOpen ? (
          <Button title={t('live.lb')} icon={Trophy} onPress={() => router.push(`/leaderboard/${item.id}`)} />
        ) : item.leaderboardAt ? (
          <View style={{ backgroundColor: C.primarySofter, borderRadius: 16, padding: 12 }}>
            <T v="small" color={C.primaryDark}>{t('live.lbAt', { when: whenLabel(item.leaderboardAt, lang) })} · {countdown(Date.parse(item.leaderboardAt) - now)}</T>
          </View>
        ) : null}
        {item.mine?.submitted ? <Button title={t('app.result.title')} variant="soft" small onPress={() => router.push(`/result/${item.mine!.attemptId}`)} /> : null}
      </Card>
    </Reveal>
  );
}

/** The live-test section: what is on right now (with a countdown to its end), what is coming, and what just finished. */
export default function LiveScreen() {
  const { t } = useI18n();
  const { api } = useAuth();
  const q = useQuery({ queryKey: ['live-board'], queryFn: () => api.liveBoard(), refetchInterval: 30_000 });
  const now = useServerNow(q.data?.serverTime);
  const items = q.data?.items ?? [];
  // when a countdown reaches zero the state has changed: ask the server straight away
  const edges = useRef<number[]>([]);
  edges.current = items.flatMap((i) => [i.startsAt, i.finishAt, i.leaderboardAt]).filter(Boolean).map((x) => Date.parse(x!)).filter((x) => x > now - 1500 && x <= now + 1000);
  useEffect(() => {
    if (edges.current.length) void q.refetch();
  }, [Math.floor(now / 1000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = items.filter((i) => i.state === 'open');
  const soon = items.filter((i) => i.state === 'upcoming');
  const past = items.filter((i) => i.state === 'ended');
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()} header={<ScreenHeader title={t('th.live')} />} bottomPad={30}>
      {q.isLoading ? <><Skeleton h={220} /><Skeleton h={150} /></> : q.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : items.length === 0 ? (
        <View style={{ alignItems: 'center', paddingTop: 40, gap: 10 }}>
          <View style={{ width: 84, height: 84, borderRadius: 28, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Radio size={38} color={C.primary} /></View>
          <Empty text={t('live.empty')} />
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          {open.map((i) => <LiveCard key={i.id} item={i} now={now} />)}
          {soon.length ? <T v="label" style={{ marginTop: 6 }}>{t('live.upcoming').toUpperCase()}</T> : null}
          {soon.map((i) => <LiveCard key={i.id} item={i} now={now} />)}
          {past.length ? <T v="label" style={{ marginTop: 6 }}>{t('live.recent').toUpperCase()}</T> : null}
          {past.map((i) => <LiveCard key={i.id} item={i} now={now} />)}
        </View>
      )}
    </Screen>
  );
}
