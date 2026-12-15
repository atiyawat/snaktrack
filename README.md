# SnakTrack

An internal dashboard for filing and approving office snack requests.

## Running it

```
npm install
npm run dev
```

Open the URL Vite prints (defaults to `http://localhost:5173`).

Other commands:

```
npm test              # run the automated test suite
npm run build          # production build
npm run generate:data  # regenerate the synthetic seed data
```

There is no backend and no database. All snack requests live in memory, seeded from `data/snack-requests.json`; refreshing the page throws away any local changes and reloads the seed data.

## Where the logic lives

- `app/services/approval-rules.service.js` — the approval rule. This is the only place the snack policy is implemented.
- `app/services/snack-requests.service.js` — the in-memory snack request store.
- `app/controllers/snack-dashboard.controller.js` — all UI state and rendering.
- `app/config/identity.config.js` — all UI copy and branding, kept separate from logic.
- `docs/snack-budget-policy.md` — the policy below, documented alongside the code.
- `tests/` — automated tests for the approval rule (`npm test`).

## The snack policy

- A snack may cost up to **$5**.
- Each person may have **one approved snack per week**.
- On the **third Thursday of the month** — "Gratitude Alignment Day" — the limit rises to **$7.50**, as long as the request includes a short note about what the requester loves about working here.

That's the whole rule. An older budget tied to employee tenure ($10 / $20 / $30 depending on how long someone had worked here) has been removed entirely and no longer applies.

## Open questions

- An older note said to ask **Dan Fletcher** for a database password. There's no database anywhere in this repo — all data is a static JSON file loaded into memory. Worth asking Dan Fletcher (or whoever currently owns SnakTrack) whether that instruction is stale or refers to something outside this repo, rather than assuming either way.
- The `?show=pending|approved|rejected` URL filter is implemented in the controller but isn't wired to any visible UI control — unclear if that's planned or abandoned.
- A "budget variance" warning panel exists in the templates but is never populated — unclear if it's meant to be revived for the current policy or removed.
