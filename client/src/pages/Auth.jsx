import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import Shell from './Shell';
import { Req, Legend } from '../Req';

export default function Auth({ signup = false }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const nav = useNavigate();
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const { token } = await api('/auth/' + (signup ? 'register' : 'login'), { method: 'POST', body: form });
      localStorage.setItem('token', token);
      nav(signup ? '/profile/edit' : '/discover', { replace: true });
    } catch (err) { setError(err.message); }
  }

  return (
    <Shell title={signup ? 'Create your account' : 'Welcome back'} sub={signup ? 'It takes about two minutes.' : 'Log in to see your matches and messages.'}>
      <form onSubmit={submit}>
        <Legend />
        {signup && <label><span>Full name<Req /></span><input name="name" value={form.name} onChange={set} autoComplete="name" required /></label>}
        <label><span>Email address<Req /></span><input name="email" type="email" value={form.email} onChange={set} autoComplete="email" required /></label>
        <label><span>Password<Req /></span>
          <span className="pass">
            <input name="password" type={show ? 'text' : 'password'} minLength={6} value={form.password} onChange={set} autoComplete={signup ? 'new-password' : 'current-password'} required />
            <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        {!signup && <Link className="forgot" to="/forgot-password">Forgot password?</Link>}
        {error && <div className="error" role="alert">{error}</div>}
        <button className="primary big">{signup ? 'Sign up' : 'Log in'}</button>
      </form>
      <p className="switch">{signup ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New to FlatMatch? <Link to="/signup">Sign up</Link></>}</p>
    </Shell>
  );
}
