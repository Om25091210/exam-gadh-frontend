'use client';
import type { TestWorkbookPreview } from '@eg/api';
import { Alert, Button, Card, Checkbox, Field, Input, Section, Select, Table } from '@eg/ui';
import { Upload } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useAdmin } from '@/lib/auth';
import { adminErrorText } from '@/lib/errors';

const KINDS: Array<['sectional' | 'pyq' | 'diagnostic' | 'mock' | 'csat' | 'subject', string]> = [
  ['sectional', 'Exam Special: sectional'],
  ['pyq', 'Exam Special: previous year paper'],
  ['diagnostic', 'Exam Special: diagnostic'],
  ['mock', 'Full-length: Complete GS Test'],
  ['csat', 'Full-length: Aptitude & Language'],
  ['subject', 'Subject-wise: Subject Test Paper'],
];
const day = (d: Date) => d.toISOString().slice(0, 10);

/** One workbook, one sheet per test: creates the questions and a published test for every sheet, named after the file. */
export function TestWorkbookImport() {
  const { api } = useAdmin();
  const qc = useQueryClient();
  const tree = useQuery({ queryKey: ['taxonomy'], queryFn: () => api.taxonomy(), staleTime: 60_000 });
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [examId, setExamId] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('sectional');
  const [access, setAccess] = useState<'free' | 'paid'>('paid');
  const [price, setPrice] = useState('');
  const [from, setFrom] = useState(day(new Date()));
  const [to, setTo] = useState(day(new Date(Date.now() + 365 * 86_400_000)));
  const [prefix, setPrefix] = useState('');
  const [skipInvalid, setSkipInvalid] = useState(false);
  const [preview, setPreview] = useState<TestWorkbookPreview | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const job = useQuery({
    queryKey: ['import-job', jobId],
    queryFn: () => api.importJob(jobId!),
    enabled: !!jobId,
    refetchInterval: (q) => (q.state.data?.status === 'committing' || !q.state.data ? 2000 : false),
  });

  const check = useMutation({
    mutationFn: () => api.importTestsPreview(file!, { examId, kind, access, priceRupees: access === 'paid' && price ? Number(price) : undefined, startsAt: new Date(`${from}T00:00:00+05:30`).toISOString(), endsAt: new Date(`${to}T23:59:59+05:30`).toISOString(), titlePrefix: prefix.trim() || undefined }),
    onSuccess: (r) => { setPreview(r); setJobId(null); setError(null); },
    onError: (e) => { setPreview(null); setError(adminErrorText(e)); },
  });
  const commit = useMutation({
    mutationFn: () => api.importTestsCommit(preview!.jobId, skipInvalid),
    onSuccess: (r) => { setJobId(r.jobId); setPreview(null); void qc.invalidateQueries({ queryKey: ['import-jobs'] }); },
    onError: (e) => setError(adminErrorText(e)),
  });

  const running = job.data?.status === 'committing';
  if (job.data?.status === 'committed') void qc.invalidateQueries({ queryKey: ['tests'] });
  const ready = !!file && !!examId && to >= from && (access === 'free' || true);
  const canCommit = !!preview && preview.testsToCreate > 0 && (preview.sheetsWithErrors === 0 || skipInvalid);

  return (
    <Section title="Import tests from a workbook (one sheet per test)">
      <Card className="space-y-3">
        <p className="text-ink-700">For an .xlsx with one sheet per test (and an optional <b>Index</b> sheet with the Hindi names). Every test gets the file name in its title, is published straight away and stays open for the dates you choose (default: today to one year).</p>
        <input ref={input} type="file" accept=".xlsx" className="sr-only" tabIndex={-1} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPreview(null); setJobId(null); setError(null); }} />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => input.current?.click()}><Upload className="size-4" aria-hidden />Choose workbook</Button>
          <span className="text-ink-700">{file ? `${file.name} (${(file.size / 1048576).toFixed(1)} MB)` : 'No file chosen (XLSX, up to 15 MB)'}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Exam *">{(p) => <Select {...p} value={examId} onChange={(e) => setExamId(e.target.value)}><option value="">Choose an exam</option>{tree.data?.exams.map((e) => <option key={e.id} value={e.id}>{e.nameEn}</option>)}</Select>}</Field>
          <Field label="Where it appears in the Test tab">{(p) => <Select {...p} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
          <Field label="Open from">{(p) => <Input {...p} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
          <Field label="Open until">{(p) => <Input {...p} type="date" value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
          <Field label="Access">{(p) => <Select {...p} value={access} onChange={(e) => setAccess(e.target.value as 'free' | 'paid')}><option value="paid">Premium plan</option><option value="free">Free</option></Select>}</Field>
          {access === 'paid' ? <Field label="Sold separately for ₹ (optional)">{(p) => <Input {...p} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />}</Field> : null}
          <Field label="Name prefix (default: the file name)">{(p) => <Input {...p} value={prefix} placeholder={file ? file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ') : ''} onChange={(e) => setPrefix(e.target.value)} />}</Field>
        </div>
        <Button disabled={!ready} loading={check.isPending} onClick={() => check.mutate()}>Check workbook (no changes yet)</Button>
        {error ? <Alert tone="danger">{error}</Alert> : null}

        {preview ? (
          <div className="space-y-3 border-t border-ink-200 pt-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div><p className="text-sm text-ink-500">Sheets</p><p className="text-2xl font-bold">{preview.sheets}</p></div>
              <div><p className="text-sm text-ink-500">Tests to create</p><p className="text-2xl font-bold text-success-600">{preview.testsToCreate}</p></div>
              <div><p className="text-sm text-ink-500">Questions</p><p className="text-2xl font-bold">{preview.questions}</p></div>
              <div><p className="text-sm text-ink-500">Sheets with problems</p><p className={`text-2xl font-bold ${preview.sheetsWithErrors ? 'text-danger-600' : ''}`}>{preview.sheetsWithErrors}</p></div>
            </div>
            <p className="text-sm text-ink-700">Names look like “{preview.sample[0]?.titleEn ?? preview.titlePrefix}”. Open {new Date(preview.window.startsAt).toLocaleDateString('en-IN')} to {new Date(preview.window.endsAt).toLocaleDateString('en-IN')}. {preview.testsAlreadyThere ? `${preview.testsAlreadyThere} test(s) with the same name already exist and will be skipped. ` : ''}Topics matched: {preview.topics.matched}; new topics: {preview.topics.created}{preview.topics.created ? ` (${preview.topics.createdNames.slice(0, 5).join(', ')}${preview.topics.created > 5 ? '…' : ''})` : ''}.</p>
            {preview.errors.length ? <Table caption="Workbook problems" columns={[{ key: 'message', header: 'Problem' }]} rows={preview.errors.map((e, i) => ({ key: String(i), cells: { message: e.message } }))} /> : null}
            {preview.errorsTruncated ? <p className="text-sm text-ink-500">Only the first 200 problems are shown.</p> : null}
            {preview.sheetsWithErrors > 0 ? <Checkbox checked={skipInvalid} onChange={(e) => setSkipInvalid(e.target.checked)} label={`Create the good tests and skip the ${preview.sheetsWithErrors} sheet(s) with problems`} /> : null}
            <Button disabled={!canCommit} loading={commit.isPending} onClick={() => commit.mutate()}>Create {preview.testsToCreate} test(s)</Button>
          </div>
        ) : null}

        {jobId && job.data ? (
          running || !job.data.progress ? (
            <Alert tone="info">Creating tests… {job.data.progress ? `${job.data.progress.done} of ${job.data.progress.total}` : ''} You can leave this page; it keeps running.</Alert>
          ) : job.data.status === 'committed' ? (
            <Alert tone="success" title="Tests are live">Created {job.data.progress.created} test(s){job.data.progress.skipped ? `, skipped ${job.data.progress.skipped} that already existed` : ''}. Students can see them in the Test tab and get a notification.</Alert>
          ) : (
            <Alert tone="danger" title="Import failed">Tests created so far are kept. Run the same file again to finish: tests that already exist are skipped.</Alert>
          )
        ) : null}
      </Card>
    </Section>
  );
}
