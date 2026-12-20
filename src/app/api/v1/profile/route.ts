import { actor, db, ok, route } from "@/server/core/http";
import { profileFor } from "@/server/core/identity";
import { body, profileSchema } from "@/server/core/validation";
export function POST(request: Request) {
  return route(async () => {
    const user = await actor("student");
    const { skills } = await body(request, profileSchema);
    const { error } = await db().from("profiles").update({ skills }).eq("id", user.id);
    if (error) throw error;
    return ok(await profileFor(user.id));
  });
}
