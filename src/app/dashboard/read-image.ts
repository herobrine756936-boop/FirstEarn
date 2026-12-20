import { pdfImage } from "./files";
// Re-encode previews without original filenames or camera metadata.
export async function readImage(data: FormData) {
  const f = data.get("image");
  if (!(f instanceof File) || !f.size) return;
  if (f.type === "application/pdf") return pdfImage(f);
  if (
    f.size > 8000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(f.type)
  )
    throw Error("Choose a JPG, PNG or WebP under 8 MB.");
  const bitmap = await createImageBitmap(f);
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * ratio;
  canvas.height = bitmap.height * ratio;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
