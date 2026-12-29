import React, { useCallback, useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from './api';
import VerifyEmail from './pages/VerifyEmail';
import Inbox from './pages/Inbox';
import Admin from './pages/Admin';
import Footer from './Footer';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Forgot from './pages/Forgot';
import Reset from './pages/Reset';
import Profile from './pages/Profile';
import ProfileView from './pages/ProfileView';
import ChangePassword from './pages/ChangePassword';
import Discover from './pages/Discover';
import Matches from './pages/Matches';
import Chat from './pages/Chat';
import Logo from './Logo';
import './index.css';

function VerifyBar({ email, onChecked, width }) {
  const [msg, setMsg] = useState('');
  async function resend() {
    try { setMsg((await api('/profile/resend-verification', { method: 'POST' })).message); } catch (e) { setMsg(e.message); }
  }
  return (
    <div className="verifybar" role="status" style={{ maxWidth: width }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>
      <p><b>Confirm your email to unlock Discover and chat.</b><br /><span>{msg || `We sent a link to ${email}. Check spam too.`}</span></p>
      <div className="row"><button onClick={resend}>Resend link</button><button className="primary" onClick={onChecked}>I've confirmed</button></div>
    </div>
  );
}

function VerifyGate({ me, onChecked }) {
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  async function resend() {
    setMsg(''); setErr('');
    try { setMsg((await api('/profile/resend-verification', { method: 'POST' })).message); } catch (e) { setErr(e.message); }
  }
  return (
    <div className="box center gate">
      <h2>Confirm your email to continue</h2>
      <p>We sent a link to <b>{me.email}</b>. Open it to unlock Discover, matches and chat. Check your spam folder too.</p>
      <div className="row"><button className="primary" onClick={onChecked}>I have confirmed it</button><button onClick={resend}>Send the link again</button></div>
      {msg && <div className="hint">{msg}</div>}
      {err && <div className="error" role="alert">{err}</div>}
      <p className="muted">Wrong email? <NavLink to="/profile">Open your profile</NavLink> to log out and sign up again.</p>
    </div>
  );
}

function Layout() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [me, setMe] = useState(null);
  const [unread, setUnread] = useState(0);
  const loggedIn = !!localStorage.getItem('token');
  const refresh = useCallback(() => {
    api('/profile/me').then(setMe).catch(() => {});
    api('/profile/inbox').then((d) => setUnread(d.unread)).catch(() => {});
  }, []);
  useEffect(() => { if (!loggedIn) return; refresh(); const t = setInterval(refresh, 60000); return () => clearInterval(t); }, [loggedIn, refresh]);
  if (!loggedIn) return <Navigate to="/login" replace />;
  const gated = me && me.emailVerified === false && !pathname.startsWith('/profile') && pathname !== '/inbox';
  return (
    <>
      <nav className="appnav">
        <Logo to="/discover" />
        <div className="tabs">
          <NavLink to="/discover">Discover</NavLink>
          <NavLink to="/matches">Matches</NavLink>
          <NavLink to="/inbox">Inbox{unread > 0 && <span className="badge" aria-label={`${unread} unread`}>{unread}</span>}</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </div>
        <button className="logout" onClick={() => { localStorage.removeItem('token'); nav('/'); }}>Log out</button>
      </nav>
      <main>
        {me && me.emailVerified === false && !gated && <VerifyBar email={me.email} onChecked={refresh} width={pathname === '/profile/edit' ? 760 : pathname === '/profile' ? 640 : pathname === '/inbox' ? 580 : 420} />}
        {gated ? <VerifyGate me={me} onChecked={refresh} /> : <Outlet context={{ refresh }} />}
      </main>
      <Footer />
    </>
  );
}

const guest = (page) => (localStorage.getItem('token') ? <Navigate to="/discover" replace /> : page);
function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Guest><Auth key="login" /></Guest>} />
      <Route path="/signup" element={<Guest><Auth key="signup" signup /></Guest>} />
      <Route path="/forgot-password" element={<Forgot />} />
      <Route path="/reset-password" element={<Reset />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/admin" element={<Admin />} />
      <Route element={<Layout />}>
        <Route path="/discover" element={<Discover />} />
        <Route path="/profile" element={<ProfileView />} />
        <Route path="/profile/edit" element={<Profile />} />
        <Route path="/profile/password" element={<ChangePassword />} />
        <Route path="/inbox" element={<InboxPage />} />
        <Route path="/matches" element={<Matches />} />
        <Route path="/matches/:id" element={<Chat />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
import { useOutletContext } from 'react-router-dom';
const InboxPage = () => { const { refresh } = useOutletContext(); return <Inbox onSeen={refresh} />; };
const Home = () => guest(<Landing />);
const Guest = ({ children }) => guest(children);

ReactDOM.createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
