'use client';
import { useI18n } from '@eg/i18n';
import { cn, LanguageToggle } from '@eg/ui';
import { Mail, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type ReactNode } from 'react';
import { LEGAL, LEGAL_UPDATED, type LegalDoc } from '@/lib/legal';

const SUPPORT = 'examgadh0@gmail.com';

/**
 * Public, readable pages (privacy, terms, refund…). Used on the web and, with `?embed=1&lang=hi`, inside the Android app's WebView
 * where the site header and footer are left out and the app's own language is applied.
 */
function Shell({ title, intro, children, active }: { title: string; intro?: string; children: ReactNode; active?: string }) {
  const { t, b, lang, setLang } = useI18n();
  const sp = useSearchParams();
  const embed = sp.get('embed') === '1';
  const want = sp.get('lang');
  useEffect(() => { if ((want === 'hi' || want === 'en') && want !== lang) setLang(want); }, [want, lang, setLang]);
  const q = embed ? `?embed=1&lang=${lang}` : '';
  return (
    <div className="min-h-dvh bg-paper">
      {embed ? null : (
        <header className="glass sticky top-0 z-30 border-b border-line/70">
          <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
            <Link href="/" className="flex items-center gap-2 font-bold text-primary-800"><Image src="/logo.png" alt="" width={36} height={36} className="mix-blend-multiply" />{t('app.name')}</Link>
            <LanguageToggle />
          </div>
        </header>
      )}
      <main className={cn('mx-auto max-w-3xl px-4 pb-16', embed ? 'pt-4' : 'pt-8')}>
        <div className="rounded-3xl bg-gradient-to-br from-[#8A76FF] via-[#5A3DF0] to-[#2B1C86] p-6 text-white shadow-[var(--shadow-glow)]">
          <ShieldCheck className="size-8 text-white/90" aria-hidden />
          <h1 className="mt-2 text-3xl font-black leading-tight">{title}</h1>
          <p className="mt-1 text-sm text-white/80">{b('Last updated', 'अंतिम अपडेट')}: {LEGAL_UPDATED}</p>
        </div>
        {embed ? null : (
          <nav aria-label={b('Policies', 'नीतियाँ')} className="my-4 flex flex-wrap gap-2">
            {LEGAL.map((d) => <Link key={d.slug} href={`/legal/${d.slug}${q}`} aria-current={active === d.slug ? 'page' : undefined} className={cn('min-h-10 rounded-full px-4 py-2 text-sm font-semibold', active === d.slug ? 'bg-primary-600 text-white' : 'bg-white text-ink-700 shadow-card hover:bg-primary-50')}>{lang === 'hi' ? d.title.hi : d.title.en}</Link>)}
            <Link href="/delete-account" className={cn('min-h-10 rounded-full px-4 py-2 text-sm font-semibold', active === 'delete' ? 'bg-primary-600 text-white' : 'bg-white text-ink-700 shadow-card hover:bg-primary-50')}>{b('Delete account', 'खाता हटाएँ')}</Link>
          </nav>
        )}
        {intro ? <p className="mt-5 text-lg leading-relaxed text-ink-700">{intro}</p> : null}
        <div className="mt-4 space-y-4">{children}</div>
        <section className="mt-8 flex flex-wrap items-center gap-3 rounded-3xl bg-white p-5 shadow-card">
          <Mail className="size-6 text-primary-700" aria-hidden />
          <div className="min-w-0 flex-1"><p className="font-bold">{b('Questions or requests?', 'कोई प्रश्न या अनुरोध?')}</p><a className="break-all text-primary-700 underline" href={`mailto:${SUPPORT}`}>{SUPPORT}</a></div>
        </section>
      </main>
    </div>
  );
}

function Doc({ doc }: { doc: LegalDoc }) {
  const { lang } = useI18n();
  const pick = (x: { en: string; hi: string }) => (lang === 'hi' ? x.hi : x.en);
  return (
    <Shell title={pick(doc.title)} intro={pick(doc.intro)} active={doc.slug}>
      {doc.sections.map((s, i) => (
        <section key={s.h.en} aria-labelledby={`s${i}`} className="rounded-3xl bg-white p-5 shadow-card">
          <h2 id={`s${i}`} className="text-xl font-extrabold text-ink-900"><span className="mr-2 text-primary-600">{i + 1}.</span>{pick(s.h)}</h2>
          <div className="mt-2 space-y-3 leading-relaxed text-ink-700">{s.p.map((p) => <p key={p.en}>{pick(p)}</p>)}</div>
        </section>
      ))}
    </Shell>
  );
}

export function LegalView({ doc }: { doc: LegalDoc }) {
  return <Suspense><Doc doc={doc} /></Suspense>;
}

export { Shell as LegalShell };
