import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Library } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { matches, SearchField } from '@/search-field';
import type { SyllabusArea } from '@eg/api';
import { Reveal } from '@/anim';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';
import { Badge, Empty, ErrorBox, ProgressBar, Row, Screen, ScreenHeader, Skeleton } from '@/ui';
import { areaKey } from '../subject';

/** One syllabus area (e.g. Indian GS): its subjects, each with Subject Test Papers and Topic-wise Test Sets. */
export default function AreaScreen() {
  const { area } = useLocalSearchParams<{ area: SyllabusArea }>();
  const { t, b, num } = useI18n();
  const { api } = useAuth();
  const [term, setTerm] = useState('');
  const q = useQuery({ queryKey: ['area-subjects', area], queryFn: () => api.areaSubjects(area) });
  return (
    <Screen keyboardShouldPersistTaps="handled" header={<ScreenHeader title={t(areaKey(area))} subtitle={t('th.subject.sub')} />}>
      <SearchField value={term} onChange={setTerm} placeholder={t('th.search.hint2')} />
      {q.isLoading ? <><Skeleton /><Skeleton /></> : q.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : (q.data?.length ?? 0) === 0 ? <Empty text={t('th.empty')} /> : (
        q.data!.filter((x) => matches(term, x.nameEn, x.nameHi)).map((x, i) => (
          <Reveal key={x.code} delay={Math.min(i, 6) * 40}>
            <Pressable onPress={() => router.push(`/browse/sub/${x.code}?area=${area}` as never)} accessibilityRole="button" style={({ pressed }) => ({ marginBottom: 10, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
              <View style={{ backgroundColor: C.white, borderRadius: 22, padding: 14, ...shadow.card }}>
                <Row>
                  <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Library size={22} color={C.primary} /></View>
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text numberOfLines={3} style={{ fontSize: 15.5, fontWeight: '800', color: C.ink }}>{b(x.nameEn, x.nameHi)}</Text>
                    <Row gap={6}>
                      <Badge text={t('th.subj.count', { p: num(x.papers), s: num(x.sets) })} tone="indigo" />
                      {x.free ? <Badge text={t('th.free', { n: num(x.free) })} tone="mint" /> : null}
                    </Row>
                  </View>
                  <ChevronRight size={20} color={C.faint} />
                </Row>
                {x.attempted > 0 ? <View style={{ marginTop: 10 }}><ProgressBar value={x.attempted} max={Math.max(1, x.papers + x.sets)} tone={C.primary} /></View> : null}
              </View>
            </Pressable>
          </Reveal>
        ))
      )}
    </Screen>
  );
}
