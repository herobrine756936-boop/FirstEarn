import { actor, ok, route } from "@/server/core/http"
import { questions } from "@/server/skills/rules"

export async function GET() {
  return route(async () => {
    await actor("student")
    return ok(questions)
  })
}
