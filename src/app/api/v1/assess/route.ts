import { actor, fail, ok, route } from "@/server/core/http"
import { z } from "zod"
import { grade } from "@/server/skills/rules"
import { saveProof } from "@/server/skills/proofs"

const choice = z.number().int().min(0).max(2)
const assessment = z.object({
  answers: z.object({ q1: choice, q2: choice, q3: choice }).strict(),
}).strict()

export async function POST(request: Request) {
  return route(async () => {
    const user = await actor("student")
    const body = await request.json().catch(() => null)
    const result = assessment.safeParse(body)
    if (!result.success) {
      return fail(400, "INVALID", "Answer q1, q2 and q3 with integers from 0 to 2.")
    }
    const proof = grade(result.data.answers)
    await saveProof(user.id, proof)
    return ok(proof)
  })
}
