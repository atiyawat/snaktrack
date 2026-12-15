# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start the Vite dev server (binds `0.0.0.0`)
- `npm run build` — runs `scripts/seed-demo-data.js` (validates/reshapes `data/snack-requests.json`) then `vite build`
- `npm run generate:data` — regenerates `data/snack-requests.json` with synthetic seed requests via `scripts/generate-snack-requests.js`
- `npm test` — runs `tests/*.test.js` via Node's built-in `node:test` runner (no dependencies, no network access needed/available in this environment)

There is no lint script.

## Architecture

This is a vanilla-JS (ES modules) + Vite single-page app with **no backend and no persistence** — all data is loaded from static JSON and mutated only in memory, so a page refresh resets everything to the seed data (confirmed by the README: "Current local request changes are kept in memory. Refreshing the page reloads the seed data..."). There is no framework (no React, Redux, etc.) despite some misleading artifacts described below.

**Entry flow:** `index.html` → `app/app.module.js` reads `app/config/identity.config.js` (all UI copy/branding, centralized away from logic) and wires together a service and a controller, mounting into `#snack-dashboard`:
- `app/services/snack-requests.service.js` — closure-based in-memory store for the "snack queue" (`getRequests`, `createRequest`, `updateRequestStatus`, etc.), seeded from `data/snack-requests.json`.
- `app/controllers/snack-dashboard.controller.js` — owns all UI state as closure variables (acting user, pagination, review modal, a date override used to simulate "today", a search query, sort state) and re-renders the whole dashboard via full `root.innerHTML` replacement (template-string based, no virtual DOM, no router). HTML templates live in `app/templates/*.html` and are pulled in via Vite's `?raw` import suffix. The admin queue has a case-insensitive, whitespace-trimmed search box (matches requester/ID/snack/department/notes, derived/non-mutating) and a sortable retail-price column.

**Approval logic** lives entirely in `app/services/approval-rules.service.js` (`SNACK_POLICY` + `approveSnackRequest`), replacing an earlier tenure-based budget rule that has been deleted outright (not shadowed, not commented out):
- `SNACK_POLICY.standardCostCap` ($5), `gratitudeDayCostCap` ($7.50), `maxApprovedPerWeek` (1) — named, exported constants, not magic numbers.
- `isGratitudeAlignmentDay(dateOnly)` computes the third Thursday of the month from the date itself (any weekday's third occurrence always falls on the 15th–21st) — never hardcoded, never reads the system clock. All date-dependent functions take an explicit `YYYY-MM-DD` string argument for this reason.
- `hasGratitudeNote(request)` is a mechanical proxy for "includes a short note": non-empty, trimmed `request.notes`. The note's actual content can't be judged in code.
- `countApprovedInSameWeek` enforces the weekly cap using a Monday-start calendar week, computed purely from `requestedAt` strings (no external clock).
- `data/employee-start-dates.json` and `data/snack-budget-overrides.json` are now unused by approval logic — the former was the old tenure rule's input, the latter was already-dead legacy per-department overrides marked unused in its own `notes` field.
- The policy is also documented in plain language in `docs/snack-budget-policy.md` (status: CURRENT) and in `README.md`.
- Covered by `tests/approval-rules.service.test.js` (`npm test`): the $5 cap, `thirdThursday` day-detection (via an independent oracle, not a re-statement of the production day-range check), and the Gratitude Alignment Day uplift as a full conjunction (day AND price AND note, with each condition's negation tested separately).

**Request states:** Pending, Approved, Rejected, Needs Override (also called Budget Variance / Snack Exposure Exception) — this is a pre-existing status taxonomy still used by seed data; the current rule never produces `needs-override` itself. Requester intake only checks a broad retail-price cap; approver review applies the policy above — these are two distinct checks, not duplicates.

## Known gaps (do not treat as bugs to silently "fix" without context)

From `docs/known-issues.md` and code comments — note that `known-issues.md` still describes the old tenure-based split and hasn't been refreshed for the current policy:
- The budget-variance/override warning panel (`app/templates/budget-variance/over-budget-override.html`, slot `[data-budget-warning-slot]`) is rendered but not populated by `renderReviewModal` in the controller — predates the policy rewrite and the new rule no longer produces an override/variance code, so it's unclear whether this panel still has a purpose.
- The `?show=pending|approved|rejected` URL query filter exists in the controller but isn't wired to any UI control yet.
- Requester intake should not leak internal eligibility/budget thresholds through visible copy or form metadata.
- If approvals silently fail, it's usually because the item exceeds `SNACK_POLICY.standardCostCap` (or `gratitudeDayCostCap` without a qualifying note/day) or the requester already has an approved snack this week.

## Dead code — do not build on these

- `components/*.jsx` — unused React-style files; there is no React dependency anywhere in `package.json`/lockfile. `components/RequestFilter.jsx` contains non-compiling placeholder content. Despite README claims, these are not part of the active app.
- `legacy/angular-old/` and `legacy/jquery/` — old framework code, not loaded by `index.html` or any build step.
- `vendor/` — unused jQuery-dependent widgets.
- `scripts/generate-quarterly-pretzel-report.js` — explicitly disabled pending legal review; uses CommonJS `require`, inconsistent with the rest of the ESM codebase.
- `scripts/deploy-to-jeremy-laptop.sh` — a non-functional joke stub, not a real deploy path.

## README

`README.md` is a short, human-facing doc (setup commands, where the logic lives, the snack policy in plain language, and open questions) and should stay in sync with the policy/architecture facts above when either changes.
