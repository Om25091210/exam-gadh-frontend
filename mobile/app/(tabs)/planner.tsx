import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { AlarmClock, BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Flag, GraduationCap, RotateCcw, Target, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { ApiError, type PlannerCreateBody, type PlannerLimits, type PlannerOptions, type PlannerPlan, type PlannerRoutine, type PlannerStage, type PlannerState, type PlannerTask, type PlannerWarning } from '@eg/api';
import { Reveal } from '@/anim';
import { useAuth } from '@/lib/auth';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { PremiumBanner } from '@/premium';
import { DEFAULT_ROUTINE, fmtTime, RoutineForm, routineValid } from '@/planner-parts';
import { cancelStudyAlarms, ensureAlarmPermission, syncStudyAlarms } from '@/study-alarms';
import { C, shadow, type Tone } from '@/theme';
import { Badge, Button, Card, Chip, ErrorBox, Row, Screen, ScreenHeader, Section, Skeleton, Sticker, T, ProgressBar, useTabPad } from '@/ui';

type Active = Extract<PlannerState, { plan: PlannerPlan }>;
const TYPE: Record<PlannerTask['type'], { icon: LucideIcon; tone: Tone; label: MessageKey }> = {
  study: { icon: BookOpen, tone: 'indigo', label: 'planner.type.study' },
  practice: { icon: Target, tone: 'mint', label: 'planner.type.practice' },
  revision: { icon: RotateCcw, tone: 'gold', label: 'planner.type.revision' },
  mock: { icon: ClipboardList, tone: 'pink', label: 'planner.type.mock' },
};

const premiumBanner = (t: (k: MessageKey, v?: Record<string, string | number>) => string) => <PremiumBanner title={t('sp.premium.title')} sub={t('sp.premium.sub')} cta={t('sp.premium.cta')} />;

function LimitNote({ l }: { l: PlannerLimits }) {
  const { t, num } = useI18n();
  return (
    <View style={{ backgroundColor: C.primarySofter, borderRadius: 14, padding: 10, gap: 2 }}>
      <T v="small" color={C.primaryDark}>{t('sp.limit.plans', { a: num(l.plansUsed), b: num(l.plansMax) })}</T>
      <T v="small" color={C.primaryDark}>{t('sp.limit.edit', { a: num(Math.max(0, l.editsMax - l.editsUsed)), b: num(l.editsMax) })}</T>
    </View>
  );
}

// ---------------------------------------------------------------- first-time wizard
function Wizard({ options, onDone, onCancel }: { options: PlannerOptions; onDone: (s: PlannerState) => void; onCancel?: () => void }) {
  const { t, b } = useI18n();
  const { api } = useAuth();
  const [step, setStep] = useState(0);
  const [examId, setExamId] = useState<string | null>(options.targetExam && options.exams.some((e) => e.id === options.targetExam) ? options.targetExam : (options.exams[0]?.id ?? null));
  const [stage, setStage] = useState<PlannerStage | null>(null);
  const [routine, setRoutine] = useState<PlannerRoutine>(DEFAULT_ROUTINE);
  const exam = options.exams.find((e) => e.id === examId);
  const stages = exam?.stages ?? [];
  const chosenStage = stage && stages.some((s) => s.stage === stage) ? stage : null;
  const go = useMutation({
    mutationFn: (body: PlannerCreateBody) => api.plannerCreate(body),
    onSuccess: onDone,
    onError: (e) => Alert.alert(e instanceof ApiError ? e.message : t('app.error')),
  });
  const next = () => {
    if (step === 0 && stages.length === 1) { setStage(stages[0]!.stage); setStep(2); return; }
    setStep(step + 1);
  };
  const back = () => setStep(step === 2 && stages.length === 1 ? 0 : step - 1);
  const canNext = step === 0 ? !!examId : step === 1 ? !!chosenStage : step === 2 ? routineValid(routine) : true;
  const submit = async () => {
    if (routine.remindersOn !== false || routine.wakeAlarmOn !== false) await ensureAlarmPermission();
    go.mutate({ ...routine, examId: examId!, stage: chosenStage! });
  };
  const titles: MessageKey[] = ['sp.step.exam', 'sp.step.stage', 'sp.step.routine', 'sp.step.review'];
  return (
    <View style={{ gap: 14 }}>
      <Row gap={6}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 9, backgroundColor: i <= step ? C.primary : C.primarySoft }} />)}</Row>
      <View>
        <T v="small">{t('sp.stepOf', { n: step + 1, m: 4 })}</T>
        <T v="h1">{t(titles[step]!)}</T>
      </View>

      {step === 0 ? (
        <View style={{ gap: 10 }}>
          <T v="muted">{t('sp.exam.sub')}</T>
          {options.exams.map((e) => (
            <Card key={e.id} onPress={() => setExamId(e.id)} style={{ borderWidth: 2, borderColor: examId === e.id ? C.primary : 'transparent' }}>
              <Row>
                <Sticker icon={GraduationCap} tone="indigo" size={48} />
                <View style={{ flex: 1 }}><T v="h3">{b(e.nameEn, e.nameHi)}</T><T v="small">{b(e.shortEn, e.shortHi)}</T></View>
                {examId === e.id ? <CheckCircle2 size={24} color={C.primary} /> : null}
              </Row>
            </Card>
          ))}
        </View>
      ) : null}

      {step === 1 ? (
        <View style={{ gap: 10 }}>
          <T v="muted">{t('sp.stage.sub')}</T>
          {stages.map((s) => (
            <Card key={s.stage} onPress={() => setStage(s.stage)} style={{ borderWidth: 2, borderColor: chosenStage === s.stage ? C.primary : 'transparent' }}>
              <Row>
                <Sticker icon={s.stage === 'prelims' ? Flag : GraduationCap} tone={s.stage === 'prelims' ? 'mint' : 'pink'} size={48} />
                <View style={{ flex: 1 }}>
                  <T v="h3">{t(s.stage === 'prelims' ? 'sp.stage.prelims' : 'sp.stage.mains')}</T>
                  <T v="small">{t('sp.stage.items', { n: s.items })}</T>
                </View>
                {chosenStage === s.stage ? <CheckCircle2 size={24} color={C.primary} /> : null}
              </Row>
            </Card>
          ))}
        </View>
      ) : null}

      {step === 2 ? <RoutineForm value={routine} onChange={setRoutine} /> : null}

      {step === 3 ? (
        <Card style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}><T v="label">{t('sp.step.exam')}</T><T v="h3">{exam ? b(exam.shortEn, exam.shortHi) : ''} · {t(chosenStage === 'mains' ? 'sp.stage.mains' : 'sp.stage.prelims')}</T></Row>
          <Row style={{ justifyContent: 'space-between' }}><T v="label">{t('sp.wake')} / {t('sp.bed')}</T><T v="h3">{fmtTime(routine.wakeMin)} – {fmtTime(routine.bedMin)}</T></Row>
          {routine.workStartMin != null ? <Row style={{ justifyContent: 'space-between' }}><T v="label">{t('sp.work')}</T><T v="h3">{fmtTime(routine.workStartMin)} – {fmtTime(routine.workEndMin!)}</T></Row> : null}
          <Row style={{ justifyContent: 'space-between' }}><T v="label">{t('sp.hours')}</T><T v="h3">{routine.hoursPerDay} {t('sp.h')} · {t('sp.daysCount', { n: routine.studyDays.length })}</T></Row>
          {routine.examDate ? <Row style={{ justifyContent: 'space-between' }}><T v="label">{t('sp.examDate')}</T><T v="h3">{routine.examDate}</T></Row> : null}
          <T v="small">{t('sp.review.note')}</T>
        </Card>
      ) : null}

      <Row gap={10}>
        {step > 0 ? <Button title={t('common.back')} variant="soft" onPress={back} style={{ flex: 1 }} /> : onCancel ? <Button title={t('app.cancel')} variant="soft" onPress={onCancel} style={{ flex: 1 }} /> : null}
        {step < 3 ? <Button title={t('sp.next')} disabled={!canNext} onPress={next} style={{ flex: 2 }} /> : <Button title={t('sp.create')} icon={Check} loading={go.isPending} onPress={() => void submit()} style={{ flex: 2 }} />}
      </Row>
    </View>
  );
}

