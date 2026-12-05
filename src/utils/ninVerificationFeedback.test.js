import test from "node:test";
import assert from "node:assert/strict";
import { getNinVerificationFeedback } from "./ninVerificationFeedback.js";

test("accepts an already verified NIN", () => {
  assert.deepEqual(getNinVerificationFeedback({
    success: true,
    message: "NIN is already verified",
    data: { ninVerified: true, ninVerifiedAt: "2026-12-04T07:53:11.562Z" },
  }), { verified: true, message: "Your NIN is already verified. You can continue." });
});

test("explains the first name mismatch and remaining attempts", () => {
  const result = getNinVerificationFeedback({
    success: false,
    message: "NIN details were saved, but the name does not match. Use the reverify NIN endpoint after correcting your profile name.",
    data: { ninVerified: false, reverifyAttemptsRemaining: 2 },
  });
  assert.equal(result.verified, false);
  assert.match(result.message, /Correct your profile name/);
  assert.match(result.message, /2 re-verification attempts left/);
  assert.equal(result.canReverify, true);
  assert.equal(result.attemptsRemaining, 2);
  assert.equal(result.reason, "name_mismatch");
});

test("does not treat an already saved NIN as verified", () => {
  const result = getNinVerificationFeedback({
    response: { data: { success: false, message: "NIN details are already saved. Use the reverify NIN endpoint." } },
  });
  assert.equal(result.verified, false);
  assert.match(result.message, /already on file/);
  assert.equal(result.canReverify, true);
  assert.equal(result.reason, "saved_nin");
});

test("uses singular wording for one attempt", () => {
  const result = getNinVerificationFeedback({
    success: false,
    message: "NIN details do not match your profile. You have one reverify attempt remaining.",
    data: { ninVerified: false, reverifyAttemptsRemaining: 1 },
  });
  assert.match(result.message, /1 re-verification attempt left/);
  assert.equal(result.attemptsRemaining, 1);
});

test("recheck 409 directs the user to submit a NIN first", () => {
  const result = getNinVerificationFeedback({ response: { status: 409, data: { success: false } } }, { reverify: true });
  assert.equal(result.verified, false);
  assert.equal(result.canReverify, undefined);
  assert.equal(result.reason, "missing_nin");
  assert.match(result.message, /Enter your NIN/);
});

test("initial NIN submission 409 does not claim that no NIN is saved", () => {
  const result = getNinVerificationFeedback({
    response: { status: 409, data: { success: false, message: "NIN details are already saved. Use the reverify NIN endpoint." } },
  });
  assert.equal(result.canReverify, true);
  assert.match(result.message, /already on file/);
});

test("unknown initial NIN submission 409 does not offer recheck", () => {
  const result = getNinVerificationFeedback({
    response: { status: 409, data: { success: false, message: "Conflict" } },
  });
  assert.equal(result.canReverify, undefined);
  assert.match(result.message, /couldn't verify/);
});

test("an already-attempted NIN request directs the user to support", () => {
  const result = getNinVerificationFeedback({
    response: {
      status: 409,
      data: {
        success: false,
        message: "A NIN verification request has already been attempted. Contact customer support.",
      },
    },
  });
  assert.equal(result.verified, false);
  assert.equal(result.canReverify, undefined);
  assert.equal(result.reason, "support");
  assert.match(result.message, /contact customer support/);
});

test("recheck 422 keeps the recheck action available", () => {
  const result = getNinVerificationFeedback({ response: { status: 422, data: { success: false, data: { reverifyAttemptsRemaining: 1 } } } });
  assert.equal(result.canReverify, true);
  assert.equal(result.attemptsRemaining, 1);
});

test("failed recheck after correcting a name directs the user to support", () => {
  const result = getNinVerificationFeedback({
    response: {
      status: 422,
      data: { success: false, data: { reverifyAttemptsRemaining: 1 } },
    },
  }, { reverify: true });
  assert.equal(result.reason, "name_mismatch");
  assert.equal(result.canReverify, false);
  assert.match(result.message, /chat with support/);
});

test("recheck 423 ends the flow with support guidance", () => {
  const result = getNinVerificationFeedback({ response: { status: 423, data: { success: false, message: "Recheck limit reached" } } });
  assert.equal(result.verified, false);
  assert.equal(result.canReverify, undefined);
  assert.match(result.message, /contact support/);
});
