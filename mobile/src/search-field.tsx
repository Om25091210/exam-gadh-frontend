import { Search, X } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { C, shadow } from '@/theme';

/** The one search box used across the app: same look and behaviour on every list (clear button, search key, big tap target). */
export function SearchField({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: 18, paddingHorizontal: 14, marginBottom: 14, borderWidth: 1, borderColor: C.line, ...shadow.card }}>
      <Search size={19} color={C.primary} />
      <TextInput
        value={value}
        onChangeText={onChange}
        autoFocus={autoFocus}
        placeholder={placeholder}
        placeholderTextColor={C.faint}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel={placeholder}
        style={{ flex: 1, fontSize: 15.5, color: C.ink, paddingVertical: 13 }}
      />
      {value ? (
        <Pressable onPress={() => onChange('')} accessibilityRole="button" accessibilityLabel={t('zoom.close')} hitSlop={10}>
          <X size={19} color={C.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Case-insensitive match over several strings (English and Hindi names together). */
export const matches = (term: string, ...fields: Array<string | null | undefined>) => {
  const q = term.trim().toLowerCase();
  return q.length < 1 || fields.some((f) => (f ?? '').toLowerCase().includes(q));
};
