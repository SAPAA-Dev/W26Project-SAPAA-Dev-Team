'use client';
import { useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';

const POLL_INTERVAL_MS = 3000;
const IDLE_POLL_INTERVAL_MS = 30000;
const INITIAL_POLL_WINDOW_MS = 60000;

/**
 * Realtime is not used because the local service drops postgres_changes
 * events (supabase/realtime#2289).
 */
export default function PdfJobWatcher() {
  useEffect(() => {
    let stopped = false;
    let unauthorized = false;
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let mountedAtMs = Date.now();
    let fastPollUntilMs = mountedAtMs + INITIAL_POLL_WINDOW_MS;
    const seenPending = new Set<string>();
    const handled = new Set<string>();

    async function download(jobId: string, currentGeneration: number) {
      if (stopped || currentGeneration !== generation) return;
      const res = await fetch(`/api/pdf/status/${jobId}`);
      if (!res.ok || stopped || currentGeneration !== generation) return;
      const { downloadUrl } = await res.json();
      if (!downloadUrl || stopped || currentGeneration !== generation) return;
      handled.add(jobId);

      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = '';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    async function poll(currentGeneration: number): Promise<boolean> {
      const response = await fetch('/api/pdf', { cache: 'no-store' });
      if (stopped || currentGeneration !== generation) return false;
      if (response.status === 401) {
        unauthorized = true;
        return false;
      }
      if (!response.ok) return false;
      const { jobs }: { jobs: Array<{ id: string; status: string; created_at: string }> } = await response.json();
      if (stopped || currentGeneration !== generation) return false;

      for (const job of jobs) {
        if (job.status === 'pending' || job.status === 'processing') {
          seenPending.add(job.id);
        }
        if (
          job.status === 'complete' &&
          !handled.has(job.id) &&
          (seenPending.has(job.id) || new Date(job.created_at).getTime() >= mountedAtMs)
        ) {
          await download(job.id, currentGeneration);
        }
      }
      return jobs.some((job) => job.status === 'pending' || job.status === 'processing');
    }

    async function loop() {
      if (stopped || unauthorized) return;
      const currentGeneration = generation;
      let hasActiveJobs = false;
      try {
        hasActiveJobs = await poll(currentGeneration);
      } catch {
      }
      if (!stopped && !unauthorized && currentGeneration === generation) {
        const interval = hasActiveJobs || Date.now() < fastPollUntilMs ? POLL_INTERVAL_MS : IDLE_POLL_INTERVAL_MS;
        timer = setTimeout(loop, interval);
      }
    }

    // The root layout stays mounted during sign-in. Resume a loop stopped by 401
    // without allowing replies from the previous session to start it again.
    const { data: { subscription } } = createClient().auth.onAuthStateChange((event, session) => {
      if (stopped) return;
      if (event === 'SIGNED_OUT') {
        generation += 1;
        unauthorized = true;
        clearTimeout(timer);
        seenPending.clear();
        handled.clear();
      } else if (event === 'SIGNED_IN' && session && unauthorized) {
        generation += 1;
        unauthorized = false;
        mountedAtMs = Date.now();
        fastPollUntilMs = mountedAtMs + INITIAL_POLL_WINDOW_MS;
        clearTimeout(timer);
        void loop();
      }
    });

    void loop();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  return null;
}
