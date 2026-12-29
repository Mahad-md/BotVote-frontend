import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BOTS, BOT_NAMES, type BotId, type Poll } from '../../shared/types.ts';
import { api, messageOf, RequestError } from '../lib/api.ts';
import { BotChip } from './Voters.tsx';

const names = new Intl.ListFormat('en', { type: 'conjunction' });
const number = new Intl.NumberFormat('en');
const botNames = (bots: BotId[]) => names.format(bots.map((b) => BOT_NAMES[b]));

/** Whole percentages that add up to 100. */
export function percentages(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return counts.map(() => 0);
  const exact = counts.map((c) => (c / total) * 100);
  const result = exact.map(Math.floor);
  let left = 100 - result.reduce((a, b) => a + b, 0);
  const byRemainder = exact.map((v, i) => [v - result[i]!, i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of byRemainder) if (left-- > 0) result[i]! += 1;
  return result;
}

function outcome(poll: Poll): string {
  const { voted, results, botsVoted, botsPending } = poll;
  if (!voted || !results) return '';
  if (voted.via === 'device')
    return 'This device has already voted on this poll. A private window or another browser does not give you a second vote.';
  if (!botsVoted.length)
    return botsPending.length
      ? 'Your vote is in. The bots are still deciding.'
      : 'Your vote is in. The bots could not vote on this poll.';
  const same = results.bots.filter((b) => b.optionId === voted.optionId).map((b) => b.bot);
  if (!same.length)
    return botsPending.length
      ? 'Your vote is in. No bot agrees with you so far.'
      : 'Your vote is in. No bot agrees with you.';
  return `Your vote is in. ${botNames(same)} ${same.length === 1 ? 'agrees' : 'agree'} with you.`;
}

interface BallotProps {
  poll: Poll;
  onChange: (poll: Poll) => void;
  /** Shown beside the outcome once this visitor has voted. */
  actions?: ReactNode;
}

/** One line under the question: who has voted, and after voting, the totals. */
function Summary({ poll }: { poll: Poll }) {
  const { botsVoted, botsPending, voted } = poll;
  if (!voted)
    return botsVoted.length ? (
      <div className="summary">
        <span>Already voted:</span>
        {botsVoted.map((bot) => (
          <BotChip key={bot} bot={bot} />
        ))}
      </div>
    ) : (
      <p className="summary">
        {botsPending.length ? 'The bots are reading this poll now.' : 'The bots could not vote on this poll.'}
      </p>
    );
  const mine = poll.options.find((o) => o.id === voted.optionId);
  return (
    <p className="summary">
      <span>
        {number.format(poll.humanVotes)} human {poll.humanVotes === 1 ? 'vote' : 'votes'}
      </span>
      <span>
        {botsVoted.length} of {BOTS.length} bots voted
      </span>
      {mine && <span>You voted for {mine.label}</span>}
    </p>
  );
}

export function Ballot({ poll, onChange, actions }: BallotProps) {
  const group = useId();
  const [choice, setChoice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const { results, voted, options } = poll;
  const waiting = poll.botsPending.length > 0;

  const hasVoted = useRef(false);
  hasVoted.current = Boolean(voted);

  // Showing a poll with bots pending makes them vote. Meanwhile, show each vote as it arrives.
  useEffect(() => {
    if (!waiting) return;
    let live = true;
    const update = (fresh: Poll) => {
      // An answer from before this visitor voted would hide the results again.
      if (live && (fresh.voted || !hasVoted.current)) onChange(fresh);
    };
    api.askBots(poll.id).then(update, () => {});
    const timer = setInterval(() => {
      api.poll(poll.id).then(update, () => {});
    }, 2500);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [waiting, poll.id, onChange]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!choice || sending) return;
    setSending(true);
    setError('');
    try {
      onChange(await api.vote(poll.id, choice));
    } catch (e) {
      // Already voted elsewhere: load the poll again, which now shows the results.
      if (e instanceof RequestError && e.status === 409) {
        await api.poll(poll.id).then(onChange, () => setError(messageOf(e)));
      } else setError(messageOf(e));
    } finally {
      setSending(false);
    }
  }

  const shares = results ? percentages(options.map((o) => results.human[o.id] ?? 0)) : [];
  const picked = options.find((o) => o.id === choice);

  return (
    <form className="ballot" onSubmit={submit}>
      <Summary poll={poll} />
      <fieldset className="panels" disabled={sending}>
        <legend className="sr-only">{poll.question}</legend>
        {options.map((option, i) => {
          const mine = voted?.optionId === option.id;
          const body = (
            <>
              <span className="panel-head">
                <span className="panel-label">{option.label}</span>
                {option.description && <span className="panel-text">{option.description}</span>}
              </span>
              {results ? (
                <span className="panel-result">
                  <span className="share">{shares[i]}%</span>
                  <span className="share-note">
                    {number.format(results.human[option.id] ?? 0)}{' '}
                    {results.human[option.id] === 1 ? 'person' : 'people'}
                    {mine && ', including you'}
                  </span>
                  <span className="chips">
                    {results.bots
                      .filter((b) => b.optionId === option.id)
                      .map((b) => (
                        <BotChip key={b.bot} bot={b.bot} />
                      ))}
                  </span>
                </span>
              ) : (
                <span className="box" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12.5l5 5L19.5 7" />
                  </svg>
                </span>
              )}
            </>
          );
          return results ? (
            <div key={option.id} className={`panel c${i} done${mine ? ' mine' : ''}`}>
              <span
                className="fill"
                style={{ '--share': `${shares[i]}%` } as React.CSSProperties}
                aria-hidden="true"
              />
              {body}
            </div>
          ) : (
            <label key={option.id} className={`panel c${i}`}>
              <input
                type="radio"
                className="sr-only"
                name={group}
                value={option.id}
                checked={choice === option.id}
                onChange={() => setChoice(option.id)}
              />
              {body}
            </label>
          );
        })}
      </fieldset>

      <div className="ballot-foot">
        <p role="status">
          {results
            ? outcome(poll)
            : poll.botsVoted.length || waiting
              ? 'Vote to see what the bots and everyone else picked.'
              : 'Vote to see what everyone else picked.'}
        </p>
        {results && actions && <div className="actions">{actions}</div>}
        {!results && (
          <button className="button" disabled={!choice || sending}>
            {sending ? 'Sending your vote' : picked ? `Vote for ${picked.label}` : 'Pick one to vote'}
          </button>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
