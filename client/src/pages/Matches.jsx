import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Matches() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/matches').then(setList).catch((e) => setError(e.message)); }, []);
  if (!list) return <p className="center muted">{error || 'Loading...'}</p>;
  return (
    <div className="list">
      <h2>Your matches</h2>
      {!list.length && <p className="muted">No matches yet. Keep swiping!</p>}
      {list.map((m) => (
        <Link key={m._id} to={m._id} className="match">
          <div className="avatar" style={m.person.photo ? { backgroundImage: `url(${JSON.stringify(m.person.photo)})` } : {}}>
            {!m.person.photo && m.person.name[0]}
          </div>
          <div>
            <b>{m.person.name}, {m.person.age}</b>
            <div className="muted">{[m.person.occupation, m.person.area, m.person.city].filter(Boolean).join(' · ')}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
