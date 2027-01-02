'use client';
import { useI18n } from '@eg/i18n';
import { Alert, Button, Card, ErrorState, Field, Input, PageHeader, Skeleton, useToast } from '@eg/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift, Share2, Users } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { errorKey } from '@/lib/errors';

const STORE = 'https://play.google.com/store/apps/details?id=com.examgadh.app';

export default function InvitePage() {
  const { t } = useI18n();
  const { api } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['referral'], queryFn: () => api.referralMe() });
  const [friend, setFriend] = useState('');
  const redeem = useMutation({
    mutationFn: () => api.redeemReferral(friend.trim()),
    onSuccess: async (r) => { toast.show(t('invite.redeemed', { n: r.days }), 'success'); setFriend(''); await qc.invalidateQueries(); },
    onError: (e) => toast.show(t(errorKey(e)), 'danger'),
  });
  const d = q.data;
  const share = async () => {
    if (!d) return;
    const text = t('invite.message', { code: d.code, days: d.rewardDays, url: STORE });
    if (navigator.share) await navigator.share({ text }).catch(() => undefined);
    else await navigator.clipboard.writeText(text).then(() => toast.show(t('invite.copy'), 'success'));
  };
  return (
    <>
      <PageHeader title={t('invite.title')} subtitle={d ? t('invite.sub', { n: d.rewardDays }) : undefined} />
      {q.isLoading ? <Skeleton className="h-40" /> : q.isError || !d ? <ErrorState message={t('exam.loadFailed')} onRetry={() => q.refetch()} /> : !d.enabled ? <Alert tone="info">{t('invite.off')}</Alert> : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3 text-center">
            <Gift className="mx-auto size-10 text-accent-600" aria-hidden />
            <p className="text-sm text-ink-500">{t('invite.yourCode')}</p>
            <p className="select-all text-4xl font-black tracking-[0.3em] text-primary-700">{d.code}</p>
            <Button onClick={() => void share()}><Share2 className="mr-2 size-4" aria-hidden />{t('invite.share')}</Button>
            <p className="flex items-center justify-center gap-2 text-sm text-ink-500"><Users className="size-4" aria-hidden />{t('invite.friends')}: <b>{d.friends}</b> · {t('invite.daysEarned')}: <b>{d.daysEarned}</b></p>
          </Card>
          {!d.alreadyRedeemed ? (
            <Card className="space-y-3">
              <h2 className="text-lg font-bold">{t('invite.have')}</h2>
              <Field label={t('invite.placeholder')}>{(p) => <Input {...p} value={friend} maxLength={12} onChange={(e) => setFriend(e.target.value.toUpperCase())} />}</Field>
              <Button loading={redeem.isPending} disabled={friend.trim().length < 4} onClick={() => redeem.mutate()}>{t('invite.apply')}</Button>
            </Card>
          ) : null}
        </div>
      )}
    </>
  );
}
