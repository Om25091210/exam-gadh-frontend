'use client';
import { useI18n } from '@eg/i18n';
import { Button, cn, ErrorState, Skeleton } from '@eg/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, GraduationCap, Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useApi, useAuth } from '@/lib/auth';
import { errorKey } from '@/lib/errors';

/**
 * "What are you preparing for?" Shown right after the first sign-in and from Profile > Change exam.
 * Every list in the app (tests, notes, previous papers, live tests, banners) then follows this choice.
 */
function ExamSelect() {
  const { t, b, fmt } = useI18n();
  const api = useApi();
  const { user, setUser } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const changing = useSearchParams().get('change') === '1';
  const exams = useQuery({ queryKey: ['exams'], queryFn: () => api.exams(), staleTime: 5 * 60_000 });
  const [picked, setPicked] = useState<string | null>(user?.targetExam ?? null);
  const [term, setTerm] = useState('');
  const list = exams.data ?? [];
  const chosen = picked ?? (list.length === 1 ? list[0].id : null);
  const shown = list.filter((e) => !term.trim() || `${e.nameEn} ${e.nameHi} ${e.shortEn} ${e.shortHi}`.toLowerCase().includes(term.trim().toLowerCase()));

  const save = useMutation({
    mutationFn: (id: string) => api.updateMe({ targetExam: id }),
    onSuccess: (u, id) => {
      const switched = id !== user?.targetExam;
      setUser(u);
      // another exam means other tests, notes and banners: drop everything cached for the old one
      if (switched) qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'exams' });
      router.replace('/');
    },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {changing ? <h1 className="text-2xl font-extrabold">{t('exam.change')}</h1> : (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#8A76FF] via-[#5A3DF0] to-[#2B1C86] p-6 text-white shadow-[var(--shadow-glow)]">
          <span aria-hidden className="absolute -right-8 -top-8 size-36 rounded-full bg-white/10" />
          <p className="text-xs font-extrabold uppercase tracking-widest text-white/85">{t('exam.step')}</p>
          <h1 className="mt-1 text-3xl font-black leading-tight">{t('exam.title')}</h1>
          <p className="mt-2 text-white/90">{t('exam.sub')}</p>
        </div>
      )}
      {list.length > 6 ? (
        <label className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3">
          <Search className="size-5 text-ink-500" aria-hidden />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t('exam.search')} aria-label={t('exam.search')} className="min-h-12 flex-1 bg-transparent outline-none" />
        </label>
      ) : null}
      {exams.isLoading ? <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div> : exams.isError ? <ErrorState onRetry={() => exams.refetch()} /> : (
        <ul role="radiogroup" aria-label={t('exam.title')} className="space-y-3">
          {shown.length === 0 ? <li className="text-center text-ink-500">{t('exam.none')}</li> : null}
          {shown.map((e) => {
            const on = chosen === e.id;
            const stages = [e.papers.some((p) => p.stage === 'prelims') ? t('pyq.stage.prelims') : null, e.hasMains || e.papers.some((p) => p.stage === 'mains') ? t('pyq.stage.mains') : null].filter(Boolean).join(' · ');
            return (
              <li key={e.id}>
                <button type="button" role="radio" aria-checked={on} onClick={() => setPicked(e.id)} className={cn('flex w-full items-center gap-4 rounded-3xl border-[2.5px] p-4 text-left shadow-card transition active:scale-[0.99]', on ? 'border-primary-600 bg-primary-50' : 'border-transparent bg-white hover:border-primary-500/40')}>
                  <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-800 text-white"><GraduationCap className="size-8" aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-extrabold leading-tight">{b(e.shortEn, e.shortHi)}</span>
                    <span className="block truncate text-sm text-ink-700">{b(e.nameEn, e.nameHi)}</span>
                    <span className="block text-xs text-ink-500">{[stages, e.papers.length ? t('exam.papers', { n: fmt.number(e.papers.length) }) : ''].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span aria-hidden className={cn('grid size-7 place-items-center rounded-full border-2', on ? 'border-primary-600 bg-primary-600 text-white' : 'border-line')}>{on ? <Check className="size-4" /> : null}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {save.isError ? <p role="alert" className="text-danger-700">{t(errorKey(save.error))}</p> : null}
      <div className="sticky bottom-24 flex flex-col gap-2 md:bottom-4">
        <Button size="lg" className="w-full" disabled={!chosen} loading={save.isPending} onClick={() => chosen && save.mutate(chosen)}>{changing ? t('exam.save') : t('exam.continue')}</Button>
        {changing ? <Button variant="ghost" className="w-full" onClick={() => router.back()}>{t('common.cancel')}</Button> : <p className="text-center text-sm text-ink-500">{t('exam.later')}</p>}
      </div>
    </div>
  );
}

export default function ExamPage() {
  return <Suspense><ExamSelect /></Suspense>;
}
