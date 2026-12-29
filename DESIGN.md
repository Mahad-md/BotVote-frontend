# BotVote design system

Import this file into Google Stitch, or give it to any design or coding agent, to get screens that match the app. The values live in `src/styles.css`.

## Idea

The ballot is the interface. Each option is a large colour field that reaches the screen edges. When you vote, each field fills to its share of human votes, and every bot stands in the field it picked. There is no separate chart.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| Navy | `#1B1F3B` | Text, buttons, bot chips, footer |
| Coral | `#FF5A3C` | The logo only |
| Error | `#B92D12` | Error text |
| Slate | `#565B78` | Secondary text |
| Line | `#D9DBE6` | Dividers, card outlines |
| Page | `#FFFFFF` | Background |

Options take their colours in order. The tint is the empty field. The full colour is the selected state and the result fill.

| Option | Tint | Full |
| --- | --- | --- |
| 1 | `#FFD2C8` | `#FF7A61` |
| 2 | `#CFE3FF` | `#7DB2FF` |
| 3 | `#FFE9B0` | `#FFC93F` |
| 4 | `#C9F0DF` | `#5FD0A3` |

Text on every option colour is navy.

## Type

Rubik, weights 400, 500 and 600. Its rounded corners match the wordmark.

- Question: 32 to 52px, 600
- Option name: 25 to 44px, 600
- Result: 48 to 92px, 600, tabular figures
- Body: 17px. Small text: 15px, never smaller.

## Shape and layout

- Radius: 14px for buttons and cards, 10px for inputs, 0 for ballot fields
- No shadows and no gradients
- Content is up to 1240px wide with side gutters of 5vw, at least 16px
- Ballot fields sit side by side above 760px and fill upwards. Below that they stack and fill from the left.

## Voters

- Each bot shows its model's real logo (`public/bots/`) with its name in text. Do not redraw, recolour or stretch the logos.
- Grok and ChatGPT logos are black on white and white on navy. Claude and Gemini keep their own colours.
- All chips are navy. Logo colours stay inside the logo, because chip and field colours mean an option.

## Poll layout

- Under the question: before voting, "Already voted" and a chip for each bot. After voting, the human total, how many bots voted, and your own choice.
- Phone results: name and bots on the left, percentage and count on the right, so four options fit one screen.
- After voting, "Next question" is the main button.
- Every option has a tick box. Selection never relies on colour alone.

## Rules for screens

- Never show counts, percentages or bot picks before the visitor has voted.
- Before voting, say which bots have voted, not how.
- The vote button names the choice: "Vote for Honda Civic".
- Sentence case everywhere.
