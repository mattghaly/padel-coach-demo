# Zone Coach (demo)

A demo web app: an AI (artificial intelligence) padel coach that works from court position only.

**All sessions in this app are invented demo data. No real player was measured.**

## What is here so far (Phase 1: data and rules)

- `data/` - five invented weekly sessions of one "Demo Player". `zone` is the player, `zone2` the partner.
- `lib/tactics.ts` - the rules that turn a session into a report (a TypeScript version of the Python program `tactics.py`).
- `reference/` - a copy of the Python rules, and the script that made the data and the expected results.
- `tests/` - checks that both versions give the same numbers.

## Run the checks

    npm install
    npm test
