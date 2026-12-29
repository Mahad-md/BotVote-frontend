import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api, messageOf } from '../lib/api.ts';
import { useSession } from '../lib/session.tsx';

export function Layout() {
  const { user, demo, loading, setSession } = useSession();
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  async function logout() {
    try {
      setSession(await api.logout());
      setError('');
      navigate('/');
    } catch (e) {
      setError(messageOf(e));
    }
  }

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="top band">
        <Link to="/" className="logo">
          <img src="/botvote-logo.svg" alt="BotVote home" width="148" height="42" />
        </Link>
        <nav aria-label="Main">
          <NavLink to="/how-it-works" className="link how">
            How it works
          </NavLink>
          {!loading &&
            (user ? (
              <>
                <span className="who">{user.username}</span>
                <button className="link" onClick={logout}>
                  Log out
                </button>
              </>
            ) : (
              <NavLink to="/login" className="link">
                Log in
              </NavLink>
            ))}
          <NavLink to="/create" className="button small">
            Create a poll
          </NavLink>
        </nav>
      </header>
      {error && (
        <p className="error band" role="alert">
          {error}
        </p>
      )}
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="foot band">
        <img src="/botvote-logo-dark.svg" alt="BotVote" width="148" height="42" />
        <Link to="/how-it-works">How it works</Link>
        <p>
          One vote per device on each poll. No account needed to vote.
          {demo && ' Test mode: the bot votes, their reasons and any starting counts are made up.'}
        </p>
      </footer>
    </>
  );
}
