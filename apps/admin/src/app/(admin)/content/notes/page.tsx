'use client';
import type { NoteDocument } from '@eg/api';
import { Badge, Button, buttonClasses, EmptyState, ErrorState, Input, PageHeader, Pagination, Skeleton, Table, useToast } from '@eg/ui';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { EditDialog, type FieldSpec } from '@/components/schema-form';
import { StatusBadge } from '@/components/status-badge';
import { useAdmin } from '@/lib/auth';
import { adminErrorText } from '@/lib/errors';

const docFields: FieldSpec[] = [
  { key: 'nameEn', label: 'Name (English)', type: 'text', required: true },
  { key: 'nameHi', label: 'Name (Hindi)', type: 'text', required: true, lang: 'hi' },
  { key: 'examId', label: 'Exam', type: 'select', nullable: true, options: [], hint: 'Empty = shown under every exam.' },
  { key: 'stage', label: 'Stage', type: 'select', required: true, options: [['prelims', 'Prelims'], ['mains', 'Mains'], ['both', 'Both']] },
  { key: 'lang', label: 'Language', type: 'select', nullable: true, options: [['en', 'English'], ['hi', 'Hindi']], hint: 'Hindi students see Hindi documents, English students English ones. Empty = both.' },
  { key: 'category', label: 'Kind', type: 'select', required: true, options: [['book', 'Book / guide'], ['current_affairs', 'Current affairs'], ['interview', 'Interview notes']] },
  { key: 'area', label: 'Section (Notes tab)', type: 'select', nullable: true, options: [['indian_gs','Indian GS'],['cg_gs','Chhattisgarh GS'],['maths','Mathematics'],['reasoning','Reasoning'],['language','Language'],['mains_p1','Mains Paper 1: Language'],['mains_p2','Mains Paper 2: Essay'],['mains_p3','Mains Paper 3: History & Polity'],['mains_p4','Mains Paper 4: Science & Aptitude'],['mains_p5','Mains Paper 5: Economy & Geography'],['mains_p6','Mains Paper 6: Philosophy & Sociology'],['mains_p7','Mains Paper 7: Welfare & Laws']], hint: 'Where this book appears in Notes: a Prelims section, or one of the seven Mains paper tabs. Current-affairs documents appear in the Current Affairs section, not here.' },
  { key: 'sort', label: 'Order on the Notes page', type: 'number' },
];

