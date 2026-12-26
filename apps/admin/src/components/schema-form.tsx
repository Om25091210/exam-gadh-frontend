'use client';
/* eslint-disable @next/next/no-img-element -- a local blob preview of the file just chosen; next/image cannot optimise it */
import { ApiError } from '@eg/api';
import { Alert, Button, Checkbox, Field, Input, Modal, Select, Textarea, cn } from '@eg/ui';
import { CloudUpload, FileText, ImageIcon, Languages, Loader2, Trash2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { useAdmin } from '@/lib/auth';
import { adminErrorText, fieldProblems } from '@/lib/errors';
import { fromLocalInput, toLocalInput } from '@/lib/datetime';
import { RichField } from './rich-field';

export type FieldType = 'text' | 'textarea' | 'rich' | 'number' | 'checkbox' | 'select' | 'datetime' | 'date' | 'tags' | 'upload' | 'url';
export interface FieldSpec {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  options?: Array<[string, string]>;
  /** only when creating (ids, codes) */
  createOnly?: boolean;
  /** select with an empty choice stored as null */
  nullable?: boolean;
  /** wording of that empty choice (default "None") */
  nullLabel?: string;
  rows?: number;
  lang?: 'hi' | 'en';
  /** `upload`: which presigned upload purpose to use */
  purpose?: 'ca-image' | 'material-pdf' | 'question-image' | 'banner-image';
  accept?: string;
  min?: number;
  max?: number;
  step?: number;
  /** show only when this returns true for the current values */
  when?: (v: Record<string, unknown>) => boolean;
  span?: 1 | 2;
}

type Values = Record<string, unknown>;

const isImage = (key: string) => /\.(png|jpe?g|webp|gif)$/i.test(key);
const fileName = (key: string) => key.split('/').pop() ?? key;

function UploadField({ spec, value, onChange }: { spec: FieldSpec; value: string; onChange: (v: string | null) => void }) {
  const { api } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [local, setLocal] = useState<{ url: string; name: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const post = await api.presignUpload(spec.purpose!, file.type);
      const fd = new FormData();
      Object.entries(post.fields).forEach(([k, v]) => fd.append(k, v));
      fd.append('file', file);
      const res = await fetch(post.url, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('upload');
      setLocal((old) => { if (old) URL.revokeObjectURL(old.url); return { url: file.type.startsWith('image/') ? URL.createObjectURL(file) : '', name: file.name }; });
      onChange(post.key);
    } catch (e) {
      setError(e instanceof ApiError ? adminErrorText(e) : 'Upload failed. Check the file type and size.');
    } finally {
      setBusy(false);
    }
  };
  const pick = (f?: File | null) => { if (f) void upload(f); };
  const kind = spec.accept?.includes('pdf') ? 'PDF' : 'image';
  return (
    <Field label={spec.required ? `${spec.label} *` : spec.label} hint={spec.hint} error={error}>
      {(p) => (
        <div>
          <input ref={input} id={p.id} type="file" accept={spec.accept} disabled={busy} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
          {value ? (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-2.5">
              <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary-50 text-primary-700">
                {local?.url ? <img src={local.url} alt="" className="size-full object-cover" /> : isImage(value) ? <ImageIcon className="size-7" aria-hidden /> : <FileText className="size-7" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink-900">{local?.name ?? fileName(value)}</span>
                <span className="block text-xs text-success-600">Uploaded</span>
              </span>
              <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>Replace</Button>
              <button type="button" aria-label="Remove file" title="Remove" disabled={busy} onClick={() => { setLocal(null); onChange(null); }} className="grid size-9 place-items-center rounded-lg text-danger-600 hover:bg-danger-50"><Trash2 className="size-4" aria-hidden /></button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]); }}
              className={cn('flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition', over ? 'border-primary-600 bg-primary-50' : 'border-line bg-surface hover:border-primary-500 hover:bg-primary-50/60')}
            >
              {busy ? <Loader2 className="size-8 animate-spin text-primary-700" aria-hidden /> : <CloudUpload className="size-8 text-primary-700" aria-hidden />}
              <span className="text-sm font-semibold text-ink-900">{busy ? 'Uploading…' : `Drop a ${kind} here or click to choose`}</span>
              <span className="text-xs text-ink-500">{spec.accept ? spec.accept.split(',').map((x) => x.split('/')[1]?.toUpperCase()).filter(Boolean).join(' · ') : 'Any file'}</span>
            </button>
          )}
        </div>
      )}
    </Field>
  );
}