// ---------------------------------------------------------------- today
function TaskRow({ task, onAct, busy, notes }: { task: PlannerTask; onAct: (a: 'done' | 'skip' | 'undo' | 'tomorrow') => void; busy?: boolean; notes?: Record<string, string> }) {
  const { t, b } = useI18n();
  const k = TYPE[task.type];
  const done = task.status === 'done';
  const skipped = task.status === 'skipped';
  const title = task.parts && task.parts > 1 && task.type === 'study' ? `${b(task.titleEn, task.titleHi)} (${task.part}/${task.parts})` : b(task.titleEn, task.titleHi);
  return (
    <Card style={{ opacity: skipped ? 0.55 : 1, gap: 8 }}>
      <Row>
        <Pressable onPress={() => onAct(done || skipped ? 'undo' : 'done')} disabled={busy} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={title} hitSlop={8} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: done ? C.success : C.faint, backgroundColor: done ? C.success : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {done ? <Check size={20} color={C.white} /> : null}
        </Pressable>
        <View style={{ flex: 1 }}>
          <T v="h3" style={{ fontSize: 15, textDecorationLine: done || skipped ? 'line-through' : 'none' }} numberOfLines={2}>{title}</T>
          <T v="small" numberOfLines={1}>{fmtTime(task.startMin)} · {t('planner.minutes', { n: task.minutes })}{task.subjectEn ? ` · ${b(task.subjectEn, task.subjectHi ?? task.subjectEn)}` : ''}</T>
        </View>
        <Sticker icon={k.icon} tone={k.tone} size={40} />
      </Row>
      {task.status === 'pending' ? (
        <Row gap={14} style={{ paddingLeft: 46 }}>
          <Pressable onPress={() => onAct('tomorrow')} hitSlop={8} accessibilityRole="button"><Text style={{ color: C.primary, fontWeight: '700', fontSize: 13 }}>{t('sp.tomorrow')}</Text></Pressable>
          <Pressable onPress={() => onAct('skip')} hitSlop={8} accessibilityRole="button"><Text style={{ color: C.muted, fontWeight: '700', fontSize: 13 }}>{t('sp.skip')}</Text></Pressable>
          {task.subjectCode && notes?.[task.subjectCode] ? <Pressable onPress={() => router.push(`/notes?stage=mains&area=${notes[task.subjectCode!]}`)} hitSlop={8} accessibilityRole="button"><Text style={{ color: C.mintDark, fontWeight: '700', fontSize: 13 }}>{t('sp.openNotes')}</Text></Pressable> : null}
        </Row>
      ) : null}
    </Card>
  );
}

