const IST = 5.5 * 3_600_000;

/** Milliseconds until the next midnight in India (when a day's streak is decided). */
export function msLeftToday(now = Date.now()): number {
  const d = new Date(now + IST);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - (now + IST);
}
/** "5h 12m" / "42m" */
export function hm(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
}
/** 0 = Monday … 6 = Sunday, in India time. */
export function istWeekdayIndex(now = Date.now()): number {
  return (new Date(now + IST).getUTCDay() + 6) % 7;
}
export function istHour(now = Date.now()): number {
  return new Date(now + IST).getUTCHours();
}

/** "02:05:09" (or "2d 04h" when far away): a countdown that is easy to read at a glance. */
export function countdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86_400);
  const h = Math.floor((total % 86_400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  if (d >= 1) return `${d}d ${p(h)}h`;
  return `${p(h)}:${p(m)}:${p(s)}`;
}

/** "14 Dec, 7:00 PM" in the phone's time zone (students are in India). */
export function whenLabel(iso: string | null | undefined, lang: 'hi' | 'en'): string {
  if (!iso) return '';
  const d = new Date(iso);
  const mon = lang === 'hi' ? ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h = d.getHours();
  return `${d.getDate()} ${mon[d.getMonth()]}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
