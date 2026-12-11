import { Briefcase, Minus, Plus } from 'lucide-react-native';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import type { PlannerDayPart, PlannerLevel, PlannerRoutine } from '@eg/api';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { C } from '@/theme';
import { Card, Chip, Row, T } from '@/ui';

export const fmtTime = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/**
 * - / + buttons around a value. The label sits on the left and the controls on the right, so nothing can overlap or
 * run off a narrow screen; the value shrinks to fit instead of pushing the buttons out of the card.
 */
export function Stepper({ value, label, onMinus, onPlus }: { value: string; label?: string; onMinus: () => void; onPlus: () => void; small?: boolean }) {
  const btn = { width: 44, height: 44, borderRadius: 22, backgroundColor: C.primarySoft, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: label ? 'space-between' : 'center', gap: 10 }}>
      {label ? <T v="label" style={{ flex: 1 }} numberOfLines={2}>{label}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <Pressable onPress={onMinus} accessibilityRole="button" accessibilityLabel="-" style={({ pressed }) => [btn, pressed && { opacity: 0.6 }]} hitSlop={4}><Minus size={20} color={C.primary} /></Pressable>
        <View style={{ width: 96, alignItems: 'center' }}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: 17, fontWeight: '800', color: C.ink, textAlign: 'center' }}>{value}</Text>
        </View>
        <Pressable onPress={onPlus} accessibilityRole="button" accessibilityLabel="+" style={({ pressed }) => [btn, pressed && { opacity: 0.6 }]} hitSlop={4}><Plus size={20} color={C.primary} /></Pressable>
      </View>
    </View>
  );
}

const PARTS: Array<[PlannerDayPart, MessageKey]> = [['early', 'sp.part.early'], ['morning', 'sp.part.morning'], ['afternoon', 'sp.part.afternoon'], ['evening', 'sp.part.evening'], ['night', 'sp.part.night']];
const LEVELS: Array<[PlannerLevel, MessageKey]> = [['beginner', 'sp.level.beginner'], ['intermediate', 'sp.level.intermediate'], ['advanced', 'sp.level.advanced']];
const DAYS = [1, 2, 3, 4, 5, 6, 0]; // Monday first
const clampMin = (v: number) => Math.max(0, Math.min(1439, v));

export const DEFAULT_ROUTINE: PlannerRoutine = { hoursPerDay: 4, studyDays: [1, 2, 3, 4, 5, 6], wakeMin: 360, bedMin: 1380, window: 'evening', level: 'intermediate', examDate: null, workStartMin: null, workEndMin: null, remindersOn: true, wakeAlarmOn: true };

