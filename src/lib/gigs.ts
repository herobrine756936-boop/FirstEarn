import type { Format } from "./formats";
// FirstEarn v1. Browser-safe. B1 maintains this file after team approval.
export type Role = "student" | "employer";
export type Skill = "html" | "css" | "javascript";
export type StudentDetails = {
  name: string;
  email: string;
  college: string;
  course: string;
  bio: string;
  projects: { title: string; url: string }[];
};
export type Me = Partial<StudentDetails> & {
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
export type Attachment = { ext: string; data: string };
export type Solution = {
  file?: Attachment;
  text: string;
  image?: string;
  clip?: string;
};
export type NewGig = {
  resource?: string;
  requestId?: string;
  deliveryDays?: number;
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
  reviewBy?: string;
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
export type Proof = {
  scores?: Record<string, number>;
  mistakes?: Record<string, string[]>;
  passed: string[];
  gaps: string[];
  feedback: string;
};
export type Match = {
  gigId: string;
  percent: number;
  missing: string[];
  eligible: boolean;
  reason: string;
};
export type Stage =
  | "applied"
  | "rejected"
  | "hired"
  | "revision"
  | "submitted"
  | "paid";
export type Receipt = {
  id: string;
  amountInr: number;
  simulated: true;
  paidAt: string;
};
export type Entry = {
  scores?: Record<string, number>;
  mark?: "new" | "reviewed" | "shortlisted";
  feedback?: string;
  version?: number;
  attachment?: string;
  due?: string;
  reported?: boolean;
  offer?: {
    message: string;
    amount: number;
    status: "pending" | "accepted" | "declined";
  };
  clipKind?: "audio" | "video";
  pitch?: Pitch;
  solution?: Solution;
  id: string;
  gigId: string;
  alias: string;
  relevantSkills?: string[];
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
    register: (email: string, password: string, name: string, role: string) =>
      call<Me>("/register", { email, password, name, role }),
    login: (email: string, password: string) =>
      call<Me>("/login", { email, password }),
    logout: () => call<{ ok: true }>("/logout", {}),
    me: () => call<Me>("/me"),
    editStudent: (details: StudentDetails & { password: string }) =>
      call<Me>("/student", details),
    profile: (skills: string[]) => call<Me>("/profile", { skills }),
    gigs: () => call<Gig[]>("/gigs"),
    edit: (id: string, gig: NewGig) =>
      call<Gig>("/gigs/" + key(id) + "/edit", gig),
    cancel: (id: string) =>
      call<{ ok: true }>("/gigs/" + key(id) + "/cancel", {}),
    extend: (id: string, deadline: string) =>
      call<Gig>("/gigs/" + key(id) + "/extend", { deadline }),
    download: (id: string) =>
      call<Attachment>("/applications/" + key(id) + "/download"),
    mark: (id: string, mark: Entry["mark"]) =>
      call<Entry>("/applications/" + key(id) + "/mark", { mark }),
    deliver: (id: string, workUrl: string, file?: Attachment) =>
      call<Entry>("/applications/" + key(id) + "/deliver", { workUrl, file }),
    revision: (id: string, message: string) =>
      call<Entry>("/applications/" + key(id) + "/revision", { message }),
    replace: (id: string, solution: Solution) =>
      call<Entry>("/applications/" + key(id) + "/replace", { solution }),
    report: (id: string) =>
      call<Entry>("/applications/" + key(id) + "/report", {}),
    offer: (id: string, message: string, amount: number) =>
      call<Entry>("/applications/" + key(id) + "/offer", { message, amount }),
    respond: (id: string, status: string) =>
      call<Entry>("/applications/" + key(id) + "/respond", { status }),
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
    award: (id: string, version?: number) =>
      call<Entry>("/applications/" + key(id) + "/award", { version }),
    clip: (id: string) => call<string>("/applications/" + key(id) + "/clip"),
    mine: () => call<Entry[]>("/applications"),
    applicants: (gigId: string) =>
      call<Entry[]>("/gigs/" + key(gigId) + "/applicants"),
    hire: (id: string) => call<Entry>("/applications/" + key(id) + "/hire", {}),
    reject: (id: string) =>
      call<Entry>("/applications/" + key(id) + "/reject", {}),
    submit: (id: string, workUrl: string) =>
      call<Entry>("/applications/" + key(id) + "/submit", { workUrl }),
    approve: (id: string, version?: number) =>
      call<Entry>("/applications/" + key(id) + "/approve", { version }),
  };
}
export const api = makeApi();
