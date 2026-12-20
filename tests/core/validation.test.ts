import assert from "node:assert/strict";
import { test } from "node:test";
import { newGigSchema, profileSchema } from "../../src/server/core/validation.ts";
const gig = { title: "Mobile fix", description: "Fix the layout", skills: ["html", "css"], amountInr: 500, firstOnly: true };
test("rejects invalid integer prices and malformed skills", () => {
  for (const amountInr of [-1, 0, 1.5, 2147483648, NaN, Infinity, "500"]) {
    assert.equal(newGigSchema.safeParse({ ...gig, amountInr }).success, false);
  }
  for (const skills of [[], ["html", "html"], ["sql"], [null]]) {
    assert.equal(newGigSchema.safeParse({ ...gig, skills }).success, false);
  }
  assert.equal(newGigSchema.parse(gig).amountInr, 500);
});
test("client cannot assign company, owner, status or profile privilege fields", () => {
  for (const key of ["company", "employer_id", "status", "id"]) {
    assert.equal(newGigSchema.safeParse({ ...gig, [key]: "forged" }).success, false);
  }
  for (const key of ["role", "firstEligible", "first_eligible", "proof", "company", "id", "name"]) {
    assert.equal(profileSchema.safeParse({ skills: ["html"], [key]: "forged" }).success, false);
  }
  assert.deepEqual(profileSchema.parse({ skills: [] }), { skills: [] });
});
