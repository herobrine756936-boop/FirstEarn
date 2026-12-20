import { ok, route, fail } from "@/server/core/http";
import { session } from "@/server/core/supabase";
import { profileFor } from "@/server/core/identity";
import { body, loginSchema } from "@/server/core/validation";
export function POST(request: Request) {
  return route(async () => {
    const input = await body(request, loginSchema);
    const auth = await session();
    const { data, error } = await auth.auth.signInWithPassword(input);
    if (error || !data.user) {
      if (error?.status && error.status >= 500) throw error;
      fail(401, "AUTH", "Invalid email or password.");
    }
    try { return ok(await profileFor(data.user.id)); }
    catch (error) { await auth.auth.signOut({ scope: "local" }); throw error; }
  });
}
