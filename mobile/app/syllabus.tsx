import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C } from '@/theme';
import { Badge, Button, Card, Empty, ErrorBox, Row, Screen, ScreenHeader, Skeleton, T } from '@/ui';

/** The official syllabus of an exam stage: papers, their parts, and the study units inside each part. */
export default function Syllabus() {
  const { exam, stage } = useLocalSearchParams<{ exam: string; stage?: string }>();
  const { t, b, num } = useI18n();
  const { api } = useAuth();
  const st = stage === 'prelims' ? 'prelims' : 'mains';
  const q = useQuery({ queryKey: ['syllabus', exam, st], queryFn: () => api.syllabus(exam!, st), enabled: !!exam });
  const [open, setOpen] = useState<string | null>(null);
  const [unit, setUnit] = useState<string | null>(null);
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()} header={<ScreenHeader title={t('syl.title')} subtitle={t('syl.sub')} />}>
      {q.isLoading ? <><Skeleton /><Skeleton /></> : q.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : (q.data?.papers.length ?? 0) === 0 ? <Empty text={t('syl.empty')} /> : q.data!.papers.map((p) => {
        const isOpen = open === p.paperCode;
        return (
          <Card key={p.paperCode} style={{ marginBottom: 12, gap: 10 }}>
            <Pressable onPress={() => setOpen(isOpen ? null : p.paperCode)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
              <Row>
                <View style={{ flex: 1, gap: 4 }}>
                  <T v="h3">{b(p.paperEn, p.paperHi)}</T>
                  <T v="small">{t('syl.marks', { m: num(p.marks), h: num(p.minutes / 60) })}</T>
                </View>
                {isOpen ? <ChevronUp size={20} color={C.muted} /> : <ChevronDown size={20} color={C.muted} />}
              </Row>
            </Pressable>
            {isOpen ? (
              <View style={{ gap: 12 }}>
                {p.noteEn ? <View style={{ backgroundColor: C.primarySofter, borderRadius: 14, padding: 10, gap: 2 }}><T v="label">{t('syl.format')}</T><T v="small">{b(p.noteEn, p.noteHi)}</T></View> : null}
                {p.parts.map((pt) => (
                  <View key={pt.partNo} style={{ gap: 8 }}>
                    <Badge text={`${num(pt.partNo)}. ${b(pt.partEn, pt.partHi)}`} tone="indigo" />
                    {pt.units.map((u) => (
                      <Pressable key={u.id} onPress={() => setUnit(unit === u.id ? null : u.id)} accessibilityRole="button" style={{ backgroundColor: C.bg, borderRadius: 14, padding: 12, gap: 4 }}>
                        <Row>
                          <T v="h3" style={{ fontSize: 14, flex: 1 }}>{b(u.nameEn, u.nameHi)}</T>
                          {unit === u.id ? <ChevronUp size={18} color={C.muted} /> : <ChevronDown size={18} color={C.muted} />}
                        </Row>
                        {unit === u.id ? <><T v="small">{b(u.detailEn, u.detailHi)}</T><T v="small" color={C.primary}>{t('syl.minutes', { n: num(u.studyMin) })}</T></> : null}
                      </Pressable>
                    ))}
                  </View>
                ))}
                {p.notesArea ? <Button title={t('syl.notes')} icon={BookOpen} variant="soft" small onPress={() => router.push(`/notes?stage=mains&area=${p.notesArea}`)} /> : null}
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
