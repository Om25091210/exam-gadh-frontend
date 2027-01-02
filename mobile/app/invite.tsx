import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Copy, Gift, Share2, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Share, TextInput, View } from 'react-native';
import { ApiError } from '@eg/api';
import { en } from '@eg/i18n';
import { useAuth } from '@/lib/auth';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { C } from '@/theme';
import { Button, Card, ErrorBox, Row, Screen, ScreenHeader, Section, Skeleton, Sticker, T } from '@/ui';

const STORE = 'https://play.google.com/store/apps/details?id=com.examgadh.app';

/** Invite a friend: share my code, or enter a friend's code. Both get free premium days. */
export default function Invite() {
  const { t } = useI18n();
  const { api, refreshUser } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['referral'], queryFn: () => api.referralMe() });
  const [friend, setFriend] = useState('');
  const redeem = useMutation({
    mutationFn: () => api.redeemReferral(friend.trim()),
    onSuccess: async (r) => {
      setFriend('');
      Alert.alert(t('invite.redeemed', { n: r.days }));
      await Promise.all([qc.invalidateQueries(), refreshUser()]);
    },
    onError: (e) => {
      const key = e instanceof ApiError ? (`error.${e.code}` as MessageKey) : null;
      Alert.alert(key && key in en ? t(key) : t('app.error'));
    },
  });
  const d = q.data;
  const message = d ? t('invite.message', { code: d.code, days: d.rewardDays, url: STORE }) : '';
  return (
    <Screen keyboardShouldPersistTaps="handled" header={<ScreenHeader title={t('invite.title')} subtitle={d ? t('invite.sub', { n: d.rewardDays }) : undefined} />}>
      {q.isLoading ? <Skeleton h={180} /> : q.isError || !d ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => void q.refetch()} /> : !d.enabled ? (
        <Card><T v="body">{t('invite.off')}</T></Card>
      ) : (
        <>
          <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 22 }}>
            <Sticker icon={Gift} tone="gold" size={64} />
            <T v="small">{t('invite.yourCode')}</T>
            <T v="h1" style={{ letterSpacing: 6, fontSize: 34, color: C.primary }}>{d.code}</T>
            <Row gap={10} style={{ marginTop: 6 }}>
              <Button title={t('invite.share')} icon={Share2} onPress={() => void Share.share({ message })} />
              <Button title={t('invite.copy')} variant="soft" icon={Copy} onPress={() => void Clipboard.setStringAsync(d.code)} />
            </Row>
          </Card>
          <Row gap={10} style={{ marginTop: 12 }}>
            <Card style={{ flex: 1, alignItems: 'center' }}><Users size={22} color={C.primary} /><T v="h2">{d.friends}</T><T v="small">{t('invite.friends')}</T></Card>
            <Card style={{ flex: 1, alignItems: 'center' }}><Gift size={22} color={C.mintDark} /><T v="h2">{d.daysEarned}</T><T v="small">{t('invite.daysEarned')}</T></Card>
          </Row>
          {!d.alreadyRedeemed ? (
            <Section title={t('invite.have')}>
              <Card style={{ gap: 10 }}>
                <TextInput value={friend} onChangeText={(v) => setFriend(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={12} placeholder={t('invite.placeholder')} placeholderTextColor={C.faint} accessibilityLabel={t('invite.have')} style={{ backgroundColor: C.bg, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 18, letterSpacing: 3, color: C.ink, fontWeight: '800' }} />
                <Button title={t('invite.apply')} disabled={friend.trim().length < 4} loading={redeem.isPending} onPress={() => redeem.mutate()} />
              </Card>
            </Section>
          ) : null}
        </>
      )}
    </Screen>
  );
}
