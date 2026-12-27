import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Inbox({ onSeen }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/profile/inbox').then((d) => { setList(d.notices); return api('/profile/inbox/seen', { method: 'POST' }); }).then(() => onSeen?.()).catch((e) => setError(e.message));
  }, []);
  if (!list) return <p className="center muted">{error || 'Loading...'}</p>;
  return (
    <div className="list">
      <h2>Messages from FlatMatch</h2>
      {!list.length && <p className="muted">Nothing here yet. Messages from the FlatMatch team will show up here.</p>}
      {list.map((n) => (
        <article key={n._id} className={'box notice' + (n.unread ? ' new' : '')}>
          <div className="row between"><b>{n.subject || 'Message from FlatMatch'}</b><span className="muted small">{new Date(n.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
          <p>{n.text}</p>
        </article>
      ))}
    </div>
  );
}
