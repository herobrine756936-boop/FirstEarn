import "server-only";
import type { Gig, Me, NewGig } from "@/lib/gigs";
import { db } from "./supabase";
import { actor } from "./identity";
import { fail } from "./errors";
import { newGigSchema, skillsSchema } from "./validation";
import { z } from "zod";
const columns = "id,title,description,amount_inr,skills,first_only,status,employer:profiles!gigs_employer_id_fkey(name)";
const storedGig = z.object({
  id: z.string(), title: z.string(), description: z.string(), amount_inr: z.number(),
  skills: skillsSchema, first_only: z.boolean(), status: z.enum(["open", "assigned", "completed"]),
  employer: z.object({ name: z.string() }),
});
function toGig(row: unknown): Gig {
  const parsed = storedGig.safeParse(row);
  if (!parsed.success) throw new Error("Invalid stored gig");
  const g = parsed.data;
  return { id: g.id, title: g.title, description: g.description, amountInr: g.amount_inr,
    skills: g.skills, firstOnly: g.first_only, status: g.status, company: g.employer.name };
}
export async function listGigs(user: Me): Promise<Gig[]> {
  let query = db().from("gigs").select(columns).order("created_at", { ascending: false });
  if (user.role === "employer") query = query.eq("employer_id", user.id);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(toGig);
}
export async function getGig(id: string): Promise<Gig> {
  const user = await actor();
  if (!z.uuid().safeParse(id).success) fail(404, "NOT_FOUND", "Gig not found.");
  const { data, error } = await db().from("gigs").select(`${columns},employer_id`).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) fail(404, "NOT_FOUND", "Gig not found.");
  if (user.role === "employer" && data.employer_id !== user.id) fail(403, "FORBIDDEN", "You do not own this gig.");
  return toGig(data);
}
export async function createGig(user: Me, input: NewGig): Promise<Gig> {
  if (user.role !== "employer") fail(403, "FORBIDDEN", "Only employers can post gigs.");
  const g = newGigSchema.parse(input);
  const { data, error } = await db().from("gigs").insert({ employer_id: user.id,
    title: g.title, description: g.description, amount_inr: g.amountInr, skills: g.skills,
    first_only: g.firstOnly, status: "open" }).select(columns).single();
  if (error) throw error;
  return toGig(data);
}
