import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Ban, CheckCircle2, Clock, LifeBuoy, ReceiptText, ShieldCheck, XCircle, type LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Linking, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { ApiError, type CreatedOrder, type OrderStatusInfo } from '@eg/api';
import { Confetti, Pop } from '@/anim';
import { useAuth } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/lib/i18n';
import { C } from '@/theme';
import { Button, Card, Row, ScreenHeader, T } from '@/ui';

type Phase = 'creating' | 'paying' | 'confirming' | 'paid' | 'failed' | 'cancelled' | 'pending' | 'error';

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

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const TONE = {
  ok: { bg: C.successSoft, fg: C.success },
  warn: { bg: C.goldSoft, fg: C.warn },
  bad: { bg: C.dangerSoft, fg: C.danger },
  wait: { bg: C.primarySoft, fg: C.primary },
} as const;

/** One layout for every ending of a payment, so the student always knows exactly what happened to their money. */
function ResultPage({ tone, icon: Icon, title, body, facts, note, primary, secondary, help }: {
  tone: keyof typeof TONE;
  icon: LucideIcon;
  title: string;
  body: string;
  facts?: Array<[string, string]>;
  note?: string;
  primary: { title: string; onPress: () => void };
  secondary?: { title: string; onPress: () => void };
  help?: boolean;
}) {
  const { t } = useI18n();
  const c = TONE[tone];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      {tone === 'ok' ? <Confetti /> : null}
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22, gap: 14 }}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <Pop>
            <View style={{ width: 116, height: 116, borderRadius: 58, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={52} color={c.fg} strokeWidth={2.2} />
              </View>
            </View>
          </Pop>
          <T v="h1" center color={c.fg === C.primary ? C.ink : c.fg}>{title}</T>
          <T v="body" center>{body}</T>
        </View>
        {facts && facts.length ? (
          <Card style={{ gap: 10 }}>
            {facts.map(([k, v]) => (
              <Row key={k} style={{ justifyContent: 'space-between' }}>
                <T v="small">{k}</T>
                <T v="h3" style={{ fontSize: 15, flexShrink: 1, textAlign: 'right' }}>{v}</T>
              </Row>
            ))}
          </Card>
        ) : null}
        {note ? (
          <View style={{ backgroundColor: c.bg, borderRadius: 16, padding: 12 }}>
            <T v="small" style={{ color: C.ink2 }}>{note}</T>
          </View>
        ) : null}
        <View style={{ gap: 10, marginTop: 6 }}>
          <Button title={primary.title} onPress={primary.onPress} />
          {secondary ? <Button title={secondary.title} variant="soft" onPress={secondary.onPress} /> : null}
          {help ? <Button title={t('pay.help')} variant="ghost" icon={LifeBuoy} onPress={() => router.push('/help')} /> : null}
        </View>
        <Row gap={6} style={{ justifyContent: 'center', marginTop: 4 }}>
          <ShieldCheck size={14} color={C.muted} />
          <T v="small">{t('pay.secure')}</T>
        </Row>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function Checkout() {
  const { planId, months, testId } = useLocalSearchParams<{ planId?: string; months?: string; testId?: string }>();
  const { t, b, lang } = useI18n();
  const { api, user, refreshUser } = useAuth();
  const qc = useQueryClient();
  const [phase, setPhase] = useState<Phase>('creating');
  const [order, setOrder] = useState<CreatedOrder | null>(null);
  const [info, setInfo] = useState<OrderStatusInfo | null>(null);
  const [checking, setChecking] = useState(false);
  const started = useRef(false);
  const external = useRef(false); // a UPI app was opened: the checkout page may never report back, so ask the server
  const done = useRef(false);
  const orderRef = useRef<CreatedOrder | null>(null);
  const plans = useQuery({ queryKey: ['plans'], queryFn: () => api.plans(), staleTime: 10 * 60_000, enabled: !testId });
  const test = useQuery({ queryKey: ['test', testId], queryFn: () => api.test(testId!), enabled: !!testId, staleTime: 60_000 });

  // do not let a back press hide the result while the bank is being asked
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => phase === 'confirming');
    return () => sub.remove();
  }, [phase]);

  const begin = async () => {
    setPhase('creating');
    done.current = false;
    external.current = false;
    try {
      const o = testId ? await api.createTestOrder(testId) : await api.createOrder({ planId: planId!, months: Number(months) as 3 | 6 | 12 });
      orderRef.current = o;
      setOrder(o);
      setPhase('paying');
    } catch (e) {
      // "you already own it" is not an error: show it as done
      if (e instanceof ApiError && e.code === 'ALREADY_PURCHASED') {
        await Promise.all([qc.invalidateQueries(), refreshUser()]);
        return router.replace(`/test/${testId}`);
      }
      setPhase('error');
    }
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Asks OUR server about THIS order (which asks Razorpay). Only a "paid" answer ever shows the success page. */
  const check = async (): Promise<boolean> => {
    const o = orderRef.current;
    if (!o || done.current) return done.current;
    try {
      const r = await api.orderStatus(o.orderId);
      if (r.paid) {
        done.current = true;
        setInfo(r);
        await Promise.all([qc.invalidateQueries(), refreshUser()]);
        setPhase('paid');
        return true;
      }
    } catch {
      /* offline or a hiccup: the caller decides what to show */
    }
    return false;
  };

  /** Checks up to `tries` times; when it is still not paid, shows `otherwise`. */
  const settle = async (otherwise: Phase, tries = 1, gapMs = 2500) => {
    setPhase('confirming');
    for (let i = 0; i < tries; i++) {
      if (await check()) return;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, gapMs));
    }
    if (!done.current) setPhase(otherwise);
  };

  // coming back from GPay / PhonePe / Paytm: check right away, then keep checking
  useEffect(() => {
    if (phase !== 'paying') return;
    const tick = () => { if (external.current && !done.current) void check(); };
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') tick(); });
    const timer = setInterval(tick, 4000);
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
    if (done.current) return;
    if (m.type === 'dismiss') return void (await settle('cancelled'));
    if (m.type === 'failed') return void (await settle('failed'));
    if (m.type === 'error') return setPhase('error');
    if (m.type === 'success' && m.payload) {
      setPhase('confirming');
      try {
        await api.verifyPayment(m.payload);
      } catch {
        /* the signature call failed: the checks below ask Razorpay directly */
      }
      await settle('pending', 6, 3000);
    }
  };

  const planName = plans.data?.find((p) => p.id === planId);
  const what = testId ? (test.data ? b(test.data.titleEn, test.data.titleHi) : '') : planName ? `${b(planName.nameEn, planName.nameHi)} · ${t('plans.months', { n: Number(months) })}` : '';
  const amount = info?.amountPaise ?? order?.amountPaise;
  const leave = () => (testId ? router.back() : router.replace('/plans'));
  const retry = { title: t('pay.try'), onPress: () => void begin() };
  const close = { title: testId ? t('pay.back.test') : t('pay.back.plans'), onPress: leave };

  if (Platform.OS === 'web') return <ResultPage tone="warn" icon={Ban} title={t('plans.title')} body={t('pay.appOnly')} primary={close} />;
  if (phase === 'paid') {
    const facts: Array<[string, string]> = [];
    if (what) facts.push([testId ? t('pay.f.test') : t('pay.f.plan'), what]);
    if (amount) facts.push([t('pay.f.amount'), rupees(amount)]);
    if (info?.invoiceNumber) facts.push([t('pay.f.invoice'), info.invoiceNumber]);
    return (
      <ResultPage tone="ok" icon={CheckCircle2} title={t('pay.ok.title')} body={testId ? t('pay.ok.test') : t('pay.ok.plan')} facts={facts} note={t('pay.ok.note')}
        primary={testId ? { title: t('pay.ok.openTest'), onPress: () => router.replace(`/test/${testId}`) } : { title: t('pay.ok.start'), onPress: () => router.replace('/(tabs)') }}
        secondary={{ title: t('pay.ok.orders'), onPress: () => router.replace('/orders') }} />
    );
  }
  if (phase === 'cancelled') return <ResultPage tone="warn" icon={Ban} title={t('pay.cancel.title')} body={t('pay.cancel.body')} facts={amount ? [[t('pay.f.amount'), rupees(amount)], [t('pay.f.status'), t('pay.f.notCharged')]] : undefined} primary={retry} secondary={close} />;
  if (phase === 'failed') return <ResultPage tone="bad" icon={XCircle} title={t('pay.failed.title')} body={t('pay.failed.body')} note={t('pay.failed.note')} primary={retry} secondary={close} help />;
  if (phase === 'pending') {
    return (
      <ResultPage tone="wait" icon={Clock} title={t('pay.pending.title')} body={t('pay.pending.body')} note={t('pay.pending.note')}
        primary={{ title: checking ? t('pay.confirming') : t('pay.pending.check'), onPress: () => { if (checking) return; setChecking(true); void check().then((ok) => { setChecking(false); if (!ok) setPhase('pending'); }); } }}
        secondary={{ title: t('pay.ok.orders'), onPress: () => router.replace('/orders') }} help />
    );
  }
  if (phase === 'error') return <ResultPage tone="bad" icon={XCircle} title={t('pay.error.title')} body={t('pay.error.body')} primary={retry} secondary={close} help />;
  if (phase === 'creating' || phase === 'confirming' || !order) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
        <ActivityIndicator size="large" color={C.primary} />
        <T v="h3" center>{phase === 'confirming' ? t('pay.confirming') : t('pay.creating')}</T>
        {phase === 'confirming' ? <T v="small" center>{t('pay.confirming.sub')}</T> : null}
      </SafeAreaView>
    );
  }
  void lang;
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
