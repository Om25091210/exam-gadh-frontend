import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import * as ScreenCapture from 'expo-screen-capture';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { ExploredProvider } from '@/lib/explored';
import { OnboardingProvider, useOnboarding } from '@/lib/onboarding';
import { useBillingSync } from '@/billing-sync';
import { usePushNotifications } from '@/push';
import { UpdateGate } from '@/update-gate';
import { showAlarmsInForeground } from '@/study-alarms';
import { C } from '@/theme';
import { BootSkeleton } from '@/ui';

// keep the native splash (logo on the brand colour) up until the first real screen is ready: no black or blank gap
SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ fade: true, duration: 250 });

function Gate() {
  const { chosen } = useI18n();
  const { done } = useOnboarding();
  const { status, user, api } = useAuth();
  const exams = useQuery({ queryKey: ['exams'], queryFn: () => api.exams(), enabled: status === 'authed', staleTime: 5 * 60_000 });
  const segments = useSegments();
  const router = useRouter();
  usePushNotifications();
  useBillingSync();
  const first = segments[0] as string | undefined;

  // First launch: language -> three intro pages -> sign in. After that: straight to the app (or sign in).
  useEffect(() => {
    if (chosen === null || done === null || status === 'loading') return;
    if (chosen === false) {
      if (first !== 'language') router.replace('/language');
    } else if (status === 'anon') {
      const want = done ? '/login' : '/onboarding';
      const at = first === 'onboarding' ? '/onboarding' : first === 'login' ? '/login' : null;
      if (at !== want) router.replace(want);
    } else if (status === 'authed' && user) {
      // the student has not chosen an exam yet (or the saved one is no longer offered): choose before anything else
      const needs = !!exams.data?.length && !exams.data.some((e) => e.id === user.targetExam);
      if (needs && first !== 'exam-select') router.replace('/exam-select');
      else if (!needs && (first === 'login' || first === 'language' || first === 'onboarding')) router.replace('/');
    }
  }, [chosen, done, status, first, router, user, exams.data]);

  // no screenshots or screen recording anywhere in the app while signed in
  useEffect(() => {
    const on = status === 'authed';
    (on ? ScreenCapture.preventScreenCaptureAsync() : ScreenCapture.allowScreenCaptureAsync()).catch(() => undefined);
  }, [status]);

  const booting = chosen === null || done === null || status === 'loading';
  useEffect(() => {
    if (!booting) SplashScreen.hideAsync().catch(() => undefined);
  }, [booting]);

  // The redirects above run after the first frame. Until the student is on the screen they belong on, the loading skeleton stays
  // over the app and then fades away: no black flash, no glimpse of the wrong screen, no slide-in over an empty window.
  const want = chosen === false ? 'language' : status === 'anon' ? (done ? 'login' : 'onboarding') : null;
  const examsReady = exams.isFetched || exams.isError;
  const needsExam = status === 'authed' && !!user && !!exams.data?.length && !exams.data.some((e) => e.id === user.targetExam);
  const settled = booting ? false : want ? first === want : status === 'authed' ? examsReady && (needsExam ? first === 'exam-select' : first !== 'login' && first !== 'language' && first !== 'onboarding') : false;
  const [cover, setCover] = useState(true);
  useEffect(() => {
    if (!settled) return;
    const id = setTimeout(() => setCover(false), 150);
    return () => clearTimeout(id);
  }, [settled]);
  useEffect(() => {
    const id = setTimeout(() => setCover(false), 6000); // never keep the cover up if something never settles
    return () => clearTimeout(id);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {booting ? null : <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: C.bg } }} />}
      {booting ? null : <UpdateGate />}
      {booting || cover ? (
        <Animated.View exiting={FadeOut.duration(220)} style={[StyleSheet.absoluteFill, { backgroundColor: C.bg }]} pointerEvents="auto">
          <BootSkeleton />
        </Animated.View>
      ) : null}
    </View>
  );
}

showAlarmsInForeground();

export default function Root() {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } } }));
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <I18nProvider>
        <OnboardingProvider>
          <QueryClientProvider client={qc}>
            <AuthProvider>
              <ExploredProvider>
                <Gate />
              </ExploredProvider>
            </AuthProvider>
          </QueryClientProvider>
        </OnboardingProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
