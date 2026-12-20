import { NextRequest, NextResponse } from "next/server";
// Carry authoritative request context into the frozen route(fn) helper.
// Always overwrite client-supplied internal headers. No auth redirects.
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-firstearn-method", request.method);
  headers.set("x-firstearn-origin", request.nextUrl.origin);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: "/api/v1/:path*" };
