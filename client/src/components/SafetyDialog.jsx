import { useState } from 'react';
import { api } from '../api';
import { reportCategories } from '../options';

export function ReportDialog({ person, matchId, onClose, onDone }) {
  const [category, setCategory] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try { await api('/safety/report', { method: 'POST', body: { userId: person._id, category, details, matchId } }); onDone(); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={`Report ${person.name}`}>
      <form className="box dialog" onSubmit={submit}>
        <h3>Report {person.name}</h3>
        <p className="muted">Tell us what happened. Our team reads every report. {person.name} will not be told who reported them, and you will not see each other again.</p>
        <div className="choices">
          {reportCategories.map(([id, label]) => (
            <label key={id} className={'choice' + (category === id ? ' on' : '')}>
              <input type="radio" name="category" checked={category === id} onChange={() => setCategory(id)} required /><span>{label}</span>
            </label>
          ))}
        </div>
        <label>More details{category === 'other' ? ' (required)' : ' (optional)'}
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3} required={category === 'other'} />
        </label>
        {matchId && <p className="muted small">The last few messages of this chat are shared with our team so they can see what happened.</p>}
        {error && <div className="error" role="alert">{error}</div>}
        <div className="row"><button type="button" onClick={onClose}>Cancel</button><button className="primary" disabled={!category || busy}>Send report</button></div>
      </form>
    </div>
  );
}

export function BlockDialog({ person, onClose, onDone }) {
  const [error, setError] = useState('');
  async function go() {
    try { await api('/safety/block', { method: 'POST', body: { userId: person._id } }); onDone(); }
    catch (err) { setError(err.message); }
  }
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={`Block ${person.name}`}>
      <div className="box dialog">
        <h3>Block {person.name}?</h3>
        <p>You will not see each other in Discover, and your chat will close. You can unblock them any time from your Profile.</p>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="row"><button onClick={onClose}>Cancel</button><button className="primary danger" onClick={go}>Block</button></div>
      </div>
    </div>
  );
}
