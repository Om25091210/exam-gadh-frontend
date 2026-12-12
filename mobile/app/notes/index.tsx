import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { BookOpen, ChevronRight, Crown, Lock, Search, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { Chip, Empty, ErrorBox, ProgressBar, Row, Screen, ScreenHeader, Skeleton, Sticker, T } from '@/ui';

type Stage = 'prelims' | 'mains';

/** Notes home: exam tabs, a Prelims / Mains switch, then one card per document in the student's language. */
export default function NotesHome() {
  const { t, b, num, lang } = useI18n();
  const { api } = useAuth();
  const [exam, setExam] = useState<string | undefined>();
  const params = useLocalSearchParams<{ stage?: string; area?: string }>();
  const [stage, setStage] = useState<Stage | undefined>(params.stage === 'mains' || params.stage === 'prelims' ? params.stage : undefined);
  const [area, setArea] = useState<string | undefined>(params.area || undefined);
  const [picked, setPicked] = useState(!!params.area);
  const lib = useQuery({ queryKey: ['note-library', lang, exam, stage, area], queryFn: () => api.noteLibrary({ lang, exam, stage, area }), placeholderData: (prev) => prev });
  const d = lib.data;
  const [q, setQ] = useState('');
  const term = q.trim();
  const found = useQuery({ queryKey: ['note-search', lang, term], queryFn: () => api.searchNotes(term, lang), enabled: term.length >= 2, placeholderData: (prev) => prev });
  const books = d?.subjects ?? [];
  // Mains opens on its first paper tab (Paper 1: Language) instead of one long list
  const firstPaper = d?.stage === 'mains' ? (d.areas ?? []).find((a) => a.area.startsWith('mains_p'))?.area : undefined;
  useEffect(() => { if (!picked && !area && firstPaper) setArea(firstPaper); }, [picked, area, firstPaper]);
  const paperTabs = (d?.areas ?? []).some((a) => a.area.startsWith('mains_p'));
  const card = (s: NonNullable<typeof d>['subjects'][number], i: number) => (
    <Pressable key={s.code} onPress={() => router.push(`/notes/s/${s.code}`)} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, backgroundColor: C.white, borderRadius: 22, padding: 14, marginBottom: 10, ...shadow.card })}>
      <Row>
        <Sticker icon={BookOpen} tone={(['indigo', 'mint', 'sky', 'pink', 'lilac', 'gold'] as const)[i % 6]} size={56} />
        <View style={{ flex: 1, gap: 6 }}>
          <T v="h3" numberOfLines={3}>{b(s.nameEn, s.nameHi)}</T>
          <T v="small">{t('app.notes.topicsCount', { n: num(s.topics.length) })} · {t('app.notes.progress', { a: num(s.completedCount), b: num(s.topics.length) })}</T>
          <ProgressBar value={s.completedCount} max={Math.max(s.topics.length, 1)} tone={C.mint} />
        </View>
      </Row>
    </Pressable>
  );
  return (
    <Screen keyboardShouldPersistTaps="handled" refreshing={lib.isRefetching} onRefresh={() => void lib.refetch()} header={<ScreenHeader title={t('app.learn.notes')} subtitle={t('app.learn.notes.sub')} right={d ? (d.premium ? <Crown size={22} color="#E89A0C" /> : <Lock size={20} color={C.faint} />) : undefined} />}>
      {lib.isLoading ? <><Skeleton h={90} /><Skeleton h={90} /></> : lib.isError || !d ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void lib.refetch()} /> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.white, borderRadius: 18, paddingHorizontal: 14, marginBottom: 12, ...shadow.card }}>
            <Search size={18} color={C.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder={t('ns.ph')} placeholderTextColor={C.faint} returnKeyType="search" style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: C.ink }} accessibilityLabel={t('ns.title')} />
            {q ? <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="clear"><X size={18} color={C.muted} /></Pressable> : null}
          </View>
          {term.length >= 2 ? (
            found.isLoading ? <><Skeleton h={70} /><Skeleton h={70} /></> : (found.data?.items ?? []).length === 0 ? <Empty text={t('ns.none')} /> : (found.data?.items ?? []).map((n) => (
              <Pressable key={n.id} onPress={() => router.push(`/notes/${n.id}`)} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, backgroundColor: C.white, borderRadius: 18, padding: 14, marginBottom: 8, ...shadow.card })}>
                <Row>
                  <View style={{ flex: 1, gap: 3 }}>
                    <T v="h3" style={{ fontSize: 15 }} numberOfLines={2}>{b(n.titleEn, n.titleHi)}</T>
                    <T v="small" numberOfLines={1}>{b(n.subjectEn, n.subjectHi)}{n.inTitle ? '' : ` · ${t('ns.inText')}`}</T>
                  </View>
                  {n.access === 'paid' && !d.premium ? <Lock size={15} color={C.faint} /> : null}
                  <ChevronRight size={20} color={C.faint} />
                </Row>
              </Pressable>
            ))
          ) : (
          <>
          {(d.exams ?? []).length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
              {(d.exams ?? []).map((e) => <Chip key={e.id} label={b(e.shortEn, e.shortHi)} active={d.exam === e.id} onPress={() => { setExam(e.id); setStage(undefined); setArea(undefined); setPicked(false); }} />)}
            </ScrollView>
          ) : null}
          {(d.stages ?? []).length > 1 ? (
            <View style={{ flexDirection: 'row', backgroundColor: C.primarySoft, borderRadius: 16, padding: 4, marginBottom: 14 }}>
              {(d.stages ?? []).map((st) => (
                <Pressable key={st} onPress={() => { setStage(st); setArea(undefined); setPicked(false); }} accessibilityRole="button" accessibilityState={{ selected: d.stage === st }} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: d.stage === st ? C.white : 'transparent' }}>
                  <Text style={{ fontWeight: '800', color: d.stage === st ? C.primaryDark : C.muted }}>{t(`app.notes.stage.${st}`)}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {(d.areas ?? []).length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
              {paperTabs ? null : <Chip label={t('na.all')} active={!d.area} onPress={() => { setPicked(true); setArea(undefined); }} />}
              {(d.areas ?? []).map((a) => <Chip key={a.area} label={t(`th.area.${a.area}` as MessageKey)} active={d.area === a.area} onPress={() => { setPicked(true); setArea(a.area); }} />)}
            </ScrollView>
          ) : null}
          {books.length === 0 ? <Empty text={t('app.notes.noDocs')} /> : books.map((s, i) => card(s, i))}
          </>
          )}
        </>
      )}
    </Screen>
  );
}
