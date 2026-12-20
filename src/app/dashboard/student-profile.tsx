import { useState } from "react";
import { api } from "@/lib/api";
import type { Me, Entry, Gig } from "@/lib/gigs";
import { formatRupees as money } from "@/data/gigs";
import { Pencil, ArrowUpRight } from "lucide-react";

export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid place-items-center size-10 shrink-0 rounded-full bg-lilac text-ink border border-current font-bold"
    >
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
const panel = "ticket space-y-5 p-6 sm:p-8 min-w-0 [overflow-wrap:anywhere]";
export function StudentProfile({
  me,
  entries,
  gigs,
  total,
  go,
  run,
  busy,
}: {
  me: Me;
  entries: Entry[];
  gigs: Gig[];
  total: number;
  go: (page: string, id?: string) => void;
  run: (fn: () => Promise<unknown>, message: string) => Promise<void>;
  busy: boolean;
}) {
  const [edit, setEdit] = useState(false);
  const [count, resize] = useState(me.projects?.length || 0);
  const paid = entries.filter((e) => e.receipt);
  const jobs = new Map(gigs.map((g) => [g.id, g]));
  if (edit)
    return (
      <form
        className={panel}
        onSubmit={(ev) => {
          ev.preventDefault();
          const d = new FormData(ev.currentTarget);
          const get = (k: string) => String(d.get(k) ?? "").trim();
          const projects = Array.from({ length: count }, (_, i) => ({
            title: get("title" + i),
            url: get("url" + i),
          })).filter((p) => p.title || p.url);
          void run(async () => {
            await api.editStudent({
              name: get("name"),
              email: get("email"),
              college: get("college"),
              course: get("course"),
              bio: get("bio"),
              projects,
              password: String(d.get("password") ?? ""),
            });
            setEdit(false);
          }, "Profile saved.");
        }}
      >
        <h2 className="font-display font-bold text-3xl">Edit profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label>
            Full name
            <input required name="name" maxLength={80} defaultValue={me.name} />
          </label>
          <label>
            Email
            <input required name="email" type="email" defaultValue={me.email} />
          </label>
          <label>
            College
            <input name="college" maxLength={120} defaultValue={me.college} />
          </label>
          <label>
            Course and year
            <input
              name="course"
              placeholder="BCom · 2nd year"
              maxLength={100}
              defaultValue={me.course}
            />
          </label>
        </div>
        <label>
          About me
          <textarea maxLength={600} rows={3} name="bio" defaultValue={me.bio} />
        </label>
        <label>
          Current password · only for email changes
          <input
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </label>
        <h3 className="text-xl font-bold">Previous work</h3>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="grid sm:grid-cols-2 gap-3">
            <label>
              Project title
              <input
                name={"title" + i}
                maxLength={100}
                defaultValue={me.projects?.[i]?.title}
              />
            </label>
            <label>
              Project link
              <input
                type="url"
                placeholder="https://"
                name={"url" + i}
                defaultValue={me.projects?.[i]?.url}
              />
            </label>
          </div>
        ))}
        {count > 0 && (
          <p className="text-sm">Clear both fields to remove a project.</p>
        )}
        {count < 6 && (
          <button
            type="button"
            className="underline"
            onClick={() => resize(count + 1)}
          >
            + Add project
          </button>
        )}
        <div className="flex gap-3 flex-wrap">
          <button disabled={busy} className="btn btn-marigold">
            Save profile
          </button>
          <button
            disabled={busy}
            className="btn btn-paper"
            type="button"
            onClick={() => setEdit(false)}
          >
            Cancel
          </button>
        </div>
      </form>
    );
  return (
    <>
      <section className={panel}>
        <div className="flex flex-wrap gap-4 items-center">
          <Avatar name={me.name} />
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-3xl font-bold">{me.name}</h2>
            <p>{me.email}</p>
          </div>
          <button
            className="btn btn-marigold btn-sm"
            onClick={() => {
              resize(me.projects?.length || 0);
              setEdit(true);
            }}
          >
            <Pencil size={16} />
            Edit profile
          </button>
        </div>
        {(me.college || me.course) && (
          <p>{[me.college, me.course].filter(Boolean).join(" · ")}</p>
        )}
        {me.bio && <p className="whitespace-pre-wrap">{me.bio}</p>}
        <p className="text-sm text-muted-foreground">
          Your email, education and portfolio stay private during anonymous
          review.
        </p>
        <div className="border-t border-dashed pt-4 flex justify-between">
          <b>My skills</b>
          <button className="underline" onClick={() => go("My Skills")}>
            Edit skills
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {me.skills.length
            ? me.skills.map((s) => (
                <span
                  key={s}
                  className="bg-mint border rounded-full px-3 py-1 text-sm"
                >
                  {s}
                </span>
              ))
            : "Add skills to find direct gigs."}
        </div>
      </section>
      <div className="ink-dots bg-ink text-paper p-6 rounded-3xl grid grid-cols-2 gap-5">
        <button className="text-left" onClick={() => go("Earnings")}>
          <span className="eyebrow">Simulated earnings ↗</span>
          <strong className="block font-display text-4xl text-marigold">
            {money(total)}
          </strong>
        </button>
        <div>
          <span className="eyebrow">Completed gigs</span>
          <strong className="block font-display text-4xl">{paid.length}</strong>
        </div>
      </div>
      <section className={panel}>
        <h2 className="font-display text-2xl font-bold">Previous work</h2>
        {!me.projects?.length && !paid.length && (
          <p>
            Add a project in Edit profile. Completed gigs will also appear here.
          </p>
        )}
        {me.projects?.map((p, i) => (
          <a
            className="flex justify-between underline"
            key={i}
            href={p.url}
            target="_blank"
            rel="noreferrer"
          >
            {p.title}
            <ArrowUpRight size={18} />
          </a>
        ))}
        {paid.map((e) => (
          <button
            key={e.id}
            className="flex w-full text-left justify-between gap-3"
            onClick={() => go("Applications", e.gigId)}
          >
            {jobs.get(e.gigId)?.title}
            <span>{money(e.receipt!.amountInr)} ↗</span>
          </button>
        ))}
      </section>
      <section className={panel}>
        <h2 className="font-display text-2xl font-bold">
          Gig history · {entries.length}
        </h2>
        {!entries.length && (
          <button className="btn btn-ink" onClick={() => go("Explore Gigs")}>
            Explore gigs →
          </button>
        )}
        {entries
          .slice()
          .reverse()
          .map((e) => (
            <button
              key={e.id}
              className="flex w-full text-left items-center gap-3 justify-between border-t border-dashed pt-4"
              onClick={() => go("Applications", e.gigId)}
            >
              <span>
                <b>{jobs.get(e.gigId)?.title}</b>
                <small className="block">{jobs.get(e.gigId)?.company}</small>
              </span>
              <span className="capitalize">{e.stage} ↗</span>
            </button>
          ))}
      </section>
    </>
  );
}
