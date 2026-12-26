import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { AlertTriangle, Trash2 } from 'lucide-react-native';
import { Alert, View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C } from '@/theme';
import { Button, Card, Row, Screen, ScreenHeader, T } from '@/ui';

/** Delete account and data (a store requirement): explained, confirmed twice, then the student is signed out. */
export default function Account() {
  const { t } = useI18n();
  const { api, user, signOut } = useAuth();
  const del = useMutation({
    mutationFn: () => api.deleteAccount(),
    onSuccess: () => void signOut(),
    onError: () => Alert.alert(t('app.error')),
  });
  const ask = () =>
    Alert.alert(t('account.del.ask'), t('account.del.ask.body'), [
      { text: t('app.cancel'), style: 'cancel' },
      { text: t('account.del.btn'), style: 'destructive', onPress: () => del.mutate() },
    ]);
  return (
    <Screen header={<ScreenHeader title={t('account.title')} subtitle={user?.email ?? undefined} />}>
      <Card style={{ gap: 10 }}>
        <Row><AlertTriangle size={22} color={C.pink} /><T v="h3" style={{ flex: 1 }}>{t('account.del.title')}</T></Row>
        <T v="body">{t('account.del.body')}</T>
        <T v="small">{t('account.del.keep')}</T>
      </Card>
      <View style={{ marginTop: 16, gap: 10 }}>
        <Button title={t('account.del.btn')} variant="danger" icon={Trash2} loading={del.isPending} onPress={ask} />
        <Button title={t('legal.delete-account')} variant="ghost" onPress={() => router.push('/legal/delete-account')} />
      </View>
    </Screen>
  );
}
