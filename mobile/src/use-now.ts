import { useEffect, useRef, useState } from 'react';

/**
 * The current time, corrected by how far the phone's clock is from the server's (set `serverTime` from any API answer),
 * re-read every `everyMs`. Countdowns built on it are right even when the phone's clock is wrong.
 */
export function useServerNow(serverTime: string | undefined, everyMs = 1000): number {
  const offset = useRef(0);
  if (serverTime) offset.current = Date.parse(serverTime) - Date.now();
  const [now, setNow] = useState(() => Date.now() + offset.current);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset.current), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
