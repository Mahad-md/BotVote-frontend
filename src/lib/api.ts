import type { ApiError, Poll, PollDraft, Session } from '../../shared/types.ts';
import { deviceId } from './device.ts';

export class RequestError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(status: number, { message, fields = {} }: ApiError) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Device': deviceId() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RequestError(0, { message: 'Could not reach BotVote. Check your connection and try again.' });
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok || data === null)
    throw new RequestError(res.status, (data as ApiError | null) ?? { message: 'Something went wrong. Try again.' });
  return data as T;
}

const pollPath = (id: string) => `/polls/${encodeURIComponent(id)}`;

export const api = {
  session: () => call<Session>('GET', '/session'),
  polls: () => call<Poll[]>('GET', '/polls'),
  poll: (id: string) => call<Poll>('GET', pollPath(id)),
  vote: (id: string, optionId: string) => call<Poll>('POST', `${pollPath(id)}/votes`, { optionId }),
  /** Asks the bots that have not voted yet. Answers when they are done, so it can take a while. */
  askBots: (id: string) => call<Poll>('POST', `${pollPath(id)}/bots`),
  createPoll: (draft: PollDraft) => call<Poll>('POST', '/polls', draft),
  signup: (input: { username: string; email: string; password: string }) =>
    call<Session>('POST', '/auth/signup', input),
  login: (input: { email: string; password: string }) => call<Session>('POST', '/auth/login', input),
  logout: () => call<Session>('POST', '/auth/logout'),
};

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.';
