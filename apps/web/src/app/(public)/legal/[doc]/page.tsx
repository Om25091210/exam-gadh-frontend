import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LegalView } from '@/components/legal-view';
import { LEGAL, legalDoc } from '@/lib/legal';

export const dynamicParams = false;
export const generateStaticParams = () => LEGAL.map((d) => ({ doc: d.slug }));

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const d = legalDoc((await params).doc);
  return d ? { title: d.title.en, description: d.intro.en, alternates: { canonical: `/legal/${d.slug}` } } : {};
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const d = legalDoc((await params).doc);
  if (!d) notFound();
  return <LegalView doc={d} />;
}
