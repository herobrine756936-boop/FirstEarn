import test from "node:test"
import assert from "node:assert/strict"
import { registerHooks } from "node:module"

// Node tests run outside Next's server component environment.
const marker = registerHooks({
  resolve(name, context, next) {
    return name === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(name, context)
  },
})
const { grade, matchGig, questions } = await import("./rules.ts")
marker.deregister()

const gig = { id: "demo", status: "open", skills: ["html", "css"], firstOnly: true }
const retry = grade({ q1: 0, q2: 1, q3: 1 })

test("public questions contain no grading key", () => {
  for (const q of questions) assert.deepEqual(Object.keys(q), ["id", "skill", "prompt", "options"])
})

test("missing proof and all wrong", () => {
  const wrong = grade({ q1: 2, q2: 0, q3: 2 })
  assert.deepEqual(wrong.passed, [])
  assert.deepEqual(wrong.gaps, ["html", "css", "javascript"])
  for (const proof of [null, wrong]) {
    const match = matchGig(gig, proof, true)
    assert.equal(match.percent, 0)
    assert.equal(match.eligible, false)
    assert.deepEqual(match.missing, gig.skills)
  }
})

test("CSS gap gives 50%, retry gives 100%", () => {
  const partial = grade({ q1: 0, q2: 2, q3: 1 })
  assert.match(partial.feedback, /wrap/)
  const before = matchGig(gig, partial, true)
  assert.deepEqual(before.missing, ["css"])
  assert.equal(before.percent, 50)
  assert.equal(before.eligible, false)
  assert.equal(matchGig({ ...gig, skills: [...gig.skills, "javascript"] }, partial, true).percent, 67)
  const after = matchGig(gig, retry, true)
  assert.equal(after.percent, 100)
  assert.equal(after.eligible, true)
})

test("payment and status independently block perfect matches", () => {
  assert.equal(matchGig(gig, retry, false).eligible, false)
  assert.equal(matchGig({ ...gig, firstOnly: false }, retry, false).eligible, true)
  for (const status of ["assigned", "completed"]) {
    assert.equal(matchGig({ ...gig, status }, retry, true).eligible, false)
  }
})
