import { actor, ok, route } from "@/server/core/http"
import { latestProof } from "@/server/skills/proofs"
import { listGigs } from "@/server/core/catalog"
import { matchGig } from "@/server/skills/rules"

export async function GET() {
  return route(async () => {
    const user = await actor("student")
    const [gigs, proof] = await Promise.all([listGigs(user), latestProof(user.id)])
    return ok(gigs.map(gig => matchGig(gig, proof, user.firstEligible)))
  })
}
