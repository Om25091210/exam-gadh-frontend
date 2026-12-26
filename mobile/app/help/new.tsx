import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { CheckCircle2, Send } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';
import { ApiError, type TicketCategory } from '@eg/api';
import { Reveal } from '@/anim';
import { useAuth } from '@/lib/auth';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { C } from '@/theme';
import { useKeyboardHeight } from '@/use-keyboard';
import { Button, Chip, Row, Screen, ScreenHeader, T } from '@/ui';

const CATS: TicketCategory[] = ['payment', 'account', 'test', 'content', 'app', 'other'];
const box = { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, fontSize: 15.5, color: C.ink } as const;

/** Write to the team. The team is e-mailed straight away; the answer comes back here and as a notification. */
export default function NewTicket() {
  const { t } = useI18n();
  const { api } = useAuth();
  const qc = useQueryClient();
  const kb = useKeyboardHeight();
  const [category, setCategory] = useState<TicketCategory>('payment');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const ok = subject.trim().length >= 3 && message.trim().length >= 10;
  const send = useMutation({
    mutationFn: () => api.createTicket({ category, subject: subject.trim(), message: message.trim() }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['tickets'] }); setSent(true); },
    onError: (e) => Alert.alert(e instanceof ApiError && e.code === 'TICKET_LIMIT' ? t('help.limit') : t('app.error')),
  });
  if (sent) {
    return (
      <Screen header={<ScreenHeader title={t('help.new')} />}>
        <Reveal>
          <View style={{ alignItems: 'center', gap: 12, paddingVertical: 40 }}>
            <CheckCircle2 size={84} color={C.success} />
            <T v="h1" center>{t('help.sent')}</T>
            <T v="body" center>{t('help.sent.sub')}</T>
            <View style={{ alignSelf: 'stretch', marginTop: 12 }}><Button title={t('help.done')} onPress={() => router.back()} /></View>
          </View>
        </Reveal>
      </Screen>
    );
  }
  return (
    <Screen keyboardShouldPersistTaps="handled" bottomPad={40 + kb} header={<ScreenHeader title={t('help.new')} subtitle={t('help.new.sub')} />}>
      <T v="label" style={{ marginBottom: 8 }}>{t('help.catq').toUpperCase()}</T>
      <Row gap={8} style={{ flexWrap: 'wrap', marginBottom: 16 }}>
        {CATS.map((c) => <Chip key={c} label={t(`help.cat.${c}` as MessageKey)} active={category === c} onPress={() => setCategory(c)} />)}
      </Row>
      <T v="label" style={{ marginBottom: 8 }}>{t('help.subject').toUpperCase()}</T>
      <TextInput value={subject} onChangeText={setSubject} maxLength={120} placeholder={t('help.subject.ph')} placeholderTextColor={C.faint} accessibilityLabel={t('help.subject')} style={{ ...box, paddingVertical: 13, marginBottom: 16 }} />
      <T v="label" style={{ marginBottom: 8 }}>{t('help.message').toUpperCase()}</T>
      <TextInput value={message} onChangeText={setMessage} maxLength={2000} multiline placeholder={t('help.message.ph')} placeholderTextColor={C.faint} accessibilityLabel={t('help.message')} textAlignVertical="top" style={{ ...box, minHeight: 150, paddingTop: 13, paddingBottom: 13 }} />
      <T v="small" style={{ marginTop: 6, textAlign: 'right' }}>{message.length}/2000</T>
      <View style={{ marginTop: 16 }}><Button title={t('help.send')} icon={Send} disabled={!ok} loading={send.isPending} onPress={() => send.mutate()} /></View>
    </Screen>
  );
}
