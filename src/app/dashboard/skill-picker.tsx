import { useState } from "react";

export const categories: Record<string, string[]> = {
  Development: ["HTML", "CSS", "JavaScript", "Python", "React", "WordPress"],
  Design: [
    "Canva",
    "Figma",
    "Photoshop",
    "Logo design",
    "Poster design",
    "Illustration",
  ],
  "Video & audio": [
    "Video editing",
    "Reels",
    "Voiceover",
    "Audio editing",
    "Premiere Pro",
  ],
  Writing: ["Copywriting", "Content writing", "Proofreading", "Translation"],
  "Business & data": [
    "Business analytics",
    "Data analytics",
    "Power BI",
    "Tableau",
    "Excel",
    "PowerPoint",
    "Data entry",
    "Research",
    "Bookkeeping",
  ],
  Marketing: ["Social media", "SEO", "Digital marketing", "Email marketing"],
  Creative: ["Photography", "Animation", "Blender 3D", "Drawing", "Music"],
};
export function SkillPicker({
  initial = [],
  legend,
}: {
  initial?: string[];
  legend: string;
}) {
  const [category, browse] = useState("Development");
  const [selected, setSelected] = useState(initial);
  const [draft, type] = useState("");
  const [error, warn] = useState("");
  const key = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  const has = (s: string) => selected.some((x) => key(x) === key(s));
  function add(s: string) {
    const name = s.trim().replace(/\s+/g, " ");
    if (!name) return warn("Enter a skill name.");
    if (has(name)) return warn("Already selected.");
    if (name.length > 60) return warn("Use 60 characters or fewer.");
    setSelected([...selected, name]);
    type("");
    warn("");
  }
  return (
    <fieldset className="space-y-4 min-w-0">
      <legend className="font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {selected.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={"Remove " + s}
            className="rounded-full border bg-mint px-4 py-2 text-sm"
            onClick={() => {
              setSelected(selected.filter((x) => x !== s));
              warn("");
            }}
          >
            {s} ×
          </button>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap">
        {Object.keys(categories).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            className={
              "btn btn-sm " + (category === c ? "btn-ink" : "btn-paper")
            }
            onClick={() => browse(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap">
        {(draft.trim()
          ? Object.values(categories)
              .flat()
              .filter((s) => key(s).includes(key(draft)))
          : categories[category]
        )
          .filter((s) => !has(s))
          .map((s) => (
            <button
              key={s}
              type="button"
              className="rounded-full border px-4 py-2 text-sm hover:bg-marigold"
              onClick={() => add(s)}
            >
              + {s}
            </button>
          ))}
      </div>
      {selected.map((s) => (
        <input key={s} type="hidden" name="skill" value={s} />
      ))}
      <div className="flex items-end gap-2">
        <input
          type="text"
          name="extraSkill"
          aria-label="Add another skill"
          placeholder="Add another skill, e.g. Blender 3D"
          maxLength={60}
          value={draft}
          onChange={(e) => {
            type(e.target.value);
            warn("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            }
          }}
        />
        <button
          type="button"
          className="btn btn-marigold shrink-0"
          onClick={() => add(draft)}
        >
          Add +
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
export function chosenSkills(data: FormData) {
  const names = data.getAll("skill").map(String);
  const extra = String(data.get("extraSkill") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (extra && !names.some((s) => s.toLowerCase() === extra.toLowerCase()))
    names.push(extra);
  return names;
}
