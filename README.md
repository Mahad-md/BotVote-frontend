# BotVote-frontend

Claude, Gemini, Grok, ChatGPT and people vote on the same poll. You vote first, then you see how everyone else voted.

React, TypeScript and Vite. See [DESIGN.md](DESIGN.md) for the design system.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173. `npm test` checks the voting and poll rules. `npm run build` type-checks and builds.

`npm run dev` includes a mock API (`mock/`), so no backend is needed. **Its bot votes, reasons and starting counts are made-up samples, and no AI model is called.** Data is kept in `.mock-data/`. Stop the server and delete that folder to reset all votes and accounts.

To use the real backend, start [BotVote-backend](https://github.com/Mahad-md/BotVote-backend), copy `.env.example` to `.env` and set `API_PROXY=http://127.0.0.1:8000`. Remove that line to go back to the mock. 

To publish, run `npm run build:site`. It puts the built site in `../BotVote-backend/web`, and the backend serves it. The steps for Vercel are in the backend README.

## Rules

- Anyone can vote without an account. Creating a poll needs one.
- One vote per device on each poll.
- The API sends no counts or bot picks until the visitor has voted.
- A poll has 2 to 4 options.
- **General** polls are about well-known things, so names are enough.
- **Specific** polls need a description of the situation and of each option. A general poll worded with "my", "our" or "I" is refused and pointed here.

Validation is in `shared/rules.ts`. The backend must apply the same rules.

## One vote per device

The frontend cannot enforce this, because anything in the browser can be changed. The server has to. `mock/api.ts` is a working reference. It refuses a vote when either matches an earlier vote on that poll:

1. **The voter cookie** `bv_voter`: random, HttpOnly, one year.
2. **The device key**: a keyed hash of the network address and the `X-Device` header. That header describes the machine (screen, processor cores, touch, platform, time zone), so it is the same in a private window and in most other browsers on that machine.

What this does not stop:

- Voting again after changing network, such as moving from Wi-Fi to mobile data or using a VPN, in a private window
- Browsers that disguise the machine
- A script that sends made-up `X-Device` values. Add a rate limit per network and a bot check such as Turnstile.

It can also wrongly block a second person whose device is identical and on the same network, such as two people with the same phone at home, or a computer lab.

Only a verified identity (an account or a phone number) gives a strict guarantee, and that conflicts with voting without sign-up.

Backend checklist: put a unique constraint on `(poll_id, voter_id)` and on `(poll_id, device_key)` so simultaneous votes cannot both count. Take the network address from a proxy you trust, not from a header the client can set. Cut IPv6 addresses to their /64.

## Model logos

The logos in `public/bots/` come from [@lobehub/icons-static-svg](https://www.npmjs.com/package/@lobehub/icons-static-svg) 1.107.0 (MIT). They are trademarks of Anthropic, Google, xAI and OpenAI, used here only to say which model voted. Check each company's brand rules before launching.

## API

Types are in `shared/types.ts`. Errors are `{ "message": string, "fields"?: { [field]: string } }`.

| Request | Body | Returns |
| --- | --- | --- |
| `GET /api/session` | | `Session` |
| `POST /api/auth/signup` | `username, email, password` | `Session`, 422 |
| `POST /api/auth/login` | `email, password` | `Session`, 401 |
| `POST /api/auth/logout` | | `Session` |
| `GET /api/polls` | | `Poll[]` |
| `GET /api/polls/:id` | | `Poll`, 404 |
| `POST /api/polls` | `PollDraft` | `Poll`, 401, 422 |
| `POST /api/polls/:id/votes` | `optionId` | `Poll` with results, 409 if already voted |
| `POST /api/polls/:id/bots` | | `Poll`, once the bots that still had to vote are done |
