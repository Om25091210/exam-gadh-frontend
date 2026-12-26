import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, FileText, Layers } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { matches, SearchField } from '@/search-field';
import { Reveal } from '@/anim';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { Badge, Empty, ErrorBox, ProgressBar, Row, Screen, ScreenHeader, Skeleton, T } from '@/ui';

/** One subject: its Subject Test Papers (50 papers) and its chapters, each opening Topic-wise Test Sets. */
export default function SubjectScreen() {
  const { code, area } = useLocalSearchParams<{ code: string; area: string }>();
  const { t, b, num } = useI18n();
  const { api } = useAuth();
  const subjects = useQuery({ queryKey: ['area-subjects', area], queryFn: () => api.areaSubjects(area) });
  const topics = useQuery({ queryKey: ['area-topics', area], queryFn: () => api.areaTopics(area) });
  const [term, setTerm] = useState('');
  const s = subjects.data?.find((x) => x.code === code);
  const mine = (topics.data ?? []).filter((x) => x.subjectCode === code && matches(term, x.nameEn, x.nameHi));
  const name = s ? b(s.nameEn, s.nameHi) : mine[0] ? b(mine[0].subjectEn, mine[0].subjectHi) : '';
  const loading = subjects.isLoading || topics.isLoading;
  return (
    <Screen keyboardShouldPersistTaps="handled" header={<ScreenHeader title={name || t('th.subject')} subtitle={t('th.subject.sub')} />}>
      <SearchField value={term} onChange={setTerm} placeholder={t('th.search.hint2')} />
      {loading ? <><Skeleton h={110} /><Skeleton /></> : subjects.isError || topics.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => { void subjects.refetch(); void topics.refetch(); }} /> : !s && mine.length === 0 ? <Empty text={t('th.empty')} /> : (
        <Reveal>
          {s && s.papers > 0 ? (
            <Pressable onPress={() => router.push(`/browse/list?kind=subject&subject=${code}&order=sort&name=${encodeURIComponent(name)}` as never)} accessibilityRole="button" style={({ pressed }) => ({ marginBottom: 18, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
              <LinearGradient colors={['#8A76FF', '#4A2FD1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 16, ...shadow.lift }}>
                <Row>
                  <View style={{ width: 50, height: 50, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><FileText size={25} color="#fff" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{t('th.subj.papers')}</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12.5, marginTop: 2 }}>{t('th.subj.papers.n', { n: num(s.papers) })}</Text>
                  </View>
                  <ChevronRight size={22} color="#fff" />
                </Row>
              </LinearGradient>
            </Pressable>
          ) : null}
          {mine.length > 0 ? (
            <>
              <T v="label" style={{ marginBottom: 8 }}>{t('th.subj.chapters').toUpperCase()}</T>
              {mine.map((x) => (
                <Pressable key={x.topicCode} onPress={() => router.push(`/browse/list?kind=topic&area=${area}&topic=${x.topicCode}&order=sort&name=${encodeURIComponent(b(x.nameEn, x.nameHi))}` as never)} accessibilityRole="button" style={({ pressed }) => ({ marginBottom: 10, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
                  <View style={{ backgroundColor: C.white, borderRadius: 20, padding: 13, ...shadow.card }}>
                    <Row>
                      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Layers size={21} color={C.primary} /></View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text numberOfLines={3} style={{ fontSize: 14.5, fontWeight: '800', color: C.ink }}>{b(x.nameEn, x.nameHi)}</Text>
                        <Row gap={6}>
                          <Badge text={t('th.topic.sets', { n: num(x.sets) })} tone="indigo" />
                          {x.free ? <Badge text={t('th.free', { n: num(x.free) })} tone="mint" /> : null}
                        </Row>
                      </View>
                      <ChevronRight size={19} color={C.faint} />
                    </Row>
                    {x.attempted > 0 ? <View style={{ marginTop: 9 }}><ProgressBar value={x.attempted} max={x.sets} tone={C.primary} /></View> : null}
                  </View>
                </Pressable>
              ))}
            </>
          ) : null}
        </Reveal>
      )}
    </Screen>
  );
}
