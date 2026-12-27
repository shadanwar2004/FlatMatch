import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Shell from './Shell';

export default function VerifyEmail() {
  const [state, setState] = useState({ busy: true });
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
    history.replaceState(null, '', window.location.pathname); // keep the token out of the address bar
    if (!token) return setState({ error: 'This link is incomplete. Open it again from your email.' });
    api('/auth/verify-email', { method: 'POST', body: { token } }).then(() => setState({ ok: true })).catch((e) => setState({ error: e.message }));
  }, []);
  const loggedIn = !!localStorage.getItem('token');
  return (
    <Shell title={state.ok ? 'Email confirmed' : 'Confirming your email'} sub={state.busy ? 'One moment...' : state.ok ? 'Thank you. You can now find flatmates and chat.' : ''}>
      {state.error && <div className="error" role="alert">{state.error}</div>}
      {!state.busy && <Link className="btn primary big" to={loggedIn ? '/discover' : '/login'}>{state.ok ? (loggedIn ? 'Start discovering' : 'Log in') : (loggedIn ? 'Back to the app' : 'Go to log in')}</Link>}
    </Shell>
  );
}
