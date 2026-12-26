'use client';
import type { AdminSupportTicket } from '@eg/api';
import { Alert, Badge, Button, Card, EmptyState, ErrorState, PageHeader, Pagination, Skeleton, Tabs, Textarea, cn, useToast } from '@eg/ui';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlarmClock, CheckCircle2, Mail } from 'lucide-react';
import { useState } from 'react';
import { useAdmin } from '@/lib/auth';
import { fmtDateTime } from '@/lib/datetime';
import { adminErrorText } from '@/lib/errors';

const TABS = [['active', 'To answer'], ['resolved', 'Answered'], ['all', 'All']] as const;
const CATEGORY: Record<string, string> = { payment: 'Payment', account: 'Account', test: 'Test', content: 'Content', app: 'App problem', other: 'Other' };

function Row({ t }: { t: AdminSupportTicket }) {
  const { api, can } = useAdmin();
  const qc = useQueryClient();
  const toast = useToast();
  const [reply, setReply] = useState(t.reply ?? '');
  const [open, setOpen] = useState(t.status !== 'resolved' && t.overdue);
  const send = useMutation({
    mutationFn: (b: { reply?: string; status?: 'open' | 'in_progress' | 'resolved' }) => api.supportReply(t.id, b),
    onSuccess: () => { toast.show('Saved', 'success'); void qc.invalidateQueries({ queryKey: ['support'] }); void qc.invalidateQueries({ queryKey: ['support-counts'] }); },
    onError: (e) => toast.show(adminErrorText(e), 'danger'),
  });
  const urgent = t.overdue;
  return (
    <Card as="li" className={cn('space-y-3', urgent && 'border-2 border-danger-600 bg-danger-50/60', !urgent && t.status === 'open' && 'border-l-4 border-l-warning-700')}>
      <button type="button" className="flex w-full flex-wrap items-start justify-between gap-2 text-left" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            {urgent ? <Badge tone="danger"><AlarmClock className="mr-1 inline size-3.5" aria-hidden />Overdue · {t.waitingHours}h</Badge> : t.status === 'resolved' ? <Badge tone="success">Answered</Badge> : <Badge tone="warning">Waiting {t.waitingHours ?? 0}h</Badge>}
            <Badge>{CATEGORY[t.category] ?? t.category}</Badge>
            {t.status === 'in_progress' ? <Badge tone="info">In progress</Badge> : null}
          </span>
          <span className="mt-1 block font-semibold">{t.subject}</span>
          <span className="block text-sm text-ink-500">{t.user.name} · {t.user.email ?? 'no e-mail'} · {fmtDateTime(t.createdAt)}</span>
        </span>
        <span className="text-sm text-primary-700 underline">{open ? 'Hide' : 'Open'}</span>
      </button>
      {open ? (
        <div className="space-y-3">
          <p className="whitespace-pre-wrap rounded-xl bg-white p-3 text-sm ring-1 ring-line">{t.message}</p>
          {t.reply ? <p className="whitespace-pre-wrap rounded-xl bg-success-50 p-3 text-sm"><span className="font-semibold">Your reply ({fmtDateTime(t.repliedAt)}):</span> {t.reply}</p> : null}
          {can('doubts:answer') ? (
            <>
              <Textarea aria-label="Reply to the student" rows={3} maxLength={2000} placeholder="Write the answer the student will see in the app…" value={reply} onChange={(e) => setReply(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Button loading={send.isPending} disabled={reply.trim().length < 2} onClick={() => send.mutate({ reply: reply.trim() })}><CheckCircle2 className="mr-1 size-4" aria-hidden />Send answer and resolve</Button>
                {t.status === 'open' ? <Button variant="secondary" loading={send.isPending} onClick={() => send.mutate({ status: 'in_progress' })}>Mark in progress</Button> : null}
                {t.status !== 'resolved' ? <Button variant="ghost" onClick={() => send.mutate({ status: 'resolved' })}>Resolve without reply</Button> : <Button variant="secondary" onClick={() => send.mutate({ status: 'open' })}>Reopen</Button>}
                {t.user.email ? <a className="inline-flex min-h-10 items-center gap-1 px-2 text-sm text-primary-700 underline" href={`mailto:${t.user.email}?subject=${encodeURIComponent(`ExamGadh: ${t.subject}`)}`}><Mail className="size-4" aria-hidden />E-mail student</a> : null}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

export default function SupportPage() {
  const { api } = useAdmin();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('active');
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ['support', tab, page], queryFn: () => api.supportList({ status: tab === 'all' ? undefined : tab, page, pageSize: 20 }), placeholderData: keepPreviousData, refetchInterval: 60_000 });
  return (
    <>
      <PageHeader title="Help requests" subtitle="Students write to us from the app's Help Center. New ones are also e-mailed to the support address. Anything waiting more than 24 hours is highlighted red: answer those first." />
      {q.data && q.data.overdue > 0 ? <Alert tone="danger" live={false}><strong>{q.data.overdue}</strong> request{q.data.overdue === 1 ? ' has' : 's have'} waited over 24 hours. Please answer {q.data.overdue === 1 ? 'it' : 'them'} now.</Alert> : q.data && q.data.unresolved > 0 ? <Alert tone="warning" live={false}>{q.data.unresolved} request{q.data.unresolved === 1 ? ' is' : 's are'} waiting for an answer.</Alert> : null}
      <div className="mt-3"><Tabs label="Requests" value={tab} onChange={(v) => { setTab(v as typeof tab); setPage(1); }} items={TABS.map(([id, label]) => ({ id, label, count: id === 'active' ? q.data?.unresolved : undefined }))} /></div>
      <div className="mt-4">
        {q.isLoading ? <Skeleton className="h-40" /> : q.isError || !q.data ? <ErrorState message={adminErrorText(q.error)} onRetry={() => q.refetch()} /> : q.data.items.length === 0 ? <EmptyState title={tab === 'active' ? 'Nothing is waiting. Well done!' : 'No requests here'} /> : (
          <>
            <ul className="space-y-3">{q.data.items.map((t) => <Row key={t.id} t={t} />)}</ul>
            <Pagination page={q.data.page} pageSize={q.data.pageSize} total={q.data.total} onPage={setPage} />
          </>
        )}
      </div>
    </>
  );
}
