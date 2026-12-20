import { useState } from "react";
import { api } from "@/lib/api";
import { extensions, maxBytes, type Format } from "@/lib/formats";
import type { Attachment } from "@/lib/gigs";

export function fileTypes(format: Format) {
  return extensions[format].map((x) => "." + x).join(",");
}
export async function fileData(
  data: FormData,
  key: string,
  format: Format,
): Promise<Attachment | undefined> {
  const file = data.get(key);
  if (!(file instanceof File) || !file.size) return;
  const ext = file.name.split(".").pop()!.toLowerCase();
  if (!extensions[format].includes(ext) || file.size > maxBytes)
    throw Error("Choose " + fileTypes(format) + " up to 20 MB.");
  const value = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("Could not read file."));
    reader.readAsDataURL(file);
  });
  return { ext, data: value };
}
export function FileDownload({ id, ext }: { id: string; ext: string }) {
  const [error, set] = useState(false);
  return (
    <button
      className="btn btn-paper btn-sm"
      onClick={async () => {
        try {
          const file = await api.download(id);
          const a = document.createElement("a");
          const bytes = Uint8Array.from(atob(file.data.split(",")[1]), (c) =>
            c.charCodeAt(0),
          );
          a.href = URL.createObjectURL(
            new Blob([bytes], { type: "application/octet-stream" }),
          );
          a.download = "FirstEarn-" + id + "." + file.ext;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        } catch {
          set(true);
        }
      }}
    >
      {error ? "Retry download" : "Download work · " + ext.toUpperCase()}
    </button>
  );
}
export async function pdfImage(file: File) {
  if (file.size > maxBytes) throw Error("Choose a PDF under 20 MB.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const loading = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  });
  try {
    const doc = await loading.promise;
    const page = await doc.getPage(1);
    const size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: 1200 / Math.max(size.width, size.height),
    });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    return canvas.toDataURL("image/jpeg", 0.83);
  } finally {
    await loading.destroy();
  }
}
