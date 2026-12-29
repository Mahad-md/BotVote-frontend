import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import { validateDraft, validateSignup } from '../shared/rules.ts';
import {
  BOTS,
  type ApiError,
  type BotVote,
  type Poll,
  type PollDraft,
  type Session,
  type User,
} from '../shared/types.ts';
import { SEED } from './seed.ts';

// A stand-in for the real backend, used by `npm run dev` and the tests.
// The one-vote rule here is the reference for the real backend: see README.md.

interface StoredPoll extends Omit<Poll, 'humanVotes' | 'botsVoted' | 'botsPending' | 'voted' | 'results'> {
  startVotes: Record<string, number>;
  bots: (BotVote & { readyAt: number })[];
}
interface StoredVote {
  pollId: string;
  optionId: string;
  voterId: string;
  deviceKey: string;
}
interface StoredUser extends User {
  salt: string;
  hash: string;
}
interface Db {
  secret: string;
  polls: StoredPoll[];
  votes: StoredVote[];
  users: StoredUser[];
  sessions: Record<string, string>;
}

class HttpError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

function freshDb(): Db {
  const now = Date.now();
  return {
    secret: randomBytes(32).toString('hex'),
    votes: [],
    users: [],
    sessions: {},
    polls: SEED.map((seed, i) => ({
      id: seed.id,
      question: seed.question,
      category: seed.category,
      kind: seed.kind,
      context: seed.context,
      author: 'botvote',
      createdAt: new Date(now - (i + 1) * 5 * 3_600_000).toISOString(),
      options: seed.options.map((o, n) => ({ id: `o${n}`, label: o.label, description: o.description })),
      startVotes: Object.fromEntries(seed.options.map((o, n) => [`o${n}`, o.votes])),
      bots: BOTS.map((bot) => ({
        bot,
        optionId: `o${seed.bots[bot][0]}`,
        reason: seed.bots[bot][1],
        readyAt: 0,
      })),
    })),
  };
}

/** One value per network: loopback variants match, and IPv6 is cut to its /64. */
export function networkOf(address = ''): string {
  const ip = address.replace(/^::ffff:/, '');
  if (ip === '::1' || ip.startsWith('127.')) return 'loopback';
  if (!ip.includes(':')) return ip;
  const [head = '', tail = ''] = ip.split('%')[0]!.split('::');
  const left = head.split(':').filter(Boolean);
  const right = tail.split(':').filter(Boolean);
  const zeros = ip.includes('::') ? Array(8 - left.length - right.length).fill('0') : [];
  return [...left, ...zeros, ...right].slice(0, 4).join(':');
}

function cookiesOf(req: IncomingMessage): Record<string, string> {
  return Object.fromEntries(
    (req.headers.cookie ?? '')
      .split(';')
      .map((part) => part.trim().split('=') as [string, string])
      .filter(([name]) => name),
  );
}

