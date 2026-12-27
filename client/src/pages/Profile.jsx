import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { options, labels, situations, flatTypes, furnishings } from '../options';
import { Req } from '../Req';
import PlacePicker from './PlacePicker';

export default function Profile() {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [pinNote, setPinNote] = useState('');
  const nav = useNavigate();
  useEffect(() => { api('/profile/me').then(setForm).catch((e) => setError(e.message)); }, []);
  if (!form) return <p className="center muted">{error || 'Loading...'}</p>;
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const input = (name, label, props = {}) => (
    <label><span>{label}{props.required && <Req />}</span><input name={name} value={form[name] ?? ''} onChange={set} {...props} /></label>
  );
  const hasFlat = form.lookingFor === 'have-flat';
  const located = typeof form.lat === 'number';
  const editing = form.profileComplete;

  function picked(p) {
    setForm((f) => ({ ...f, lat: p.lat, lng: p.lng, ...(p.pincode && { pincode: p.pincode }),
      ...((p.city || p.area) && { city: p.city || '', area: p.area || '' }) }));
    setPinNote('');
  }
  async function pinChange(e) {
    const v = e.target.value.replace(/\D/g, '').slice(0, 6);
    setForm((f) => ({ ...f, pincode: v }));
    setPinNote('');
    if (v.length !== 6) return;
    try {
      const p = await api('/places/pincode?pin=' + v);
      setForm((f) => (f.pincode !== v ? f : { ...f, city: p.city || f.city, area: p.area || f.area,
        ...(p.lat != null && { lat: p.lat, lng: p.lng }) }));
      setPinNote('📍 ' + p.label);
    } catch (err) { setPinNote(err.message); }
  }
  async function save(e) {
    e.preventDefault();
    setError('');
    try { await api('/profile/me', { method: 'PUT', body: form }); nav(editing ? '/profile' : '/discover'); }
    catch (err) { setError(err.message); }
  }
  const select = (name, label, list, star) => (
    <label key={name}><span>{label}{star && <Req />}</span>
      <select name={name} value={form[name] || 'no-preference'} onChange={set}>
        {list.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );

  return (
    <form className="box wide" onSubmit={save}>
      {editing && <Link to="/profile">← Back to profile</Link>}
      <h2>{editing ? 'Edit your profile' : 'Tell us how you live'}</h2>
      <h3>Your flat situation<Req /></h3>
      <div className="choices" role="radiogroup" aria-label="Your flat situation">
        {situations.map(([value, title, sub]) => (
          <label key={value} className={'choice' + (form.lookingFor === value ? ' on' : '')}>
            <input type="radio" name="lookingFor" value={value} checked={form.lookingFor === value} onChange={set} />
            <span><b>{title}</b><small>{sub}</small></span>
          </label>
        ))}
      </div>
      <p className="muted">You will see people who fit this: a flat owner sees people who need a flat, and the other way round.</p>
      <h3>Basics</h3>
      <div className="grid">
        {input('name', 'Name', { required: true })}
        {input('age', 'Age', { type: 'number', min: 18, max: 100, required: true })}
        {input('occupation', 'Occupation')}
        {input('photo', 'Photo URL', { placeholder: 'https://...' })}
        {input('phone', 'Mobile number', { type: 'tel', inputMode: 'numeric', placeholder: '10 digits, optional', pattern: '[+0-9 ]*', title: 'A 10-digit Indian mobile number' })}
      </div>
      <p className="muted small">Your mobile number is optional. Other users never see it, only the FlatMatch team can, to keep everyone safe.</p>
      <label>About you<textarea name="bio" value={form.bio} onChange={set} maxLength={500} rows={3} /></label>
      <h3>{hasFlat ? 'Where is your flat?' : 'Where do you want to live?'}<Req /></h3>
      <PlacePicker onPick={picked} />
      <p className={located ? 'ok' : 'muted'}>
        {located ? '📍 Location set. Others see your area and a rough distance, never an exact spot.'
                 : 'Pick a place, or just enter your pincode below. It can be a city you are moving to.'}
      </p>
      <div className="grid">
        <label><span>Pincode<Req /></span>
          <input name="pincode" value={form.pincode || ''} onChange={pinChange} inputMode="numeric" maxLength={6}
            pattern="[1-9][0-9]{5}" title="6-digit pincode" placeholder="560034" required />
        </label>
        {input('city', 'City', { required: true, placeholder: 'Bengaluru' })}
        {input('area', 'Area', { placeholder: 'Koramangala' })}
      </div>
      {pinNote && <div className="hint" role="status">{pinNote}</div>}
      <div className="grid">
        {input('budgetMin', hasFlat ? 'Rent per flatmate, from (₹/month)' : 'Your budget, from (₹/month)', { type: 'number', min: 0, required: true })}
        {input('budgetMax', hasFlat ? 'Rent per flatmate, up to (₹/month)' : 'Your budget, up to (₹/month)', { type: 'number', min: 0, required: true })}
      </div>
      <h3>Lifestyle</h3>
      <div className="grid">
        {Object.entries(options).map(([k, list]) => (
          <label key={k}><span>{labels[k]}<Req /></span>
            <select name={k} value={form[k]} onChange={set}>
              {list.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>
      <h3>Flat preferences <span className="tag">Optional</span></h3>
      <p className="muted">Just so people know what you have in mind. These never change your match score.</p>
      <div className="grid">
        {select('flatType', 'Flat type', flatTypes)}
        {select('furnishing', 'Furnishing', furnishings)}
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="primary big">{editing ? 'Save changes' : 'Save and find flatmates'}</button>
    </form>
  );
}
