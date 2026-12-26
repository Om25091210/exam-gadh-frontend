'use client';
import { useI18n } from '@eg/i18n';
import { Badge, buttonClasses, Card, EmptyState, ErrorState, PageHeader, Skeleton, cn } from '@eg/ui';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useApi, useAuth } from '@/lib/auth';

/** The student's exam: its paper pattern, then the official syllabus by stage (previous papers live on their own page). */
export default function SyllabusPage() {
  const { t, b, fmt } = useI18n();
  const api = useApi();
  const { user } = useAuth();
  const exams = useQuery({ queryKey: ['exams'], queryFn: () => api.exams(), staleTime: 10 * 60_000 });
  const exam = exams.data?.find((e) => e.id === user?.targetExam);
  const [stage, setStage] = useState<'prelims' | 'mains'>('prelims');
  const syl = useQuery({ queryKey: ['syllabus', exam?.id, stage], queryFn: () => api.syllabus(exam!.id, stage), enabled: !!exam, staleTime: 10 * 60_000 });
  const [open, setOpen] = useState<string | null>(null);
  const [unit, setUnit] = useState<string | null>(null);
  const stages = (['prelims', 'mains'] as const).filter((s) => s === 'prelims' || exam?.hasMains || exam?.papers.some((p) => p.stage === 'mains'));

  if (exams.isLoading) return <Skeleton className="h-64" />;
  if (exams.isError) return <ErrorState onRetry={() => exams.refetch()} />;
  if (!exam) return <EmptyState title={t('exam.none')} />;
  return (
    <>
      <PageHeader title={t('app.learn.syllabus')} />
      <p className="-mt-2 mb-4 text-ink-500">{t('app.learn.syllabus.sub')} · {b(exam.shortEn, exam.shortHi)}</p>

      <h2 className="mb-2 text-lg font-bold">{t('pyq.pattern')}</h2>
      <Card className="mb-6 space-y-4">
        {(['prelims', 'mains', 'interview'] as const).map((st) => {
          const ps = exam.papers.filter((p) => p.stage === st);
          if (!ps.length) return null;
          return (
            <div key={st} className="space-y-2">
              <Badge tone={st === 'prelims' ? 'success' : st === 'mains' ? 'danger' : 'warning'}>{t(`pyq.stage.${st}` as 'pyq.stage.mains')}</Badge>
              <ul className="grid gap-2 sm:grid-cols-2">
                {ps.map((p) => (
                  <li key={p.id} className="rounded-2xl bg-primary-50 p-3">
                    <p className="font-semibold">{b(p.nameEn, p.nameHi)}</p>
                    <p className="text-sm text-ink-700">{p.questionCount > 0 ? t('pyq.pattern.row', { q: fmt.number(p.questionCount), m: fmt.number(p.totalMarks), d: fmt.number(p.durationMin) }) : p.durationMin > 0 ? t('pyq.pattern.row2', { m: fmt.number(p.totalMarks), d: fmt.number(p.durationMin) }) : t('pyq.pattern.marks', { m: fmt.number(p.totalMarks) })}</p>
                    {p.questionCount > 0 ? <p className="text-xs text-ink-500">{p.negativeFraction > 0 ? t('pyq.pattern.neg', { n: fmt.number(Math.round(p.correctMarks * p.negativeFraction * 100) / 100) }) : t('pyq.pattern.noneg')}{p.qualifyingPct != null ? ` · ${t('pyq.pattern.qual', { n: fmt.number(p.qualifyingPct) })}` : ''}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </Card>

      <h2 className="mb-2 text-lg font-bold">{t('pyq.syllabus')}</h2>
      {stages.length > 1 ? (
        <div role="tablist" className="mb-3 inline-flex rounded-full bg-white p-1 shadow-card">
          {stages.map((s) => <button key={s} role="tab" aria-selected={stage === s} onClick={() => setStage(s)} className={cn('min-h-10 rounded-full px-5 text-sm font-bold', stage === s ? 'bg-primary-600 text-white' : 'text-ink-700')}>{t(`pyq.stage.${s}` as 'pyq.stage.mains')}</button>)}
        </div>
      ) : null}
      {syl.isLoading ? <Skeleton className="h-40" /> : syl.isError ? <ErrorState onRetry={() => syl.refetch()} /> : (syl.data?.papers.length ?? 0) === 0 ? <EmptyState title={t('syl.empty')} /> : (
        <ul className="space-y-3">
          {syl.data!.papers.map((p) => {
            const isOpen = open === p.paperCode;
            return (
              <Card as="li" key={p.paperCode} className="space-y-3">
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.paperCode)} className="flex w-full items-center gap-3 text-left">
                  <span className="min-w-0 flex-1"><span className="block font-bold">{b(p.paperEn, p.paperHi)}</span><span className="block text-sm text-ink-500">{t('syl.marks', { m: fmt.number(p.marks), h: fmt.number(p.minutes / 60) })}</span></span>
                  <ChevronDown className={cn('size-5 text-ink-500 transition-transform', isOpen && 'rotate-180')} aria-hidden />
                </button>
                {isOpen ? (
                  <div className="space-y-3">
                    {p.noteEn ? <p className="rounded-2xl bg-primary-50 p-3 text-sm"><span className="font-semibold">{t('syl.format')}: </span>{b(p.noteEn, p.noteHi)}</p> : null}
                    {p.parts.map((pt) => (
                      <div key={pt.partNo} className="space-y-2">
                        <Badge>{`${fmt.number(pt.partNo)}. ${b(pt.partEn, pt.partHi)}`}</Badge>
                        {pt.units.map((u) => (
                          <div key={u.id} className="rounded-2xl bg-paper p-3">
                            <button type="button" aria-expanded={unit === u.id} onClick={() => setUnit(unit === u.id ? null : u.id)} className="flex w-full items-center justify-between gap-2 text-left font-semibold">{b(u.nameEn, u.nameHi)}<ChevronDown className={cn('size-4 shrink-0 text-ink-500', unit === u.id && 'rotate-180')} aria-hidden /></button>
                            {unit === u.id ? <p className="mt-2 text-sm text-ink-700">{b(u.detailEn, u.detailHi)} <span className="font-semibold text-primary-700">· {t('syl.minutes', { n: fmt.number(u.studyMin) })}</span></p> : null}
                          </div>
                        ))}
                      </div>
                    ))}
                    {p.notesArea ? <Link href="/learn/materials" className={buttonClasses('secondary', 'sm')}><BookOpen className="mr-1 size-4" aria-hidden />{t('syl.notes')}</Link> : null}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </ul>
      )}
    </>
  );
}
