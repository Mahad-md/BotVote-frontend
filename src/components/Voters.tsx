import { BOT_NAMES, type BotId } from '../../shared/types.ts';

/** The model's own logo. The name is always beside it, so it needs no alt text. */
export function BotIcon({ bot }: { bot: BotId }) {
  return <img className={`voter-icon ${bot}`} src={`/bots/${bot}.svg`} alt="" width="20" height="20" />;
}

export function BotChip({ bot }: { bot: BotId }) {
  return (
    <span className="chip">
      <BotIcon bot={bot} />
      {BOT_NAMES[bot]}
    </span>
  );
}
