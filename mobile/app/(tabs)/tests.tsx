import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { BookOpenCheck, ChevronRight, LayoutGrid, Radio, Search, Star, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Reveal } from '@/anim';
import { useAuth } from '@/lib/auth';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { ErrorBox, Screen, Skeleton, T, useTabPad } from '@/ui';

interface Tile {
  key: string;
  icon: LucideIcon;
  colors: [string, string];
  title: MessageKey;
  sub: string;
  foot?: string;
  live?: boolean;
  href: string;
}

function TileCard({ x }: { x: Tile }) {
  const Icon = x.icon;
  return (
    <Pressable onPress={() => router.push(x.href as never)} accessibilityRole="button" accessibilityLabel={x.sub} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <View style={{ backgroundColor: C.white, borderRadius: 26, padding: 14, minHeight: 176, ...shadow.card }}>
        <LinearGradient colors={x.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 50, height: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={26} color={C.white} strokeWidth={2.3} />
          {x.live ? <View style={{ position: 'absolute', top: -3, right: -3, width: 14, height: 14, borderRadius: 7, backgroundColor: '#16A34A', borderWidth: 2, borderColor: C.white }} /> : null}
        </LinearGradient>
        <TitleSub tkey={x.title} sub={x.sub} />
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, fontWeight: '700', color: C.primaryDark }}>{x.foot ?? ' '}</Text>
          <ChevronRight size={18} color={C.faint} />
        </View>
      </View>
    </Pressable>
  );
}
function TitleSub({ tkey, sub }: { tkey: MessageKey; sub: string }) {
  const { t } = useI18n();
  return (
    <View style={{ marginTop: 12, gap: 3 }}>
      <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{t(tkey)}</Text>
      <Text numberOfLines={3} style={{ fontSize: 12.5, color: C.muted, lineHeight: 17 }}>{sub}</Text>
    </View>
  );
}

/** The Test tab: four boxes (full-length, subject-wise, live, exam special), each opening its own step-by-step list. */
export default function TestsTab() {
  const { t, num } = useI18n();
  const { api } = useAuth();
  const pad = useTabPad();
  const q = useQuery({ queryKey: ['tests-hub'], queryFn: () => api.testsHub() });
  const h = q.data;
  const fullTotal = h ? h.full.gs.total + h.full.csat.total : 0;
  const fullDone = h ? h.full.gs.attempted + h.full.csat.attempted : 0;
  const subTotal = h ? h.subject.reduce((n, a) => n + a.subjectTests + a.topicSets, 0) : 0;
  const subDone = h ? h.subject.reduce((n, a) => n + a.attempted, 0) : 0;
  const tiles: Tile[] = h
    ? [
        { key: 'full', icon: BookOpenCheck, colors: ['#8A76FF', '#4A2FD1'], title: 'th.full', sub: t('th.full.sub'), foot: t('th.done', { done: num(fullDone), total: num(fullTotal) }), href: '/browse/full' },
        { key: 'subject', icon: LayoutGrid, colors: ['#5EEAD4', '#0B9D89'], title: 'th.subject', sub: t('th.subject.sub'), foot: t('th.done', { done: num(subDone), total: num(subTotal) }), href: '/browse/subject' },
        { key: 'live', icon: Radio, colors: ['#FF9DB0', '#E5486C'], title: 'th.live', sub: h.live.open > 0 ? t('th.live.open', { n: num(h.live.open) }) : t('th.live.none'), live: h.live.open > 0, href: '/live' },
        { key: 'special', icon: Star, colors: ['#FFD36B', '#E89A0C'], title: 'th.special', sub: t('th.special.sub'), foot: h.special.total ? t('th.done', { done: num(h.special.attempted), total: num(h.special.total) }) : undefined, href: '/browse/list?kinds=pyq,sectional,diagnostic,daily&title=special' },
      ]
    : [];
  return (
    <Screen bottomPad={pad} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <T v="h1" style={{ paddingTop: 12 }}>{t('th.title')}</T>
      <T v="muted" style={{ marginBottom: 12 }}>{t('th.sub')}</T>
      <Pressable onPress={() => router.push('/browse/search' as never)} accessibilityRole="search" accessibilityLabel={t('th.search')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 13, marginBottom: 16, opacity: pressed ? 0.85 : 1, ...shadow.card })}>
        <Search size={19} color={C.primary} />
        <Text style={{ flex: 1, fontSize: 14.5, color: C.muted }}>{t('th.search')}</Text>
      </Pressable>
      {q.isLoading ? (
        <View style={{ gap: 12 }}><Skeleton h={176} /><Skeleton h={176} /></View>
      ) : q.isError || !h ? (
        <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} />
      ) : (
        <Reveal>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}><TileCard x={tiles[0]} /><TileCard x={tiles[1]} /></View>
            <View style={{ flexDirection: 'row', gap: 12 }}><TileCard x={tiles[2]} /><TileCard x={tiles[3]} /></View>
          </View>
        </Reveal>
      )}
    </Screen>
  );
}
