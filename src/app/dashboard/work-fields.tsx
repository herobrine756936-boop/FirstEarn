import { useEffect, useState } from "react";
import { readImage } from "./read-image";
import { fileTypes } from "./files";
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

function Player({
  src,
  kind,
  onError,
}: {
  src: string;
  kind: "audio" | "video";
  onError?: () => void;
}) {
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
        onError={() => {
          fail(true);
          onError?.();
        }}
      />
    </>
  );
}

export async function readClip(data: FormData, kind: "video" | "audio") {
  const file = data.get("clip");
  if (!(file instanceof File) || !file.size) return;
  if (!mediaTypes[kind].includes(file.type) || file.size > maxBytes)
    throw Error("Choose a supported " + kind + " clip up to 20 MB.");
  await new Promise<void>((resolve, reject) => {
    const element = document.createElement(kind);
    const src = URL.createObjectURL(file);
    const done = (ok: boolean) => {
      clearTimeout(timeout);
      element.onloadeddata = null;
      element.onerror = null;
      URL.revokeObjectURL(src);
      if (ok) resolve();
      else reject(Error("Choose a playable clip and try again."));
    };
    const timeout = setTimeout(() => done(false), 12000);
    element.onloadeddata = () => done(true);
    element.onerror = () => done(false);
    element.preload = "auto";
    element.src = src;
  });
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
  const [warning, warn] = useState("");
  const [broken, block] = useState(false);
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
            ? "Description (optional)"
            : format === "code"
              ? "Your code"
              : format === "data"
                ? "Your table"
                : "Your solution"}
        <textarea
          required={!open}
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
                block(false);
                e.target.setCustomValidity("");
                set(
                  file && file.size <= maxBytes
                    ? URL.createObjectURL(file)
                    : "",
                );
              }}
            />
          </label>
          {broken && (
            <p role="alert">Replace or remove this clip before submitting.</p>
          )}
          {src && (
            <Player
              key={src}
              src={src}
              kind={format}
              onError={() => block(true)}
            />
          )}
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
      {!media && (
        <label>
          {open ? "Solution file" : "Previous work screenshot (optional)"} ·{" "}
          {open
            ? Array.from(
                new Set([
                  ...fileTypes(format).split(","),
                  ".jpg",
                  ".jpeg",
                  ".png",
                  ".webp",
                  ".pdf",
                ]),
              ).join(", ")
            : "JPG, PNG, WebP or PDF"}
          <input
            type="file"
            name="image"
            required={open && format === "image"}
            accept={
              "image/png,image/jpeg,image/webp,application/pdf" +
              (open ? "," + fileTypes(format) : "")
            }
            onChange={async (e) => {
              const file = e.target.files?.[0];
              warn("");
              set("");
              if (!file) return;
              if (open && !/\.(jpg|jpeg|webp|png|pdf)$/i.test(file.name)) {
                warn("Include an anonymous excerpt above for review.");
                return;
              }
              const d = new FormData();
              d.set("image", file);
              try {
                set((await readImage(d)) ?? "");
              } catch {
                warn("Unable to preview. Choose another image or PDF.");
              }
            }}
          />
        </label>
      )}
      {warning && <p role="alert">{warning}</p>}
      {!media && src && (
        <div
          aria-label="Anonymous preview"
          className="h-56 rounded-xl bg-contain bg-no-repeat bg-center bg-card"
          style={{ backgroundImage: "url(" + src + ")" }}
        />
      )}
      {broken && (
        <input
          className="sr-only"
          aria-label="Replace broken clip"
          required
          value=""
          onChange={() => {}}
        />
      )}
    </>
  );
}
