import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { labels, situations, flatTypeLabel, furnishingLabel } from '../options';

const rupee = (n) => '₹' + Number(n).toLocaleString('en-IN');
const lifestyle = ['food', 'smoking', 'drinking', 'sleep', 'cleanliness', 'guests', 'workMode', 'cooking', 'pets'];
const Row = ({ k, v }) => <div className="kv"><span>{k}</span><b>{v || 'Not added'}</b></div>;

export default function ProfileView() {
  const [u, setU] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [pw, setPw] = useState('');
  const [blocks, setBlocks] = useState([]);
  const nav = useNavigate();
  useEffect(() => { api('/profile/me').then(setU).catch((e) => setError(e.message)); api('/safety/blocks').then(setBlocks).catch(() => {}); }, []);
  async function unblock(id) {
    try { await api('/safety/block/' + id, { method: 'DELETE' }); setBlocks((b) => b.filter((x) => x._id !== id)); } catch (err) { setError(err.message); }
  }
  if (!u) return <p className="center muted">{error || 'Loading...'}</p>;
  if (!u.profileComplete) return <Navigate to="/profile/edit" replace />;

  const situation = situations.find(([v]) => v === u.lookingFor);
  const hasFlat = u.lookingFor === 'have-flat';
  async function pause(e) {
    const hidden = e.target.checked;
    setError(''); setU((x) => ({ ...x, hidden })); // flips at once, goes back if saving fails
    try { setU(await api('/profile/settings', { method: 'PATCH', body: { hidden } })); }
    catch (err) { setU((x) => ({ ...x, hidden: !hidden })); setError(err.message); }
  }
  async function remove(e) {
    e.preventDefault(); setError('');
    try { await api('/profile/me', { method: 'DELETE', body: { password: pw } }); localStorage.removeItem('token'); nav('/'); }
    catch (err) { setError(err.message); }
  }

  return (
    <div className="pv">
      <section className="box pv-head">
        <div className="avatar big" style={u.photo ? { backgroundImage: `url(${JSON.stringify(u.photo)})` } : {}}>{!u.photo && u.name[0]}</div>
        <div>
          <h2>{u.name}, {u.age}</h2>
          <p className="muted">{u.occupation || 'Occupation not added'}</p>
          <p className="situation">{situation?.[1]}</p>
        </div>
        <div className="pv-actions">
          <Link className="btn primary" to="/profile/edit">Edit profile</Link>
          <Link className="btn" to="/profile/password">Change password</Link>
        </div>
      </section>
      {u.hidden && <div className="hint">⏸️ Your profile is paused. People can't see you in Discover. Turn it back on under Settings below.</div>}
      <section className="box">
        <h3>About me</h3>
        <p>{u.bio || <span className="muted">No bio yet. Add one so people know what you are like.</span>}</p>
      </section>
      <section className="box">
        <h3>{hasFlat ? 'Flat location and rent' : 'Preferred location and budget'}</h3>
        <div className="kvs">
          <Row k="Area" v={u.area} /><Row k="City" v={u.city} /><Row k="Pincode" v={u.pincode} /><Row k="Mobile (only admin sees it)" v={u.phone} />
          <Row k={hasFlat ? 'Rent per flatmate' : 'Budget'} v={`${rupee(u.budgetMin)} to ${rupee(u.budgetMax)} / month`} />
        </div>
      </section>
      <section className="box">
        <h3>Lifestyle</h3>
        <div className="kvs">{lifestyle.map((k) => <Row key={k} k={labels[k].replace(/^\S+\s/, '')} v={u[k]} />)}</div>
      </section>
      <section className="box">
        <h3>Blocked people</h3>
        {!blocks.length && <p className="muted">You have not blocked anyone.</p>}
        {blocks.map((b) => <div key={b._id} className="settings-row"><span><b>{b.name}</b><small>{b.city}</small></span><button onClick={() => unblock(b._id)}>Unblock</button></div>)}
      </section>
      <section className="box">
        <h3>Flat preferences <span className="tag">Optional</span></h3>
        <div className="kvs">
          <Row k="Flat type" v={flatTypeLabel[u.flatType || 'no-preference']} />
          <Row k="Furnishing" v={furnishingLabel[u.furnishing || 'no-preference']} />
        </div>
      </section>
      <section className="box">
        <h3>Settings</h3>
        <label className="switch-row">
          <span><b>Pause my profile</b><small>Hide me from Discover. Your matches and chats stay.</small></span>
          <input type="checkbox" checked={!!u.hidden} onChange={pause} />
        </label>
        <div className="settings-row">
          <span><b>Log out</b><small>Sign out on this device.</small></span>
          <button onClick={() => { localStorage.removeItem('token'); nav('/'); }}>Log out</button>
        </div>
        <div className="settings-row danger">
          <span><b>Delete my account</b><small>Removes your profile, matches and chats for good.</small></span>
          {!confirming && <button onClick={() => setConfirming(true)}>Delete account</button>}
        </div>
        {confirming && (
          <form className="confirm" onSubmit={remove}>
            <label>Enter your password to confirm<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required /></label>
            <div className="row"><button type="button" onClick={() => { setConfirming(false); setPw(''); setError(''); }}>Cancel</button><button className="primary">Delete forever</button></div>
          </form>
        )}
        {error && <div className="error" role="alert">{error}</div>}
      </section>
    </div>
  );
}
