'use client';
import { useI18n } from '@eg/i18n';
import type { LiveItem } from '@eg/api';
import { Badge, buttonClasses, Card } from '@eg/ui';
import { useQuery } from '@tanstack/react-query';
import { Radio } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useApi } from '@/lib/auth';
import { formatClock } from '@/lib/time';

/** Live tests: a countdown to the start (on the server's clock), "Join" while open, and the leaderboard once it opens. */
export function LiveBoard({ limit }: { limit?: number }) {
  const { t, b, fmt } = useI18n();
  const api = useApi();
  const q = useQuery({ queryKey: ['live-board'], queryFn: () => api.liveBoard(), refetchInterval: 60_000 });
  const skew = useRef(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (q.data) skew.current = new Date(q.data.serverTime).getTime() - Date.now(); }, [q.data]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now() + skew.current), 1000); return () => clearInterval(id); }, []);

  const items = (q.data?.items ?? []).filter((x) => x.state !== 'ended' || x.leaderboardOpen || x.mine).slice(0, limit ?? 50);
  if (!items.length) return null;
  const left = (iso: string | null) => (iso ? Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000)) : 0);

  const row = (x: LiveItem) => {
    const open = x.state === 'open';
    const price = x.pricePaise ? `₹${x.pricePaise / 100}` : null;
    return (
      <Card as="li" key={x.id} className="flex flex-wrap items-center gap-3">
        <span className={open ? 'grid size-11 place-items-center rounded-xl bg-danger-50 text-danger-600' : 'grid size-11 place-items-center rounded-xl bg-primary-100 text-primary-700'}><Radio className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-bold">{b(x.titleEn, x.titleHi)} {open ? <Badge tone="danger">{t('live.now')}</Badge> : null}{price && x.locked ? <Badge tone="warning">{price}</Badge> : null}</p>
          <p className="text-sm text-ink-500">
            {open ? t('live.entryCloses', { t: formatClock(left(x.entryClosesAt ?? x.finishAt)) }) : x.state === 'upcoming' ? `${t('live.startsIn')} ${formatClock(left(x.startsAt))}` : x.leaderboardOpen ? t('live.ended') : x.leaderboardAt ? t('live.lbAt', { when: fmt.dateTime(x.leaderboardAt) }) : t('live.ended')}
            {x.startsAt ? ` · ${fmt.dateTime(x.startsAt)}` : ''}
          </p>
        </div>
        {x.state === 'ended' && x.leaderboardOpen ? <Link href={`/tests/${x.id}/leaderboard`} className={buttonClasses('secondary', 'sm')}>{t('live.lb')}</Link>
          : x.mine?.submitted ? <Badge tone="success">{t('live.done')}</Badge>
          : x.state !== 'ended' ? <Link href={`/tests/${x.id}`} className={buttonClasses(open ? 'primary' : 'secondary', 'sm')}>{open ? t('live.start') : t('live.upcoming')}</Link> : null}
      </Card>
    );
  };
  return <ul className="space-y-2" aria-label={t('explore.live')}>{items.map(row)}</ul>;
}
