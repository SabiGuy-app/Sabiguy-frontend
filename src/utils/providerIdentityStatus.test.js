import assert from "node:assert/strict";
import test from "node:test";
import { getProviderIdentityStatus } from "./providerIdentityStatus.js";

test("provider identity stays pending until both NIN and face are saved", () => {
  assert.equal(getProviderIdentityStatus({ data: { ninVerified: false } }), "nin_pending");
  assert.equal(getProviderIdentityStatus({ data: { ninVerified: true } }), "face_pending");
  assert.equal(getProviderIdentityStatus({ data: { ninVerified: true, facialCapture: "face.jpg" } }), "complete");
  assert.equal(getProviderIdentityStatus({ data: { ninVerified: true, facialCaptureUrl: "face.jpg" } }), "complete");
});
