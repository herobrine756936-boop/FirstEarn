import { actor, ok, route } from "@/server/core/http";
import { session } from "@/server/core/supabase";
import { body, emptySchema } from "@/server/core/validation";
export function POST(request: Request) {
  return route(async () => {
    await actor(); await body(request, emptySchema);
    const { error } = await (await session()).auth.signOut({ scope: "local" });
    if (error) throw error;
    return ok({ ok: true });
  });
}
