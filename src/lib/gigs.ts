import type { Format } from "./formats";
// FirstEarn v1. Browser-safe. B1 maintains this file after team approval.
export type Role = "student" | "employer";
export type Skill = "html" | "css" | "javascript";
export type Me = {
  id: string;
  name: string;
  role: Role;
  skills: string[];
  profileReady?: boolean;
  firstEligible: boolean;
};
export type Pitch = {
  approach: string;
  days: number;
  sample?: string;
  excerpt?: string;
  clip?: string;
};
export type Solution = { text: string; image?: string; clip?: string };
export type NewGig = {
  format?: Format;
  mode?: "challenge" | "direct";
  deadline?: string;
  title: string;
  description: string;
  amountInr: number;
  skills: string[];
  firstOnly: boolean;
};
export type Gig = NewGig & {
  id: string;
  company: string;
  status: "open" | "assigned" | "completed";
};
export type Question = {
  id: string;
  skill: string;
  prompt: string;
  options: string[];
};
export type Proof = { passed: string[]; gaps: string[]; feedback: string };
export type Match = {
  gigId: string;
  percent: number;
  missing: string[];
  eligible: boolean;
  reason: string;
};
export type Stage = "applied" | "rejected" | "hired" | "submitted" | "paid";
export type Receipt = {
  id: string;
  amountInr: number;
  simulated: true;
  paidAt: string;
};
export type Entry = {
  clipKind?: "audio" | "video";
  pitch?: Pitch;
  solution?: Solution;
  id: string;
  gigId: string;
  alias: string;
  stage: Stage;
  proof: string[];
  studentName: string | null;
  workUrl: string | null;
  receipt: Receipt | null;
};
export type Failure = { error: { code: string; message: string } };
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export function makeApi(base = "/api/v1") {
  async function call<T>(path: string, body?: unknown): Promise<T> {
    const r = await fetch(base + path, {
      method: body === undefined ? "GET" : "POST",
      credentials: "include",
      cache: "no-store",
      ...(body === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
    const j = await r.json();
    if (!r.ok) throw new ApiError(r.status, j.error.code, j.error.message);
    return j.data as T;
  }
  const key = encodeURIComponent;
  return {
    login: (email: string, password: string) =>
      call<Me>("/login", { email, password }),
    logout: () => call<{ ok: true }>("/logout", {}),
    me: () => call<Me>("/me"),
    profile: (skills: string[]) => call<Me>("/profile", { skills }),
    gigs: () => call<Gig[]>("/gigs"),
    postGig: (input: NewGig) => call<Gig>("/gigs", input),
    questions: (all = false) =>
      call<Question[]>(all ? "/questions?all=1" : "/questions"),
    assess: (answers: Record<string, number>, skill?: string) =>
      call<Proof>("/assess", { answers, skill }),
    proof: () => call<Proof | null>("/proof"),
    matches: () => call<Match[]>("/matches"),
    apply: (gigId: string, pitch?: Pitch) =>
      call<Entry>("/applications", { gigId, pitch }),
    enter: (gigId: string, solution: Solution) =>
      call<Entry>("/applications", { gigId, solution }),
    award: (id: string) =>
      call<Entry>("/applications/" + key(id) + "/award", {}),
    clip: (id: string) => call<string>("/applications/" + key(id) + "/clip"),
    mine: () => call<Entry[]>("/applications"),
    applicants: (gigId: string) =>
      call<Entry[]>("/gigs/" + key(gigId) + "/applicants"),
    hire: (id: string) => call<Entry>("/applications/" + key(id) + "/hire", {}),
    reject: (id: string) =>
      call<Entry>("/applications/" + key(id) + "/reject", {}),
    submit: (id: string, workUrl: string) =>
      call<Entry>("/applications/" + key(id) + "/submit", { workUrl }),
    approve: (id: string) =>
      call<Entry>("/applications/" + key(id) + "/approve", {}),
  };
}
export const api = makeApi();
