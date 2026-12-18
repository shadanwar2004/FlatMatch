import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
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

function Layout() {
  const nav = useNavigate();
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  return (
    <>
      <nav className="appnav">
        <Logo to="/discover" />
        <div className="tabs">
          <NavLink to="/discover">Discover</NavLink>
          <NavLink to="/matches">Matches</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </div>
        <button className="logout" onClick={() => { localStorage.removeItem('token'); nav('/'); }}>Log out</button>
      </nav>
      <main><Outlet /></main>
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
      <Route element={<Layout />}>
        <Route path="/discover" element={<Discover />} />
        <Route path="/profile" element={<ProfileView />} />
        <Route path="/profile/edit" element={<Profile />} />
        <Route path="/profile/password" element={<ChangePassword />} />
        <Route path="/matches" element={<Matches />} />
        <Route path="/matches/:id" element={<Chat />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
const Home = () => guest(<Landing />);
const Guest = ({ children }) => guest(children);

ReactDOM.createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
