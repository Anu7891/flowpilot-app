'use client';

import { useEffect } from 'react';

/** Catches errors thrown while rendering any page, so users see a recovery option instead of a blank screen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="center-state" role="alert" style={{ minHeight: '100vh' }}>
      <h2>Something went wrong</h2>
      <p>An unexpected error occurred. You can try again, or head back to the dashboard.</p>
      <div style={{ display: 'flex', gap: 'var(--s-2)' }}>
        <button className="btn btn-primary" onClick={reset}>Try again</button>
        <a className="btn btn-secondary" href="/dashboard">Go to dashboard</a>
      </div>
    </main>
  );
}
