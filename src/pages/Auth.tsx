import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { LIMITS, validateSignup } from '../../shared/rules.ts';
import { Field, focusFirstError } from '../components/Field.tsx';
import { api, messageOf, RequestError } from '../lib/api.ts';
import { useSession } from '../lib/session.tsx';
import { useTitle } from '../lib/useTitle.ts';

/** Only paths on this site, so a crafted link cannot send people elsewhere. */
export const safeNext = (next: string | null) => (next && /^\/(?![/\\])/.test(next) ? next : '/');

export function Auth({ mode }: { mode: 'signup' | 'login' }) {
  const signup = mode === 'signup';
  useTitle(signup ? 'Sign up' : 'Log in');
  const { user, setSession } = useSession();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  if (user) return <Navigate to={next} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    const input = {
      username: String(data.get('username') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      password: String(data.get('password') ?? ''),
    };
    const found = signup ? validateSignup(input) : {};
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return focusFirstError(form.current);
    setSending(true);
    try {
      setSession(await (signup ? api.signup(input) : api.login(input)));
    } catch (e) {
      if (e instanceof RequestError) setErrors(e.fields);
      setMessage(messageOf(e));
      focusFirstError(form.current);
    } finally {
      setSending(false);
    }
  }

  const other = signup ? '/login' : '/signup';
  return (
    <section className="band page narrow">
      <h1>{signup ? 'Sign up to create polls' : 'Log in'}</h1>
      <p>
        {signup
          ? 'You only need an account to create a poll. Voting is open to everyone.'
          : 'Log in to create a poll. You can vote without an account.'}
      </p>
      <form ref={form} onSubmit={submit} noValidate>
        {signup && (
          <Field id="username" label="Username" hint="Shown on the polls you create." error={errors.username}>
            {(p) => <input {...p} name="username" autoComplete="username" />}
          </Field>
        )}
        <Field id="email" label="Email" error={errors.email}>
          {(p) => <input {...p} name="email" type="email" autoComplete="email" />}
        </Field>
        <Field
          id="password"
          label="Password"
          hint={signup ? `At least ${LIMITS.minPassword} characters.` : undefined}
          error={errors.password}
        >
          {(p) => (
            <input
              {...p}
              name="password"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
            />
          )}
        </Field>
        {message && (
          <p className="error" role="alert">
            {message}
          </p>
        )}
        <button className="button" disabled={sending}>
          {signup ? 'Sign up' : 'Log in'}
        </button>
      </form>
      <p>
        {signup ? 'Already have an account?' : 'New here?'}{' '}
        <Link to={next === '/' ? other : `${other}?next=${encodeURIComponent(next)}`}>
          {signup ? 'Log in' : 'Sign up'}
        </Link>
      </p>
    </section>
  );
}
