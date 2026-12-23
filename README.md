# Padeformance (demo)

A demo web app: an AI (artificial intelligence) padel coach that works from court position only.

**All sessions in this app are invented demo data. No real player was measured.**

- Put it online: [docs/DEPLOY.md](docs/DEPLOY.md)
- What to click and say: [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)

## Where things are

| Folder or file | What it is |
|---|---|
| `app/`, `components/` | the pages and charts |
| `components/session-stage.tsx` | the 3D court that replays a session (animated with GSAP) |
| `components/charts.tsx`, `components/motion.tsx` | the animated charts and small animations |
| `lib/tactics.ts` | the rules that turn a session into a report (same results as the Python program `tactics.py`) |
| `lib/coach.ts` | the rules that find what stands out and choose suggestions |
| `lib/library.ts` | the checked advice library and its sources |
| `lib/number-check.ts` | rejects chat answers with numbers that are not in the reports |
| `lib/prepared.ts` | the prepared chat answers, used when no live AI is connected |
| `lib/prompt.ts` | the rules the chat model must follow |
| `claude-copy/` | the version that runs inside Claude, with the live coach and no key |
| `data/` | the five invented sessions and the prepared explanations |
| `reference/` | a copy of the Python rules, and the script that made the data |
| `tests/` | the automatic checks |

## Run it

    npm install
    npm test
    npm run dev

Build the copy for Claude (one file, `claude-copy/dist/index.html`):

    npm run build:claude

Owner:
