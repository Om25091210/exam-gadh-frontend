import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ServiceWorkerRegistration } from '@/components/service-worker';
import { Providers } from '@/lib/providers';
import './globals.css';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://16-4-65-177.sslip.io';
const DESC = 'ExamGadh: free and premium CGPSC, Chhattisgarh Vyapam (CG Vyapam) and competitive exam preparation app. Mock tests, previous year papers (PYQ), syllabus, current affairs, notes, daily quiz, live tests, toppers\' strategy and doubt solving, in Hindi and English.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'ExamGadh: CGPSC, CG Vyapam & Chhattisgarh Exam Preparation, Mock Tests, PYQ', template: '%s · ExamGadh' },
  description: DESC,
  keywords: ['ExamGadh', 'CGPSC', 'CG Vyapam', 'Chhattisgarh exam preparation', 'CGPSC mock test', 'CGPSC previous year paper', 'CGPSC syllabus', 'Chhattisgarh current affairs', 'CG GK', 'topper', 'test series', 'Testbook alternative', 'सीजीपीएससी', 'छत्तीसगढ़ व्यापम', 'छत्तीसगढ़ सामान्य ज्ञान'],
  applicationName: 'ExamGadh',
  manifest: '/manifest.webmanifest',
  alternates: { canonical: '/' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  openGraph: { type: 'website', siteName: 'ExamGadh', title: 'ExamGadh: CGPSC & CG Vyapam exam preparation', description: DESC, locale: 'hi_IN', alternateLocale: ['en_IN'], images: [{ url: '/icons/icon-512.png', width: 512, height: 512, alt: 'ExamGadh' }] },
  twitter: { card: 'summary', title: 'ExamGadh: CGPSC & CG Vyapam exam preparation', description: DESC },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#5a3df0' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="hi">
      <body>
        <Providers>{children}</Providers>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
