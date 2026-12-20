import assert from "node:assert/strict";
import { test } from "node:test";
import { validateOrigin } from "../../src/server/core/origin.ts";
test("mutations require exact same origin, including scheme and port", () => {
  const expected = "http://127.0.0.1:3000";
  for (const origin of [null, "null", "https://evil.test", "http://localhost:3000", "http://127.0.0.1:4310"]) {
    assert.throws(() => validateOrigin("POST", origin, expected, null), { status: 403 });
  }
  assert.doesNotThrow(() => validateOrigin("POST", expected, expected, "same-origin"));
  assert.doesNotThrow(() => validateOrigin("GET", null, expected, null));
  assert.throws(() => validateOrigin("GET", null, expected, "cross-site"), { status: 403 });
});
