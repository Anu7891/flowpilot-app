'use client';
/** Choose-a-new-password screen, reached from the emailed reset link (?token=...). */
import { useState } from 'react';
import Link from 'next/link';
import { post, ApiError } from '../ws/api';

export default function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setError(''); setBusy(true);
    try {
      await post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally { setBusy(false); }
  }

  return (
    <div className="pg-flow">
      <section className="screen on" aria-label="Choose a new password">
        <div className="auth">
          <div className="auth-form">
            <div className="af-top">
              <span className="logo"><span className="logo-mark"><svg><use href="#i-flow" /></svg></span>FlowPilot</span>
              <span className="aux"><Link href="/login">← Back to sign in</Link></span>
            </div>
            <div className="auth-card">
              {done ? (
                <>
                  <h1>Password updated</h1>
                  <p className="sub">You can now sign in with your new password.</p>
                  <Link className="btn btn-primary btn-lg w-full" href="/login">Go to sign in</Link>
                </>
              ) : !token ? (
                <>
                  <h1>Link not valid</h1>
                  <p className="sub">This reset link is missing its token. Request a new one.</p>
                  <Link className="btn btn-secondary w-full" href="/forgot-password">Request a new link</Link>
                </>
              ) : (
                <>
                  <h1>Choose a new password</h1>
                  <p className="sub">Pick something at least 8 characters long.</p>
                  <form onSubmit={onSubmit} noValidate>
                    <div className="field">
                      <label htmlFor="rp-pass">New password</label>
                      <div className="input-wrap">
                        <svg><use href="#i-lock" /></svg>
                        <input className={`input ${error ? 'is-invalid' : ''}`} id="rp-pass" type="password" autoComplete="new-password"
                          value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby={error ? 'rp-err' : undefined} />
                      </div>
                      {error && <p id="rp-err" className="hint" role="alert">{error} {error.includes('expired') && <Link href="/forgot-password">Request a new link</Link>}</p>}
                    </div>
                    <button className="btn btn-primary btn-lg w-full" type="submit" disabled={busy}>
                      {busy ? <><span className="spinner" />Saving…</> : 'Update password'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
