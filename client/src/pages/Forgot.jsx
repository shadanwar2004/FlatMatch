import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Shell from './Shell';
import { Req } from '../Req';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    setError('');
    try { setSent((await api('/auth/forgot-password', { method: 'POST', body: { email } })).message); }
    catch (err) { setError(err.message); }
  }
  return (
    <Shell title="Forgot your password?" sub="Enter your email and we'll send you a link to set a new one.">
      {sent ? <div className="success" role="status">{sent} Check your spam folder too.</div> : (
        <form onSubmit={submit}>
          <label><span>Email address<Req /></span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          {error && <div className="error" role="alert">{error}</div>}
          <button className="primary big">Send reset link</button>
        </form>
      )}
      <p className="switch"><Link to="/login">Back to log in</Link></p>
    </Shell>
  );
}
