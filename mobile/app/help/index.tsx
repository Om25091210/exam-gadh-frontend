import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ChevronDown, ChevronUp, LifeBuoy, MessageSquarePlus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { SupportTicket } from '@eg/api';
import { useAuth } from '@/lib/auth';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { SearchField } from '@/search-field';
import { C } from '@/theme';
import { Badge, Button, Card, Empty, ErrorBox, Row, Screen, ScreenHeader, Section, Skeleton, Sticker, T } from '@/ui';

const TONE = { open: 'gold', in_progress: 'indigo', resolved: 'mint' } as const;

function TicketCard({ x }: { x: SupportTicket }) {
  const { t, date } = useI18n();
  const [open, setOpen] = useState(x.status === 'resolved' && !!x.reply);
  return (
    <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
      <Card style={{ marginBottom: 10, gap: 8 }}>
        <Row>
          <View style={{ flex: 1, gap: 4 }}>
            <Row gap={6}><Badge text={t(`help.status.${x.status}` as MessageKey)} tone={TONE[x.status]} /><Badge text={t(`help.cat.${x.category}` as MessageKey)} tone="gray" /></Row>
            <T v="h3" numberOfLines={open ? undefined : 2}>{x.subject}</T>
            <T v="small">{date(x.createdAt)}</T>
          </View>
          {open ? <ChevronUp size={20} color={C.muted} /> : <ChevronDown size={20} color={C.muted} />}
        </Row>
        {open ? (
          <View style={{ gap: 8 }}>
            <T v="body">{x.message}</T>
            {x.reply ? (
              <View style={{ backgroundColor: C.primarySofter, borderRadius: 14, padding: 12, gap: 4 }}>
                <T v="label">{t('help.reply')}</T>
                <T v="body">{x.reply}</T>
              </View>
            ) : <T v="small">{t('help.waiting')}</T>}
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

/** Help Center: ready answers first (searchable), then "write to us" and the student's own requests with our replies. */
export default function Help() {
  const { t, b } = useI18n();
  const { api } = useAuth();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const id = setTimeout(() => setTerm(text.trim()), 250); return () => clearTimeout(id); }, [text]);
  const faqs = useQuery({ queryKey: ['faqs', term], queryFn: () => api.faqs(term || undefined), staleTime: 5 * 60_000 });
  const mine = useQuery({ queryKey: ['tickets'], queryFn: () => api.myTickets(), staleTime: 15_000 });
  return (
    <Screen keyboardShouldPersistTaps="handled" refreshing={faqs.isRefetching || mine.isRefetching} onRefresh={() => { void faqs.refetch(); void mine.refetch(); }} header={<ScreenHeader title={t('help.title')} subtitle={t('help.sub')} />}>
      <Card onPress={() => router.push('/help/new')} style={{ marginBottom: 16 }}>
        <Row>
          <Sticker icon={MessageSquarePlus} tone="peach" size={48} />
          <View style={{ flex: 1 }}>
            <T v="h3">{t('help.contact')}</T>
            <T v="small">{t('help.contact.sub')}</T>
          </View>
        </Row>
      </Card>

      {(mine.data?.items.length ?? 0) > 0 ? (
        <Section title={t('help.mine')}>{mine.data!.items.map((x) => <TicketCard key={x.id} x={x} />)}</Section>
      ) : null}

      <Section title={t('help.faq')}>
        <SearchField value={text} onChange={setText} placeholder={t('help.search')} />
        {faqs.isLoading ? <><Skeleton h={64} /><Skeleton h={64} /></> : faqs.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void faqs.refetch()} /> : (faqs.data?.length ?? 0) === 0 ? (
          <View style={{ gap: 12 }}><Empty text={t('help.none')} /><Button title={t('help.new')} icon={LifeBuoy} onPress={() => router.push('/help/new')} /></View>
        ) : faqs.data!.map((f) => (
          <Pressable key={f.id} onPress={() => setOpen(open === f.id ? null : f.id)} accessibilityRole="button" accessibilityState={{ expanded: open === f.id }}>
            <Card style={{ marginBottom: 10 }}>
              <Row>
                <T v="h3" style={{ flex: 1, fontSize: 15 }}>{b(f.qEn, f.qHi)}</T>
                {open === f.id ? <ChevronUp size={20} color={C.muted} /> : <ChevronDown size={20} color={C.muted} />}
              </Row>
              {open === f.id ? <T v="body" style={{ marginTop: 8 }}>{b(f.aEn, f.aHi)}</T> : null}
            </Card>
          </Pressable>
        ))}
      </Section>
    </Screen>
  );
}
