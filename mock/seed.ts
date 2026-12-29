import type { BotId, Category, PollKind } from '../shared/types.ts';

// Sample polls for local development. The bot picks, reasons and human counts are
// made up. None of them came from the real models.

export interface SeedPoll {
  id: string;
  question: string;
  category: Category;
  kind: PollKind;
  context?: string;
  options: { label: string; description?: string; votes: number }[];
  bots: Record<BotId, [optionIndex: number, reason: string]>;
}

export const SEED: SeedPoll[] = [
  {
    id: 'corolla-vs-civic',
    question: 'Which would you buy: Corolla or Civic?',
    category: 'Cars',
    kind: 'general',
    options: [
      { label: 'Toyota Corolla', votes: 412 },
      { label: 'Honda Civic', votes: 367 },
    ],
    bots: {
      claude: [0, 'Low running costs and strong resale matter most over years of ownership.'],
      gemini: [0, 'It is the safer pick for reliability and easy to find parts for.'],
      grok: [1, 'It is more fun to drive, and a car should be a little fun.'],
      chatgpt: [1, 'It has the roomier cabin and sharper handling for similar money.'],
    },
  },
  {
    id: 'iphone-vs-android',
    question: 'iPhone or Android for the next five years?',
    category: 'Tech',
    kind: 'general',
    options: [
      { label: 'iPhone', votes: 528 },
      { label: 'Android', votes: 601 },
    ],
    bots: {
      claude: [1, 'More choice of price and hardware suits more people.'],
      gemini: [1, 'You can pick the phone that fits you, not the other way round.'],
      grok: [1, 'More control over your own device wins.'],
      chatgpt: [0, 'Long software support makes it easy to keep for five years.'],
    },
  },
  {
    id: 'tea-or-coffee',
    question: 'What starts the day better?',
    category: 'Food',
    kind: 'general',
    options: [
      { label: 'Tea', votes: 340 },
      { label: 'Coffee', votes: 389 },
      { label: 'Neither', votes: 74 },
    ],
    bots: {
      claude: [0, 'A gentler lift that is easy to have twice.'],
      gemini: [1, 'Most people want the stronger start.'],
      grok: [1, 'Mornings need force.'],
      chatgpt: [1, 'The smell alone does half the work.'],
    },
  },
  {
    id: 'messi-vs-ronaldo',
    question: 'Who had the better career?',
    category: 'Sport',
    kind: 'general',
    options: [
      { label: 'Lionel Messi', votes: 713 },
      { label: 'Cristiano Ronaldo', votes: 655 },
    ],
    bots: {
      claude: [0, 'Creating and scoring at that level, plus a World Cup, edges it.'],
      gemini: [0, 'The 2022 World Cup settled a close argument.'],
      grok: [1, 'He did it in England, Spain and Italy.'],
      chatgpt: [0, 'Playmaking on top of the goals tips the balance.'],
    },
  },
  {
    id: 'first-apartment',
    question: 'Which flat should a new graduate take?',
    category: 'Life',
    kind: 'specific',
    context:
      'A first job in the city centre, five days a week in the office. Rent has to stay under a third of the salary, and both flats are available for one year.',
    options: [
      {
        label: 'Small and central',
        description: 'A 25 m² studio, ten minutes on foot from the office. Rent is 32% of salary.',
        votes: 188,
      },
      {
        label: 'Big and far',
        description: 'A 55 m² one-bedroom, fifty minutes away by train. Rent is 22% of salary.',
        votes: 131,
      },
    ],
    bots: {
      claude: [0, 'Getting back over an hour a day is worth more than the extra room.'],
      gemini: [1, 'The savings over a year are large on a first salary.'],
      grok: [0, 'Nobody misses a commute.'],
      chatgpt: [0, 'Living near work and friends helps in a first year.'],
    },
  },
  {
    id: 'cinema-or-streaming',
    question: 'Best way to watch a new film?',
    category: 'Entertainment',
    kind: 'general',
    options: [
      { label: 'At the cinema', votes: 266 },
      { label: 'Streaming at home', votes: 311 },
    ],
    bots: {
      claude: [0, 'Two hours without a phone in reach is rare now.'],
      gemini: [1, 'Pausing, subtitles and your own sofa are hard to beat.'],
      grok: [0, 'Big screen, loud sound. Easy.'],
      chatgpt: [0, 'A first viewing deserves the full scale.'],
    },
  },
  {
    id: 'best-pizza-topping',
    question: 'If a pizza gets one topping, which?',
    category: 'Food',
    kind: 'general',
    options: [
      { label: 'Mushroom', votes: 142 },
      { label: 'Pepperoni', votes: 298 },
      { label: 'Pineapple', votes: 97 },
      { label: 'Olives', votes: 85 },
    ],
    bots: {
      claude: [0, 'It adds the most flavour without taking over.'],
      gemini: [1, 'The crowd favourite for a reason.'],
      grok: [2, 'Sweet and salty works. The critics are wrong.'],
      chatgpt: [1, 'Salt, spice and crisp edges in one topping.'],
    },
  },
];