/** Everything the student tells us about their day. Used by the first-time wizard and by "edit my plan". */
export function RoutineForm({ value, onChange }: { value: PlannerRoutine; onChange: (v: PlannerRoutine) => void }) {
  const { t } = useI18n();
  const set = (p: Partial<PlannerRoutine>) => onChange({ ...value, ...p });
  const working = value.workStartMin != null && value.workEndMin != null;
  const dateOk = !value.examDate || /^\d{4}-\d{2}-\d{2}$/.test(value.examDate);
  return (
    <View style={{ gap: 14 }}>
      <Card style={{ gap: 12 }}>
        <T v="h3">{t('sp.sleep')}</T>
        <View style={{ gap: 12 }}>
          <Stepper small label={t('sp.wake')} value={fmtTime(value.wakeMin)} onMinus={() => set({ wakeMin: clampMin(value.wakeMin - 30) })} onPlus={() => set({ wakeMin: clampMin(value.wakeMin + 30) })} />
          <Stepper small label={t('sp.bed')} value={fmtTime(value.bedMin)} onMinus={() => set({ bedMin: clampMin(value.bedMin - 30) })} onPlus={() => set({ bedMin: clampMin(value.bedMin + 30) })} />
        </View>
        <T v="small">{t('sp.sleep.note')}</T>
      </Card>

      <Card style={{ gap: 12, borderWidth: working ? 2 : 0, borderColor: C.primary }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={10} style={{ flex: 1 }}>
            <Briefcase size={22} color={C.primary} />
            <View style={{ flex: 1 }}>
              <T v="h3">{t('sp.work')}</T>
              <T v="small">{t('sp.work.sub')}</T>
            </View>
          </Row>
          <Switch value={working} onValueChange={(on) => set(on ? { workStartMin: 600, workEndMin: 1080 } : { workStartMin: null, workEndMin: null })} trackColor={{ true: C.primary, false: C.line }} thumbColor={C.white} accessibilityLabel={t('sp.work')} />
        </Row>
        {working ? (
          <>
            <View style={{ gap: 12 }}>
              <Stepper small label={t('sp.work.start')} value={fmtTime(value.workStartMin!)} onMinus={() => set({ workStartMin: clampMin(value.workStartMin! - 30) })} onPlus={() => set({ workStartMin: Math.min(clampMin(value.workStartMin! + 30), value.workEndMin! - 30) })} />
              <Stepper small label={t('sp.work.end')} value={fmtTime(value.workEndMin!)} onMinus={() => set({ workEndMin: Math.max(value.workStartMin! + 30, value.workEndMin! - 30) })} onPlus={() => set({ workEndMin: clampMin(value.workEndMin! + 30) })} />
            </View>
            <View style={{ backgroundColor: C.primarySofter, borderRadius: 14, padding: 10 }}>
              <T v="small" color={C.primaryDark}>{t('sp.work.free', { a: fmtTime(Math.max(0, value.workStartMin! - 60)), b: fmtTime(Math.min(1439, value.workEndMin! + 60)) })}</T>
            </View>
          </>
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <T v="h3">{t('sp.hours')}</T>
        <Stepper value={`${value.hoursPerDay} ${t('sp.h')}`} onMinus={() => set({ hoursPerDay: Math.max(0.5, value.hoursPerDay - 0.5) })} onPlus={() => set({ hoursPerDay: Math.min(12, value.hoursPerDay + 0.5) })} />
        <T v="label">{t('sp.days')}</T>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {DAYS.map((d) => {
            const on = value.studyDays.includes(d);
            return <Chip key={d} label={t(`sp.day.${d}` as MessageKey)} active={on} onPress={() => { const next = on ? value.studyDays.filter((x) => x !== d) : [...value.studyDays, d]; if (next.length) set({ studyDays: next.sort() }); }} />;
          })}
        </Row>
        <T v="small">{t('sp.days.note')}</T>
      </Card>

      <Card style={{ gap: 10 }}>
        <T v="h3">{t('sp.part')}</T>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>{PARTS.map(([k, key]) => <Chip key={k} label={t(key)} active={value.window === k} onPress={() => set({ window: k })} />)}</Row>
        <T v="h3" style={{ marginTop: 6 }}>{t('sp.level')}</T>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>{LEVELS.map(([k, key]) => <Chip key={k} label={t(key)} active={value.level === k} onPress={() => set({ level: k })} />)}</Row>
      </Card>

      <Card style={{ gap: 8 }}>
        <T v="h3">{t('sp.examDate')}</T>
        <TextInput value={value.examDate ?? ''} onChangeText={(x) => set({ examDate: x.trim() === '' ? null : x.trim() })} placeholder="YYYY-MM-DD" placeholderTextColor={C.faint} keyboardType="numbers-and-punctuation" maxLength={10} style={{ backgroundColor: C.bg, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.ink, borderWidth: dateOk ? 0 : 2, borderColor: C.danger }} />
        <T v="small">{t('sp.examDate.note')}</T>
      </Card>

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}><T v="h3">{t('sp.remind')}</T><T v="small">{t('sp.remind.sub')}</T></View>
          <Switch value={value.remindersOn !== false} onValueChange={(on) => set({ remindersOn: on })} trackColor={{ true: C.primary, false: C.line }} thumbColor={C.white} accessibilityLabel={t('sp.remind')} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}><T v="h3">{t('sp.wakeAlarm')}</T><T v="small">{t('sp.wakeAlarm.sub')}</T></View>
          <Switch value={value.wakeAlarmOn !== false} onValueChange={(on) => set({ wakeAlarmOn: on })} trackColor={{ true: C.primary, false: C.line }} thumbColor={C.white} accessibilityLabel={t('sp.wakeAlarm')} />
        </Row>
      </Card>
    </View>
  );
}

export const routineValid = (v: PlannerRoutine) => (!v.examDate || /^\d{4}-\d{2}-\d{2}$/.test(v.examDate)) && v.bedMin >= v.wakeMin + 120 && v.studyDays.length > 0;
