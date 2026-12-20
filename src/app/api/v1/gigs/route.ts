import { actor, ok, route } from "@/server/core/http";
import { createGig, listGigs } from "@/server/core/catalog";
import { body, newGigSchema } from "@/server/core/validation";
export function GET() { return route(async () => ok(await listGigs(await actor()))); }
export function POST(request: Request) {
  return route(async () => {
    const user = await actor("employer");
    return ok(await createGig(user, await body(request, newGigSchema)));
  });
}
