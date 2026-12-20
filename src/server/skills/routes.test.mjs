import { registerHooks } from "node:module"
import test from "node:test"
import assert from "node:assert/strict"

// Exercise real B1 auth, profile, catalog and HTTP code with in-memory Supabase.
const profile = { id: "student", name: "Demo", role: "student", skills: [], first_eligible: true }
let stored
const headers = new Headers({ "x-firstearn-method": "GET", "x-firstearn-origin": "https://demo.test" })
const client = {
  from(table) {
    return {
      select() { return this },
      eq(column, id) {
        assert.equal(column, table === "profiles" ? "id" : "student_id")
        assert.equal(id, profile.id)
        return this
      },
      maybeSingle() { return { data: table === "profiles" ? profile : stored ?? null } },
      upsert({ student_id, passed, gaps, feedback }, options) {
        assert.equal(table, "proofs")
        assert.equal(student_id, profile.id)
        assert.equal(options.onConflict, "student_id")
        stored = { passed, gaps, feedback }
        return { error: null }
      },
      order() {
        assert.equal(table, "gigs")
        return { data: [{ id: "gig", title: "Demo", description: "Demo", amount_inr: 500,
          skills: ["html", "css"], first_only: true, status: "open", employer: { name: "Club" } }] }
      },
    }
  },
}

test("student routes through B1 with mock storage", async t => {
  globalThis.skillsFixture = { headers, client, profile }
  const stubs = {
    "server-only": "",
    "next/headers": "export const headers = () => globalThis.skillsFixture.headers",
    "./supabase": `export const db = () => globalThis.skillsFixture.client
      export const session = () => ({auth:{getUser:()=>({data:{user:globalThis.skillsFixture.profile}})}})`,
  }
  const hooks = registerHooks({
    resolve(name, ctx, next) {
      if (Object.hasOwn(stubs, name)) {
        return { url: "data:text/javascript," + encodeURIComponent(stubs[name]), shortCircuit: true }
      }
      if (name.startsWith("@/")) name = new URL("../../" + name.slice(2) + ".ts", import.meta.url).href
      if (name.startsWith("./") && ctx.parentURL?.includes("/server/core/") && !name.endsWith(".ts")) name += ".ts"
      return next(name, ctx)
    },
  })
  t.after(() => { hooks.deregister(); delete globalThis.skillsFixture })
  const load = name => import("../../app/api/v1/" + name + "/route.ts")
  const [questions, proof, assess, matches] = await Promise.all(["questions", "proof", "assess", "matches"].map(load))
  const data = async response => {
    const result = await response
    assert.equal(result.status, 200)
    assert.match(result.headers.get("cache-control"), /no-store/)
    return (await result.json()).data
  }
  profile.role = "employer"
  assert.equal((await questions.GET()).status, 403)
  profile.role = "student"
  assert.equal((await data(questions.GET())).length, 3)
  assert.equal(await data(proof.GET()), null)
  headers.set("x-firstearn-method", "POST")
  const submit = answers => assess.POST(new Request("https://demo.test/api/v1/assess", {
    method: "POST", body: JSON.stringify({ answers }),
  }))
  assert.equal((await submit({})).status, 403)
  headers.set("origin", "https://demo.test")
  for (const q2 of [undefined, "1", -1, 3, 1.5]) {
    assert.equal((await submit({ q1: 0, q2, q3: 1 })).status, 400)
  }
  for (const q2 of [0, 1]) {
    headers.set("x-firstearn-method", "POST")
    const result = await data(submit({ q1: 0, q2, q3: 1 }))
    headers.set("x-firstearn-method", "GET")
    assert.deepEqual(await data(proof.GET()), result)
    const [match] = await data(matches.GET())
    assert.equal(match.percent, q2 ? 100 : 50)
    assert.equal(match.eligible, Boolean(q2))
  }
})
