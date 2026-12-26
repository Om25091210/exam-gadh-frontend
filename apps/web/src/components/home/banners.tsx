'use client';
import { useI18n } from '@eg/i18n';
import type { Banner } from '@eg/api';
import { cn } from '@eg/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useApi } from '@/lib/auth';

const ROUTE: Record<string, string> = {
  plans: '/plans', daily_quiz: '/', live: '/tests', battle: '/', planner: '/planner', tests: '/tests', notes: '/learn/materials',
  current_affairs: '/learn/ca', mistakes: '/practice/revision', announcements: '/learn/updates',
};

/**
 * Promotion banners at the top of Home (uploaded at 1080×480, 9:4). Swipe or scroll sideways, auto-advances every 5 s,
 * pauses while hovered or focused. Renders nothing when there are no banners.
 */
export function BannerCarousel() {
  const { b } = useI18n();
  const api = useApi();
  const q = useQuery({ queryKey: ['banners'], queryFn: () => api.banners(), staleTime: 2 * 60_000, retry: 1 });
  const items = (q.data ?? []).filter((x) => x.imageUrl);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLUListElement>(null);

  const go = (n: number) => {
    const el = box.current;
    if (!el) return;
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
    setI(n);
  };
  useEffect(() => {
    if (items.length < 2 || paused) return;
    const id = setInterval(() => go((i + 1) % items.length), 5000);
    return () => clearInterval(id);
  }, [items.length, i, paused]);

  if (items.length === 0) return null;
  const slide = (x: Banner) => {
    const img = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={x.imageUrl!} alt={b(x.titleEn, x.titleHi)} loading="lazy" className="aspect-[9/4] w-full rounded-3xl object-cover shadow-card" />
    );
    if (x.action === 'link' && x.linkUrl?.startsWith('https://')) return <a href={x.linkUrl} target="_blank" rel="noopener noreferrer">{img}</a>;
    const to = ROUTE[x.action];
    return to ? <Link href={to}>{img}</Link> : img;
  };
  return (
    <section aria-roledescription="carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <ul
        ref={box}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => { const el = e.currentTarget; const n = Math.round(el.scrollLeft / el.clientWidth); if (n !== i) setI(n); }}
      >
        {items.map((x) => <li key={x.id} className="w-full shrink-0 snap-center">{slide(x)}</li>)}
      </ul>
      {items.length > 1 ? (
        <div className="mt-2 flex justify-center gap-1.5">
          {items.map((x, n) => <button key={x.id} type="button" aria-label={`${n + 1} / ${items.length}`} aria-current={n === i} onClick={() => go(n)} className={cn('h-2 rounded-full transition-all', n === i ? 'w-6 bg-primary-600' : 'w-2 bg-ink-300')} />)}
        </div>
      ) : null}
    </section>
  );
}
