import { useState } from "react";
import { api } from "@/lib/api";
import type { Gig, Entry, Me } from "@/lib/gigs";
import { formats, suggestFormat } from "@/lib/formats";
import { formatRupees as money } from "@/data/gigs";
import { FileDownload, fileTypes, fileData } from "./files";
import { WorkFields, readClip } from "./work-fields";
import { readImage } from "./read-image";
type Run = (
  fn: () => Promise<unknown>,
  message: string,
  page?: string,
) => Promise<void>;
const dark = "btn btn-ink btn-sm",
  light = "btn btn-paper btn-sm";
const date = (d: string) =>
  new Date(d).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const get = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
export const local = (date?: string) => {
  if (!date) return "";
  const d = new Date(date);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
export function Brief({ g }: { g: Gig }) {
  return (
    <div className="text-sm space-y-2">
      {g.resource && (
        <a
          className="underline font-bold"
          href={g.resource}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open task resources ↗
        </a>
      )}
      {g.deliveryDays && <p>Delivery within {g.deliveryDays} days of hiring</p>}
      {g.reviewBy && (
        <p className="rounded-xl border border-ink/30 bg-paper px-3 py-2">
          {g.status === "completed" ? "Reward issued" : "Reward committed"} ·{" "}
          {money(g.amountInr)} simulated · Decision by {date(g.reviewBy)}
        </p>
      )}
    </div>
  );
}
export function Manage({
  g,
  count,
  edit,
  run,
}: {
  g: Gig;
  count: number;
  edit: () => void;
  run: Run;
}) {
  if (g.status !== "open") return null;
  return (
    <div className="flex flex-wrap gap-3 items-center">
      {!count && (
        <>
          <button className={light} onClick={edit}>
            Edit gig
          </button>
          <button
            className="underline"
            onClick={() => {
              if (
                confirm("Cancel this gig and release the simulated commitment?")
              )
                void run(() => api.cancel(g.id), "Gig cancelled.");
            }}
          >
            Cancel gig
          </button>
        </>
      )}
      {g.deadline && (
        <details>
          <summary>Extend deadline</summary>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void run(
                () => api.extend(g.id, new Date(get(d, "date")).toISOString()),
                "Deadline extended.",
              );
            }}
          >
            <input
              type="datetime-local"
              aria-label="Later deadline"
              name="date"
              required
            />
            <button className={dark}>Extend</button>
          </form>
        </details>
      )}
    </div>
  );
}
export function Journey({
  entries,

  me,
}: {
  entries: Entry[];

  me: Me;
}) {
  const paid = entries.filter((e) => e.receipt);
  const stats = [
    [
      "Active",
      entries.filter((e) =>
        ["revision", "submitted", "hired"].includes(e.stage),
      ).length,
    ],
    ["Direct gigs paid", paid.filter((e) => !e.solution).length],
    ["Challenges won", paid.filter((e) => e.solution).length],
    ["Total entries", entries.length],
  ];
  return (
    <section className="ticket p-5">
      <div className="flex flex-wrap justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">Your journey</h2>
        <span className="eyebrow">
          {me.firstEligible
            ? "First-earner eligible"
            : "First earning unlocked"}
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
        {stats.map(([label, value]) => (
          <div key={label}>
            <strong className="block text-4xl font-display">{value}</strong>
            {label}
          </div>
        ))}
      </div>
      <details className="mt-4">
        <summary>Portfolio · {paid.length} completed projects</summary>
        <p>
          See your paid work and receipts in Earnings. Keep shared samples
          anonymous.
        </p>
        {paid.map((e) => (
          <div className="flex flex-wrap gap-2 mt-3 items-center" key={e.id}>
            <b>{e.receipt && date(e.receipt.paidAt)}</b>
            {e.workUrl && (
              <a
                className="underline"
                href={e.workUrl}
                target="_blank"
                rel="noreferrer"
              >
                View project ↗
              </a>
            )}
            {e.attachment && <FileDownload id={e.id} ext={e.attachment} />}
            {e.solution?.text}
          </div>
        ))}
      </details>
    </section>
  );
}
export function Activity({
  entries,
  gigs,
  student,
  jump,
}: {
  entries: Entry[];
  gigs: Gig[];
  student: boolean;
  jump: (id: string) => void;
}) {
  const events = entries.map((e) => ({
    id: e.id,
    g: e.gigId,
    what: e.reported
      ? "Overdue report"
      : e.offer
        ? "Offer " + e.offer.status
        : e.stage === "paid"
          ? "Paid · " + money(e.receipt!.amountInr)
          : e.stage === "revision"
            ? "Changes requested"
            : e.stage === "submitted"
              ? "Submitted"
              : e.stage,
  }));
  return (
    <details className="rounded-2xl bg-card border p-4">
      <summary className="font-semibold">
        Activity · {events.length} updates{" "}
        <small className="font-normal"> · refreshes every 15s</small>
      </summary>
      {!events.length && <p>No activity yet.</p>}
      {events.map((x) => (
        <button
          className="block text-left w-full border-t border-dashed py-2 mt-2"
          key={x.id}
          onClick={() => jump(x.g)}
        >
          {gigs.find((g) => g.id === x.g)?.title} · {x.what}{" "}
          {student ? "" : "· Review"} ↗
        </button>
      ))}
    </details>
  );
}
export function Timeline({ e, g }: { e: Entry; g: Gig }) {
  const list =
    e.stage === "rejected"
      ? [e.solution ? "submitted" : "applied", "rejected"]
      : e.solution
        ? ["submitted", "paid"]
        : [
            "applied",
            "hired",
            ...(e.stage === "revision" ? ["revision"] : []),
            "submitted",
            "paid",
          ];
  return (
    <>
      <ol className="flex flex-wrap gap-2 text-xs">
        {list.map((s, i) => (
          <li
            key={s}
            className={
              "rounded-full px-2 py-1 " +
              (i <= list.indexOf(e.stage) ? "bg-mint" : "bg-paper-deep")
            }
          >
            {s === "revision" ? "Changes requested" : s}
          </li>
        ))}
      </ol>
      <details
        className="p-4 bg-paper rounded-xl"
        open={e.stage === "hired" || e.stage === "revision"}
      >
        <summary>Task details · {g.company}</summary>
        <p className="whitespace-pre-wrap my-2">{g.description}</p>
        <p>
          {g.skills.join(" · ")} · {formats[g.format ?? "flexible"]}
        </p>
        {g.deadline && <p>Entries close {date(g.deadline)}</p>}
        {e.due && <p>Delivery due {date(e.due)}</p>}
        <Brief g={g} />
      </details>
    </>
  );
}
export async function submission(data: FormData, g: Gig) {
  const format = g.format ?? suggestFormat(g.skills, g.title);
  const clip =
    format === "video" || format === "audio"
      ? await readClip(data, format)
      : undefined;
  const upload = data.get("image");
  const image =
    upload instanceof File && /\.(png|jpe?g|webp|pdf)$/i.test(upload.name)
      ? await readImage(data)
      : undefined;
  const file =
    upload instanceof File &&
    fileTypes(format)
      .split(",")
      .includes("." + upload.name.split(".").pop()?.toLowerCase())
      ? await fileData(data, "image", format)
      : undefined;
  const text = get(data, "text");
  if (!clip && !image && !text)
    throw Error("Include a preview or an anonymous excerpt.");
  if (
    !confirm(
      "Check your preview. Have you removed identifying details and are you ready to submit?",
    )
  )
    throw Error("Submission cancelled. Your draft is still here.");
  return { clip, image, file, text };
}
export function FileFields({
  g,
  e,
  student,
  run,
  now,
}: {
  g: Gig;
  e: Entry;
  student: boolean;
  run: Run;
  now: number;
}) {
  const format = g.format ?? "flexible";
  const [replace, toggle] = useState(false);
  const [preview, setPreview] = useState("");
  const direct = !e.solution;
  const ready = direct && ["hired", "submitted", "revision"].includes(e.stage);
  return (
    <>
      {e.feedback && (
        <div className="bg-lilac/40 rounded-xl p-4">
          <b>Employer feedback</b>
          <p>{e.feedback}</p>
        </div>
      )}
      {e.attachment && (student || direct || e.stage === "paid") && (
        <FileDownload id={e.id} ext={e.attachment} />
      )}
      {e.version && <p className="eyebrow">Delivery version {e.version}</p>}
      {student && ready && (
        <details open={e.stage !== "submitted"}>
          <summary>
            {e.stage === "submitted" ? "Correct submission" : "Deliver work"}
          </summary>
          <form
            className="mt-4 space-y-3"
            onSubmit={(ev) => {
              ev.preventDefault();
              const d = new FormData(ev.currentTarget);
              void run(async () => {
                const url = get(d, "url"),
                  file = await fileData(d, "file", format);
                if (Boolean(url) === Boolean(file))
                  throw Error("Provide either a link or a file.");
                if (
                  !confirm(
                    "Submit " +
                      (url || (d.get("file") as File).name) +
                      " for review?",
                  )
                )
                  throw Error("Delivery cancelled.");
                return api.deliver(e.id, url, file);
              }, "Work submitted.");
            }}
          >
            <label>
              HTTPS work link
              <input
                type="url"
                name="url"
                pattern="https://.+"
                placeholder="https://…"
              />
            </label>
            <label>
              Or upload · {fileTypes(format)} · up to 20 MB
              <input
                type="file"
                name="file"
                accept={fileTypes(format)}
                onChange={(ev) => setPreview(ev.target.files?.[0]?.name ?? "")}
              />
            </label>
            {preview && <p>Ready to submit · {preview}</p>}
            <button className={dark}>
              {e.stage === "hired" ? "Submit work" : "Resubmit work"}
            </button>
          </form>
        </details>
      )}
      {student &&
        !direct &&
        e.stage === "submitted" &&
        g.deadline &&
        Date.parse(g.deadline) > now && (
          <>
            <button className={light} onClick={() => toggle(!replace)}>
              {replace ? "Cancel edit" : "Replace entry"}
            </button>
            {replace && (
              <form
                className="space-y-3"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const data = new FormData(ev.currentTarget);
                  void run(async () => {
                    await api.replace(e.id, await submission(data, g));
                    toggle(false);
                  }, "Entry replaced.");
                }}
              >
                <WorkFields format={format} open />
                <button className={dark}>Save replacement</button>
              </form>
            )}
          </>
        )}
      {!student && direct && e.stage === "submitted" && (
        <details>
          <summary>Request changes</summary>
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const d = new FormData(ev.currentTarget);
              void run(
                () => api.revision(e.id, get(d, "feedback")),
                "Feedback sent.",
              );
            }}
          >
            <textarea
              aria-label="Changes needed"
              name="feedback"
              maxLength={1000}
              placeholder="What should change?"
              required
            />
            <button className={light}>Send feedback</button>
          </form>
        </details>
      )}
      {e.reported ? (
        <p>Overdue decision flagged.</p>
      ) : (
        student &&
        e.stage === "submitted" &&
        g.reviewBy &&
        Date.parse(g.reviewBy) < now && (
          <button
            className={light}
            onClick={() => run(() => api.report(e.id), "Report recorded.")}
          >
            Report overdue decision
          </button>
        )
      )}
      {e.stage === "paid" &&
        (!e.offer ? (
          !student && (
            <details>
              <summary>Send future work offer</summary>
              <form
                className="space-y-2"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const d = new FormData(ev.currentTarget);
                  void run(
                    () =>
                      api.offer(e.id, get(d, "brief"), Number(d.get("amount"))),
                    "Offer sent.",
                  );
                }}
              >
                <label>
                  Next task
                  <textarea name="brief" required maxLength={500} />
                </label>
                <label>
                  Proposed budget ₹
                  <input name="amount" type="number" min={1} required />
                </label>
                <button className={dark}>Send offer</button>
              </form>
            </details>
          )
        ) : (
          <div className="p-4 rounded-xl bg-lilac/40 space-y-2">
            <b>
              Future work · {money(e.offer.amount)} · {e.offer.status}
            </b>
            <p>{e.offer.message}</p>
            <small>Expression of interest only. No additional payment.</small>
            {student && e.offer.status === "pending" && (
              <div>
                <button
                  className={dark}
                  onClick={() =>
                    run(() => api.respond(e.id, "accepted"), "Offer accepted.")
                  }
                >
                  Accept
                </button>{" "}
                <button
                  className={light}
                  onClick={() =>
                    run(() => api.respond(e.id, "declined"), "Offer declined.")
                  }
                >
                  Decline
                </button>
              </div>
            )}
          </div>
        ))}
    </>
  );
}
