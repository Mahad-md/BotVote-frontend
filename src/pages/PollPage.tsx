import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BOT_NAMES, type Poll } from '../../shared/types.ts';
import { Ballot } from '../components/Ballot.tsx';
import { BotIcon } from '../components/Voters.tsx';
import { api, messageOf } from '../lib/api.ts';
import { useTitle } from '../lib/useTitle.ts';

export function PollPage() {
  const { id = '' } = useParams();
  return <PollView key={id} id={id} />;
}

function PollView({ id }: { id: string }) {
  const [poll, setPoll] = useState<Poll | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [nextId, setNextId] = useState('');
  const voted = Boolean(poll?.voted);
  useTitle(poll?.question);

  // Only a shortcut, so if this fails the button is simply left out.
  useEffect(() => {
    if (!voted) return;
    let live = true;
    api.polls().then(
      (list) => live && setNextId(list.find((p) => !p.voted && p.id !== id)?.id ?? ''),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [voted, id]);

  useEffect(() => {
    let live = true;
    api.poll(id).then(
      (p) => live && setPoll(p),
      (e) => live && setError(messageOf(e)),
    );
    return () => {
      live = false;
    };
  }, [id]);

  if (error)
    return (
      <section className="band page">
        <h1>Poll not available</h1>
        <p>{error}</p>
        <Link className="button" to="/">
          See all polls
        </Link>
      </section>
    );
  if (!poll)
    return (
      <p className="band page" role="status">
        Loading poll
      </p>
    );

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied('Link copied');
    } catch {
      setCopied('Copy the link from the address bar');
    }
  }

  const label = (optionId: string) => poll.options.find((o) => o.id === optionId)?.label;

  return (
    <>
      <section className="featured">
        <h1 className="band">{poll.question}</h1>
        {poll.context && <p className="context band">{poll.context}</p>}
        <Ballot
          poll={poll}
          onChange={setPoll}
          actions={
            nextId && (
              <Link className="button" to={`/poll/${nextId}`}>
                Next question
              </Link>
            )
          }
        />
      </section>

      {poll.results && poll.results.bots.length > 0 && (
        <section className="band reasons">
          <h2>Why the bots picked it</h2>
          <ul>
            {poll.results.bots.map((vote) => {
              const index = poll.options.findIndex((o) => o.id === vote.optionId);
              return (
                <li key={vote.bot}>
                  <h3>
                    <BotIcon bot={vote.bot} />
                    {BOT_NAMES[vote.bot]}
                  </h3>
                  <span className={`mini c${index}`}>{label(vote.optionId)}</span>
                  <p>{vote.reason}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="band about">
        <p>
          Asked by {poll.author} on{' '}
          {new Date(poll.createdAt).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })} in{' '}
          {poll.category}
        </p>
        <button className="button plain" onClick={share}>
          Copy link
        </button>
        <span role="status">{copied}</span>
        <Link to="/">See all polls</Link>
      </section>
    </>
  );
}
