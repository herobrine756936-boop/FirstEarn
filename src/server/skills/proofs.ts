import "server-only"
import type { Proof } from "@/lib/gigs"
import { db, fail } from "@/server/core/http"

export async function latestProof(studentId: string): Promise<Proof | null> {
  const { data, error } = await db().from("proofs")
    .select("passed,gaps,feedback").eq("student_id", studentId).maybeSingle()
  if (error) fail(500, "INTERNAL", "Could not load skill proof.")
  return data
}

export async function saveProof(studentId: string, proof: Proof) {
  const { error } = await db().from("proofs").upsert({
    student_id: studentId, ...proof, updated_at: new Date().toISOString(),
  }, { onConflict: "student_id" })
  if (error) fail(500, "INTERNAL", "Could not save skill proof.")
}
