import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '@/lib/auth';
import { DEV_LOGIN, GOOGLE_WEB_CLIENT_ID } from '@/lib/config';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { C } from '@/theme';
import { Button, T } from '@/ui';

/**
 * Native Google sign-in (account picker, no browser). It needs only the web client id here; Google matches the app itself by
 * its package name and signing key (an Android OAuth client registered for them in Google Cloud Console).
 */
function GoogleSignIn({ onToken, busy, onFail }: { onToken: (t: string) => void; busy: boolean; onFail: () => void }) {
  const { t } = useI18n();
  const [working, setWorking] = useState(false);
  const press = async () => {
    if (Platform.OS !== 'android') return onFail();
    setWorking(true);
    try {
      // loaded only on the phone: the library has no browser version
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GoogleSignin } = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
      GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, offlineAccess: false });
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      await GoogleSignin.signOut().catch(() => undefined); // always show the account picker
      const res = await GoogleSignin.signIn();
      const id = res.type === 'success' ? res.data.idToken : null;
      if (id) onToken(id);
      else if (res.type !== 'cancelled') onFail();
    } catch {
      onFail();
    } finally {
      setWorking(false);
    }
  };
  return <GoogleButton title={t('app.signin.google')} onPress={() => void press()} loading={busy || working} />;
}

/** The Google "G", drawn in its four brand colours. */
function GoogleG({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <Path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <Path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <Path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </Svg>
  );
}

/**
 * The one sign-in button. It never changes opacity or casts a shadow while pressed or loading (dimming a button that has a
 * shadow is what made the old one flash a dark box): the press and the wait are shown by colour and a spinner only.
 */
function GoogleButton({ title, onPress, loading }: { title: string; onPress: () => void; loading: boolean }) {
  return (
    <Pressable
      onPress={loading ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: loading }}
      android_ripple={{ color: 'rgba(90,61,240,0.12)', borderless: false }}
      style={({ pressed }) => ({ height: 56, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 12, backgroundColor: pressed || loading ? '#F1EEFF' : C.white, borderWidth: 1.5, borderColor: pressed || loading ? C.primary : C.line })}
    >
      {loading ? <ActivityIndicator size="small" color={C.primary} /> : <GoogleG />}
      <Text style={{ color: C.ink, fontWeight: '800', fontSize: 16 }}>{title}</Text>
    </Pressable>
  );
}

/** Hindi / English switch, so a student can pick the language before signing in. */
function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', backgroundColor: C.white, borderRadius: 18, padding: 3, borderWidth: 1, borderColor: C.line }}>
      {([['hi', 'हिं'], ['en', 'EN']] as const).map(([k, label]) => (
        <Pressable key={k} onPress={() => setLang(k)} accessibilityRole="radio" accessibilityState={{ checked: lang === k }} hitSlop={6} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, backgroundColor: lang === k ? C.primary : 'transparent' }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: lang === k ? C.white : C.ink2 }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function LoginScreen() {
  const { t } = useI18n();
  const { signIn, endedCode } = useAuth();
  const { width, height } = useWindowDimensions();
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  const go = async (token: string) => {
    setBusy(true);
    setError(null);
    try {
      await signIn(token);
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError(code === 'ACCOUNT_SUSPENDED' ? 'auth.suspended' : code === 'ACCOUNT_DELETED' ? 'auth.deleted' : 'app.signin.failed');
      setBusy(false);
    }
  };

  // the picture takes whatever room the sheet leaves, but never more than a comfortable square
  const art = Math.max(180, Math.min(width - 40, height * 0.38, 360));

  return (
    <LinearGradient colors={['#F4F2FF', '#E6E1FF']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image source={require('../assets/icon.png')} style={{ width: 36, height: 36, borderRadius: 11 }} resizeMode="cover" accessibilityIgnoresInvertColors />
            <Text style={{ fontSize: 20, fontWeight: '900', color: C.primaryDeep, letterSpacing: 0.2 }}>ExamGadh</Text>
          </View>
          <LangSwitch />
        </View>

        <Animated.View entering={FadeIn.duration(600)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no">
          <LottieView source={require('../assets/login-target.json')} autoPlay loop style={{ width: art, height: art }} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(500)} style={{ backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 26, paddingBottom: 18, shadowColor: '#2B1C86', shadowOpacity: 0.1, shadowRadius: 20, shadowOffset: { width: 0, height: -6 }, elevation: 12 }}>
          <Text style={{ fontSize: 25, fontWeight: '900', color: C.ink, textAlign: 'center', lineHeight: 32 }}>{t('app.signin.title')}</Text>
          <T v="muted" center style={{ marginTop: 8, marginBottom: 22 }}>{t('app.signin.sub')}</T>
          <View style={{ gap: 10 }}>
            {endedCode === 'SESSION_REPLACED' ? <T v="small" color={C.warn} center>{t('auth.sessionEnded')}</T> : null}
            {error ? <T v="small" color={C.danger} center>{t(error)}</T> : null}
            {Platform.OS === 'android' ? <GoogleSignIn onToken={go} busy={busy} onFail={() => setError('app.signin.failed')} /> : DEV_LOGIN ? null : <T v="small" color={C.warn} center>{t('app.signin.notset')}</T>}
            {DEV_LOGIN ? <Button title={t('app.signin.dev')} variant="soft" onPress={() => void go(`dev:mobile1:student@example.com:Test Student`)} /> : null}
          </View>
          <T v="small" center style={{ marginTop: 14 }}>{t('app.signin.secure')}</T>
          <Text style={{ marginTop: 10, textAlign: 'center', fontSize: 12.5, lineHeight: 19, color: C.muted }}>
            {t('login.agree')}{' '}
            <Text onPress={() => router.push('/legal/terms')} accessibilityRole="link" style={{ color: C.primary, fontWeight: '800' }}>{t('legal.terms')}</Text>
            {' · '}
            <Text onPress={() => router.push('/legal/privacy')} accessibilityRole="link" style={{ color: C.primary, fontWeight: '800' }}>{t('legal.privacy')}</Text>
          </Text>
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}
