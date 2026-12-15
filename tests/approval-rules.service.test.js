import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  approveSnackRequest,
  isGratitudeAlignmentDay,
  SNACK_POLICY,
} from "../app/services/approval-rules.service.js";

function pad(value) {
  return String(value).padStart(2, "0");
}

function dateOnly(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return dateOnly(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

// Computes the real-world third Thursday of a given month independently of
// isGratitudeAlignmentDay's own day-of-month math, so these tests fail if
// that implementation ever drifts from what "third Thursday" actually means
// — rather than quietly agreeing with whatever the code happens to do.
function thirdThursday(year, month) {
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const daysUntilFirstThursday = (4 - firstOfMonth.getUTCDay() + 7) % 7;
  const firstThursdayDate = 1 + daysUntilFirstThursday;

  return dateOnly(year, month, firstThursdayDate + 14);
}

function baseRequest(overrides) {
  return {
    id: "REQ-TEST",
    requester: "Test Employee",
    department: "Testing",
    snack: "Test snack",
    status: "pending",
    ...overrides,
  };
}

describe("$5 standard cost cap", () => {
  test("a snack priced $1 over SNACK_POLICY.standardCostCap is rejected", () => {
    const overCapPrice = SNACK_POLICY.standardCostCap + 1;
    const request = baseRequest({
      itemCost: overCapPrice,
      requestedAt: dateOnly(2026, 6, 1),
    });

    const result = approveSnackRequest(request, []);

    assert.equal(
      result.ok,
      false,
      `a $${overCapPrice} snack must be rejected: it is $1 over the $${SNACK_POLICY.standardCostCap} standard cap`,
    );
    assert.equal(result.code, "exceeds-cost-cap");
  });
});

describe("thirdThursday (Gratitude Alignment Day detection)", () => {
  test("the real third Thursday is recognized, across several unrelated months", () => {
    const samples = [
      [2026, 1],
      [2026, 5],
      [2026, 11],
      [2027, 3],
      [2030, 7],
    ];

    for (const [year, month] of samples) {
      const date = thirdThursday(year, month);

      assert.equal(
        isGratitudeAlignmentDay(date),
        true,
        `${date} is the real third Thursday of ${year}-${pad(month)} and must be recognized as Gratitude Alignment Day`,
      );
    }
  });

  test("the second and fourth Thursdays of the month are not Gratitude Alignment Day", () => {
    const third = thirdThursday(2026, 9);
    const second = addDays(third, -7);
    const fourth = addDays(third, 7);

    assert.equal(
      isGratitudeAlignmentDay(second),
      false,
      `${second} is the second Thursday of its month, not the third`,
    );
    assert.equal(
      isGratitudeAlignmentDay(fourth),
      false,
      `${fourth} is the fourth Thursday of its month, not the third`,
    );
  });

  test("a non-Thursday in the third week is never Gratitude Alignment Day", () => {
    const third = thirdThursday(2026, 9);
    const fridayInSameWeek = addDays(third, 1);

    assert.equal(
      isGratitudeAlignmentDay(fridayInSameWeek),
      false,
      `${fridayInSameWeek} falls in the third week of its month but is a Friday, not a Thursday`,
    );
  });
});

describe("Gratitude Alignment Day uplift — full gate", () => {
  const gratitudeDay = thirdThursday(2026, 9);
  const ordinaryDay = addDays(gratitudeDay, -7);
  const realNote = "I genuinely love the people on my team and the free coffee on Fridays.";
  const upliftPrice = SNACK_POLICY.gratitudeDayCostCap;
  const overUpliftPrice = SNACK_POLICY.gratitudeDayCostCap + 1;

  test("right day + price within uplift + a real note -> approved", () => {
    const request = baseRequest({
      itemCost: upliftPrice,
      requestedAt: gratitudeDay,
      notes: realNote,
    });

    const result = approveSnackRequest(request, []);

    assert.equal(
      result.ok,
      true,
      `a $${upliftPrice} snack on Gratitude Alignment Day with a real note should be approved under the $${SNACK_POLICY.gratitudeDayCostCap} uplift`,
    );
  });

  test("right day + price within uplift but no note -> rejected", () => {
    const request = baseRequest({ itemCost: upliftPrice, requestedAt: gratitudeDay });

    const result = approveSnackRequest(request, []);

    assert.equal(
      result.ok,
      false,
      `without a note the uplift never applies, so a $${upliftPrice} snack must fall back to the $${SNACK_POLICY.standardCostCap} standard cap and be rejected`,
    );
  });

  test("right day + price within uplift but a blank note -> rejected", () => {
    const request = baseRequest({ itemCost: upliftPrice, requestedAt: gratitudeDay, notes: "   " });

    const result = approveSnackRequest(request, []);

    assert.equal(
      result.ok,
      false,
      "a whitespace-only note does not count as a real note, so the uplift must not apply",
    );
  });

  test("wrong day + price within uplift + a real note -> rejected", () => {
    const request = baseRequest({
      itemCost: upliftPrice,
      requestedAt: ordinaryDay,
      notes: realNote,
    });

    const result = approveSnackRequest(request, []);

    assert.equal(
      result.ok,
      false,
      `${ordinaryDay} is not Gratitude Alignment Day, so a $${upliftPrice} snack must still be held to the $${SNACK_POLICY.standardCostCap} standard cap`,
    );
  });

  test("right day + a real note but price above the uplift -> rejected", () => {
    const request = baseRequest({
      itemCost: overUpliftPrice,
      requestedAt: gratitudeDay,
      notes: realNote,
    });

    const result = approveSnackRequest(request, []);

    assert.equal(
      result.ok,
      false,
      `even on Gratitude Alignment Day with a note, a $${overUpliftPrice} snack exceeds the $${SNACK_POLICY.gratitudeDayCostCap} uplift cap and must be rejected`,
    );
  });
});
