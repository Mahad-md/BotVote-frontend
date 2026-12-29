export const BOTS = ['claude', 'gemini', 'grok', 'chatgpt'] as const;
export type BotId = (typeof BOTS)[number];

export const BOT_NAMES: Record<BotId, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  grok: 'Grok',
  chatgpt: 'ChatGPT',
};

export const CATEGORIES = ['Cars', 'Tech', 'Food', 'Sport', 'Entertainment', 'Life'] as const;
export type Category = (typeof CATEGORIES)[number];

/** general: well-known things, names are enough. specific: the author describes everything. */
export type PollKind = 'general' | 'specific';

export interface PollOption {
  id: string;
  label: string;
  description?: string;
}

export interface BotVote {
  bot: BotId;
  optionId: string;
  reason: string;
}

export interface PollResults {
  /** Human votes per option id. */
  human: Record<string, number>;
  bots: BotVote[];
}

export interface Poll {
  id: string;
  question: string;
  category: Category;
  kind: PollKind;
  context?: string;
  options: PollOption[];
  author: string;
  createdAt: string;
  humanVotes: number;
  /** Which bots have voted. What they picked stays in `results`. */
  botsVoted: BotId[];
  /** Bots still deciding. A bot in neither list could not vote. */
  botsPending: BotId[];
  /**
   * null: this visitor can still vote.
   * browser: this browser voted. device: this device voted from another browser or a private window.
   */
  voted: null | { via: 'browser' | 'device'; optionId: string | null };
  /** null until this visitor has voted. The server must not send tallies before that. */
  results: PollResults | null;
}

export interface User {
  username: string;
  email: string;
}

export interface Session {
  user: User | null;
  /** true when the mock API is answering, so the UI can say the votes are samples. */
  demo: boolean;
}

export interface PollDraft {
  question: string;
  category: Category;
  kind: PollKind;
  context: string;
  options: { label: string; description: string }[];
}

export interface ApiError {
  message: string;
  /** Field name to message, for forms. */
  fields?: Record<string, string>;
}