function Warnings({ list }: { list: PlannerWarning[] }) {
  const { t } = useI18n();
  if (!list.length) return null;
  const text = (w: PlannerWarning) => {
    switch (w.code) {
      case 'LESS_TIME_THAN_SYLLABUS': return t('sp.warn.less', { n: w.itemsLeft, h: Math.max(0.5, w.extraHoursPerDay) });
      case 'NO_FREE_TIME': return t('sp.warn.nofree');
      case 'NO_SYLLABUS': return t('sp.warn.nosyllabus');
      case 'WORK_LEAVES_LITTLE_TIME': return t('sp.warn.work', { n: w.freeMinutes });
      case 'EXAM_TOO_CLOSE': return t('sp.warn.close');
    }
  };
  return (
    <View style={{ gap: 8, marginBottom: 12 }}>
      {list.map((w, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10, backgroundColor: C.warnSoft, borderRadius: 16, padding: 12 }}>
          <TriangleAlert size={20} color={C.warn} />
          <Text style={{ flex: 1, color: C.warn, fontWeight: '600', fontSize: 13 }}>{text(w)}</Text>
        </View>
      ))}
    </View>
  );
}

const nextDay = (ymd: string) => new Date(new Date(`${ymd}T00:00:00Z`).getTime() + 86_400_000).toISOString().slice(0, 10);

