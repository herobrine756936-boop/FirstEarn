import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { maxBytes, mediaTypes, type Format } from "@/lib/formats";

export function ClipPlayer({
  id,
  kind,
}: {
  id: string;
  kind: "audio" | "video";
}) {
  const [src, set] = useState("");
  const [message, say] = useState("");
  if (!src)
    return (
      <button
        type="button"
        className="btn btn-paper"
        disabled={message === "Loading…"}
        onClick={async () => {
          say("Loading…");
          try {
            set(await api.clip(id));
          } catch {
            say("Couldn’t load clip. Retry");
          }
        }}
      >
        {message || "Load " + kind + " preview"}
      </button>
    );
  return <Player src={src} kind={kind} />;
}

function Player({ src, kind }: { src: string; kind: "audio" | "video" }) {
  const [error, fail] = useState(false);
  const Media = kind;
  return (
    <>
      {error && (
        <p role="alert">Cannot play this file. Try another encoding.</p>
      )}
      <Media
        controls
        playsInline
        preload="metadata"
        className="w-full max-h-96 rounded-xl bg-ink"
        src={src}
        onError={() => fail(true)}
      />
    </>
  );
}

export async function readClip(data: FormData, kind: "video" | "audio") {
  const file = data.get("clip");
  if (!(file instanceof File) || !file.size) return;
  if (!mediaTypes[kind].includes(file.type) || file.size > maxBytes)
    throw Error("Choose a supported " + kind + " clip up to 20 MB.");
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

export function WorkFields({
  format,
  open,
}: {
  format: Format;
  open: boolean;
}) {
  const [src, set] = useState("");
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  const media = format === "video" || format === "audio";
  const written = ["writing", "code", "data"].includes(format);
  const label =
    format === "data"
      ? "Table excerpt"
      : format === "code"
        ? "Code excerpt"
        : "Writing sample";
  return (
    <>
      <label>
        {!open
          ? "Your approach"
          : media || format === "image"
            ? "Notes (optional)"
            : format === "code"
              ? "Your code"
              : format === "data"
                ? "Your table"
                : "Your solution"}
        <textarea
          required={!open || written}
          maxLength={1500}
          rows={4}
          name="text"
          placeholder={
            open
              ? format === "data"
                ? "Paste rows with column headers"
                : format === "code"
                  ? "Paste a code snippet"
                  : ""
              : format === "video"
                ? "Describe your cuts, pacing and captions…"
                : format === "audio"
                  ? "Describe your recording and editing plan…"
                  : "How would you complete this task?"
          }
        />
      </label>
      {!open && (
        <label>
          Delivery time in days
          <input name="days" type="number" min={1} max={365} required />
        </label>
      )}
      {media ? (
        <>
          <label>
            {open
              ? "Submit your " + format
              : "Previous " + format + " sample (optional)"}{" "}
            ·{" "}
            {format === "video" ? "MP4 or WebM" : "MP3, WAV, M4A, OGG or WebM"}{" "}
            · up to 20 MB
            <input
              required={open}
              type="file"
              name="clip"
              accept={mediaTypes[format].join(",")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                set(
                  file && file.size <= maxBytes
                    ? URL.createObjectURL(file)
                    : "",
                );
              }}
            />
          </label>
          {src && <Player key={src} src={src} kind={format} />}
        </>
      ) : written ? (
        !open && (
          <label>
            {label} (optional)
            <textarea
              rows={4}
              maxLength={1500}
              name="excerpt"
              placeholder="Paste a short anonymous example"
            />
          </label>
        )
      ) : null}
      {(format === "image" ||
        format === "flexible" ||
        (!open && (format === "data" || format === "code"))) && (
        <label>
          {open ? "Solution image" : "Previous work screenshot (optional)"} ·
          JPG, PNG or WebP
          <input
            type="file"
            name="image"
            required={open && format === "image"}
            accept="image/png,image/jpeg,image/webp"
          />
        </label>
      )}
    </>
  );
}
