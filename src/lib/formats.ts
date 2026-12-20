export const formats = {
  video: "Video clip",
  audio: "Audio clip",
  image: "Image",
  writing: "Written response",
  code: "Code excerpt",
  data: "Table or spreadsheet excerpt",
  slides: "Presentation",
  flexible: "Text or image",
};
export type Format = keyof typeof formats;
export function suggestFormat(skills: string[], title: string): Format {
  const detect = (s: string): Format | undefined => {
    if (/video|reel|premiere|animation|film editing|motion graphics/i.test(s))
      return "video";
    if (/audio|voice.?over|music|podcast|sound editing/i.test(s))
      return "audio";
    if (/canva|figma|photo|design|illustration|drawing|blender|sketch/i.test(s))
      return "image";
    if (/powerpoint|slide deck|presentation/i.test(s)) return "slides";
    if (/excel|bookkeeping|data entry|spreadsheet/i.test(s)) return "data";
    if (
      /html|css|javascript|python|react|wordpress|coding|programming/i.test(s)
    )
      return "code";
    if (
      /writing|proofreading|translation|marketing|social media|seo|research/i.test(
        s,
      )
    )
      return "writing";
  };
  return detect(skills.join(" ")) ?? detect(title) ?? "flexible";
}
export const mediaTypes = {
  video: ["video/mp4", "video/webm"],
  audio: [
    "audio/mpeg",
    "audio/wav",
    "audio/x-wav",
    "audio/ogg",
    "audio/mp4",
    "audio/webm",
  ],
};
export const maxBytes = 20_000_000;

export const extensions: Record<Format, string[]> = {
  image: ["jpg", "jpeg", "png", "webp", "pdf"],
  video: ["mp4", "webm"],
  audio: ["mp3", "ogg", "wav", "m4a", "webm"],
  slides: ["pptx", "pdf"],
  code: ["zip", "txt", "pdf"],
  data: ["csv", "xlsx", "pdf"],
  writing: ["txt", "docx", "pdf"],
  flexible: [
    "jpg",
    "jpeg",
    "png",
    "webp",
    "pdf",
    "txt",
    "zip",
    "csv",
    "docx",
    "xlsx",
    "pptx",
  ],
};