function TodayTab({ s, act, busy, reschedule, notes }: { s: Active; act: (t: PlannerTask, a: 'done' | 'skip' | 'undo' | 'tomorrow') => void; busy: boolean; reschedule: () => void; notes: Record<string, string> }) {
  const { t, date } = useI18n();
  const pending = s.todayTasks.filter((x) => x.status === 'pending').length;
  return (
    <View style={{ gap: 10 }}>
      <Warnings list={s.plan.warnings} />
      {s.progress.missed > 0 ? (
        <Card style={{ backgroundColor: C.coralSoft, gap: 8 }}>
          <T v="h3">{t('sp.missed', { n: s.progress.missed })}</T>
          <T v="small">{t('sp.missed.sub')}</T>
          <Button title={t('sp.reschedule')} icon={RotateCcw} small variant="soft" onPress={reschedule} loading={busy} />
        </Card>
      ) : null}
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="h2">{t('planner.today')}</T>
        <Badge text={t('sp.leftToday', { n: pending })} tone={pending ? 'indigo' : 'mint'} />
      </Row>
      {s.todayTasks.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 22 }}><T v="body" center>{t('sp.freeDay')}</T></Card>
      ) : s.todayTasks.map((x) => <TaskRow key={x.id} task={x} busy={busy} notes={notes} onAct={(a) => act(x, a)} />)}
      {pending === 0 && s.todayTasks.length > 0 ? <Card style={{ backgroundColor: C.successSoft, alignItems: 'center' }}><T v="h3" color={C.success}>{t('sp.allDone')}</T></Card> : null}
      {s.upcoming.length ? (
        <Section title={t('sp.upcoming')}>
          <View style={{ gap: 8 }}>
            {s.upcoming.slice(0, 6).map((x) => (
              <Card key={x.id}>
                <Row>
                  <Sticker icon={TYPE[x.type].icon} tone={TYPE[x.type].tone} size={36} />
                  <View style={{ flex: 1 }}>
                    <T v="h3" style={{ fontSize: 14 }} numberOfLines={1}>{useTitle(x)}</T>
                    <T v="small">{date(x.date)} · {fmtTime(x.startMin)} · {t('planner.minutes', { n: x.minutes })}</T>
                  </View>
                </Row>
              </Card>
            ))}
          </View>
        </Section>
      ) : null}
    </View>
  );
}
function useTitle(x: PlannerTask) {
  const { b } = useI18n();
  return b(x.titleEn, x.titleHi);
}

// ---------------------------------------------------------------- calendar
function CalendarTab({ s, act, busy, notes }: { s: Active; act: (t: PlannerTask, a: 'done' | 'skip' | 'undo' | 'tomorrow') => void; busy: boolean; notes: Record<string, string> }) {
  const { t, date, num } = useI18n();
  const { api } = useAuth();
  const [month, setMonth] = useState(s.today.slice(0, 7));
  const [sel, setSel] = useState(s.today);
  const cal = useQuery({ queryKey: ['planner-cal', month], queryFn: () => api.plannerCalendar(month) });
  const day = useQuery({ queryKey: ['planner-day', sel, s.progress.done, s.progress.total], queryFn: () => api.plannerDay(sel) });
  const days = useMemo(() => new Map((cal.data?.days ?? []).map((d) => [d.date, d])), [cal.data]);
  const [y, m] = month.split('-').map(Number) as [number, number];
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const cells: Array<number | null> = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const shift = (d: number) => { const dt = new Date(Date.UTC(y, m - 1 + d, 1)); setMonth(dt.toISOString().slice(0, 7)); };
  const heads: MessageKey[] = ['sp.day.1', 'sp.day.2', 'sp.day.3', 'sp.day.4', 'sp.day.5', 'sp.day.6', 'sp.day.0'];
  return (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="<"><ChevronLeft size={24} color={C.primary} /></Pressable>
          <T v="h3">{date(`${month}-01`).replace(/^\d+\s*/, '')}</T>
          <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityRole="button" accessibilityLabel=">"><ChevronRight size={24} color={C.primary} /></Pressable>
        </Row>
        <View style={{ flexDirection: 'row' }}>{heads.map((h) => <Text key={h} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '800', color: C.muted }}>{t(h)}</Text>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (d === null) return <View key={`e${i}`} style={{ width: `${100 / 7}%`, height: 46 }} />;
            const ymd = `${month}-${String(d).padStart(2, '0')}`;
            const info = days.get(ymd);
            const full = info && info.total > 0 && info.done === info.total;
            const isSel = sel === ymd;
            const isExam = cal.data?.examDate === ymd;
            return (
              <Pressable key={ymd} onPress={() => setSel(ymd)} accessibilityRole="button" accessibilityLabel={ymd} style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: isExam ? C.pink : full ? C.mintSoft : info ? C.primarySofter : 'transparent', borderWidth: isSel ? 2 : ymd === s.today ? 1 : 0, borderColor: isSel ? C.primary : C.faint }}>
                  <Text style={{ fontWeight: '700', fontSize: 13, color: isExam ? C.white : C.ink }}>{num(d)}</Text>
                  {info ? <View style={{ position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: info.mock ? C.gold : full ? C.mintDark : C.primary }} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Row gap={14} style={{ flexWrap: 'wrap' }}>
          <Row gap={5}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary }} /><T v="small">{t('sp.cal.planned')}</T></Row>
          <Row gap={5}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.mintDark }} /><T v="small">{t('sp.cal.done')}</T></Row>
          <Row gap={5}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.gold }} /><T v="small">{t('planner.type.mock')}</T></Row>
          <Row gap={5}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.pink }} /><T v="small">{t('sp.cal.exam')}</T></Row>
        </Row>
      </Card>
      <T v="h3">{date(sel)}</T>
      {day.isLoading ? <Skeleton h={80} /> : (day.data?.tasks ?? []).length === 0 ? <T v="muted">{t('sp.freeDay')}</T> : day.data!.tasks.map((x) => <TaskRow key={x.id} task={x} busy={busy} notes={notes} onAct={(a) => act(x, a)} />)}
    </View>
  );
}

