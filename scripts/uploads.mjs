import { spawnSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { unzipSync } from "fflate";
import { maxBytes, mediaTypes, extensions } from "../src/lib/formats.ts";
export function invalid(message) {
  throw { status: 400, code: "INVALID", message };
}
export function blindText(value) {
  if (typeof value !== "string" || value.length > 1500)
    invalid("Keep this response within 1,500 characters.");
  const cleaned = value.normalize("NFKC").replace(/[\u200b-\u200f]/g, "");
  if (
    /\b(?:riya|dev sharma|my name is|call me|contact me|i am dev|i['’]m dev)\b|(?:^|\s)(?:by|signed)\s+[A-Z][a-z]+\s+[A-Z][a-z]+\b/i.test(
      cleaned,
    ) ||
    /(?:[\w.+-]+@|(?:^|\s)@(?!(?:media|supports|import|keyframes|layer|font-face|container|property|page|charset|scope)\b)\w+)|https?:\/\/|www\.|\b[\w-]+\.(?:com|in|org|net|io|me|dev)\b|(?:\d[\s.()+-]*){10}/i.test(
      cleaned,
    )
  )
    invalid("Remove names, phone numbers, handles and links for blind review.");
  return value.trim();
}
function decode(value) {
  if (typeof value !== "string") invalid("Choose a valid file.");
  const head = value.match(/^data:([\w.+/-]+);base64,/i);
  if (!head) invalid("Unrecognized upload.");
  const body = value.slice(head[0].length),
    bytes = Buffer.from(body, "base64");
  if (
    !bytes.length ||
    bytes.length > maxBytes ||
    bytes.toString("base64") !== body
  )
    invalid("Use a valid file up to 20 MB.");
  return { bytes, type: head[1] };
}
// Restrict the decoder to local data and known container formats. Require actual output frames.
function render(bytes, kind, preview) {
  const file = join(tmpdir(), "fe-" + randomUUID());
  const image = kind === "image",
    audio = kind === "audio";
  const args = [
    "-v",
    "error",
    "-xerror",
    "-nostdin",
    "-protocol_whitelist",
    "file",
    "-format_whitelist",
    "mov,matroska,webm,ogg,wav,mp3,jpeg_pipe,png_pipe,webp_pipe,image2",
    "-i",
    file,
    "-map",
    audio ? "0:a:0" : "0:v:0",
    "-map_metadata",
    "-1",
  ];
  if (image)
    args.push(
      "-frames:v",
      "1",
      "-c:v",
      "mjpeg",
      "-q:v",
      "3",
      "-f",
      "image2pipe",
    );
  else if (preview) {
    if (audio) args.push("-c:a", "libmp3lame", "-b:a", "128k", "-f", "mp3");
    else
      args.push(
        "-map",
        "0:a?",
        "-vf",
        `scale='min(854,iw)':-2,drawtext=fontfile=${process.platform==='win32'?'arial.ttf':'/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'}:text='FirstEarn PREVIEW':fontsize=18:fontcolor=white@0.85:box=1:boxcolor=black@0.45:boxborderw=5:x=(w-tw)/2:y=(h-th)/2`,
        "-c:v",
        "libvpx",
        "-deadline",
        "realtime",
        "-cpu-used",
        "8",
        "-threads",
        "3",
        "-b:v",
        "900k",
        "-c:a",
        "libvorbis",
        "-f",
        "webm",
      );
  } else args.push("-f", "framemd5");
  writeFileSync(file, bytes, { flag: "wx" });
  try {
    const result = spawnSync(ffmpeg.path, [...args, "pipe:1"], {
      windowsHide: true,
      cwd: process.platform==="win32"?join(process.env.SystemRoot,"Fonts"):undefined,
      timeout: 30000,
      maxBuffer: 32 * 1024 * 1024,
    });
    const out = result.stdout;
    if (
      result.status !== 0 ||
      !out?.length ||
      (!preview && !image && !/^0,/m.test(out.toString()))
    )
      invalid(
        "Could not decode this " +
          kind +
          ". Choose a playable file or export it again.",
      );
    return out;
  } finally {
    unlinkSync(file);
  }
}
export function preview(value) {
  if (value === undefined) return;
  const { type, bytes } = decode(value);
  if (type !== "image/jpeg" || bytes[0] !== 255 || bytes[1] !== 216)
    invalid("Upload a valid image.");
  return (
    "data:image/jpeg;base64," + render(bytes, "image", true).toString("base64")
  );
}
export function attachClip(entry, value, format, required) {
  if (!value && !required) return;
  if (!value || !["audio", "video"].includes(format))
    invalid("Attach the requested media.");
  const { bytes, type } = decode(value);
  if (!mediaTypes[format].includes(type))
    invalid("This clip is the wrong type.");
  const output = render(bytes, format, true);
  entry.clip =
    "data:" +
    (format === "video" ? "video/webm" : "audio/mpeg") +
    ";base64," +
    output.toString("base64");
  entry.clipKind = format;
  if (required)
    entry.original = {
      ext: type
        .split("/")[1]
        .replace("mpeg", "mp3")
        .replace("x-wav", "wav")
        .replace(/^mp4$/, format === "video" ? "mp4" : "m4a"),
      data: value,
    };
}
export function validateFile(file, format) {
  if (!file || !extensions[format]?.includes(file.ext))
    invalid("Choose a file matching the requested format.");
  const { bytes, type } = decode(file.data);
  const { ext } = file;
  if (ext === "pdf" && !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
    invalid("Invalid PDF.");
  if (["zip", "docx", "pptx", "xlsx"].includes(ext)) {
    let found = false;
    try {
      unzipSync(bytes, {
        filter: ({ name }) => {
          if (
            ext === "zip" ||
            name.startsWith(
              { docx: "word", pptx: "ppt", xlsx: "xl" }[ext] + "/",
            )
          )
            found = true;
          return false;
        },
      });
    } catch {
      invalid("This archive could not be opened.");
    }
    if (!found) invalid("File does not match its extension.");
  }
  if (["video", "audio"].includes(format)) {
    if (!mediaTypes[format].includes(type))
      invalid("Unsupported media format.");
    render(bytes, format, false);
  }
  if (["jpg", "jpeg", "png", "webp"].includes(ext))
    render(bytes, "image", true);
  return {
    ext,
    data: "data:application/octet-stream;base64," + bytes.toString("base64"),
  };
}
