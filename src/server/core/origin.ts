import { fail } from "./errors.ts";
export function validateOrigin(method: string, origin: string | null, expected: string, site: string | null) {
  if (site === "cross-site") fail(403, "FORBIDDEN", "Cross-site API requests are not allowed.");
  if (origin && origin !== expected) fail(403, "FORBIDDEN", "Request origin is not allowed.");
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && origin !== expected) {
    fail(403, "FORBIDDEN", "A same-origin request is required.");
  }
}