// ---------------------------------------------------------------- edit
function EditTab({ s, onSaved, onNew }: { s: Active; onSaved: (n: PlannerState) => void; onNew: () => void }) {
  const { t, b } = useI18n();
  const { api } = useAuth();
  const qc = useQueryClient();
  const p = s.plan;
  const [routine, setRoutine] = useState<PlannerRoutine>({ hoursPerDay: p.hoursPerDay, studyDays: p.studyDays, wakeMin: p.wakeMin, bedMin: p.bedMin, workStartMin: p.workStartMin, workEndMin: p.workEndMin, window: p.window, level: p.level, remindersOn: p.remindersOn, wakeAlarmOn: p.wakeAlarmOn, examDate: p.examDate });
  const [bias, setBias] = useState<Record<string, number>>(p.subjectBias ?? {});
  const lim = s.limits;
  const noEdits = lim.editsUsed >= lim.editsMax;
  const canNew = lim.plansUsed < lim.plansMax;
  const subjects = useQuery({ queryKey: ['planner-subjects'], queryFn: () => api.plannerSubjects() });
  const save = useMutation({
    mutationFn: async () => {
      if (routine.remindersOn !== false || routine.wakeAlarmOn !== false) await ensureAlarmPermission();
      return api.plannerUpdate({ ...routine, subjectBias: bias });
    },
    onSuccess: (n) => { void qc.invalidateQueries({ queryKey: ['planner-subjects'] }); onSaved(n); Alert.alert(t('sp.saved')); },
    onError: (e) => Alert.alert(e instanceof ApiError ? e.message : t('app.error')),
  });
  const reset = useMutation({
    mutationFn: async () => { await api.plannerReset(); await cancelStudyAlarms(); },
    onSuccess: () => onSaved({ plan: null }),
  });
  return (
    <View style={{ gap: 14 }}>
      <LimitNote l={lim} />
      {!lim.premium ? premiumBanner(t) : noEdits ? <T v="small" center>{t('sp.limit.editNone')}</T> : null}
      <Section title={t('sp.edit.subjects')}>
        <T v="small" style={{ marginBottom: 8 }}>{t('sp.edit.subjects.sub')}</T>
        {subjects.isLoading ? <Skeleton h={120} /> : (
          <View style={{ gap: 8 }}>
            {(subjects.data?.subjects ?? []).map((x) => {
              const v = bias[x.subjectCode] ?? 0;
              return (
                <Card key={x.subjectCode} style={{ gap: 8 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <T v="h3" style={{ fontSize: 15 }} numberOfLines={1}>{b(x.subjectEn, x.subjectHi)}</T>
                      <T v="small">{t('sp.subj.meta', { n: x.topics, h: Math.round(x.minutes / 6) / 10 })}</T>
                    </View>
                    {x.weakTopics > 0 ? <Badge text={t('sp.subj.weak', { n: x.weakTopics })} tone="red" /> : null}
                  </Row>
                  <Row gap={6}>
                    <Chip label={t('sp.bias.less')} active={v === -1} onPress={() => setBias({ ...bias, [x.subjectCode]: -1 })} />
                    <Chip label={t('sp.bias.normal')} active={v === 0} onPress={() => setBias({ ...bias, [x.subjectCode]: 0 })} />
                    <Chip label={t('sp.bias.focus')} active={v === 1} onPress={() => setBias({ ...bias, [x.subjectCode]: 1 })} />
                  </Row>
                </Card>
              );
            })}
          </View>
        )}
      </Section>
      <Section title={t('sp.edit.routine')}>
        <RoutineForm value={routine} onChange={setRoutine} />
      </Section>
      <Button title={t('sp.save')} icon={Check} disabled={!routineValid(routine) || noEdits} loading={save.isPending} onPress={() => save.mutate()} />
      <T v="small" center>{t('sp.save.note')}</T>
      {canNew ? <Button title={t('sp.limit.newPlan')} variant="soft" onPress={() => Alert.alert(t('sp.limit.newPlan'), t('sp.limit.newConfirm'), [{ text: t('app.cancel'), style: 'cancel' }, { text: t('sp.limit.newPlan'), onPress: onNew }])} /> : null}
      <Button title={t('sp.reset')} variant="soft" onPress={() => Alert.alert(t('sp.reset'), lim.premium ? t('sp.reset.ask') : `${t('sp.reset.ask')} ${t('sp.limit.freeUsed')}`, [{ text: t('app.cancel'), style: 'cancel' }, { text: t('sp.reset'), style: 'destructive', onPress: () => reset.mutate() }])} />
      <Button title={t('sp.mentor')} variant="soft" onPress={() => router.push('/planner-mentor')} />
    </View>
  );
}

// ---------------------------------------------------------------- dashboard
function Dashboard({ s, setState, onNew }: { s: Active; setState: (n: PlannerState) => void; onNew: () => void }) {
  const { t, b, date, num } = useI18n();
  const { api } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'today' | 'calendar' | 'edit'>('today');
  const refresh = (n: PlannerState) => { setState(n); void qc.invalidateQueries({ queryKey: ['planner-cal'] }); void qc.invalidateQueries({ queryKey: ['planner-day'] }); };
  const m = useMutation({
    mutationFn: async (v: { t: PlannerTask; a: 'done' | 'skip' | 'undo' | 'tomorrow' }) => v.a === 'tomorrow' ? api.plannerMove(v.t.id, { date: nextDay(s.today > v.t.date ? s.today : v.t.date) }) : api.plannerTask(v.t.id, v.a),
    onSuccess: refresh,
    onError: (e) => Alert.alert(e instanceof ApiError && e.code === 'IN_WORK_TIME' ? t('sp.err.work') : e instanceof ApiError ? e.message : t('app.error')),
  });
  const resched = useMutation({ mutationFn: () => api.plannerReschedule(), onSuccess: refresh });
  const syl = useQuery({ queryKey: ['syllabus', s.plan.examId, s.plan.stage], queryFn: () => api.syllabus(s.plan.examId, s.plan.stage), staleTime: 10 * 60_000 });
  const notes: Record<string, string> = Object.fromEntries((syl.data?.papers ?? []).filter((p) => p.notesArea).map((p) => [p.paperCode, p.notesArea!]));
  const act = (x: PlannerTask, a: 'done' | 'skip' | 'undo' | 'tomorrow') => m.mutate({ t: x, a });
  const pr = s.progress;
  return (
    <View style={{ gap: 14 }}>
      <Reveal>
        <LinearGradient colors={['#8A76FF', '#5A3DF0', '#2B1C86']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 20, ...shadow.lift }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700' }}>{s.exam ? b(s.exam.shortEn, s.exam.shortHi) : ''} · {t(s.plan.stage === 'mains' ? 'sp.stage.mains' : 'sp.stage.prelims')}</Text>
            {s.daysLeft != null ? <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ color: C.white, fontWeight: '800', fontSize: 12 }}>{t('sp.daysLeft', { n: num(s.daysLeft) })}</Text></View> : null}
          </Row>
          <Text style={{ color: C.white, fontSize: 34, fontWeight: '800', marginTop: 6 }}>{num(pr.pct)}%</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', marginBottom: 10 }}>{t('sp.progress', { a: num(pr.done), b: num(pr.total) })}</Text>
          <View style={{ height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}><View style={{ width: `${pr.pct}%`, height: '100%', backgroundColor: C.white, borderRadius: 99 }} /></View>
          <Row gap={6} style={{ marginTop: 12 }}>
            <AlarmClock size={16} color="rgba(255,255,255,0.9)" />
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600' }}>{s.plan.endDate ? t('sp.endsOn', { d: date(s.plan.endDate) }) : ''}</Text>
          </Row>
        </LinearGradient>
      </Reveal>

      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        {([['today', 'sp.tab.today'], ['calendar', 'sp.tab.calendar'], ['edit', 'sp.tab.edit']] as const).map(([k, l]) => <Chip key={k} label={t(l)} active={tab === k} onPress={() => setTab(k)} />)}
      </Row>

      {tab === 'today' ? (
        <>
          <TodayTab s={s} act={act} busy={m.isPending || resched.isPending} reschedule={() => resched.mutate()} notes={notes} />
          {s.subjects.length ? (
            <Section title={t('sp.bySubject')}>
              <Card style={{ gap: 12 }}>
                {s.subjects.map((x) => (
                  <View key={x.subjectCode} style={{ gap: 4 }}>
                    <Row style={{ justifyContent: 'space-between' }}><T v="small" numberOfLines={1} style={{ flex: 1 }}>{b(x.subjectEn ?? x.subjectCode, x.subjectHi ?? x.subjectCode)}</T><T v="small">{num(x.done)}/{num(x.total)}</T></Row>
                    <ProgressBar value={x.done} max={x.total} tone={C.mintDark} />
                  </View>
                ))}
              </Card>
            </Section>
          ) : null}
        </>
      ) : tab === 'calendar' ? <CalendarTab s={s} act={act} busy={m.isPending} notes={notes} /> : <EditTab s={s} onSaved={refresh} onNew={onNew} />}
    </View>
  );
}

export default function Planner() {
  const tabPad = useTabPad();
  const { t, b } = useI18n();
  const { api } = useAuth();
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ['planner'], queryFn: () => api.planner() });
  const options = useQuery({ queryKey: ['planner-options'], queryFn: () => api.plannerOptions(), staleTime: 5 * 60_000 });
  const [creating, setCreating] = useState(false);
  const setState = (n: PlannerState) => { qc.setQueryData(['planner'], n); void qc.invalidateQueries({ queryKey: ['planner-options'] }); setCreating(false); };
  const s = state.data;
  const active = s && s.plan ? (s as Active) : null;

  // the phone rings at the start of every planned block, and at wake-up time
  useEffect(() => {
    if (!active) { void cancelStudyAlarms(); return; }
    const tasks = [...active.todayTasks, ...active.upcoming];
    void syncStudyAlarms(active.plan, tasks, {
      title: t('sp.alarm.title'), wakeTitle: t('sp.alarm.wake'), wakeBody: t('sp.alarm.wake.body'),
      taskTitle: (x) => b(x.titleEn, x.titleHi), time: fmtTime,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.dataUpdatedAt]);

  return (
    <Screen refreshing={state.isRefetching} onRefresh={() => void state.refetch()} header={<ScreenHeader title={t('planner.title')} back={false} />} bottomPad={tabPad} keyboardShouldPersistTaps="handled">
      {state.isLoading || options.isLoading ? <><Skeleton h={160} /><Skeleton h={200} /></> : state.isError || options.isError ? <ErrorBox message={t('app.error')} retryLabel={t('app.retry')} onRetry={() => { void state.refetch(); void options.refetch(); }} /> : creating && options.data ? <Wizard options={options.data} onDone={setState} onCancel={() => setCreating(false)} /> : active ? <Dashboard s={active} setState={setState} onNew={() => setCreating(true)} /> : options.data ? (
        options.data.limits.plansUsed >= options.data.limits.plansMax ? <View style={{ gap: 12 }}><T v="h2">{t('sp.limit.freeUsed')}</T>{premiumBanner(t)}</View> : <View style={{ gap: 12 }}>{!options.data.limits.premium ? <T v="small">{t('sp.limit.free')}</T> : null}<Wizard options={options.data} onDone={setState} /></View>
      ) : null}
    </Screen>
  );
}
