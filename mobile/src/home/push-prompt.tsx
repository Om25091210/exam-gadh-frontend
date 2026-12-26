import { BellRing } from 'lucide-react-native';
import { Platform, Pressable, Text, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { usePushPermission } from '@/push';
import { C, shadow } from '@/theme';

/** Shown only while notifications are off on this phone: one tap asks (or opens the phone's settings). Gone as soon as it is on. */
export function PushPrompt() {
  const { t } = useI18n();
  const { state, enable } = usePushPermission();
  if (Platform.OS === 'web' || state !== 'denied') return null;
  return (
    <Pressable onPress={() => void enable()} accessibilityRole="button" accessibilityLabel={t('push.on')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.white, borderRadius: 22, padding: 14, borderWidth: 1.5, borderColor: C.primarySoft, transform: [{ scale: pressed ? 0.985 : 1 }], ...shadow.card })}>
      <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}><BellRing size={22} color={C.primary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', color: C.ink, fontSize: 15 }}>{t('push.title')}</Text>
        <Text style={{ color: C.muted, fontSize: 13, lineHeight: 18 }}>{t('push.sub')}</Text>
      </View>
      <Text style={{ color: C.primary, fontWeight: '900' }}>{t('push.on')}</Text>
    </Pressable>
  );
}