export default function NotesPage() {
  const { api, can } = useAdmin();
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const tree = useQuery({ queryKey: ['taxonomy'], queryFn: () => api.taxonomy(), staleTime: 60_000 });
  const docs = useQuery({ queryKey: ['note-documents'], queryFn: () => api.noteDocuments() });
  const [editing, setEditing] = useState<NoteDocument | null>(null);
  const [doc, setDoc] = useState('');
  const bulk = useMutation({ mutationFn: (v: { code: string; published: boolean }) => api.publishNoteDocument(v.code, v.published), onSuccess: (r) => { toast.show(`${r.notes} chapters ${r.published ? 'published' : 'hidden'}`, 'success'); void qc.invalidateQueries({ queryKey: ['note-documents'] }); void qc.invalidateQueries({ queryKey: ['content', 'notes'] }); }, onError: (e) => toast.show(adminErrorText(e), 'danger') });
  const term = search.trim().length >= 2 ? search.trim() : undefined;
  const q = useQuery({ queryKey: ['content', 'notes', term, doc, page], queryFn: () => api.contentList('notes', { q: term, subjectCode: doc || undefined, page, pageSize: 20 }), placeholderData: keepPreviousData });
  const toggle = useMutation({ mutationFn: (v: { id: string; publish: boolean }) => api.contentStatus('notes', v.id, v.publish ? 'published' : 'draft'), onSuccess: () => { toast.show('Updated', 'success'); void qc.invalidateQueries({ queryKey: ['content', 'notes'] }); }, onError: (e) => toast.show(adminErrorText(e), 'danger') });
  return (
    <>
      <PageHeader title="Notes" subtitle="Books, guides and current affairs. Documents are grouped by exam and stage; chapters open with a clickable index of subtopics." actions={can('content:write') ? <Link href="/content/notes/new" className={buttonClasses('primary')}>New note</Link> : undefined} />
      <h2 className="mb-2 text-lg font-bold">Documents</h2>
      <p className="mb-2 text-sm text-ink-500">Each book, guide or current-affairs volume is one document. Choose where it appears (exam, Prelims or Mains) and in which language.</p>
      {docs.isLoading ? <Skeleton className="mb-6 h-32" /> : docs.isError || !docs.data ? <ErrorState message={adminErrorText(docs.error)} onRetry={() => docs.refetch()} /> : (
        <div className="mb-6">
          <Table caption="Note documents" empty={<EmptyState title="No documents yet" />} columns={[{ key: 'n', header: 'Document' }, { key: 'w', header: 'Shown in' }, { key: 'c', header: 'Chapters' }, { key: 'act', header: '' }]}
            rows={docs.data.map((d) => ({ key: d.code, cells: {
              n: <button type="button" className="text-left font-semibold text-primary-700 underline" onClick={() => setDoc(d.code)}>{d.nameEn}</button>,
              w: <span className="text-sm">{(d.examId ?? 'all exams').toUpperCase()} · {d.stage} · {d.lang ? (d.lang === 'hi' ? 'Hindi' : 'English') : 'both languages'} · {d.category === 'book' ? `book (${d.area ?? 'no section'})` : 'current affairs section'}</span>,
              c: <span className="text-sm">{d.published} live{d.draft ? `, ${d.draft} hidden` : ''}</span>,
              act: can('content:write') ? <div className="flex justify-end gap-2"><Button size="sm" variant="secondary" onClick={() => setEditing(d)}>Edit</Button>{can('content:publish') ? <Button size="sm" variant="ghost" loading={bulk.isPending && bulk.variables?.code === d.code} onClick={() => bulk.mutate({ code: d.code, published: d.draft > 0 })}>{d.draft > 0 ? 'Publish all' : 'Hide all'}</Button> : null}</div> : null } }))} />
        </div>
      )}
      {editing ? <EditDialog open recordKey={editing.code} title={`Edit ${editing.nameEn}`} fields={docFields.map((f) => (f.key === 'examId' ? { ...f, options: (tree.data?.exams ?? []).map((e) => [e.id, e.nameEn] as [string, string]) } : f))} editing initial={{ ...editing }} onClose={() => setEditing(null)} onSave={async (v) => { const { code: _c, published: _p, draft: _d, ...rest } = v as Record<string, unknown>; void [_c, _p, _d]; await api.updateNoteDocument(editing.code, rest as never); toast.show('Saved', 'success'); setEditing(null); void qc.invalidateQueries({ queryKey: ['note-documents'] }); }} /> : null}
      <h2 className="mb-2 text-lg font-bold">Chapters{doc ? <> in {docs.data?.find((d) => d.code === doc)?.nameEn ?? doc} <button type="button" className="ml-2 text-sm font-normal text-primary-700 underline" onClick={() => setDoc('')}>show all</button></> : null}</h2>
      <div className="mb-3 max-w-md"><label className="sr-only" htmlFor="n-search">Search notes</label><Input id="n-search" type="search" placeholder="Search by title or id" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
      {q.isLoading ? <Skeleton className="h-40" /> : q.isError || !q.data ? <ErrorState message={adminErrorText(q.error)} onRetry={() => q.refetch()} /> : (
        <>
          <Table caption="Notes" empty={<EmptyState title="No notes yet" />} columns={[{ key: 't', header: 'Title' }, { key: 's', header: 'Document' }, { key: 'a', header: 'Access' }, { key: 'st', header: 'State' }, { key: 'act', header: '' }]}
            rows={q.data.items.map((n) => ({ key: String(n.id), cells: { t: <Link href={`/content/notes/${n.id}`} className="font-semibold text-primary-700 underline">{String(n.titleEn)}</Link>, s: docs.data?.find((d) => d.code === n.subjectCode)?.nameEn ?? String(n.subjectCode), a: <Badge tone={n.access === 'paid' ? 'warning' : 'info'}>{String(n.access)}</Badge>, st: <StatusBadge status={n.published ? 'published' : 'draft'} />, act: can('content:publish') ? <Button size="sm" variant="secondary" onClick={() => toggle.mutate({ id: String(n.id), publish: !n.published })}>{n.published ? 'Unpublish' : 'Publish'}</Button> : null } }))} />
          <Pagination page={q.data.page} pageSize={q.data.pageSize} total={q.data.total} onPage={setPage} />
        </>
      )}
    </>
  );
}
