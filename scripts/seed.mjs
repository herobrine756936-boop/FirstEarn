// Explicitly isolated demo users only. Does not reset or overwrite existing users.
import { createClient } from "@supabase/supabase-js";
const required = name => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in your private environment.`);
  return value;
};
const url = required("SUPABASE_URL");
if (process.env.SEED_DEMO_CONFIRM !== "isolated-demo-only" || required("SEED_SUPABASE_URL") !== url) {
  throw new Error("Set SEED_DEMO_CONFIRM=isolated-demo-only and SEED_SUPABASE_URL to the isolated project URL.");
}
const password = required("TEST_PASSWORD");
if (password.length < 12) throw new Error("Use a demo password of at least 12 characters.");
const accounts = [
  ["STUDENT_EMAIL", "Riya", "student"], ["PEER_EMAIL", "Dev", "student"],
  ["EMPLOYER_EMAIL", "Campus Club", "employer"], ["OTHER_EMAIL", "Design Club", "employer"],
].map(([key, name, role]) => ({ email: required(key).trim().toLowerCase(), name, role }));
if (new Set(accounts.map(a => a.email)).size !== 4 || accounts.some(a => !a.email.endsWith("@demo.test"))) {
  throw new Error("Supply four distinct @demo.test addresses; real accounts are not allowed.");
}
const admin = createClient(url, required("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
// Provision each account atomically as far as the Auth/Data API boundary permits.
// On failure remove only the account created by this invocation; never existing users.
for (const account of accounts) {
  const { data, error } = await admin.auth.admin.createUser({ email: account.email, password, email_confirm: true });
  if (error || !data.user) throw new Error("Demo account creation failed. Existing users are never overwritten; check the isolated project.");
  const { error: profileError } = await admin.from("profiles").insert({
    id: data.user.id, name: account.name, role: account.role, skills: [], first_eligible: account.role === "student",
  });
  if (profileError) {
    const { error: cleanupError } = await admin.auth.admin.deleteUser(data.user.id);
    if (cleanupError) throw new Error("Profile creation and rollback failed. Inspect isolated Auth users before retrying.");
    throw new Error("Profile creation failed; the newly created Auth user was removed. Apply 001_core.sql first.");
  }
  console.log(`Provisioned one demo ${account.role} (not externally verified).`);
}
console.log("Four isolated demo profiles created. Credentials were not logged.");
