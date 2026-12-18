import { useRef, useState } from 'react';
import { api } from '../api';

// Type to search places, or use the phone/laptop location. Calls onPick({ area, city, lat, lng }).
export default function PlacePicker({ onPick }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef();
  const seq = useRef(0);

  function change(e) {
    const q = e.target.value;
    setText(q); setMsg('');
    clearTimeout(timer.current);
    if (q.trim().length < 3) return setResults([]);
    timer.current = setTimeout(async () => {
      const id = ++seq.current;
      try {
        const r = await api('/places/search?q=' + encodeURIComponent(q.trim()));
        if (id !== seq.current) return;
        setResults(r);
        if (!r.length) setMsg('No places found. Check the spelling, or type your city and area below.');
      } catch (err) { if (id === seq.current) { setResults([]); setMsg(err.message); } }
    }, 450);
  }
  const pick = (p) => { setText(''); setResults([]); setMsg(''); onPick(p); };

  function here() {
    if (!navigator.geolocation) return setMsg('This browser cannot share your location. Search for your area instead.');
    setBusy(true); setMsg('');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const p = await api(`/places/reverse?lat=${coords.latitude}&lng=${coords.longitude}`);
        pick(p || { lat: coords.latitude, lng: coords.longitude });
        if (!p) setMsg('We found your position but not the area name. Enter your pincode and city below.');
      } catch {
        pick({ lat: coords.latitude, lng: coords.longitude });
        setMsg('We found your position but not the area name. Enter your pincode and city below.');
      }
      setBusy(false);
    }, (err) => {
      setBusy(false);
      setMsg(err.code === 1 ? 'Location is blocked. Enter your pincode below instead, or allow location from the lock icon next to the address bar.' : 'Could not get your location. Enter your pincode below, or search for your area.');
    }, { timeout: 15000, maximumAge: 60000 });
  }

  return (
    <div className="picker">
      <div className="row">
        <input value={text} onChange={change} placeholder="Search an area, e.g. Koramangala" aria-label="Search for an area" autoComplete="off" />
        <button type="button" onClick={here} disabled={busy}>{busy ? 'Locating...' : '📍 Use my location'}</button>
      </div>
      {results.length > 0 && (
        <ul className="results">
          {results.map((p) => <li key={p.label}><button type="button" onClick={() => pick(p)}>{p.label}</button></li>)}
        </ul>
      )}
      {msg && <div className="hint">{msg}</div>}
    </div>
  );
}
