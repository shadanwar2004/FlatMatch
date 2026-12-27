import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';
import Photo from '../components/Photo';
import { options, labels, situationShort, reportCategories } from '../options';

const when = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const catLabel = Object.fromEntries(reportCategories);
const SEVERE = ['sexual_harassment', 'nude_images'];

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className={'box dialog' + (wide ? ' wide' : '')}>
        <div className="row between"><h3>{title}</h3><button onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

// Asks "are you sure?" and says what will happen. Delete also needs the word DELETE typed.
function Confirm({ title, children, action, danger, typed, reasonField, onClose, onDone }) {
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setError('');
    try { await action(reason); onDone(); } catch (e) { setError(e.message); setBusy(false); }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <div className="warn">{children}</div>
      {reasonField && <label>Reason (optional, for your own records)<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} /></label>}
      {typed && <label><span>Type <b>{typed}</b> to confirm</span><input value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" /></label>}
      {error && <div className="error" role="alert">{error}</div>}
      <div className="row"><button onClick={onClose}>Cancel</button>
        <button className={'primary' + (danger ? ' danger' : '')} disabled={busy || (typed && text !== typed)} onClick={go}>{title}</button></div>
    </Modal>
  );
}

function MessageModal({ to, about, onClose, onDone }) {
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const all = to === 'all';
  async function send(e) {
    e.preventDefault(); setError('');
    try { await adminApi('/notices', { method: 'POST', body: { to: all ? 'all' : to._id, subject, text, about } }); onDone(all ? 'Sent to everyone' : `Sent to ${to.name}`); }
    catch (err) { setError(err.message); }
  }
  return (
    <Modal title={all ? 'Message all users' : `Message ${to.name}`} onClose={onClose}>
      <form onSubmit={send}>
        <p className="muted">{all ? 'Everyone with an account will see this in their Inbox, as a message from FlatMatch Admin.' : 'They will see this in their Inbox, as a message from FlatMatch Admin.'}</p>
        <label>Subject<input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={100} placeholder="Optional" /></label>
        <label>Message<textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} maxLength={2000} required /></label>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="row"><button type="button" onClick={onClose}>Cancel</button><button className="primary">Send</button></div>
      </form>
    </Modal>
  );
}

const EDIT_TEXT = [['name', 'Name'], ['age', 'Age', 'number'], ['phone', 'Mobile number', 'tel'], ['occupation', 'Occupation'], ['city', 'City'], ['area', 'Area'], ['pincode', 'Pincode'], ['photo', 'Photo URL'], ['budgetMin', 'Budget min', 'number'], ['budgetMax', 'Budget max', 'number']];
const EDIT_SELECT = [['gender', 'Gender', ['male', 'female', 'other']], ['lookingFor', 'Housing situation', ['need-flat', 'have-flat', 'find-together']],
  ...['food', 'smoking', 'drinking', 'sleep', 'cleanliness', 'guests', 'workMode', 'cooking', 'pets'].map((k) => [k, labels[k].replace(/^\S+\s/, ''), options[k]])];

