'use client';
import { useQuery } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAdmin } from './auth';

interface ExamChoice {
  id: string;
  label: string;
  name: string;
}
interface Ctx {
  /** The exam the admin is working on (every page shows it; new items go to it). null only while exams load. */
  examId: string | null;
  exam: ExamChoice | null;
  exams: ExamChoice[];
  setExamId: (id: string) => void;
}

const KEY = 'eg.admin.exam';
const ExamCtx = createContext<Ctx>({ examId: null, exam: null, exams: [], setExamId: () => undefined });

/**
 * One exam is "current" across the whole admin panel. It is chosen once in the top bar and remembered in this browser, so nobody is asked
 * for the exam on every form: lists show that exam's items and new items are created under it (the form still lets you change it).
 */
export function ExamProvider({ children }: { children: ReactNode }) {
  const { api } = useAdmin();
  const tree = useQuery({ queryKey: ['taxonomy'], queryFn: () => api.taxonomy(), staleTime: 60_000 });
  const exams = useMemo<ExamChoice[]>(() => (tree.data?.exams ?? []).filter((e) => e.active !== false).map((e) => ({ id: e.id, label: e.shortEn, name: e.nameEn })), [tree.data]);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    try { setSaved(localStorage.getItem(KEY)); } catch { /* private window: fall back to the first exam */ }
  }, []);
  const examId = exams.length === 0 ? null : exams.some((e) => e.id === saved) ? saved : exams[0].id;
  const setExamId = useCallback((id: string) => {
    setSaved(id);
    try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
  }, []);
  const value = useMemo<Ctx>(() => ({ examId, exam: exams.find((e) => e.id === examId) ?? null, exams, setExamId }), [examId, exams, setExamId]);
  return <ExamCtx.Provider value={value}>{children}</ExamCtx.Provider>;
}

export const useAdminExam = () => useContext(ExamCtx);
