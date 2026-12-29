import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ReportDialog, BlockDialog } from '../components/SafetyDialog';
import { options, labels, situationShort, flatTypeLabel, furnishingLabel } from '../options';

const filterKeys = ['food', 'smoking', 'drinking', 'sleep', 'cleanliness', 'pets'];

export default function Discover() {
  const [deck, setDeck] = useState(null);
  const [filters, setFilters] = useState({});
  const [draft, setDraft] = useState({});
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(0);
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');
  const [noLoc, setNoLoc] = useState(false);
  const [city, setCity] = useState('');
  // Step 1 is always your own city. Other cities only after you say yes.
  const [scope, setScope] = useState('local');
  const [declined, setDeclined] = useState(false);
  const [safety, setSafety] = useState('');
  const start = useRef(null);
  const busy = useRef(false);
  const nav = useNavigate();

  useEffect(() => {
    let stale = false;
    setDeck(null);
    (async () => {
      try {
        const me = await api('/profile/me');
        if (!me.profileComplete) return nav('/profile/edit');
        setNoLoc(me.lat == null); setCity(me.city);
        const qs = new URLSearchParams(Object.entries({ ...filters, scope }).filter(([, v]) => v));
        const data = await api('/discover?' + qs);
        if (!stale) setDeck(data);
      } catch (e) { if (!stale) setError(e.message); }
    })();
    return () => { stale = true; };
  }, [filters, scope, nav]);

  const top = deck?.[0];
  const swipe = useCallback(async (action) => {
    if (!top || busy.current || match) return;
    busy.current = true;
    setError('');
    try {
      const r = await api('/discover/swipe', { method: 'POST', body: { to: top._id, action } });
      if (r.matched) setMatch({ ...top, matchId: r.matchId });
      setDeck((d) => d?.filter((u) => u._id !== top._id));
    } catch (e) { setError(e.message); }
    setDrag(0);
    busy.current = false;
  }, [top, match]);

  useEffect(() => {
    const key = (e) => {
      if (['INPUT', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') swipe('like');
      if (e.key === 'ArrowLeft') swipe('pass');
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [swipe]);

  const set = (e) => setDraft({ ...draft, [e.target.name]: e.target.value });
  function end() {
    if (start.current === null) return;
    start.current = null;
    if (drag > 110) swipe('like');
    else if (drag < -110) swipe('pass');
    else setDrag(0);
  }
  const prefs = top && [top.flatType && top.flatType !== 'no-preference' && '🏢 ' + flatTypeLabel[top.flatType],
    top.furnishing && top.furnishing !== 'no-preference' && '🛋️ ' + furnishingLabel[top.furnishing]].filter(Boolean);
  const filtersOn = Object.values(filters).some(Boolean);

  return (
    <div className="discover">
      <button className="filterBtn" onClick={() => setOpen(!open)}>⚙️ Filters</button>
      {open && (
        <form className="box filters" onSubmit={(e) => { e.preventDefault(); setFilters(draft); setOpen(false); }}>
          <div className="grid">
            <label>Area<input name="area" value={draft.area || ''} onChange={set} /></label>
            <label>Max budget (₹)<input name="maxBudget" type="number" value={draft.maxBudget || ''} onChange={set} /></label>
            <label>Distance
              <select name="maxKm" value={draft.maxKm || ''} onChange={set}>
                <option value="">Anywhere</option>
                {[5, 10, 25, 50].map((k) => <option key={k} value={k}>Within {k} km</option>)}
              </select>
            </label>
            <label>Sort by
              <select name="sort" value={draft.sort || ''} onChange={set}>
                <option value="">Best match</option>
                <option value="nearest">Nearest first</option>
              </select>
            </label>
            {filterKeys.map((k) => (
              <label key={k}>{labels[k]}
                <select name={k} value={draft[k] || ''} onChange={set}>
                  <option value="">Any</option>
                  {options[k].map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
            ))}
          </div>
          <div className="row">
            <button type="button" onClick={() => { setDraft({}); setFilters({}); setOpen(false); }}>Clear</button>
            <button className="primary">Apply</button>
          </div>
        </form>
      )}
      {noLoc && <div className="hint">📍 Add your area on your <Link to="/profile/edit">profile</Link> to see how far people are.</div>}
      {scope === 'other' && (
        <div className="banner">
          <span>Showing the best matches from <b>other locations</b>, nearest cities first.</span>
          <button onClick={() => { setScope('local'); setDeclined(true); }}>Back to {city}</button>
        </div>
      )}
      {error && <div className="error">{error}</div>}
      {!deck && !error && <p className="muted">Finding flatmates...</p>}
      {deck && !top && scope === 'local' && !declined && (
        <div className="box center prompt">
          <h3>No suitable matches found in your preferred location.</h3>
          <p>Would you like to discover potential flatmates from other locations?</p>
          <button className="primary big" onClick={() => setScope('other')}>Yes, Discover More Matches</button>
          <button onClick={() => setDeclined(true)}>No, Stay in My Location</button>
          {filtersOn && (
            <>
              <p className="muted">Your filters are on, which can hide people in {city}.</p>
              <button onClick={() => { setDraft({}); setFilters({}); }}>Clear filters</button>
            </>
          )}
        </div>
      )}
      {deck && !top && scope === 'local' && declined && (
        <div className="box center">
          <h3>Staying in {city}</h3>
          <p className="muted">New people join all the time. Check back soon.</p>
          <button className="primary big" onClick={() => setScope('other')}>Discover other locations instead</button>
        </div>
      )}
      {deck && !top && scope === 'other' && (
        <div className="box center">
          <h3>No matches in other locations yet</h3>
          <p className="muted">Check back soon, or loosen your filters.</p>
        </div>
      )}
      {top && (
        <>
          <div className="card" key={top._id}
            style={{ transform: `translateX(${drag}px) rotate(${drag / 22}deg)` }}
            onPointerDown={(e) => { start.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => start.current !== null && setDrag(e.clientX - start.current)}
            onPointerUp={end} onPointerCancel={() => { start.current = null; setDrag(0); }}>
            {drag > 40 && <span className="stamp like">LIKE</span>}
            {drag < -40 && <span className="stamp pass">PASS</span>}
            <div className="photo" style={top.photo ? { backgroundImage: `url(${JSON.stringify(top.photo)})` } : {}}>
              {!top.photo && top.name[0]}
              {scope === 'other' && <span className="from">📍 {top.city}</span>}
              <span className="score">{top.score}% match</span>
              {top.isDemo && <span className="demo">Demo profile</span>}
            </div>
            <div className="info">
              <h2>{top.name}, {top.age}</h2>
              <p className="muted">{top.occupation}{top.occupation ? ' · ' : ''}📍 {[top.area, top.city].filter(Boolean).join(', ')}</p>
              <p className="situation">{situationShort[top.lookingFor]}{top.distanceKm != null && <> · {top.distanceKm < 1 ? 'Less than 1 km' : top.distanceKm + ' km'} away</>}</p>
              <p className="rent">₹{top.budgetMin.toLocaleString('en-IN')} to ₹{top.budgetMax.toLocaleString('en-IN')} / month</p>
              <p>{top.bio}</p>
              <div className="tags">
                {['food', 'smoking', 'drinking', 'sleep', 'cleanliness', 'guests', 'workMode', 'cooking', 'pets'].map((k) => (
                  <span key={k}>{labels[k]}: {top[k]}</span>
                ))}
              </div>
              {prefs.length > 0 && <p className="prefs">{prefs.join(' · ')}</p>}
              {top.common.length > 0 && <p className="common">✅ {top.common.join(' · ')}</p>}
            </div>
          </div>
          <div className="actions">
            <button className="no" onClick={() => swipe('pass')} aria-label="Pass">✕</button>
            <button className="yes" onClick={() => swipe('like')} aria-label="Like">♥</button>
          </div>
          <p className="center safety-links">
            <button className="linkbtn" onClick={() => setSafety('report')}>Report {top.name}</button>
            <button className="linkbtn" onClick={() => setSafety('block')}>Block {top.name}</button>
          </p>
          {safety === 'report' && <ReportDialog person={top} onClose={() => setSafety('')} onDone={() => { setSafety(''); setDeck((d) => d?.filter((u) => u._id !== top._id)); }} />}
          {safety === 'block' && <BlockDialog person={top} onClose={() => setSafety('')} onDone={() => { setSafety(''); setDeck((d) => d?.filter((u) => u._id !== top._id)); }} />}
        </>
      )}
      {match && (
        <div className="modal">
          <div className="box center">
            <h1>🎉 It's a match!</h1>
            <p>You and {match.name} both want to be flatmates.</p>
            <Link className="btn primary" to={'/matches/' + match.matchId}>Say hi</Link>
            <button onClick={() => setMatch(null)}>Keep swiping</button>
          </div>
        </div>
      )}
    </div>
  );
}
