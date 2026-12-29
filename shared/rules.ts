import { CATEGORIES, type PollDraft } from './types.ts';

export const LIMITS = {
  minOptions: 2,
  maxOptions: 4,
  question: 120,
  label: 40,
  minDescription: 20,
  description: 240,
  minContext: 30,
  context: 600,
  minPassword: 8,
} as const;

// Words that point at something only the author knows about.
// Not "I" or "us": "Which phone should I buy?" and "US or UK?" are general.
const PERSONAL = /\b(my|mine|our|ours)\b/i;

/** True when a poll reads as personal, so the bots could not know what it is about. */
export function looksSpecific(draft: Pick<PollDraft, 'question' | 'options'>): boolean {
  return [draft.question, ...draft.options.map((o) => o.label)].some((text) =>
    PERSONAL.test(text),
  );
}

export function validateDraft(draft: PollDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  const question = draft.question.trim();

  if (question.length < 8) errors.question = 'Write a question of at least 8 characters.';
  else if (question.length > LIMITS.question)
    errors.question = `Keep the question under ${LIMITS.question} characters.`;

  if (!CATEGORIES.includes(draft.category)) errors.category = 'Choose a category.';
  if (draft.kind !== 'general' && draft.kind !== 'specific') errors.kind = 'Choose a poll type.';

  if (draft.options.length < LIMITS.minOptions || draft.options.length > LIMITS.maxOptions)
    errors.options = `Add ${LIMITS.minOptions} to ${LIMITS.maxOptions} options.`;

  const seen = new Set<string>();
  draft.options.forEach((option, i) => {
    const label = option.label.trim();
    const key = label.toLowerCase();
    if (!label) errors[`option-${i}`] = 'Name this option.';
    else if (label.length > LIMITS.label)
      errors[`option-${i}`] = `Keep the name under ${LIMITS.label} characters.`;
    else if (seen.has(key)) errors[`option-${i}`] = 'This option is already in the poll.';
    seen.add(key);

    if (draft.kind === 'specific') {
      const length = option.description.trim().length;
      if (length < LIMITS.minDescription)
        errors[`description-${i}`] = `Describe this option in at least ${LIMITS.minDescription} characters.`;
      else if (length > LIMITS.description)
        errors[`description-${i}`] = `Keep this under ${LIMITS.description} characters.`;
    }
  });

  if (draft.kind === 'specific') {
    const length = draft.context.trim().length;
    if (length < LIMITS.minContext)
      errors.context = `Explain the situation in at least ${LIMITS.minContext} characters.`;
    else if (length > LIMITS.context) errors.context = `Keep this under ${LIMITS.context} characters.`;
  } else if (!errors.question && looksSpecific(draft)) {
    errors.kind =
      'This reads like something personal. The bots only know well-known things, so switch to a specific poll and describe it.';
  }
  return errors;
}

export function validateSignup(input: { username: string; email: string; password: string }) {
  const errors: Record<string, string> = {};
  if (!/^[a-z0-9_]{3,20}$/i.test(input.username))
    errors.username = 'Use 3 to 20 letters, numbers or underscores.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) errors.email = 'Enter a valid email address.';
  if (input.password.length < LIMITS.minPassword)
    errors.password = `Use at least ${LIMITS.minPassword} characters.`;
  return errors;
}
