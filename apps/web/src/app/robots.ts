import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://16-4-65-177.sslip.io';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: ['/', '/legal/', '/delete-account'], disallow: ['/attempt/', '/api/', '/v1/'] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
