import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { API_URL } from '@/lib/config';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { C } from '@/theme';
import { ErrorBox, ScreenHeader } from '@/ui';
import { SafeAreaView } from 'react-native-safe-area-context';

const DOCS = ['privacy', 'terms', 'refund', 'disclaimer', 'delete-account'] as const;

/** Privacy policy, terms and the other policies: the same responsive web pages as the website, shown inside the app. */
export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const { t, lang } = useI18n();
  const slug = (DOCS as readonly string[]).includes(doc) ? doc : 'privacy';
  const path = slug === 'delete-account' ? '/delete-account' : `/legal/${slug}`;
  const [err, setErr] = useState(false);
  const [key, setKey] = useState(0);
  const title = t(`legal.${slug}` as MessageKey);
  const base = new URL(API_URL).origin;
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScreenHeader title={title} />
      {err ? (
        <View style={{ padding: 16 }}><ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => { setErr(false); setKey((k) => k + 1); }} /></View>
      ) : (
        <WebView
          key={key}
          source={{ uri: `${base}${path}?embed=1&lang=${lang}` }}
          originWhitelist={['https://*', 'http://*']}
          startInLoadingState
          renderLoading={() => <View style={{ ...{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator size="large" color={C.primary} /></View>}
          onError={() => setErr(true)}
          onHttpError={() => setErr(true)}
          setSupportMultipleWindows={false}
          javaScriptEnabled
          style={{ flex: 1, backgroundColor: C.bg }}
          accessibilityLabel={title}
        />
      )}
    </SafeAreaView>
  );
}