/** `titleHi` pairs with `titleEn`: the English text is what gets translated. */
const enKey = (hiKey: string) => (hiKey.endsWith('Hi') ? `${hiKey.slice(0, -2)}En` : null);

/** Renders a form from field specs: one place for every simple create/edit screen. */
export function SchemaForm({ fields, value, onChange, editing, errors }: { fields: FieldSpec[]; value: Values; onChange: (v: Values) => void; editing: boolean; errors?: Record<string, string> }) {
  const { api } = useAdmin();
  const set = (k: string, v: unknown) => onChange({ ...value, [k]: v });
  const [tBusy, setTBusy] = useState<string | null>(null);
  const [tErr, setTErr] = useState<string | null>(null);
  const pairs = fields.filter((f) => f.lang === 'hi' && (f.type === 'text' || f.type === 'textarea' || f.type === 'rich') && enKey(f.key) && fields.some((x) => x.key === enKey(f.key)));
  /** Translates the English texts of the given Hindi fields; the person reads and corrects the result before saving. */
  const translate = async (targets: FieldSpec[]) => {
    const todo = targets.filter((f) => String(value[enKey(f.key)!] ?? '').trim());
    if (!todo.length) return;
    setTBusy(todo.length === 1 ? todo[0].key : '*');
    setTErr(null);
    try {
      const r = await api.translate(todo.map((f) => String(value[enKey(f.key)!])));
      const next = { ...value };
      todo.forEach((f, i) => { next[f.key] = r.texts[i] ?? ''; });
      onChange(next);
    } catch (e) {
      setTErr(adminErrorText(e));
    } finally {
      setTBusy(null);
    }
  };
  const emptyHi = pairs.filter((f) => !String(value[f.key] ?? '').trim() && String(value[enKey(f.key)!] ?? '').trim());
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {pairs.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-primary-50 px-3 py-2 sm:col-span-2">
          <Languages className="size-4 text-primary-700" aria-hidden />
          <span className="text-sm text-ink-700">Write in English, then translate to Hindi. Always read the Hindi before saving.</span>
          <Button type="button" size="sm" variant="secondary" className="ml-auto" disabled={!emptyHi.length} loading={tBusy === '*'} onClick={() => void translate(emptyHi)}>Translate empty Hindi fields{emptyHi.length ? ` (${emptyHi.length})` : ''}</Button>
          {tErr ? <span role="alert" className="w-full text-sm text-danger-700">{tErr}</span> : null}
        </div>
      ) : null}
      {fields.filter((f) => (!f.createOnly || !editing) && (!f.when || f.when(value))).map((f) => {
        const err = errors?.[f.key] ?? null;
        const label = f.required ? `${f.label} *` : f.label;
        const hasEn = pairs.includes(f);
        const cell = (node: ReactNode) => (
          <div key={f.key} className={f.span === 2 || f.type === 'textarea' || f.type === 'rich' || f.type === 'upload' ? 'sm:col-span-2' : undefined}>
            {node}
            {hasEn ? (
              <button type="button" disabled={!!tBusy || !String(value[enKey(f.key)!] ?? '').trim()} onClick={() => void translate([f])} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline disabled:opacity-40">
                {tBusy === f.key ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Languages className="size-3" aria-hidden />}
                Translate from English
              </button>
            ) : null}
          </div>
        );
        const v = value[f.key];
        switch (f.type) {
          case 'checkbox':
            return cell(<Checkbox checked={!!v} onChange={(e) => set(f.key, e.target.checked)} label={f.label} />);
          case 'rich':
            return cell(<RichField label={f.label} value={String(v ?? '')} onChange={(x) => set(f.key, x)} rows={f.rows ?? 3} lang={f.lang} hint={f.hint} error={err} required={f.required} />);
          case 'textarea':
            return cell(<Field label={label} hint={f.hint} error={err}>{(p) => <Textarea {...p} rows={f.rows ?? 4} lang={f.lang} value={String(v ?? '')} onChange={(e) => set(f.key, e.target.value)} />}</Field>);
          case 'select':
            return cell(<Field label={label} hint={f.hint} error={err}>{(p) => <Select {...p} value={v == null ? '' : String(v)} onChange={(e) => set(f.key, e.target.value === '' && f.nullable ? null : e.target.value)}>{f.nullable || !f.required ? <option value="">{f.nullable ? f.nullLabel ?? 'None' : 'Choose'}</option> : null}{f.options?.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</Select>}</Field>);
          case 'number':
            return cell(<Field label={label} hint={f.hint} error={err}>{(p) => <Input {...p} type="number" min={f.min} max={f.max} step={f.step} value={v == null ? '' : String(v)} onChange={(e) => set(f.key, e.target.value === '' ? (f.required ? undefined : null) : Number(e.target.value))} />}</Field>);
          case 'datetime':
            return cell(<Field label={`${label} (India time)`} hint={f.hint} error={err}>{(p) => <Input {...p} type="datetime-local" value={toLocalInput(v as string | null)} onChange={(e) => set(f.key, fromLocalInput(e.target.value))} />}</Field>);
          case 'date':
            return cell(<Field label={label} hint={f.hint} error={err}>{(p) => <Input {...p} type="date" value={typeof v === 'string' ? v.slice(0, 10) : ''} onChange={(e) => set(f.key, e.target.value || null)} />}</Field>);
          case 'tags':
            return cell(<Field label={label} hint={f.hint ?? 'Comma separated'} error={err}>{(p) => <Input {...p} value={Array.isArray(v) ? (v as string[]).join(', ') : ''} onChange={(e) => set(f.key, e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} />}</Field>);
          case 'upload':
            return cell(<UploadField spec={f} value={typeof v === 'string' ? v : ''} onChange={(x) => set(f.key, x)} />);
          default:
            return cell(<Field label={label} hint={f.hint} error={err}>{(p) => <Input {...p} type={f.type === 'url' ? 'url' : 'text'} lang={f.lang} value={v == null ? '' : String(v)} onChange={(e) => set(f.key, e.target.value === '' && !f.required ? null : e.target.value)} />}</Field>);
        }
      })}
    </div>
  );
}

