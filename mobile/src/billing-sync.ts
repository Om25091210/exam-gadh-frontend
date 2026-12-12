import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/lib/auth';

/**
 * A paid plan must never go missing: if a payment succeeded at Razorpay but the app was closed or switched away (UPI apps do that)
 * before it could confirm, the server finds it and credits it. Runs at sign-in and whenever the app comes back to the foreground.
 */
export function useBillingSync() {
  const { status, api, refreshUser } = useAuth();
  const qc = useQueryClient();
  useEffect(() => {
    if (status !== 'authed') return;
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      try {
        const r = await api.syncPayments();
        if (r.credited > 0) await Promise.all([qc.invalidateQueries(), refreshUser()]);
      } catch {
        /* offline: next time */
      } finally {
        busy = false;
      }
    };
    void run();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void run(); });
    return () => sub.remove();
  }, [status, api, qc, refreshUser]);
}
