import { looksSpecific } from '../shared/rules.ts';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createMockApi, networkOf } from '../mock/api.ts';

const server = createServer((req, res) => {
  void createdApi(req, res, () => res.writeHead(404).end());
});
const createdApi = createMockApi();
let base = '';

before(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});
after(() => server.close());

/** A browser window: it has its own cookies and reports a device. */
function browser(device: string | null) {
  const jar = new Map<string, string>();
  return async (method: string, path: string, body?: unknown) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(device ? { 'X-Device': device } : {}),
        Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const line of res.headers.getSetCookie()) {
      const [name, value] = line.split(';')[0]!.split('=') as [string, string];
      jar.set(name, value);
    }
    return { status: res.status, body: (await res.json()) as any };
  };
}

const TEST_USER = { username: 'test_author', email: 'author@example.com', password: 'local-test-only' };
const general = {
  question: 'Which is the better car?',
  category: 'Cars',
  kind: 'general',
  context: '',
  options: [{ label: 'Toyota Corolla' }, { label: 'Honda Civic' }],
};

test('results stay hidden until the visitor votes', async () => {
  const visit = browser('hidden');
  const { body: before } = await visit('GET', '/polls/corolla-vs-civic');
  assert.equal(before.results, null);
  assert.equal(before.botsVoted.length, 4);
  const { body: list } = await visit('GET', '/polls');
  assert.ok(list.every((p: any) => p.results === null && !('bots' in p) && !('startVotes' in p)));

  const { status, body } = await visit('POST', '/polls/corolla-vs-civic/votes', { optionId: 'o0' });
  assert.equal(status, 201);
  assert.equal(body.results.bots.length, 4);
  assert.equal(body.humanVotes, before.humanVotes + 1);
});

test('a second vote from the same browser is refused', async () => {
  const visit = browser('repeat');
  await visit('POST', '/polls/tea-or-coffee/votes', { optionId: 'o0' });
  const again = await visit('POST', '/polls/tea-or-coffee/votes', { optionId: 'o1' });
  assert.equal(again.status, 409);
});

test('a private window on the same device cannot vote again, but other polls stay open', async () => {
  await browser('laptop')('POST', '/polls/iphone-vs-android/votes', { optionId: 'o0' });
  const incognito = browser('laptop');
  const { body } = await incognito('GET', '/polls/iphone-vs-android');
  assert.deepEqual(body.voted, { via: 'device', optionId: null });
  assert.equal((await incognito('POST', '/polls/iphone-vs-android/votes', { optionId: 'o1' })).status, 409);
  assert.equal((await incognito('POST', '/polls/messi-vs-ronaldo/votes', { optionId: 'o1' })).status, 201);
});

test('a different device can vote, and simultaneous votes count once', async () => {
  const votes = await Promise.all(
    Array.from({ length: 8 }, () =>
      browser('same-phone')('POST', '/polls/iphone-vs-android/votes', { optionId: 'o0' }),
    ),
  );
  assert.equal(votes.filter((v) => v.status === 201).length, 1);
});

test('votes without a device or with an unknown option are refused', async () => {
  assert.equal((await browser(null)('POST', '/polls/tea-or-coffee/votes', { optionId: 'o0' })).status, 400);
  assert.equal((await browser('x')('POST', '/polls/tea-or-coffee/votes', { optionId: 'zz' })).status, 422);
  assert.equal((await browser('x')('POST', '/polls/nope/votes', { optionId: 'o0' })).status, 404);
});

test('creating a poll needs an account; specific polls need descriptions', async () => {
  const visit = browser('author');
  assert.equal((await visit('POST', '/polls', general)).status, 401);
  assert.equal((await visit('POST', '/auth/signup', TEST_USER)).status, 201);

  const created = await visit('POST', '/polls', general);
  assert.equal(created.status, 201);
  assert.equal(created.body.results, null);
  assert.equal(created.body.botsPending.length, 4);

  const personal = await visit('POST', '/polls', { ...general, question: 'Which of my cars should I sell?' });
  assert.equal(personal.status, 422);
  assert.ok(personal.body.fields.kind);
  assert.equal(looksSpecific({ question: 'Which phone should I buy in the US?', options: [] }), false);

  const bare = await visit('POST', '/polls', { ...general, kind: 'specific' });
  assert.deepEqual(Object.keys(bare.body.fields).sort(), ['context', 'description-0', 'description-1']);

  const described = await visit('POST', '/polls', {
    ...general,
    kind: 'specific',
    question: 'Which of my cars should I sell?',
    context: 'We have two cars and only need one for short city trips.',
    options: [
      { label: 'The old one', description: 'A 2009 hatchback that needs new brakes.' },
      { label: 'The new one', description: 'A 2021 saloon with two years of payments left.' },
    ],
  });
  assert.equal(described.status, 201);
});

test('a poll has 2 to 4 options', async () => {
  const visit = browser('sizes');
  await visit('POST', '/auth/login', TEST_USER);
  for (const [size, status] of [[0, 422], [1, 422], [2, 201], [3, 201], [4, 201], [5, 422]] as const) {
    const options = Array.from({ length: size }, (_, i) => ({ label: `Car ${i + 1}` }));
    const res = await visit('POST', '/polls', { ...general, options });
    assert.equal(res.status, status, `${size} options`);
    if (status === 422) assert.ok(res.body.fields.options);
  }
});

test('log out and back in', async () => {
  const visit = browser('login');
  assert.equal((await visit('POST', '/auth/login', { ...TEST_USER, password: 'wrong' })).status, 401);
  assert.equal((await visit('POST', '/auth/login', TEST_USER)).body.user.username, 'test_author');
  await visit('POST', '/auth/logout');
  assert.equal((await visit('GET', '/session')).body.user, null);
});

test('addresses on one network match', () => {
  assert.equal(networkOf('::1'), networkOf('127.0.0.1'));
  assert.equal(networkOf('::ffff:203.0.113.7'), '203.0.113.7');
  assert.equal(networkOf('2001:db8:1:2:aaaa::1'), networkOf('2001:db8:1:2:bbbb:cccc:dddd:1'));
  assert.notEqual(networkOf('2001:db8:1:2::1'), networkOf('2001:db8:1:3::1'));
});
