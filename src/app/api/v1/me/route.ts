import { actor, ok, route } from "@/server/core/http";
export function GET() { return route(async () => ok(await actor())); }
