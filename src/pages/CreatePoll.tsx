import { useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LIMITS, looksSpecific, validateDraft } from '../../shared/rules.ts';
import { CATEGORIES, type Category, type PollDraft, type PollKind } from '../../shared/types.ts';
import { Field, focusFirstError } from '../components/Field.tsx';
import { api, messageOf, RequestError } from '../lib/api.ts';
import { useSession } from '../lib/session.tsx';
import { useTitle } from '../lib/useTitle.ts';

const KINDS: { kind: PollKind; title: string; text: string }[] = [
  {
    kind: 'general',
    title: 'General',
    text: 'Well-known things, like Corolla or Civic. The names are enough.',
  },
  {
    kind: 'specific',
    title: 'Specific',
    text: 'Something only you know about. You describe it so the bots and voters can judge.',
  },
];

export function CreatePoll() {
  useTitle('Create a poll');
  const { user, loading } = useSession();
  if (loading)
    return (
      <p className="band page" role="status">
        Loading
      </p>
    );
  if (!user) return <Navigate to="/signup?next=/create" replace />;
  return <PollForm />;
}

function PollForm() {
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const nextKey = useRef(2);
  const [draft, setDraft] = useState<PollDraft>({
    question: '',
    category: 'Cars',
    kind: 'general',
    context: '',
    options: [
      { label: '', description: '' },
      { label: '', description: '' },
    ],
  });
  const [keys, setKeys] = useState([0, 1]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const specific = draft.kind === 'specific';
  const nudge = !specific && looksSpecific(draft);
  const set = (patch: Partial<PollDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setOption = (index: number, patch: Partial<PollDraft['options'][number]>) =>
    set({ options: draft.options.map((o, i) => (i === index ? { ...o, ...patch } : o)) });

  function addOption() {
    set({ options: [...draft.options, { label: '', description: '' }] });
    setKeys([...keys, nextKey.current++]);
  }
  function removeOption(index: number) {
    set({ options: draft.options.filter((_, i) => i !== index) });
    setKeys(keys.filter((_, i) => i !== index));
    setErrors({});
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const found = validateDraft(draft);
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return focusFirstError(form.current);
    setSending(true);
    try {
      const poll = await api.createPoll(draft);
      navigate(`/poll/${poll.id}`);
    } catch (e) {
      if (e instanceof RequestError) setErrors(e.fields);
      setMessage(messageOf(e));
      setSending(false);
    }
  }

  return (
    <section className="band page narrow">
      <h1>Create a poll</h1>
      <form ref={form} onSubmit={submit} noValidate>
        <fieldset className="kinds">
          <legend>What is it about?</legend>
          {KINDS.map(({ kind, title, text }) => (
            <label key={kind}>
              <input
                type="radio"
                name="kind"
                value={kind}
                checked={draft.kind === kind}
                onChange={() => {
                  set({ kind });
                  setErrors({});
                }}
              />
              <span>
                <strong>{title}</strong>
                {text}
              </span>
            </label>
          ))}
        </fieldset>

        <Field id="question" label="Question" error={errors.question}>
          {(p) => (
            <input
              {...p}
              value={draft.question}
              maxLength={LIMITS.question}
              placeholder={specific ? 'Which of my cars should I sell?' : 'Which is the better car?'}
              onChange={(e) => set({ question: e.target.value })}
            />
          )}
        </Field>
        {(nudge || errors.kind) && (
          <div className="nudge" role="status" tabIndex={-1} data-error={errors.kind ? true : undefined}>
            <p>
              {errors.kind ??
                'This sounds personal, and the bots only know well-known things. Make it a specific poll so you can describe it.'}
            </p>
            <button
              type="button"
              className="button plain"
              onClick={() => {
                set({ kind: 'specific' });
                setErrors({});
              }}
            >
              Make it specific
            </button>
          </div>
        )}

        <Field id="category" label="Category" error={errors.category}>
          {(p) => (
            <select {...p} value={draft.category} onChange={(e) => set({ category: e.target.value as Category })}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </Field>

        {specific && (
          <Field
            id="context"
            label="Describe the situation"
            hint="What should a voter know first? Everyone can read this, so leave out private details."
            error={errors.context}
          >
            {(p) => (
              <textarea
                {...p}
                rows={4}
                value={draft.context}
                maxLength={LIMITS.context}
                onChange={(e) => set({ context: e.target.value })}
              />
            )}
          </Field>
        )}

        <div className="options-head">
          <h2>Options</h2>
          <p className="hint" role="status">
            {draft.options.length} of {LIMITS.maxOptions} added.{' '}
            {draft.options.length === LIMITS.maxOptions
              ? 'That is the maximum.'
              : `A poll needs ${LIMITS.minOptions} to ${LIMITS.maxOptions}.`}
          </p>
        </div>
        {draft.options.map((option, i) => (
          <div key={keys[i]} className={`option c${i}`}>
            <Field id={`option-${i}`} label={`Option ${i + 1}`} error={errors[`option-${i}`]}>
              {(p) => (
                <input
                  {...p}
                  value={option.label}
                  maxLength={LIMITS.label}
                  placeholder={specific ? undefined : ['Toyota Corolla', 'Honda Civic'][i]}
                  onChange={(e) => setOption(i, { label: e.target.value })}
                />
              )}
            </Field>
            {specific && (
              <Field id={`description-${i}`} label="Description" error={errors[`description-${i}`]}>
                {(p) => (
                  <textarea
                    {...p}
                    rows={2}
                    value={option.description}
                    maxLength={LIMITS.description}
                    onChange={(e) => setOption(i, { description: e.target.value })}
                  />
                )}
              </Field>
            )}
            {draft.options.length > LIMITS.minOptions && (
              <button type="button" className="link" onClick={() => removeOption(i)}>
                Remove option {i + 1}
              </button>
            )}
          </div>
        ))}
        {errors.options && <p className="error">{errors.options}</p>}
        {draft.options.length < LIMITS.maxOptions && (
          <button type="button" className="button plain" onClick={addOption}>
            Add an option
          </button>
        )}

        {message && (
          <p className="error" role="alert">
            {message}
          </p>
        )}
        <div className="submit">
          <button className="button" disabled={sending}>
            {sending ? 'Publishing' : 'Publish poll'}
          </button>
          <p className="hint">Claude, Gemini, Grok and ChatGPT vote on it right after you publish.</p>
        </div>
      </form>
    </section>
  );
}
