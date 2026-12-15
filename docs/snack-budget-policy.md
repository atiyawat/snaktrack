# Snack Budget Policy Notes

Status: CURRENT

The approval rule lives entirely in `app/services/approval-rules.service.js`
(`SNACK_POLICY` and `approveSnackRequest`). This doc describes what that code
implements; it does not add any rule of its own.

## The policy

- A snack may cost up to $5.00 (`SNACK_POLICY.standardCostCap`).
- Each person may have one **approved** snack per calendar week
  (`SNACK_POLICY.maxApprovedPerWeek`). The week is Monday-start, computed from
  the request's own `requestedAt` date.
- On the third Thursday of the month — Gratitude Alignment Day — the cap rises
  to $7.50 (`SNACK_POLICY.gratitudeDayCostCap`), provided the request includes
  a short note on what the requester loves most about working here.

## Implementation notes / deliberate assumptions

- "Third Thursday" is computed from the date (any Thursday falling on the
  15th–21st of its month), not hardcoded to a specific calendar date.
- A note's actual content can't be judged in code. `hasGratitudeNote` checks
  only that `notes` is present and non-blank — presence, not topic, is the
  mechanical proxy for "includes a short note."
- The requester-intake retail-price cap (a separate, broader check at request
  submission time) is unrelated to this policy and is not changed by it.

## Removed

The previous tenure-based budget ($10 / $20 / $30 by employee start date) has
been deleted outright, not shadowed. `data/employee-start-dates.json` is no
longer read by any approval logic.
