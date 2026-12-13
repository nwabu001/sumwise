<p align="center"><img src="public/wordmark.svg" alt="Sumwise" width="280"></p>

<p align="center"><b>Ask about money. Get a screen, not a paragraph.</b><br>
An <a href="https://www.openui.com">OpenUI</a> app for the Burn The Chat buildathon (Application track).<br>
<a href="https://sumwise-165.pages.dev"><b>Try it live → sumwise-165.pages.dev</b></a></p>

![Sumwise](public/og.png)

## What it is

Most AI money help is a wall of text with numbers you can't trust. Sumwise answers every money question with **one working screen**:

| You ask | You get |
| --- | --- |
| "Can I afford a ₦1.2m laptop on ₦450k a month?" | A live affordability check with a verdict, sliders and a cash vs. instalments switch |
| "Bank loan or dealer finance?" | Side-by-side offers with monthly payment, total interest and the true cheapest |
| "Split dinner, Tobi only had the chapman" | Per-person totals; tap names on each line to change who shared it |
| "I have three debts and $600 a month" | A payoff plan with debt-free date, highest-rate vs. smallest-first |
| Pasted bank transactions | A category breakdown you can tap to filter |
| "Best way to send $500 home?" | Quotes ranked by what actually arrives |
| Saving, investing, emergency fund, budgeting | Goal tracker, growth projection, runway meter, budget planner |

Then you **pin** a screen to your **Board**. It keeps the numbers you set, so you come back next month and drag them as life changes.

## Why it fits OpenUI

- **The model picks the screen, the screen does the maths.** The LLM writes OpenUI Lang choosing a component and its starting numbers. Every figure you see is computed in the browser by tested code (`lib/finance.ts`), so there are no hallucinated totals.
- **Streams as it thinks.** `root = Screen(...)` comes first, so the shell appears instantly and blocks fill in as statements arrive.
- **Answers lead to answers.** Follow-up chips and in-screen buttons ("Plan a way to get there") send a new question *with the live numbers you set* as hidden context.
- **Your changes persist.** Slider values live in OpenUI's form state (`onStateUpdate` / `initialState`), which is how pinned screens reopen exactly as you left them.
- **22 components, one grammar.** `lib/library.tsx` defines them with `defineComponent` + Zod; `scripts/gen-prompt.ts` turns the library into the system prompt at build time.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

With no API key it runs in **demo mode**: it replays hand-written sample screens (still fully interactive). To ask anything, copy `.env.example` to `.env.local` and set one of:

- `THESYS_API_KEY` for the OpenUI Gateway (`npx @openuidev/cli@latest generate-api-key`)
- `OPENAI_API_KEY`
- `LLM_BASE_URL` + `LLM_API_KEY` + `LLM_MODEL` for any OpenAI-compatible provider (Nebius Token Factory, OpenRouter, Groq...)

```bash
npm test           # 54 tests: money maths, every sample parses and renders, streaming, the chat endpoint
npm run build      # regenerates the system prompt, then builds
```

## Deploy (Cloudflare Pages)

The live site runs on Cloudflare Pages: the app is exported as static files and `/api/*` is served by
Pages Functions (`functions/`) that share one web-standard handler with the Next.js routes (`lib/chat-core.ts`).
The `AI` binding in `wrangler.toml` gives it a live model through **Workers AI** with no API key;
set `THESYS_API_KEY`, `OPENAI_API_KEY` or `LLM_*` as Pages secrets to use another provider instead.

```bash
npm run deploy     # build:pages (static export to ./out) + wrangler pages deploy
```

## Project map

```
lib/chat-core.ts        the chat endpoint: streams OpenUI Lang from the model (or demo samples)
app/api/                Next.js routes (local dev) -> lib/chat-core.ts
functions/api/          Cloudflare Pages Functions (production) -> lib/chat-core.ts
components/App.tsx      ask bar, screen canvas, recent screens, Board, profile
components/screens/     the OpenUI components (core, plan, money)
lib/finance.ts          all money maths, unit tested
lib/library.tsx         createLibrary(...) with every component
lib/prompt-options.ts   preamble, rules and few-shot examples
lib/examples.ts         sample programs: few-shot, demo mode and tests
scripts/gen-prompt.ts   library -> lib/generated/system-prompt.ts
```

## Privacy and limits

No sign-up, no bank connection. History, pins and your profile stay in your browser's local storage. Sumwise helps you think through money decisions; it is not regulated financial advice, and it never invents live exchange or interest rates (it asks you for quotes instead).

## Team

- N-Sol ([@Nsol001](https://x.com/Nsol001)) — solo build

## License

MIT
