import "server-only";
import { headers } from "next/headers";
import { ZodError } from "zod";
import { HttpError } from "./errors";
import { validateOrigin } from "./origin";
export { fail } from "./errors";
export { actor } from "./identity";
export { db } from "./supabase";
export function ok<T>(data: T): Response {
  return Response.json({ data }, { status: 200, headers: { "Cache-Control": "private, no-store" } });
}
export async function route(fn: () => Promise<Response>): Promise<Response> {
  try {
    const h = await headers();
    const method = h.get("x-firstearn-method"), expected = h.get("x-firstearn-origin");
    if (!method || !expected) throw new Error("Missing API request context");
    validateOrigin(method, h.get("origin"), expected, h.get("sec-fetch-site"));
    return await fn();
  } catch (error) {
    let status = 500, code = "INTERNAL", message = "An internal error occurred.";
    if (error instanceof HttpError) ({ status, code, message } = error);
    else if (error instanceof ZodError || error instanceof SyntaxError) {
      status = 400; code = "INVALID"; message = "Invalid request fields or JSON.";
    } else if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      status = 409; code = "DUPLICATE"; message = "This record already exists.";
    }
    return Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "private, no-store" } });
  }
}
