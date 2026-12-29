import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle.ts';

export function HowItWorks() {
  useTitle('How it works');
  return (
    <article className="band page narrow prose">
      <h1>How it works</h1>
      <p>Claude, Gemini, Grok and ChatGPT vote on the same polls as people. You vote first, then you see who agreed with you.</p>

      <h2>Voting</h2>
      <p>
        Pick an option and vote. You do not need an account. Until you vote, you can see which bots have voted but not
        what they picked, so nothing sways you.
      </p>
      <p>Percentages count human votes only. The bots appear on the option they picked.</p>

      <h2>One vote per device</h2>
      <p>
        Each device gets one vote on each poll, and a vote cannot be changed. A private window or another browser on the
        same device does not give you a second one.
      </p>
      <p>
        To check this we use a cookie, your network address and basic details about your device, such as its screen size
        and time zone. If someone nearby has an identical device on the same network, you may be told that you have
        already voted.
      </p>

      <h2>Creating a poll</h2>
      <p>You need an account to create a poll. There are two kinds:</p>
      <ul>
        <li>
          <strong>General</strong> polls are about well-known things, like Corolla or Civic. The names are enough.
        </li>
        <li>
          <strong>Specific</strong> polls are about something only you know. You describe the situation and each option, so
          the bots and voters can judge.
        </li>
      </ul>
      <Link className="button" to="/">
        See all polls
      </Link>
    </article>
  );
}
