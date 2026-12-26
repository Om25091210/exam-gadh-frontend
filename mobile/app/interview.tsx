import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { BookOpen, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { matches, SearchField } from '@/search-field';
import { useI18n } from '@/lib/i18n';
import { RichText } from '@/rich';
import { C } from '@/theme';
import { Badge, Card, Empty, ErrorBox, Row, Screen, ScreenHeader, Section, Skeleton, Sticker, T } from '@/ui';

export default function Interview() {
  const { t, b, num, lang } = useI18n();
  const { api } = useAuth();
  const [open, setOpen] = useState<string | null>(null);
  const [term, setTerm] = useState('');
  const notes = useQuery({ queryKey: ['interview-notes', lang], queryFn: () => api.interviewNotes(lang) });
  const q = useQuery({ queryKey: ['interview'], queryFn: () => api.interview() });
  return (
    <Screen keyboardShouldPersistTaps="handled" refreshing={q.isRefetching} onRefresh={() => void q.refetch()} header={<ScreenHeader title={t('app.learn.interview')} subtitle={t('app.learn.interview.sub')} />}>
      <SearchField value={term} onChange={setTerm} placeholder={t('th.search.hint2')} />
      {(notes.data?.subjects ?? []).length > 0 ? (
        <Section title={t('iv.notes')}>
          {notes.data!.subjects.filter((s) => matches(term, s.nameEn, s.nameHi)).map((s) => (
            <Card key={s.code} style={{ marginBottom: 10 }} onPress={() => router.push(`/notes/s/${s.code}?src=interview`)}>
              <Row>
                <Sticker icon={BookOpen} tone="gold" size={52} />
                <View style={{ flex: 1, gap: 3 }}>
                  <T v="h3" numberOfLines={2}>{b(s.nameEn, s.nameHi)}</T>
                  <T v="small">{t('app.notes.topicsCount', { n: num(s.topics.length) })} · {t('app.notes.progress', { a: num(s.completedCount), b: num(s.topics.length) })}</T>
                </View>
                <ChevronRight size={20} color={C.muted} />
              </Row>
            </Card>
          ))}
        </Section>
      ) : null}
      {(q.data?.length ?? 0) > 0 ? <T v="h2" style={{ marginBottom: 8 }}>{t('iv.questions')}</T> : null}
      {q.isLoading ? <><Skeleton /><Skeleton /></> : q.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : (q.data?.length ?? 0) === 0 ? ((notes.data?.subjects ?? []).length ? null : <Empty text={t('app.tests.empty')} />) : q.data!.filter((i) => matches(term, i.qEn, i.qHi, i.category, i.pointsEn, i.pointsHi)).map((i) => (
        <Pressable key={i.id} onPress={() => setOpen(open === i.id ? null : i.id)} accessibilityRole="button" accessibilityState={{ expanded: open === i.id }}>
          <Card style={{ marginBottom: 10 }}>
            <Row>
              <View style={{ flex: 1, gap: 6 }}>
                <Badge text={i.category} tone="indigo" />
                <T v="h3">{b(i.qEn, i.qHi)}</T>
              </View>
              {open === i.id ? <ChevronUp size={20} color={C.muted} /> : <ChevronDown size={20} color={C.muted} />}
            </Row>
            {open === i.id ? <RichText text={b(i.pointsEn, i.pointsHi)} style={{ fontSize: 15, lineHeight: 24, color: C.ink2, marginTop: 10 }} /> : null}
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
