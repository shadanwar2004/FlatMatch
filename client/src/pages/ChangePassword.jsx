import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Req, Legend } from '../Req';

export default function ChangePassword() {
  const [f, setF] = useState({ currentPassword: '', newPassword: '', again: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const set = (e) => setF({ ...f, [e.target.name]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setError('');
    if (f.newPassword !== f.again) return setError("The two new passwords don't match.");
    try {
      const { token } = await api('/profile/password', { method: 'POST', body: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      localStorage.setItem('token', token); // this device stays logged in, all others are logged out
      setDone(true);
    } catch (err) { setError(err.message); }
  }
  return (
    <form className="box" onSubmit={submit}>
      <Link to="/profile">← Back to profile</Link>
      <h2>Change password</h2>
      {done ? <div className="success" role="status">Password changed. You were logged out on your other devices.</div> : (
        <>
          <Legend />
          <label><span>Current password<Req /></span><input name="currentPassword" type="password" value={f.currentPassword} onChange={set} autoComplete="current-password" required /></label>
          <label><span>New password<Req /></span><input name="newPassword" type="password" minLength={6} value={f.newPassword} onChange={set} autoComplete="new-password" required /></label>
          <label><span>Type the new password again<Req /></span><input name="again" type="password" minLength={6} value={f.again} onChange={set} autoComplete="new-password" required /></label>
          {error && <div className="error" role="alert">{error}</div>}
          <button className="primary big">Change password</button>
        </>
      )}
    </form>
  );
}
