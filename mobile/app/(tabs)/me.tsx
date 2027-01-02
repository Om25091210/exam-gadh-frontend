import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { examVisual } from '@/exam-visual';
import Constants from 'expo-constants';
import { CalendarCheck, ChevronRight, Eye, FileText, Gift, LifeBuoy, ListChecks, LogOut, ReceiptText, MessageCircleQuestion, ScrollText, ShieldCheck, Trash2, Undo2 } from 'lucide-react-native';
import { useCallback } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { MistakeSummary, RatingCard } from '@/rating';
import { MembershipCard, PremiumPill, usePremium } from '@/premium';
import { C } from '@/theme';
import { Button, Card, Chip, Row, Screen, Section, T, useTabPad } from '@/ui';

/** The exam the whole app follows, with a way to change it. */
function ExamCard() {
  const { t, b } = useI18n();
  const { api, user } = useAuth();
  const exams = useQuery({ queryKey: ['exams'], queryFn: () => api.exams(), staleTime: 5 * 60_000 });
  const idx = (exams.data ?? []).findIndex((e) => e.id === user?.targetExam);
  const e = idx >= 0 ? exams.data![idx] : null;
  if (!e) return null;
  const v = examVisual(e, idx);
  return (
    <View style={{ marginTop: 16 }}>
      <Card onPress={() => router.push('/exam-select?change=1')}>
        <Row>
          <LinearGradient colors={[v.from, v.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><v.Icon size={24} color={C.white} /></LinearGradient>
          <View style={{ flex: 1 }}>
            <T v="label">{t('exam.mine').toUpperCase()}</T>
            <T v="h3" numberOfLines={1}>{b(e.shortEn, e.shortHi)}</T>
          </View>
          <Text style={{ color: C.primary, fontWeight: '800' }}>{t('exam.change.btn')}</Text>
          <ChevronRight size={18} color={C.faint} />
        </Row>
      </Card>
    </View>
  );
}

export default function MeTab() {
  const { t, lang, setLang, date } = useI18n();
  const { user, api, signOut, refreshUser } = useAuth();
  const pad = useTabPad();
  const qc = useQueryClient();
  const progress = useQuery({ queryKey: ['progress'], queryFn: () => api.progress() });
  // coming back from a test or battle: the rating and the notebook change
  useFocusEffect(useCallback(() => { void qc.invalidateQueries({ queryKey: ['progress'] }); }, [qc]));
  const toggle = useMutation({ mutationFn: (v: boolean) => api.updateMe({ showOnLeaderboard: v }), onSuccess: () => void refreshUser() });
  const changeLang = (l: 'hi' | 'en') => {
    setLang(l);
    void api.updateMe({ language: l }).catch(() => undefined);
  };
  if (!user) return null;
  const member = usePremium();
  return (
    <Screen bottomPad={pad}>
      <LinearGradient colors={['#8A76FF', '#5A3DF0', '#2B1C86']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 30, padding: 20, marginTop: 10, alignItems: 'center' }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.4)' }}>
          <Text style={{ fontSize: 36, fontWeight: '800', color: C.primary }}>{(user.name[0] ?? '?').toUpperCase()}</Text>
        </View>
        <Text style={{ color: C.white, fontSize: 21, fontWeight: '800', marginTop: 10 }}>{user.name}</Text>
        {member.premium ? <View style={{ marginTop: 6 }}><PremiumPill /></View> : null}
        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>{user.email}</Text>
      </LinearGradient>

      {progress.data ? (
        <View style={{ gap: 14, marginTop: 16 }}>
          <RatingCard p={progress.data} />
          <MistakeSummary p={progress.data} />
        </View>
      ) : null}

      <ExamCard />

      <Card onPress={() => router.push('/invite')} style={{ marginTop: 14 }}>
        <Row>
          <Gift size={24} color={C.pinkDark} />
          <T v="h3" style={{ flex: 1 }}>{t('me.invite')}</T>
          <ChevronRight size={20} color={C.faint} />
        </Row>
      </Card>

      <Section title={t('app.me.plan')}>
        <MembershipCard />
      </Section>

      <Section title={t('app.tab.mentor')}>
        <View style={{ gap: 10 }}>
          {([['/doubts', 'nav.doubts', MessageCircleQuestion], ['/planner', 'nav.planner', CalendarCheck]] as const).map(([href, label, Icon]) => (
            <Card key={href} onPress={() => router.push(href)}>
              <Row>
                <Icon size={22} color={C.primary} />
                <T v="h3" style={{ flex: 1 }}>{t(label)}</T>
                <ChevronRight size={20} color={C.faint} />
              </Row>
            </Card>
          ))}
        </View>
      </Section>

      <Section title={t('app.me.language')}>
        <Row gap={8}>
          <Chip label="हिंदी" active={lang === 'hi'} onPress={() => changeLang('hi')} />
          <Chip label="English" active={lang === 'en'} onPress={() => changeLang('en')} />
        </Row>
      </Section>

      <Section title={t('nav.leaderboard')}>
        <Card>
          <Row>
            <Eye size={20} color={C.primary} />
            <T v="h3" style={{ flex: 1, fontSize: 14 }}>{t('app.me.leaderboardShow')}</T>
            <Switch value={user.showOnLeaderboard} onValueChange={(v) => toggle.mutate(v)} trackColor={{ true: C.primary, false: C.line }} />
          </Row>
        </Card>
      </Section>

      <Section title={t('me.help')}>
        <View style={{ gap: 10 }}>
          {([
            ['/orders', 'me.payments', ReceiptText],
            ['/help', 'me.help.center', LifeBuoy],
            ['/exam-info', 'app.learn.syllabus', ListChecks],
            ['/legal/privacy', 'legal.privacy', ShieldCheck],
            ['/legal/terms', 'legal.terms', FileText],
            ['/legal/refund', 'legal.refund', Undo2],
            ['/legal/disclaimer', 'legal.disclaimer', ScrollText],
            ['/account', 'me.account', Trash2],
          ] as const).map(([href, label, Icon]) => (
            <Card key={href} onPress={() => router.push(href)}>
              <Row>
                <Icon size={22} color={C.primary} />
                <T v="h3" style={{ flex: 1 }}>{t(label)}</T>
                <ChevronRight size={20} color={C.faint} />
              </Row>
            </Card>
          ))}
        </View>
        <T v="small" center style={{ marginTop: 12 }}>{t('me.version', { v: Constants.expoConfig?.version ?? '' })}</T>
      </Section>

      <Card style={{ marginTop: 18 }}>
        <Row>
          <ShieldCheck size={20} color={C.mintDark} />
          <T v="small" style={{ flex: 1 }}>{t('app.me.privacy')}</T>
        </Row>
      </Card>

      <View style={{ marginTop: 22 }}>
        <Button title={t('app.me.signOut')} variant="soft" icon={LogOut} onPress={() => Alert.alert(t('app.me.signOutAsk'), undefined, [{ text: t('app.cancel'), style: 'cancel' }, { text: t('app.me.signOut'), style: 'destructive', onPress: () => void signOut() }])} />
      </View>
    </Screen>
  );
}
