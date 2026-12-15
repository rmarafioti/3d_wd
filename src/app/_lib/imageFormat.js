// imageFormat: an image file's real format, read from its first bytes rather than its name, for the
// pick check (validation's imageContentError) and the upload failure report.

// HEIC is named so a report can say so: an iPhone photo saved as ".jpeg" is the case to catch.
const SIGNATURES = [
  { format: "jpeg", bytes: [0xff, 0xd8, 0xff] },
  { format: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { format: "webp", text: "RIFF", then: { offset: 8, text: "WEBP" } },
  { format: "heic", offset: 4, text: "ftyp" },
];

function ascii(text) {
  return [...text].map((char) => char.charCodeAt(0));
}

function startsWith(bytes, signature, offset = 0) {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

// "jpeg", "png", "webp", "heic" (any HEIF / ISO media file), "other", or "unreadable" when the
// browser can't read the file's bytes at all (a photo still in the cloud).
export async function readImageFormat(file) {
  let bytes;
  try {
    bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  } catch {
    return "unreadable";
  }
  const match = SIGNATURES.find(
    ({ bytes: signature, text, offset = 0, then }) =>
      startsWith(bytes, signature ?? ascii(text), offset) &&
      (!then || startsWith(bytes, ascii(then.text), then.offset)),
  );
  return match?.format ?? "other";
}
