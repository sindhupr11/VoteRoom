import React from 'react';
import { BrowserRouter, Link, Outlet, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import HostRoom from './pages/HostRoom';
import VoterRoom from './pages/VoterRoom';
import Present from './pages/Present';
import { NotFound } from './components/common';
import './App.css';

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="3" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M9 16.5l5 5 9.5-11" fill="none" stroke="var(--stamp)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Layout() {
  return (
    <div className="shell">
      <header className="site-header">
        <Link to="/" className="wordmark">
          <Mark />
          VoteRoom
        </Link>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <footer className="site-footer">Votes are anonymous. VoteRoom never asks who you are.</footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/:code/present" element={<Present />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/:code/host" element={<HostRoom />} />
          <Route path="/:code" element={<VoterRoom />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
