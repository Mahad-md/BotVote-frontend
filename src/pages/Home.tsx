import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, type Category, type Poll } from '../../shared/types.ts';
import { Ballot } from '../components/Ballot.tsx';
import { api, messageOf } from '../lib/api.ts';
import { useTitle } from '../lib/useTitle.ts';

export function Home() {
  useTitle();
  const [polls, setPolls] = useState<Poll[] | null>(null);
  const [featuredId, setFeaturedId] = useState('');
  const heading = useRef<HTMLAnchorElement>(null);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setError('');
    api.polls().then(
      (list) => {
        setPolls(list);
        setFeaturedId((list.find((p) => !p.voted) ?? list[0])?.id ?? '');
      },
      (e) => setError(messageOf(e)),
    );
  }, []);
  useEffect(load, [load]);

  const update = useCallback(
    (fresh: Poll) => setPolls((list) => list?.map((p) => (p.id === fresh.id ? fresh : p)) ?? null),
    [],
  );

  if (error)
    return (
      <section className="band page">
        <h1>Polls did not load</h1>
        <p>{error}</p>
        <button className="button" onClick={load}>
          Try again
        </button>
      </section>
    );
  if (!polls)
    return (
      <p className="band page" role="status">
        Loading polls
      </p>
    );

  const featured = polls.find((p) => p.id === featuredId);
  const next = polls.find((p) => !p.voted && p.id !== featuredId);
  const words = search.trim().toLowerCase();
  const shown = polls.filter(
    (p) =>
      p.id !== featuredId &&
      (category === 'All' || p.category === category) &&
      (!words || [p.question, ...p.options.map((o) => o.label)].join(' ').toLowerCase().includes(words)),
  );

  return (
    <>
      {featured && (
        <section className="featured">
          <h1 className="band">
            <Link ref={heading} to={`/poll/${featured.id}`}>
              {featured.question}
            </Link>
          </h1>
          <Ballot
            key={featured.id}
            poll={featured}
            onChange={update}
            actions={
              <>
                <Link className="button plain" to={`/poll/${featured.id}`}>
                  See the bots’ reasons
                </Link>
                {next && (
                  <button
                    type="button"
                    className="button"
                    onClick={() => {
                      setFeaturedId(next.id);
                      window.scrollTo(0, 0);
                      heading.current?.focus({ preventScroll: true });
                    }}
                  >
                    Next question
                  </button>
                )}
              </>
            }
          />
        </section>
      )}

      <section className="band list">
        <h2>More polls</h2>
        <div className="filters">
          <div className="tabs" role="group" aria-label="Category">
            {(['All', ...CATEGORIES] as const).map((c) => (
              <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>
          <input
            id="search"
            type="search"
            aria-label="Search polls"
            placeholder="Search polls"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {shown.length ? (
          <ul className="polls">
            {shown.map((poll) => (
              <li key={poll.id}>
                <Link to={`/poll/${poll.id}`}>
                  <h3>{poll.question}</h3>
                  <span className="minis">
                    {poll.options.map((o, i) => (
                      <span key={o.id} className={`mini c${i}`}>
                        {o.label}
                      </span>
                    ))}
                  </span>
                  <span className="meta">
                    <span>{poll.category}</span>
                    <strong>{poll.voted ? 'Voted. See results' : 'Vote to see results'}</strong>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <p>No other polls match. You could be the one to ask.</p>
            <Link className="button" to="/create">
              Create a poll
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
