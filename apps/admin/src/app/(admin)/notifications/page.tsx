'use client';
import { Alert, Badge, Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, Table, Textarea, useToast } from '@eg/ui';
import type { AdminBroadcast } from '@eg/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm';
import { useAdmin } from '@/lib/auth';
import { adminErrorText } from '@/lib/errors';

const AUDIENCE: Array<[AdminBroadcast['audience'], string]> = [['all', 'All students'], ['premium', 'Premium students only'], ['free', 'Free students only'], ['user', 'One student (by e-mail)']];
const SCREENS: Array<[string, string]> = [['notifications', 'Notifications inbox'], ['home', 'Home'], ['battle', 'Battle'], ['planner', 'Study planner'], ['tests', 'Tests'], ['notes', 'Notes'], ['current-affairs', 'Current affairs'], ['daily-quiz', 'Daily quiz'], ['plans', 'Premium plans']];

export default function NotificationsPage() {
  const { api, can } = useAdmin();
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState({ titleEn: '', titleHi: '', bodyEn: '', bodyHi: '', audience: 'all' as AdminBroadcast['audience'], email: '', screen: 'notifications' });
  const [confirm, setConfirm] = useState(false);
  const list = useQuery({ queryKey: ['admin-notifications'], queryFn: () => api.notificationsList() });
  const send = useMutation({
    mutationFn: () => api.notificationSend({ titleEn: f.titleEn.trim(), titleHi: f.titleHi.trim(), bodyEn: f.bodyEn.trim(), bodyHi: f.bodyHi.trim(), audience: f.audience, email: f.audience === 'user' ? f.email.trim() : undefined, screen: f.screen }),
    onSuccess: (r) => { setConfirm(false); toast.show(`Sent to ${r.recipients} student${r.recipients === 1 ? '' : 's'}`, 'success'); setF({ ...f, titleEn: '', titleHi: '', bodyEn: '', bodyHi: '' }); void qc.invalidateQueries({ queryKey: ['admin-notifications'] }); },
    onError: (e) => { setConfirm(false); toast.show(adminErrorText(e), 'danger'); },
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const ready = f.titleEn.trim() && f.titleHi.trim() && f.bodyEn.trim() && f.bodyHi.trim() && (f.audience !== 'user' || /.+@.+\..+/.test(f.email));
  const who = AUDIENCE.find((a) => a[0] === f.audience)?.[1] ?? '';
  const d = list.data;
  return (
    <>
      <PageHeader title="Send notification" subtitle="Write one message in English and Hindi. Students see it in their app inbox and, when push is on, on their phone, in their own language." />
      {d && !d.pushConfigured ? <Alert tone="warning" live={false}>Push to phones is not switched on yet (Firebase key missing on the server). Messages still reach every student&apos;s in-app inbox.</Alert> : null}
      {d ? <p className="mb-3 text-sm text-slate-600">{d.devices} of {d.users} students have the app registered for push notifications.</p> : null}
      {can('announcements:write') ? (
        <Card className="mb-6 grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title (English)" hint={`${f.titleEn.length}/80`}>{(p) => <Input {...p} maxLength={80} value={f.titleEn} onChange={(e) => set('titleEn', e.target.value)} placeholder="Mock test this Sunday" />}</Field>
            <Field label="Title (Hindi)" hint={`${f.titleHi.length}/80`}>{(p) => <Input {...p} maxLength={80} value={f.titleHi} onChange={(e) => set('titleHi', e.target.value)} placeholder="इस रविवार मॉक टेस्ट" />}</Field>
            <Field label="Message (English)" hint={`${f.bodyEn.length}/300`}>{(p) => <Textarea {...p} rows={3} maxLength={300} value={f.bodyEn} onChange={(e) => set('bodyEn', e.target.value)} />}</Field>
            <Field label="Message (Hindi)" hint={`${f.bodyHi.length}/300`}>{(p) => <Textarea {...p} rows={3} maxLength={300} value={f.bodyHi} onChange={(e) => set('bodyHi', e.target.value)} />}</Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Send to">{(p) => <Select {...p} value={f.audience} onChange={(e) => set('audience', e.target.value as AdminBroadcast['audience'])}>{AUDIENCE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}</Field>
            {f.audience === 'user' ? <Field label="Student e-mail">{(p) => <Input {...p} type="email" value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="student@example.com" />}</Field> : <div />}
            <Field label="Opens this screen when tapped">{(p) => <Select {...p} value={f.screen} onChange={(e) => set('screen', e.target.value)}>{SCREENS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}</Field>
          </div>
          <div className="flex justify-end"><Button disabled={!ready} onClick={() => setConfirm(true)}>Review and send</Button></div>
        </Card>
      ) : <Alert tone="info" live={false}>You can view sent messages but not send new ones.</Alert>}
      <ConfirmDialog open={confirm} title="Send this notification?" confirmLabel="Send now" busy={send.isPending} onConfirm={() => send.mutate()} onClose={() => setConfirm(false)}>
        <p className="text-sm"><b>{f.titleEn}</b><br />{f.bodyEn}</p>
        <p className="mt-2 text-sm"><b>{f.titleHi}</b><br />{f.bodyHi}</p>
        <p className="mt-3 text-sm text-slate-600">To: {who}{f.audience === 'user' ? ` (${f.email})` : ''}. A sent notification cannot be taken back.</p>
      </ConfirmDialog>
      <h2 className="mb-2 text-base font-semibold">Sent messages</h2>
      {list.isLoading ? <Skeleton className="h-32" /> : list.isError || !d ? <ErrorState message={adminErrorText(list.error)} onRetry={() => list.refetch()} /> : (
        <Table caption="Sent notifications" empty={<EmptyState title="Nothing sent yet" />} columns={[{ key: 'w', header: 'When' }, { key: 't', header: 'Message' }, { key: 'a', header: 'To' }, { key: 'r', header: 'Reached' }, { key: 'b', header: 'Sent by' }]}
          rows={d.items.map((x) => ({ key: x.id, cells: { w: new Date(x.createdAt).toLocaleString(), t: <span><b>{x.titleEn}</b><br /><span className="text-slate-600">{x.bodyEn}</span></span>, a: <Badge tone="info">{x.audience === 'user' ? x.target : x.audience}</Badge>, r: x.recipients, b: x.sentBy } }))} />
      )}
    </>
  );
}
