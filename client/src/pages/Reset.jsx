import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api';
import Shell from './Shell';
import { Req } from '../Req';

export default function Reset() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState(token ? '' : 'This link is incomplete. Open the full link from your email.');
  async function submit(e) {
    e.preventDefault();
    setError('');
    if (password !== again) return setError("The two passwords don't match.");
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password } });
      localStorage.removeItem('token');
      setDone(true);
    } catch (err) { setError(err.message); }
  }
  return (
    <Shell title={done ? 'Password changed' : 'Set a new password'} sub={done ? 'You can log in with your new password now.' : 'Use at least 6 characters.'}>
      {done ? <Link className="btn primary big" to="/login">Log in</Link> : (
        <form onSubmit={submit}>
          <label><span>New password<Req /></span><input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required /></label>
          <label><span>Type it again<Req /></span><input type="password" minLength={6} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required /></label>
          {error && <div className="error" role="alert">{error}</div>}
          <button className="primary big" disabled={!token}>Change password</button>
          <p className="switch"><Link to="/forgot-password">Get a new link</Link></p>
        </form>
      )}
    </Shell>
  );
}