function EditModal({ id, onClose, onDone }) {
  const [u, setU] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { adminApi('/users/' + id).then(setU).catch((e) => setError(e.message)); }, [id]);
  const set = (k, v) => setU((x) => ({ ...x, [k]: v }));
  async function save(e) {
    e.preventDefault(); setError('');
    try { await adminApi('/users/' + id, { method: 'PUT', body: u }); onDone('Profile saved'); } catch (err) { setError(err.message); }
  }
  return (
    <Modal title={u ? `Edit ${u.name}` : 'Edit profile'} onClose={onClose} wide>
      {!u ? <p className="muted">{error || 'Loading...'}</p> : (
        <form onSubmit={save}>
          <p className="muted">Email: <b>{u.email}</b> · Joined {when(u.createdAt)}</p>
          <div className="grid">
            {EDIT_TEXT.map(([k, l, t]) => <label key={k}>{l}<input type={t || 'text'} value={u[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></label>)}
            {EDIT_SELECT.map(([k, l, vals]) => <label key={k}>{l}<select value={u[k] ?? ''} onChange={(e) => set(k, e.target.value)}>{vals.map((v) => <option key={v}>{v}</option>)}</select></label>)}
          </div>
          <label>Bio<textarea rows={3} maxLength={500} value={u.bio ?? ''} onChange={(e) => set('bio', e.target.value)} /></label>
          <label className="check"><input type="checkbox" checked={!!u.emailVerified} onChange={(e) => set('emailVerified', e.target.checked)} /> Email confirmed</label>
          <label className="check"><input type="checkbox" checked={!!u.hidden} onChange={(e) => set('hidden', e.target.checked)} /> Profile hidden from Discover</label>
          {error && <div className="error" role="alert">{error}</div>}
          <div className="row"><button type="button" onClick={onClose}>Cancel</button><button className="primary">Save changes</button></div>
        </form>
      )}
    </Modal>
  );
}

// the shared dialogs for block / delete / message / edit, used by both tabs
function useActions(reload, flash) {
  const [dlg, setDlg] = useState(null);
  const done = (msg) => { setDlg(null); flash(msg); reload(); };
  const view = !dlg ? null : dlg.kind === 'edit' ? <EditModal id={dlg.u._id} onClose={() => setDlg(null)} onDone={done} />
    : dlg.kind === 'message' ? <MessageModal to={dlg.u} about={dlg.about} onClose={() => setDlg(null)} onDone={done} />
    : dlg.kind === 'block' ? (
      <Confirm title={dlg.u.blocked ? 'Unblock user' : 'Block user'} danger={!dlg.u.blocked} reasonField={!dlg.u.blocked} onClose={() => setDlg(null)}
        action={(reason) => adminApi(`/users/${dlg.u._id}/block`, { method: 'POST', body: { blocked: !dlg.u.blocked, reason } })}
        onDone={() => done(dlg.u.blocked ? 'User unblocked' : 'User blocked')}>
        {dlg.u.blocked
          ? <p>{dlg.u.name} will be able to log in and use FlatMatch again.</p>
          : <><p><b>Warning:</b> {dlg.u.name} ({dlg.u.email}) will be logged out right now and can no longer log in. They disappear from Discover and from everyone's matches.</p><p>Their data is kept, and you can unblock them later.</p></>}
      </Confirm>)
    : dlg.kind === 'delete' ? (
      <Confirm title="Delete user" danger typed="DELETE" onClose={() => setDlg(null)} action={() => adminApi('/users/' + dlg.u._id, { method: 'DELETE' })} onDone={() => done('User deleted')}>
        <p><b>Warning, this cannot be undone.</b> This permanently deletes {dlg.u.name} ({dlg.u.email}) with their profile, matches, chats, photos and reports.</p>
        <p>If you only want to stop them using the app, block them instead.</p>
      </Confirm>) : null;
  return [setDlg, view];
}

function Pill({ children, tone }) { return <span className={'pill ' + (tone || '')}>{children}</span>; }

function UsersTab({ flash, stats }) {
  const [f, setF] = useState({ search: '', city: '', status: '', gender: '', page: 1 });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    adminApi('/users?' + qs).then(setData).catch((e) => setError(e.message));
  }, [f]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const [act, dialogs] = useActions(() => { load(); stats(); }, flash);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v, page: k === 'page' ? v : 1 }));
  return (
    <section>
      <div className="adm-filters">
        <input placeholder="Search name, email or mobile" value={f.search} onChange={(e) => set('search', e.target.value)} aria-label="Search users" />
        <select value={f.city} onChange={(e) => set('city', e.target.value)} aria-label="City">
          <option value="">All locations</option>
          {data?.cities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}
        </select>
        <select value={f.status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
          <option value="">Any status</option><option value="active">Active</option><option value="blocked">Blocked</option><option value="unverified">Email not confirmed</option>
        </select>
        <select value={f.gender} onChange={(e) => set('gender', e.target.value)} aria-label="Gender">
          <option value="">Any gender</option><option>male</option><option>female</option><option>other</option>
        </select>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {!data ? <p className="muted">Loading...</p> : (
        <>
          <p className="muted">{data.total} {data.total === 1 ? 'user' : 'users'}{f.city && <> in {f.city}</>}</p>
          <div className="adm-table" role="table">
            <div className="adm-head" role="row"><span>Name</span><span>Email</span><span>Location</span><span>Gender</span><span>Mobile</span><span>Status</span><span>Actions</span></div>
            {data.users.map((u) => (
              <div className="adm-row" role="row" key={u._id}>
                <span data-l="Name"><b>{u.name}</b>{u.age ? `, ${u.age}` : ''}{u.isDemo && <Pill>demo</Pill>}</span>
                <span data-l="Email" className="brk">{u.email}</span>
                <span data-l="Location">{[u.area, u.city].filter(Boolean).join(', ') || '—'}{u.pincode ? ` ${u.pincode}` : ''}</span>
                <span data-l="Gender">{u.gender}</span>
                <span data-l="Mobile">{u.phone || '—'}</span>
                <span data-l="Status">
                  {u.blocked ? <Pill tone="red">Blocked</Pill> : <Pill tone="green">Active</Pill>}
                  {!u.emailVerified && <Pill tone="amber">Email not confirmed</Pill>}
                  {u.reports > 0 && <Pill tone={u.severe || u.reports >= 5 ? 'red' : 'amber'}>{u.reports} {u.reports === 1 ? 'report' : 'reports'}</Pill>}
                </span>
                <span className="acts">
                  <button onClick={() => act({ kind: 'edit', u })}>Edit</button>
                  <button onClick={() => act({ kind: 'message', u })}>Message</button>
                  <button onClick={() => act({ kind: 'block', u })}>{u.blocked ? 'Unblock' : 'Block'}</button>
                  <button className="danger-text" onClick={() => act({ kind: 'delete', u })}>Delete</button>
                </span>
              </div>
            ))}
            {!data.users.length && <p className="muted pad">No users match these filters.</p>}
          </div>
          {data.pages > 1 && (
            <div className="row center pager">
              <button disabled={data.page <= 1} onClick={() => set('page', data.page - 1)}>Previous</button>
              <span>Page {data.page} of {data.pages}</span>
              <button disabled={data.page >= data.pages} onClick={() => set('page', data.page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {dialogs}
    </section>
  );
}

function Evidence({ items }) {
  if (!items?.length) return <p className="muted small">No chat was attached to this report.</p>;
  return (
    <div className="evidence">
      {items.map((m, i) => (
        <div key={i} className={'ev ' + m.from}>
          <small>{m.from === 'reporter' ? 'Reporter' : 'Reported person'} · {when(m.at)}</small>
          {m.type === 'image' ? (m.image ? <Photo path={`/admin/images/${m.image}`} tokenKey="adminToken" /> : <i>Photo no longer available</i>)
            : m.type === 'location' ? <i>Shared a location</i> : <p>{m.text}</p>}
        </div>
      ))}
    </div>
  );
}

function ReportsTab({ flash, stats }) {
  const [section, setSection] = useState('serious');
  const [category, setCategory] = useState('');
  const [resolved, setResolved] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [openEv, setOpenEv] = useState({});
  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries({ section: section === 'all' ? '' : section, category, resolved: resolved ? 'true' : '' }).filter(([, v]) => v));
    adminApi('/reports?' + qs).then(setData).catch((e) => setError(e.message));
  }, [section, category, resolved]);
  useEffect(() => { setData(null); load(); }, [load]);
  const [act, dialogs] = useActions(() => { load(); stats(); }, flash);
  async function resolve(path) {
    try { await adminApi(path, { method: 'POST' }); flash('Marked as resolved'); load(); stats(); } catch (e) { setError(e.message); }
  }
  const tabs = [['serious', 'Serious reports'], ['frequent', `Reported ${data?.threshold ?? 5}+ times`], ['all', 'All reports']];
  return (
    <section>
      <div className="adm-sub" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={section === k} className={section === k ? 'on' : ''} onClick={() => setSection(k)}>{l}</button>)}
      </div>
      <p className="muted">
        {section === 'serious' && 'Sexual harassment or nude images. One report is enough to show someone here.'}
        {section === 'frequent' && `People that ${data?.threshold ?? 5} or more different users have reported.`}
        {section === 'all' && 'Every report, newest and most serious people first.'}
      </p>
      <div className="adm-filters">
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Reason">
          <option value="">All reasons</option>{reportCategories.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
        </select>
        <label className="check"><input type="checkbox" checked={resolved} onChange={(e) => setResolved(e.target.checked)} /> Include resolved</label>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {!data ? <p className="muted">Loading...</p> : !data.groups.length ? <p className="box center muted">No reports here. 🎉</p> : data.groups.map((g) => (
        <article className={'box rep' + (g.severe ? ' severe' : '')} key={g.user._id}>
          <div className="row between wrap">
            <div>
              <h3>{g.user.name} {g.user.blocked && <Pill tone="red">Blocked</Pill>} {g.severe && <Pill tone="red">Serious</Pill>}</h3>
              <p className="muted brk">{g.user.email}{g.user.phone ? ` · ${g.user.phone}` : ''}{g.user.city ? ` · ${g.user.city}` : ''}</p>
              <p><b>{g.total}</b> {g.total === 1 ? 'person has' : 'different people have'} reported them</p>
            </div>
            <div className="acts">
              <button onClick={() => act({ kind: 'message', u: g.user, about: 'report' })}>Message them</button>
              <button onClick={() => act({ kind: 'block', u: g.user })}>{g.user.blocked ? 'Unblock' : 'Block'}</button>
              <button className="danger-text" onClick={() => act({ kind: 'delete', u: g.user })}>Delete</button>
              <button onClick={() => resolve(`/reports/user/${g.user._id}/resolve`)}>Mark all resolved</button>
            </div>
          </div>
          {g.reports.map((r) => (
            <div className={'rline' + (r.status === 'resolved' ? ' done' : '')} key={r._id}>
              <div className="row between wrap">
                <span><Pill tone={SEVERE.includes(r.category) ? 'red' : 'amber'}>{r.categoryLabel || catLabel[r.category]}</Pill> <small className="muted">{when(r.createdAt)}{r.status === 'resolved' && ' · resolved'}</small></span>
                <span className="acts">
                  {r.reporter && <button onClick={() => act({ kind: 'message', u: r.reporter, about: 'report' })}>Message reporter</button>}
                  <button onClick={() => setOpenEv((o) => ({ ...o, [r._id]: !o[r._id] }))}>{openEv[r._id] ? 'Hide chat' : 'Show chat'}</button>
                  {r.status === 'open' && <button onClick={() => resolve(`/reports/${r._id}/resolve`)}>Resolve</button>}
                </span>
              </div>
              <p>{r.details || <span className="muted">No details written.</span>}</p>
              <p className="muted small">Reported by {r.reporter ? `${r.reporter.name} (${r.reporter.email})` : 'a deleted user'}</p>
              {openEv[r._id] && <Evidence items={r.evidence} />}
            </div>
          ))}
        </article>
      ))}
      {dialogs}
    </section>
  );
}

function MessagesTab({ flash }) {
  const [list, setList] = useState([]);
  const [compose, setCompose] = useState(false);
  const load = () => adminApi('/notices').then(setList).catch(() => {});
  useEffect(() => { load(); }, []);
  return (
    <section>
      <div className="row between wrap"><p className="muted">Messages you sent. Users read them in their Inbox.</p><button className="primary" onClick={() => setCompose(true)}>Message all users</button></div>
      {!list.length && <p className="box center muted">You haven't sent any messages yet.</p>}
      {list.map((n) => (
        <article className="box" key={n._id}>
          <div className="row between wrap"><b>{n.subject || '(no subject)'}</b><small className="muted">{when(n.createdAt)}</small></div>
          <p className="muted small">To: {n.to ? `${n.to.name}${n.to.email ? ` (${n.to.email})` : ''}` : 'Everyone'}</p>
          <p>{n.text}</p>
        </article>
      ))}
      {compose && <MessageModal to="all" onClose={() => setCompose(false)} onDone={(m) => { setCompose(false); flash(m); load(); }} />}
    </section>
  );
}

function Login({ onIn }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault(); setError('');
    try { const r = await adminApi('/login', { method: 'POST', body: form }); localStorage.setItem('adminToken', r.token); localStorage.setItem('adminEmail', r.email); onIn(); }
    catch (err) { setError(err.message); }
  }
  return (
    <div className="adm-login">
      <form className="box dialog" onSubmit={submit}>
        <h1>FlatMatch admin</h1>
        <p className="muted">For the FlatMatch team only.</p>
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="username" required /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" required /></label>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="primary big">Log in</button>
      </form>
    </div>
  );
}

export default function Admin() {
  const [token, setToken] = useState(localStorage.getItem('adminToken'));
  const [tab, setTab] = useState('users');
  const [s, setS] = useState(null);
  const [note, setNote] = useState('');
  const stats = useCallback(() => { adminApi('/stats').then(setS).catch(() => {}); }, []);
  useEffect(() => { if (token) stats(); }, [token, stats]);
  const flash = (m) => { setNote(m); setTimeout(() => setNote(''), 3500); };
  if (!token) return <Login onIn={() => setToken(localStorage.getItem('adminToken'))} />;
  const cards = s && [['Users', s.users], ['Blocked', s.blocked], ['Email not confirmed', s.unverified], ['Open reports', s.openReports], ['Serious', s.serious, s.serious > 0], [`Reported ${5}+ times`, s.frequent, s.frequent > 0]];
  return (
    <div className="adm">
      <header className="adm-top">
        <h1>FlatMatch admin</h1>
        <span className="muted brk">{localStorage.getItem('adminEmail')}</span>
        <button onClick={() => { localStorage.removeItem('adminToken'); setToken(null); }}>Log out</button>
      </header>
      {s && <div className="adm-stats">{cards.map(([l, v, hot]) => <div key={l} className={'stat' + (hot ? ' hot' : '')}><b>{v}</b><span>{l}</span></div>)}</div>}
      <div className="adm-tabs" role="tablist">
        {[['users', 'Users'], ['reports', 'Reports'], ['messages', 'Messages']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {note && <div className="toast" role="status">{note}</div>}
      {tab === 'users' && <UsersTab flash={flash} stats={stats} />}
      {tab === 'reports' && <ReportsTab flash={flash} stats={stats} />}
      {tab === 'messages' && <MessagesTab flash={flash} />}
    </div>
  );
}
