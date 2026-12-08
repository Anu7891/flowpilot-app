'use client';
import { useState } from 'react';
import { post } from './api';
import { Icon } from './ui';

export default function SignOutButton() {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

  async function signOut() {
    setState('busy');
    try {
      await post('/auth/logout');
      // Full page load (not router.push) so cached data of this user is thrown away.
      window.location.assign('/login');
    } catch {
      setState('failed');
    }
  }

  return (
    <button className="side-link" onClick={signOut} disabled={state === 'busy'}>
      <Icon name="i-arrow" /> {state === 'failed' ? 'Sign out failed, retry' : 'Sign out'}
    </button>
  );
}
