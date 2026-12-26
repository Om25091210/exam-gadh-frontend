import type { MetadataRoute } from 'next';
import { LEGAL } from '@/lib/legal';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://16-4-65-177.sslip.io';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE}/login`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    ...LEGAL.map((d) => ({ url: `${SITE}/legal/${d.slug}`, lastModified: now, changeFrequency: 'yearly' as const, priority: 0.3 })),
    { url: `${SITE}/delete-account`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