/** Maps the backend's `[{ field, problems }]` to per-field messages, plus a leftover summary. */
export function errorMap(e: unknown): { map: Record<string, string>; summary: string | null } {
  const p = fieldProblems(e);
  if (!p.length) return { map: {}, summary: adminErrorText(e) };
  const map: Record<string, string> = {};
  for (const x of p) map[x.field.split('.')[0]] = x.problems.join(', ');
  return { map, summary: null };
}

/** A modal with a SchemaForm and Save / Cancel. `onSave` throws on failure; field problems appear beside the fields. */
export function EditDialog({ open, recordKey, title, fields, initial, editing, onSave, onClose, saveLabel = 'Save', extra }: { open: boolean; /** changes when a different record is opened, so the form restarts from its values */ recordKey: string; title: string; fields: FieldSpec[]; initial: Values; editing: boolean; onSave: (v: Values) => Promise<unknown>; onClose: () => void; saveLabel?: string; extra?: ReactNode }) {
  const [value, setValue] = useState<Values>(initial);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ map: Record<string, string>; summary: string | null }>({ map: {}, summary: null });
  const [seen, setSeen] = useState(recordKey);
  if (seen !== recordKey) {
    setSeen(recordKey);
    setValue(initial);
    setErrs({ map: {}, summary: null });
  }
  const submit = async () => {
    setBusy(true);
    setErrs({ map: {}, summary: null });
    try {
      await onSave(value);
    } catch (e) {
      setErrs(errorMap(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={title} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={() => void submit()}>{saveLabel}</Button></>}>
      <div className="space-y-4">
        <SchemaForm fields={fields} value={value} onChange={setValue} editing={editing} errors={errs.map} />
        {extra}
        {errs.summary ? <Alert tone="danger">{errs.summary}</Alert> : Object.keys(errs.map).length ? <Alert tone="danger">Please fix the fields marked above.</Alert> : null}
      </div>
    </Modal>
  );
}
