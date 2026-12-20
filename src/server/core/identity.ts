import "server-only";
import type { Me, Role } from "@/lib/gigs";
import { db, session } from "./supabase";
import { fail } from "./errors";
import { skillsSchema } from "./validation";
export async function profileFor(id: string): Promise<Me> {
  const { data, error } = await db().from("profiles")
    .select("id,name,role,skills,first_eligible").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) fail(403, "FORBIDDEN", "Your account has no provisioned profile. Contact the demo administrator.");
  if (data.role !== "student" && data.role !== "employer") throw new Error("Invalid stored role");
  const skills = skillsSchema.safeParse(data.skills);
  if (!skills.success) throw new Error("Invalid stored profile skills");
  return { id: data.id, name: data.name, role: data.role, skills: skills.data, firstEligible: data.first_eligible };
}
export async function actor(role?: Role): Promise<Me> {
  const auth = await session();
  const { data, error } = await auth.auth.getUser();
  if (error) {
    if (error.status && error.status >= 500) throw error;
    fail(401, "AUTH", "Sign in to continue.");
  }
  if (!data.user) fail(401, "AUTH", "Sign in to continue.");
  const user = await profileFor(data.user.id);
  if (role && user.role !== role) fail(403, "FORBIDDEN", "This action is not available for your role.");
  return user;
}
