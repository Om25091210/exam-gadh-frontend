import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, XCircle } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { ApiError, type CreatedOrder } from '@eg/api';
import { Confetti, Pop } from '@/anim';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { C } from '@/theme';
import { Button, ScreenHeader, T } from '@/ui';

type Phase = 'creating' | 'paying' | 'confirming' | 'paid' | 'failed' | 'cancelled' | 'unverified' | 'error';

/** Razorpay Standard Checkout page. It only reports back what happened; our server decides whether the payment is real. */
function checkoutHtml(o: CreatedOrder, name: string, email: string, desc: string) {
  const opts = { key: o.keyId, amount: o.amountPaise, currency: o.currency, name: 'ExamGadh', description: desc, order_id: o.razorpayOrderId, prefill: { name, email }, theme: { color: '#5a3df0' } };
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#eef0f8;font-family:sans-serif}</style></head>
<body><script src="https://checkout.razorpay.com/v1/checkout.js"></script><script>
function post(m){window.ReactNativeWebView.postMessage(JSON.stringify(m));}
var failed=false;
var o=${JSON.stringify(opts).replace(/</g, '\\u003c')};
o.handler=function(r){post({type:'success',payload:r});};
o.modal={ondismiss:function(){post({type:failed?'failed':'dismiss'});},confirm_close:true};
window.onload=function(){try{var rz=new Razorpay(o);rz.on('payment.failed',function(){failed=true;});rz.open();}catch(e){post({type:'error'});}};
</script></body></html>`;
}

export default function Checkout() {
  const { planId, months, testId } = useLocalSearchParams<{ planId?: string; months?: string; testId?: string }>();
  const { t } = useI18n();
  const { api, user, refreshUser } = useAuth();
  const qc = useQueryClient();
  const [phase, setPhase] = useState<Phase>('creating');
  const [order, setOrder] = useState<CreatedOrder | null>(null);
  const started = useRef(false);
  const external = useRef(false); // a UPI app was opened: the checkout page may never report back, so ask the server
  const done = useRef(false);

  const begin = async () => {
    setPhase('creating');
    try {
      const o = testId ? await api.createTestOrder(testId) : await api.createOrder({ planId: planId!, months: Number(months) as 3 | 6 | 12 });
      setOrder(o);
      setPhase('paying');
    } catch (e) {
      setPhase(e instanceof ApiError && e.status >= 500 ? 'error' : 'error');
    }
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Asks the server whether Razorpay received this payment; true (and shows the success page) when it did. */
  const settle = async (): Promise<boolean> => {
    try {
      const r = await api.syncPayments();
      // a single test is paid once it opens for this student; a plan once any entitlement is active
      const ok = testId ? !(await api.test(testId)).locked : r.credited > 0 || r.entitlements.length > 0;
      if (ok) {
        done.current = true;
        await Promise.all([qc.invalidateQueries(), refreshUser()]);
        setPhase('paid');
        return true;
      }
    } catch {
      /* try again on the next tick */
    }
    return false;
  };

  // coming back from GPay / PhonePe / Paytm: check right away, then keep checking for a minute
  useEffect(() => {
    if (phase !== 'paying') return;
    const check = () => { if (external.current && !done.current) void settle(); };
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); });
    const timer = setInterval(check, 4000);
    return () => { sub.remove(); clearInterval(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const html = useMemo(() => (order ? checkoutHtml(order, user?.name ?? '', user?.email ?? '', testId ? 'ExamGadh test' : `${planId} · ${months}`) : ''), [order, user, planId, months, testId]);

  const onMessage = async (e: WebViewMessageEvent) => {
    let m: { type: string; payload?: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string } };
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (m.type === 'dismiss') {
      if (!(await settle())) setPhase('cancelled');
      return;
    }
    if (m.type === 'failed') return setPhase('failed');
    if (m.type === 'error') return setPhase('error');
    if (m.type === 'success' && m.payload) {
      setPhase('confirming');
      try {
        await api.verifyPayment(m.payload);
        await Promise.all([qc.invalidateQueries(), refreshUser()]);
        setPhase('paid');
      } catch {
        // the confirmation call failed: ask the server to check with Razorpay directly before giving up
        if (!(await settle())) setPhase('unverified');
      }
    }
  };

  const result = (icon: 'ok' | 'no', title: string, body: string, retry?: boolean) => (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      {icon === 'ok' ? <Confetti /> : null}
      <Pop>{icon === 'ok' ? <CheckCircle2 size={84} color={C.success} /> : <XCircle size={84} color={C.pink} />}</Pop>
      <T v="h1" center>{title}</T>
      <T v="body" center>{body}</T>
      <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 12 }}>
        {retry ? <Button title={t('app.retry')} onPress={() => void begin()} /> : null}
        <Button title={t('app.close')} variant={retry ? 'soft' : 'primary'} onPress={() => (testId ? router.back() : router.replace('/plans'))} />
      </View>
    </SafeAreaView>
  );

  if (Platform.OS === 'web') return result('no', t('plans.title'), 'Payments open only inside the phone app.');
  if (phase === 'paid') return result('ok', t('plans.pay.success'), '');
  if (phase === 'failed') return result('no', t('plans.pay.failed'), '', true);
  if (phase === 'cancelled') return result('no', t('plans.pay.cancelled'), '', true);
  if (phase === 'unverified') return result('no', t('plans.pay.verifyFailed'), '');
  if (phase === 'error') return result('no', t('plans.pay.notConfigured'), t('app.error'), true);
  if (phase === 'creating' || phase === 'confirming' || !order) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <ActivityIndicator size="large" color={C.primary} />
        <T v="h3">{phase === 'confirming' ? t('plans.pay.processing') : t('app.loading')}</T>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScreenHeader title={t('plans.title')} />
      <WebView
        style={{ flex: 1, backgroundColor: C.bg }}
        source={{ html, baseUrl: 'https://checkout.razorpay.com' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(e) => void onMessage(e)}
        setSupportMultipleWindows={false}
        // UPI apps (upi:, phonepe:, tez:, paytmmp: ...) are opened outside the WebView
        onShouldStartLoadWithRequest={(r) => {
          if (/^https?:|^about:|^data:|^blob:/i.test(r.url)) return true;
          external.current = true;
          void Linking.openURL(r.url).catch(() => undefined);
          return false;
        }}
      />
    </SafeAreaView>
  );
}
