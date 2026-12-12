import { useQuery } from '@tanstack/react-query';
import { Pin } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Announcement } from '@eg/api';
import { AnnouncementSheet } from '@/home/announcements';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { stripMarks } from '@/rich';
import { C, shadow } from '@/theme';
import { Badge, Empty, ErrorBox, Row, Screen, ScreenHeader, Skeleton, T } from '@/ui';

export default function Announcements() {
  const { t, b, date } = useI18n();
  const { api } = useAuth();
  const q = useQuery({ queryKey: ['updates'], queryFn: () => api.updates() });
  const [open, setOpen] = useState<Announcement | null>(null);
  const items = q.data?.announcements ?? [];
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()} header={<ScreenHeader title={t('ann.title')} />}>
      {q.isLoading ? <><Skeleton h={96} /><Skeleton h={96} /></> : q.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : items.length === 0 ? <Empty text={t('ann.empty')} /> : (
        <View style={{ gap: 12 }}>
          {items.map((a) => (
            <Pressable key={a.id} onPress={() => setOpen(a)} accessibilityRole="button" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }], backgroundColor: C.white, borderRadius: 22, padding: 16, gap: 6, borderLeftWidth: 4, borderLeftColor: a.kind === 'alert' ? C.danger : a.kind === 'banner' ? C.gold : C.primary, ...shadow.card })}>
              <Row>
                <Text numberOfLines={2} style={{ flex: 1, color: C.ink, fontWeight: '900', fontSize: 16, lineHeight: 22 }}>{stripMarks(b(a.titleEn, a.titleHi))}</Text>
                {a.pinned ? <Pin size={15} color={C.primary} /> : null}
              </Row>
              <Text numberOfLines={3} style={{ color: C.ink2, fontSize: 14, lineHeight: 20 }}>{stripMarks(b(a.bodyEn, a.bodyHi))}</Text>
              <Row gap={8}>
                <Badge text={t(`ann.kind.${a.kind === 'alert' || a.kind === 'banner' ? a.kind : 'update'}` as never)} tone={a.kind === 'alert' ? 'red' : a.kind === 'banner' ? 'gold' : 'indigo'} />
                <T v="small">{date(a.publishedAt)}</T>
              </Row>
            </Pressable>
          ))}
        </View>
      )}
      <AnnouncementSheet item={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}
