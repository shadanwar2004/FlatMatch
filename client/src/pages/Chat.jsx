import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, API } from '../api';
import Photo from '../components/Photo';
import { ReportDialog, BlockDialog } from '../components/SafetyDialog';
import { shrinkImage } from '../shrink';

const mapSrc = (lat, lng) =>
  `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.004}%2C${lat - 0.003}%2C${lng + 0.004}%2C${lat + 0.003}&layer=mapnik&marker=${lat}%2C${lng}`;
const ago = (d) => {
  const s = Math.max(0, (Date.now() - new Date(d)) / 1000);
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`;
};
const time = (d) => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const SHARE = [[0, 'Send my current location'], [15, 'Share live location for 15 minutes'], [60, 'Share live location for 1 hour'], [480, 'Share live location for 8 hours']];

function Place({ m, onStop }) {
  const { lat, lng, kind, expiresAt, updatedAt } = m.location;
  const active = kind === 'live' && m.location.active && new Date(expiresAt) > new Date();
  const fresh = active && Date.now() - new Date(updatedAt) < 90000;
  let status = '📍 Shared location';
  if (kind === 'live') status = fresh ? `🔴 Live location until ${time(expiresAt)}`
    : active ? `Live location paused, last seen ${ago(updatedAt)}` : `Live location ended, last seen ${ago(updatedAt)}`;
  return (
    <div className={'msg loc' + (m.mine ? ' mine' : '')}>
      <b>{status}</b>
      <iframe title="Map" src={mapSrc(lat, lng)} loading="lazy" />
      <div className="locLinks">
        <a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noreferrer">Open in Maps</a>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noreferrer">Get directions</a>
        {m.mine && active && <button type="button" onClick={() => onStop(m)}>Stop sharing</button>}
      </div>
    </div>
  );
}

export default function Chat() {
  const { id } = useParams();
  const nav = useNavigate();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [typing, setTyping] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [, tick] = useState(0);
  const [person, setPerson] = useState(null);
  const [dialog, setDialog] = useState('');
  const [sending, setSending] = useState(false);
  const fileInput = useRef();
  const bottom = useRef();
  const socket = useRef();
  const live = useRef(null);

  const add = (list) => setMsgs((old) => {
    const map = new Map([...old, ...list].map((m) => [m._id, m])); // same id replaces, so live pins move
    return [...map.values()].sort((x, y) => (x._id < y._id ? -1 : 1));
  });

  function stopLive(notify) {
    const l = live.current;
    if (!l) return;
    navigator.geolocation.clearWatch(l.watchId);
    clearInterval(l.timer); clearTimeout(l.end);
    live.current = null; setSharing(false);
    if (notify) socket.current?.emit('location:stop', { messageId: l.id });
  }
  function startLive(m) {
    stopLive(false);
    let latest = null, sent = null;
    const watchId = navigator.geolocation.watchPosition((p) => { latest = p.coords; }, () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
    const timer = setInterval(() => { // send the newest position every 5 seconds, only if it moved
      if (latest && latest !== sent) {
        sent = latest;
        socket.current?.emit('location:update', { messageId: m._id, lat: latest.latitude, lng: latest.longitude });
      }
    }, 5000);
    const end = setTimeout(() => stopLive(true), Math.max(0, new Date(m.location.expiresAt) - Date.now()));
    live.current = { id: m._id, watchId, timer, end };
    setSharing(true);
  }
  function stop(m) {
    if (live.current?.id === m._id) stopLive(true);
    else socket.current?.emit('location:stop', { messageId: m._id });
  }

  function share(mins, label) {
    setMenu(false); setError('');
    if (!navigator.geolocation) return setError('This browser cannot share your location.');
    const ask = mins ? `Share your live location for ${label}? They will see exactly where you are. Keep this chat open while sharing.`
                     : 'Send your exact current location to this person?';
    if (!window.confirm(ask)) return;
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const m = await api(`/matches/${id}/location`, { method: 'POST', body: { lat: coords.latitude, lng: coords.longitude, liveMinutes: mins } });
        add([m]);
        if (mins) startLive(m);
      } catch (err) { setError(err.message); }
    }, (err) => setError(err.code === 1 ? 'Location is blocked. Allow it from the lock icon next to the address bar and try again.' : 'Could not get your location. Try again.'),
    { enableHighAccuracy: true, timeout: 15000 });
  }

  useEffect(() => {
    setMsgs([]);
    let timer;
    const load = () => api(`/matches/${id}/messages`).then(add).catch((e) => setError(e.message));
    load();
    api('/matches').then((l) => setPerson(l.find((m) => m._id === id)?.person || null)).catch(() => {});
    const s = io(API || undefined, { auth: { token: localStorage.getItem('token') } });
    socket.current = s;
    s.on('connect', load); // also catches up after the internet drops
    s.on('message', (m) => {
      if (m.matchId !== id) return;
      add([m]);
      if (!m.mine) setTyping(false);
    });
    s.on('typing', (matchId) => {
      if (matchId !== id) return;
      setTyping(true);
      clearTimeout(timer);
      timer = setTimeout(() => setTyping(false), 2000);
    });
    return () => { clearTimeout(timer); stopLive(false); s.disconnect(); };
  }, [id]);
  useEffect(() => { bottom.current?.scrollIntoView(); }, [msgs.length]);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 15000); return () => clearInterval(t); }, []);

  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      add([await api(`/matches/${id}/messages`, { method: 'POST', body: { text } })]);
      setText(''); setError('');
    } catch (err) { setError(err.message); }
  }
  async function sendPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(''); setSending(true);
    try {
      const image = await shrinkImage(file);
      add([await api(`/matches/${id}/images`, { method: 'POST', body: { image } })]);
    } catch (err) { setError(err.message); }
    setSending(false);
  }
  async function unmatch() {
    if (!confirm('Unmatch and delete this chat?')) return;
    try { await api(`/matches/${id}`, { method: 'DELETE' }); nav('/matches'); }
    catch (err) { setError(err.message); }
  }

  return (
    <div className="box chat">
      <div className="row between"><Link to="/matches">← Back</Link>
        <span className="row">
          {person && <button onClick={() => setDialog('report')}>Report</button>}
          {person && <button onClick={() => setDialog('block')}>Block</button>}
          <button onClick={unmatch}>Unmatch</button>
        </span>
      </div>
      {dialog === 'report' && <ReportDialog person={person} matchId={id} onClose={() => setDialog('')} onDone={() => nav('/matches')} />}
      {dialog === 'block' && <BlockDialog person={person} onClose={() => setDialog('')} onDone={() => nav('/matches')} />}
      <div className="messages">
        {!msgs.length && <p className="muted center">Say hi 👋 Ask about rent, move-in date, house rules. Use 📍 to share where the flat is, and 📷 to send photos of it.</p>}
        {msgs.map((m) => m.type === 'location'
          ? <Place key={m._id} m={m} onStop={stop} />
          : m.type === 'image'
          ? <div key={m._id} className={'msg img' + (m.mine ? ' mine' : '')}><Photo path={`/matches/${id}/images/${m.image}`} /></div>
          : <div key={m._id} className={'msg' + (m.mine ? ' mine' : '')}>{m.text}</div>)}
        <div ref={bottom} />
      </div>
      {typing && <p className="muted">typing...</p>}
      {sharing && <div className="hint">🔴 You are sharing your live location. Keep this chat open so it keeps updating.</div>}
      {error && <div className="error" role="alert">{error}</div>}
      {menu && (
        <div className="menu">
          {SHARE.map(([mins, label]) => <button key={mins} type="button" onClick={() => share(mins, label.replace('Share live location for ', ''))}>{label}</button>)}
        </div>
      )}
      <form className="row" onSubmit={send}>
        <button type="button" className="iconbtn" aria-label="Share location" aria-expanded={menu} onClick={() => setMenu(!menu)}>📍</button>
        <button type="button" className="iconbtn" aria-label="Send a photo" disabled={sending} onClick={() => fileInput.current.click()}>{sending ? '…' : '📷'}</button>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={sendPhoto} />
        <input value={text} onChange={(e) => { setText(e.target.value); socket.current?.emit('typing', id); }} placeholder="Type a message..." maxLength={2000} />
        <button className="primary">Send</button>
      </form>
    </div>
  );
}
