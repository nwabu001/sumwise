# Sumwise: notes for Claude Code

Sumwise is a Next.js 16 + React 19 app built on OpenUI (`@openuidev/react-lang`).
The model answers money questions in OpenUI Lang; components in `components/screens/`
render them and do every calculation with `lib/finance.ts`.

## Commands
- `npm install`, then `npm run dev` (port 3000). No key = demo mode.
- `npm test` (vitest, 47 tests) and `npm run typecheck` must pass before any push.
- `npm run build` runs `npm run gen` first (regenerates `lib/generated/system-prompt.ts`).
  If you change a component's props or description, run `npm run gen` and commit the result;
  a test fails when the generated prompt is out of date.

## Rules for changes
- Never let the model compute money figures; add maths to `lib/finance.ts` with a test.
- New component: define it with `defineComponent` + Zod (`zod/v4`), add it to `lib/library.tsx`,
  add a sample program to `lib/examples.ts` (it is parsed and rendered by the tests).
- Keep the first statement of every program `root = Screen(...)` so streaming shows the shell first.

---

## Deploy
- Hosted on Cloudflare Pages (project `sumwise`, https://sumwise-165.pages.dev).
- `npm run deploy` = `npm run build:pages` (static export to `./out`, `app/api` parked while it runs)
  + `wrangler pages deploy`. `/api/*` in production is `functions/api/*`, which calls `lib/chat-core.ts`,
  the same handler as the Next.js routes. Keep the two in step by changing `lib/chat-core.ts` only.
- Model: the `AI` binding in `wrangler.toml` (Workers AI, `WORKERS_AI_MODEL` to override). A key set as a
  Pages secret (`THESYS_API_KEY`, `OPENAI_API_KEY`, or `LLM_BASE_URL` + `LLM_API_KEY` + `LLM_MODEL`) wins.
- Code lives on Codeberg: https://codeberg.org/nwabu001/sumwise
