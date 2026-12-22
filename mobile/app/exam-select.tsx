import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Search } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Reveal } from '@/anim';
import { examVisual } from '@/exam-visual';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { Button, ErrorBox, Screen, ScreenHeader, Skeleton, T } from '@/ui';

/**
 * "What are you preparing for?" Shown once right after the first sign-in (and whenever the saved exam is no longer offered),
 * and from Profile > Change exam. Every list in the app then follows this choice.
 */
export default function ExamSelect() {
  const { change } = useLocalSearchParams<{ change?: string }>();
  const changing = change === '1';
  const { t, b, num } = useI18n();
  const { api, user, refreshUser } = useAuth();
  const qc = useQueryClient();
  const exams = useQuery({ queryKey: ['exams'], queryFn: () => api.exams(), staleTime: 5 * 60_000 });
  const [picked, setPicked] = useState<string | null>(user?.targetExam ?? null);
  const [term, setTerm] = useState('');
  const list = exams.data ?? [];
  useEffect(() => {
    if (!picked && list.length === 1) setPicked(list[0].id); // nothing to choose between: preselect it
  }, [list, picked]);
  const shown = useMemo(() => list.filter((e) => !term.trim() || `${e.nameEn} ${e.nameHi} ${e.shortEn} ${e.shortHi}`.toLowerCase().includes(term.trim().toLowerCase())), [list, term]);

  const save = useMutation({
    mutationFn: (id: string) => api.updateMe({ targetExam: id }),
    onSuccess: async (_u, id) => {
      const switched = id !== user?.targetExam;
      await refreshUser();
      // another exam means other tests, notes and banners: drop everything cached for the old one
      if (switched) qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'exams' });
      router.replace('/(tabs)');
    },
    onError: () => Alert.alert(t('app.error')),
  });

  const footer = (
    <SafeAreaView edges={['bottom']} style={{ paddingHorizontal: 16, paddingBottom: 12, paddingTop: 8, backgroundColor: C.bg, gap: 8 }}>
      <Button title={changing ? t('exam.save') : t('exam.continue')} disabled={!picked} loading={save.isPending} onPress={() => picked && save.mutate(picked)} />
      {changing ? <Button title={t('common.cancel')} variant="ghost" onPress={() => router.back()} /> : <T v="small" center>{t('exam.later')}</T>}
    </SafeAreaView>
  );

  return (
    <Screen header={changing ? <ScreenHeader title={t('exam.change')} /> : undefined} footer={footer} bottomPad={20}>
      {changing ? null : (
        <Reveal>
          <LinearGradient colors={['#8A76FF', '#5A3DF0', '#2B1C86']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 30, padding: 22, marginTop: 8, overflow: 'hidden', ...shadow.lift }}>
            <View style={{ position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.1)' }} />
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>{t('exam.step').toUpperCase()}</Text>
            <Text style={{ color: C.white, fontSize: 26, fontWeight: '900', marginTop: 6, lineHeight: 33 }}>{t('exam.title')}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14.5, lineHeight: 21, marginTop: 6 }}>{t('exam.sub')}</Text>
          </LinearGradient>
        </Reveal>
      )}
      {list.length > 6 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14, marginTop: 14, borderWidth: 1, borderColor: C.line }}>
          <Search size={18} color={C.muted} />
          <TextInput value={term} onChangeText={setTerm} placeholder={t('exam.search')} placeholderTextColor={C.faint} style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: C.ink }} />
        </View>
      ) : null}
      <View style={{ gap: 12, marginTop: 16 }}>
        {exams.isLoading ? <><Skeleton h={96} /><Skeleton h={96} /></> : exams.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void exams.refetch()} /> : shown.map((e, i) => {
          const v = examVisual(e, i);
          const on = picked === e.id;
          const stages = [e.papers.some((p) => p.stage === 'prelims') ? t('app.notes.stage.prelims') : null, e.hasMains || e.papers.some((p) => p.stage === 'mains') ? t('app.notes.stage.mains') : null].filter(Boolean).join(' · ');
          return (
            <Reveal key={e.id} delay={Math.min(i, 8) * 60}>
              <Pressable onPress={() => setPicked(e.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={b(e.nameEn, e.nameHi)} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }], flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: on ? C.primarySofter : C.white, borderRadius: 24, padding: 14, borderWidth: 2.5, borderColor: on ? C.primary : 'transparent', ...shadow.card })}>
                <LinearGradient colors={[v.from, v.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 62, height: 62, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
                  <v.Icon size={30} color={C.white} strokeWidth={2.2} />
                </LinearGradient>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={{ fontSize: 18, fontWeight: '900', color: C.ink }}>{b(e.shortEn, e.shortHi)}</Text>
                  <Text numberOfLines={2} style={{ fontSize: 13, color: C.muted, lineHeight: 18 }}>{b(e.nameEn, e.nameHi)}</Text>
                  {stages ? <Text style={{ fontSize: 12, fontWeight: '800', color: C.primary, marginTop: 2 }}>{stages}{e.papers.length ? ` · ${t('exam.papers', { n: num(e.papers.length) })}` : ''}</Text> : null}
                </View>
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : C.white, borderWidth: on ? 0 : 2, borderColor: C.faint }}>
                  {on ? <Check size={17} color={C.white} strokeWidth={3} /> : null}
                </View>
              </Pressable>
            </Reveal>
          );
        })}
        {!exams.isLoading && !exams.isError && shown.length === 0 ? <T v="muted" center>{t('exam.none')}</T> : null}
      </View>
    </Screen>
  );
}
