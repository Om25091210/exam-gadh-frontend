import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ReceiptText } from 'lucide-react-native';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { Badge, Button, Card, Empty, ErrorBox, Row, Screen, ScreenHeader, Skeleton, T } from '@/ui';

const TONE = { paid: 'mint', created: 'gold', failed: 'red', refunded: 'gray' } as const;
const rupees = (p: number) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** Every payment the student made or started: status, amount, invoice number. */
export default function Orders() {
  const { t, b, date } = useI18n();
  const { api, refreshUser } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['orders'], queryFn: () => api.orders() });
  const sync = useMutation({
    mutationFn: () => api.syncPayments(),
    onSuccess: async () => { await Promise.all([qc.invalidateQueries(), refreshUser()]); },
  });
  return (
    <Screen refreshing={q.isRefetching} onRefresh={() => void q.refetch()} header={<ScreenHeader title={t('orders.title')} subtitle={t('orders.sub')} />}>
      {q.isLoading ? <><Skeleton h={84} /><Skeleton h={84} /></> : q.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : (q.data?.length ?? 0) === 0 ? <Empty text={t('orders.none')} /> : (
        <View style={{ gap: 10 }}>
          {q.data!.map((o) => (
            <Card key={o.id} style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="h3" style={{ flex: 1 }} numberOfLines={2}>{b(o.planNameEn, o.planNameHi)}{o.testId ? '' : ` · ${t('plans.months', { n: o.months })}`}</T>
                <Badge text={t(`orders.st.${o.status}` as MessageKey)} tone={TONE[o.status]} />
              </Row>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="small">{date(o.createdAt)}</T>
                <T v="h3" style={{ fontSize: 15 }}>{rupees(o.amountPaise)}</T>
              </Row>
              {o.invoiceNumber ? <Row gap={6}><ReceiptText size={14} color="#565A7C" /><T v="small">{t('pay.f.invoice')}: {o.invoiceNumber}</T></Row> : null}
              {o.status === 'created' ? <T v="small">{t('orders.unpaidNote')}</T> : null}
            </Card>
          ))}
        </View>
      )}
      <View style={{ marginTop: 16, gap: 10 }}>
        <Button title={sync.isPending ? t('pay.confirming') : t('orders.sync')} variant="soft" loading={sync.isPending} onPress={() => sync.mutate()} />
        <Button title={t('pay.help')} variant="ghost" onPress={() => router.push('/help')} />
      </View>
    </Screen>
  );
}
