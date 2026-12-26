'use client';
import { Field, Input, cn } from '@eg/ui';
import { BadgeIndianRupee, Crown, Gift } from 'lucide-react';

export type AccessKind = 'free' | 'premium' | 'single';
export interface AccessValue {
  kind: AccessKind;
  priceRupees: number | null;
}

/** What the API stores: `access` for plans, plus an optional own price for a test that is sold by itself. */
export const toApi = (v: AccessValue): { access: 'free' | 'paid'; priceRupees: number | null } => ({ access: v.kind === 'free' ? 'free' : 'paid', priceRupees: v.kind === 'single' ? v.priceRupees : null });
export const fromApi = (t: { access: 'free' | 'paid'; pricePaise?: number | null }): AccessValue => (t.pricePaise ? { kind: 'single', priceRupees: Math.round(t.pricePaise / 100) } : { kind: t.access === 'paid' ? 'premium' : 'free', priceRupees: null });
export const accessValid = (v: AccessValue) => v.kind !== 'single' || (Number.isInteger(v.priceRupees) && (v.priceRupees ?? 0) >= 1 && (v.priceRupees ?? 0) <= 50000);

const CHOICES: Array<{ kind: AccessKind; title: string; sub: string; icon: typeof Gift }> = [
  { kind: 'free', title: 'Free', sub: 'Everyone can take it', icon: Gift },
  { kind: 'premium', title: 'Premium plan', sub: 'Opens with any active plan', icon: Crown },
  { kind: 'single', title: 'Pay for this test', sub: 'Sold on its own, plans do not open it', icon: BadgeIndianRupee },
];

/** Free, included in the premium plan, or sold by itself at its own price (for example a ₹9 special test). */
export function AccessPicker({ value, onChange, error }: { value: AccessValue; onChange: (v: AccessValue) => void; error?: string | null }) {
  return (
    <div className="space-y-3 sm:col-span-2">
      <p className="text-sm font-semibold text-ink-900">Who can take this test</p>
      <div role="radiogroup" aria-label="Who can take this test" className="grid gap-2 sm:grid-cols-3">
        {CHOICES.map((c) => {
          const on = value.kind === c.kind;
          return (
            <button key={c.kind} type="button" role="radio" aria-checked={on} onClick={() => onChange({ kind: c.kind, priceRupees: c.kind === 'single' ? value.priceRupees ?? 9 : null })} className={cn('flex items-start gap-3 rounded-xl border-2 p-3 text-left transition', on ? 'border-primary-600 bg-primary-50' : 'border-line bg-surface hover:border-primary-500/50')}>
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', on ? 'bg-primary-600 text-white' : 'bg-primary-100 text-primary-700')}><c.icon className="size-5" aria-hidden /></span>
              <span><span className="block text-sm font-bold text-ink-900">{c.title}</span><span className="block text-xs text-ink-500">{c.sub}</span></span>
            </button>
          );
        })}
      </div>
      {value.kind === 'single' ? (
        <div className="max-w-xs">
          <Field label="Price (₹) *" hint="Whole rupees, 1 to 50,000. A student pays this once to take the test." error={error ?? (accessValid(value) ? null : 'Enter a price of at least ₹1')}>
            {(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={50000} step={1} value={value.priceRupees ?? ''} onChange={(e) => onChange({ kind: 'single', priceRupees: e.target.value === '' ? null : Math.floor(Number(e.target.value)) })} />}
          </Field>
        </div>
      ) : null}
    </div>
  );
}
