import assert from "node:assert/strict";
import test from "node:test";
import { getNinVerificationFeedback } from "./ninVerificationFeedback.js";

const mismatch = (attemptsRemaining) => ({
  response: {
    status: 422,
    data: {
      success: false,
      message: "NIN details were saved, but the name does not match. Use the reverify NIN endpoint after correcting your profile name.",
      data: { reverifyAttemptsRemaining: attemptsRemaining },
    },
  },
});

test("initial name mismatch exposes the server's two remaining rechecks", () => {
  const feedback = getNinVerificationFeedback({
    response: {
      status: 422,
      data: {
        success: false,
        message: "NIN details were saved, but the name does not match. Use the reverify NIN endpoint after correcting your profile name.",
        data: { ninVerified: false, reverifyAttemptsRemaining: 2 },
      },
    },
  });
  assert.equal(feedback.reason, "name_mismatch");
  assert.equal(feedback.canReverify, true);
  assert.equal(feedback.attemptsRemaining, 2);
  assert.match(feedback.message, /2 re-verification attempts left/);
});

test("an invalid NIN never opens the name-correction flow", () => {
  for (const message of ["Invalid NIN supplied", "NIN not found", "No matching NIN record found", "NIN does not match any record"]) {
    const feedback = getNinVerificationFeedback({
      response: { status: 422, data: { success: false, message, data: { reverifyAttemptsRemaining: 2 } } },
    });
    assert.equal(feedback.reason, "invalid_nin");
    assert.equal(feedback.canReverify, false);
    assert.match(feedback.message, /Check the number and try again/);
  }
});

test("an ambiguous initial 422 does not claim the profile name is wrong", () => {
  const feedback = getNinVerificationFeedback(mismatch(2));
  assert.notEqual(feedback.reason, "name_mismatch");
  assert.equal(feedback.canReverify, undefined);
});

test("a generic verification failure does not claim the NIN is absent", () => {
  const feedback = getNinVerificationFeedback({ response: { status: 503, data: { message: "Could not verify your NIN" } } });
  assert.notEqual(feedback.reason, "invalid_nin");
  assert.match(feedback.message, /Check the number and try again/);
});

test("a failed recheck reports one remaining attempt and allows name correction", () => {
  const feedback = getNinVerificationFeedback(mismatch(1), { reverify: true });
  assert.equal(feedback.canReverify, true);
  assert.equal(feedback.attemptsRemaining, 1);
  assert.match(feedback.message, /1 re-verification attempt left/);
  assert.match(feedback.message, /Correct your profile name/);
});

test("zero remaining attempts and the server lock both block rechecks", () => {
  for (const response of [mismatch(0), { response: { status: 423, data: { success: false } } }]) {
    const feedback = getNinVerificationFeedback(response, { reverify: true });
    assert.equal(feedback.reason, "support");
    assert.equal(feedback.canReverify, false);
    assert.equal(feedback.attemptsRemaining, 0);
  }
});

test("a missing saved NIN does not report an attempt count", () => {
  const feedback = getNinVerificationFeedback({ response: { status: 409, data: { success: false } } }, { reverify: true });
  assert.equal(feedback.reason, "missing_nin");
  assert.equal(feedback.attemptsRemaining, undefined);
});

test("already verified succeeds without consuming an attempt", () => {
  const feedback = getNinVerificationFeedback({ success: true, data: { ninVerified: true } }, { reverify: true });
  assert.equal(feedback.verified, true);
});
