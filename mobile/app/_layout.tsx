import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import * as ScreenCapture from 'expo-screen-capture';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { ExploredProvider } from '@/lib/explored';
import { OnboardingProvider, useOnboarding } from '@/lib/onboarding';
import { useBillingSync } from '@/billing-sync';
import { usePushNotifications } from '@/push';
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
  if (booting) return <BootSkeleton />;
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: C.bg } }} />;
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