async function bodyOf(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 20_000) throw new HttpError(413, 'That is too much text.');
  }
  try {
    const body: unknown = JSON.parse(raw || '{}');
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // Falls through to the error below.
  }
  throw new HttpError(400, 'The request was not valid JSON.');
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export function createMockApi({ file }: { file?: string } = {}) {
  const db: Db = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : freshDb();

  function save() {
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(db, null, 2));
  }

  return async function handle(req: IncomingMessage, res: ServerResponse, next: () => void) {
    const path = (req.url ?? '').split('?')[0]!;
    if (!path.startsWith('/api/')) return next();

    const cookies = cookiesOf(req);
    const setCookies: string[] = [];
    const setCookie = (name: string, value: string, maxAge: number) =>
      setCookies.push(`${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`);

    let voterId = cookies.bv_voter ?? '';
    if (!/^[a-f0-9]{32}$/.test(voterId)) {
      voterId = randomBytes(16).toString('hex');
      setCookie('bv_voter', voterId, 31_536_000);
    }

    // Stored only as a keyed hash, so the file never holds an IP address.
    const device = text(req.headers['x-device']);
    const deviceKey = device
      ? createHmac('sha256', db.secret)
          .update(`${networkOf(req.socket.remoteAddress)}|${device}`)
          .digest('hex')
      : '';

    const username = Object.hasOwn(db.sessions, cookies.bv_session ?? '')
      ? db.sessions[cookies.bv_session!]
      : undefined;
    const user = db.users.find((u) => u.username === username);

    const findVote = (pollId: string) => {
      const votes = db.votes.filter((v) => v.pollId === pollId);
      const own = votes.find((v) => v.voterId === voterId);
      if (own) return { via: 'browser' as const, optionId: own.optionId };
      // Do not say what was picked: on a shared network this could be someone else's vote.
      if (deviceKey && votes.some((v) => v.deviceKey === deviceKey))
        return { via: 'device' as const, optionId: null };
      return null;
    };

    const view = (poll: StoredPoll): Poll => {
      const { startVotes, bots, ...rest } = poll;
      const human = { ...startVotes };
      for (const vote of db.votes) if (vote.pollId === poll.id) human[vote.optionId]! += 1;
      const ready = bots.filter((b) => b.readyAt <= Date.now());
      const voted = findVote(poll.id);
      return {
        ...rest,
        humanVotes: Object.values(human).reduce((a, b) => a + b, 0),
        botsVoted: ready.map((b) => b.bot),
        botsPending: bots.filter((b) => b.readyAt > Date.now()).map((b) => b.bot),
        voted,
        results: voted
          ? { human, bots: ready.map(({ bot, optionId, reason }) => ({ bot, optionId, reason })) }
          : null,
      };
    };

    const session = (current?: StoredUser): Session => ({
      user: current ? { username: current.username, email: current.email } : null,
      demo: true,
    });
    const signIn = (current: StoredUser) => {
      const token = randomBytes(32).toString('hex');
      db.sessions[token] = current.username;
      setCookie('bv_session', token, 2_592_000);
      save();
      return session(current);
    };
    const pollOr404 = (id: string) => {
      const poll = db.polls.find((p) => p.id === id);
      if (!poll) throw new HttpError(404, 'This poll does not exist.');
      return poll;
    };

    async function route(): Promise<[number, unknown]> {
      const call = `${req.method} ${path}`;
      if (call === 'GET /api/session') return [200, session(user)];
      if (call === 'GET /api/polls') return [200, db.polls.map(view)];

      if (call === 'POST /api/polls') {
        if (!user) throw new HttpError(401, 'Sign up to create a poll.');
        const body = await bodyOf(req);
        const draft: PollDraft = {
          question: text(body.question).trim(),
          category: body.category as PollDraft['category'],
          kind: body.kind as PollDraft['kind'],
          context: text(body.context).trim(),
          options: (Array.isArray(body.options) ? body.options : []).map((o) => ({
            label: text(o?.label).trim(),
            description: text(o?.description).trim(),
          })),
        };
        const fields = validateDraft(draft);
        if (Object.keys(fields).length) throw new HttpError(422, 'Check the marked fields.', fields);

        const specific = draft.kind === 'specific';
        const slug = draft.question.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '');
        const now = Date.now();
        const poll: StoredPoll = {
          id: `${slug || 'poll'}-${randomBytes(3).toString('hex')}`,
          question: draft.question,
          category: draft.category,
          kind: draft.kind,
          context: specific ? draft.context : undefined,
          author: user.username,
          createdAt: new Date(now).toISOString(),
          options: draft.options.map((o, i) => ({
            id: `o${i}`,
            label: o.label,
            description: specific ? o.description : undefined,
          })),
          startVotes: Object.fromEntries(draft.options.map((_, i) => [`o${i}`, 0])),
          // The real backend asks each model here. The mock picks at random, a few seconds apart.
          bots: BOTS.map((bot, i) => ({
            bot,
            optionId: `o${Math.floor(Math.random() * draft.options.length)}`,
            reason: 'Random sample vote. The real model has not been asked yet.',
            readyAt: now + (i + 1) * 2500,
          })),
        };
        db.polls.unshift(poll);
        save();
        return [201, view(poll)];
      }

      const [, id, votes] = path.match(/^\/api\/polls\/([\w-]+)(\/votes)?$/) ?? [];
      // The mock's bots vote by themselves, so there is nothing to start.
      const [, asked] = path.match(/^\/api\/polls\/([\w-]+)\/bots$/) ?? [];
      if (asked && req.method === 'POST') return [200, view(pollOr404(asked))];
      if (id && !votes && req.method === 'GET') return [200, view(pollOr404(id))];
      if (id && votes && req.method === 'POST') {
        const poll = pollOr404(id);
        const { optionId } = await bodyOf(req);
        if (!deviceKey) throw new HttpError(400, 'Your browser did not send what is needed to count one vote per device.');
        const option = poll.options.find((o) => o.id === optionId);
        if (!option) throw new HttpError(422, 'Choose one of the options.');
        // No await between this check and the push, so two quick requests cannot both pass.
        if (findVote(id)) throw new HttpError(409, 'This device has already voted on this poll.');
        db.votes.push({ pollId: id, optionId: option.id, voterId, deviceKey });
        save();
        return [201, view(poll)];
      }

      if (call === 'POST /api/auth/signup') {
        const body = await bodyOf(req);
        const input = {
          username: text(body.username).trim(),
          email: text(body.email).trim().toLowerCase(),
          password: text(body.password),
        };
        const fields = validateSignup(input);
        if (db.users.some((u) => u.username.toLowerCase() === input.username.toLowerCase()))
          fields.username ??= 'That username is taken.';
        if (db.users.some((u) => u.email === input.email))
          fields.email ??= 'This email already has an account. Log in instead.';
        if (Object.keys(fields).length) throw new HttpError(422, 'Check the marked fields.', fields);
        const salt = randomBytes(16).toString('hex');
        const created: StoredUser = {
          username: input.username,
          email: input.email,
          salt,
          hash: scryptSync(input.password, salt, 32).toString('hex'),
        };
        db.users.push(created);
        return [201, signIn(created)];
      }
      if (call === 'POST /api/auth/login') {
        const body = await bodyOf(req);
        const found = db.users.find((u) => u.email === text(body.email).trim().toLowerCase());
        const hash = scryptSync(text(body.password), found?.salt ?? 'none', 32);
        if (!found || !timingSafeEqual(hash, Buffer.from(found.hash, 'hex')))
          throw new HttpError(401, 'That email and password do not match.');
        return [200, signIn(found)];
      }
      if (call === 'POST /api/auth/logout') {
        delete db.sessions[cookies.bv_session ?? ''];
        setCookie('bv_session', '', 0);
        save();
        return [200, session()];
      }
      throw new HttpError(404, 'Not found.');
    }

    let status: number;
    let body: unknown;
    try {
      [status, body] = await route();
    } catch (error) {
      const known = error instanceof HttpError;
      if (!known) console.error(error);
      status = known ? error.status : 500;
      body = {
        message: known ? error.message : 'Something went wrong on the server.',
        fields: known ? error.fields : undefined,
      } satisfies ApiError;
    }
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...(setCookies.length ? { 'Set-Cookie': setCookies } : {}),
    });
    res.end(JSON.stringify(body));
  };
}
