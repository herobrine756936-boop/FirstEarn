// Run on Node 24. Use only an isolated test database with fresh accounts.
import assert from "node:assert/strict"
import {makeApi} from "../src/lib/gigs.ts"
const base=process.env.TEST_API||"http://127.0.0.1:4310/api/v1"
const realFetch=globalThis.fetch
let who=""
const jars=new Map()
globalThis.fetch=async(url,init)=>{
 const jar=jars.get(who)||new Map()
 const cookie=[...jar].map(([k,v])=>k+"="+v).join("; ")
 const r=await realFetch(url,{...init,headers:{...init.headers,cookie,origin:new URL(base).origin}})
 for(const s of r.headers.getSetCookie()){
 const pair=s.split(";")[0],i=pair.indexOf("=");jar.set(pair.slice(0,i),pair.slice(i+1))}
 jars.set(who,jar);return r
}
const api=makeApi(base)
const login=async id=>{who=id;return api.login(process.env[id.toUpperCase()+"_EMAIL"]||id+"@demo.test",process.env.TEST_PASSWORD||"demo")}
const bad=(p,status)=>assert.rejects(p,e=>e.status===status)
await bad(api.me(),401)
await login("employer")
const input={title:"Fix a mobile landing page",description:"Make the signup button visible at 360px.",skills:["html","css"],amountInr:500,firstOnly:true}
await bad(api.postGig({...input,amountInr:-1}),400)
const g=await api.postGig(input)
await login("student")
assert.equal((await api.profile(["html","css"])).firstEligible,true)
assert.ok((await api.gigs()).some(x=>x.id===g.id))
await bad(api.postGig(input),403)
assert.equal((await api.questions()).length,3)
await api.assess({q1:0,q2:0,q3:0})
assert.equal((await api.matches()).find(x=>x.gigId===g.id).percent,50)
await bad(api.apply(g.id),409)
await api.assess({q1:0,q2:1,q3:0})
assert.deepEqual((await api.proof()).passed.sort(),["css","html"])
const e=await api.apply(g.id)
await bad(api.apply(g.id),409)
await login("peer")
await api.assess({q1:0,q2:1,q3:1})
const peer=await api.apply(g.id)
await login("other")
await bad(api.applicants(g.id),403)
await bad(api.hire(e.id),403)
who="employer"
const list=await api.applicants(g.id)
assert.equal(list.length,2)
for(const x of list){
 assert.equal(x.studentName,null)
 assert.deepEqual(Object.keys(x).sort(),["alias","gigId","id","proof","receipt","stage","studentName","workUrl"].sort())
}
await bad(api.approve(e.id),409)
assert.equal((await api.hire(e.id)).stage,"hired")
who="peer"
assert.equal((await api.mine()).find(x=>x.id===peer.id).stage,"rejected")
await bad(api.submit(e.id,"https://example.org/"),403)
who="student"
await bad(api.submit(e.id,"http://example.org/"),400)
await api.submit(e.id,"https://example.org/work")
await bad(api.approve(e.id),403)
who="employer"
const paid=await api.approve(e.id)
assert.equal(paid.receipt.amountInr,500)
assert.equal(paid.receipt.simulated,true)
assert.equal((await api.approve(e.id)).receipt.id,paid.receipt.id)
who="student"
assert.equal((await api.me()).firstEligible,false)
assert.equal((await api.mine()).find(x=>x.id===e.id).stage,"paid")
await api.logout();await bad(api.me(),401)
console.log("PASS • four sessions, blind review, role checks, skill gap, ₹500 flow and repeat approval")
