import { actor, ok, route } from "@/server/core/http"
import { latestProof } from "@/server/skills/proofs"

export async function GET() {
  return route(async () => {
    const user = await actor("student")
    return ok(await latestProof(user.id))
  })
}
