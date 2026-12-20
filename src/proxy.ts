import { NextRequest, NextResponse } from "next/server";
// Carry authoritative request context into the frozen route(fn) helper.
// Always overwrite client-supplied internal headers. No auth redirects.
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  // Next normalizes loopback URLs to localhost internally. Keep the actual
  // request Host so 127.0.0.1 and localhost remain distinct browser origins.
  const origin = new URL(request.nextUrl.origin);
  const host = request.headers.get("host");
  if (host) origin.host = host;
  headers.set("x-firstearn-method", request.method);
  headers.set("x-firstearn-origin", origin.origin);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: "/api/v1/:path*" };
