import Link from 'next/link';

export const metadata = { title: 'Page not found — FlowPilot' };

export default function NotFound() {
  return (
    <main className="center-state" style={{ minHeight: '100vh' }}>
      <h2>Page not found</h2>
      <p>The page you’re looking for doesn’t exist or has moved.</p>
      <Link className="btn btn-primary" href="/dashboard">Go to dashboard</Link>
    </main>
  );
}
