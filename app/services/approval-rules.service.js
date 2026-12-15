import { identityCopy } from "../config/identity.config.js";

export const SNACK_POLICY = Object.freeze({
  standardCostCap: 5,
  gratitudeDayCostCap: 7.5,
  maxApprovedPerWeek: 1,
});

export function approveSnackRequest(request, requesterHistory = []) {
  if (!request) {
    return {
      ok: false,
      code: "request-not-found",
      status: "pending",
      message: identityCopy.notices.notFound,
    };
  }

  const itemCost = Number(request.itemCost || 0);
  const costCap = getCostCapForRequest(request);

  if (itemCost > costCap) {
    return {
      ok: false,
      code: "exceeds-cost-cap",
      status: "pending",
      message: identityCopy.notices.exceedsCostCap(request, costCap),
      costCap,
    };
  }

  const approvedThisWeek = countApprovedInSameWeek(request, requesterHistory);

  if (approvedThisWeek >= SNACK_POLICY.maxApprovedPerWeek) {
    return {
      ok: false,
      code: "weekly-limit-reached",
      status: "pending",
      message: identityCopy.notices.weeklyLimitReached(request),
    };
  }

  return {
    ok: true,
    status: "approved",
    message: identityCopy.notices.success(request),
  };
}

export function getCostCapForRequest(request) {
  return isGratitudeAlignmentDay(request.requestedAt) && hasGratitudeNote(request)
    ? SNACK_POLICY.gratitudeDayCostCap
    : SNACK_POLICY.standardCostCap;
}

// The third Thursday of any month always falls between the 15th and 21st,
// so this checks that range instead of hardcoding a specific date.
export function isGratitudeAlignmentDay(dateOnly) {
  const date = parseDateOnly(dateOnly);
  const dayOfMonth = date.getUTCDate();

  return date.getUTCDay() === 4 && dayOfMonth >= 15 && dayOfMonth <= 21;
}

// A note's content (whether it's really about what the requester loves about
// working here) can't be judged in code — presence of a non-empty note is
// the mechanical proxy for "includes a short note."
export function hasGratitudeNote(request) {
  return Boolean(request.notes && request.notes.trim());
}

export function countApprovedInSameWeek(request, requesterHistory) {
  return requesterHistory.filter(
    (other) =>
      other.id !== request.id &&
      other.status === "approved" &&
      isSameWeek(other.requestedAt, request.requestedAt),
  ).length;
}

function isSameWeek(dateOnlyA, dateOnlyB) {
  return startOfWeek(dateOnlyA).getTime() === startOfWeek(dateOnlyB).getTime();
}

// Monday-start calendar week, derived purely from the given date string.
function startOfWeek(dateOnly) {
  const date = parseDateOnly(dateOnly);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;

  date.setUTCDate(date.getUTCDate() - daysSinceMonday);

  return date;
}

function parseDateOnly(value) {
  return new Date(`${value}T12:00:00Z`);
}
