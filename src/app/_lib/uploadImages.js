// uploadImages: Submit's image uploads for a post, gallery or staff profile: each picked file
// shrunk, one signature from our API, then each to Cloudinary, 3 at a time, a failed one retried.

import { apiFetch } from "./apiFetch";
import { readImageFormat } from "./imageFormat";
import { releaseObjectUrl } from "./objectUrls";
import { reportUploadFailure } from "./sentry";
import { shrinkImage } from "./shrinkImage";

const MAX_PARALLEL_UPLOADS = 3;
// The pauses before each retry: a failed upload is tried at most 3 times in all.
const RETRY_DELAYS_MS = [1000, 3000];
const ALL_FAILED_MESSAGE =
  "Your images couldn't be uploaded, please try again.";
// Cloudinary's own error message is cut to this in a report, so one long message can't crowd out
// the other tags.
const MAX_CLOUDINARY_MESSAGE = 100;
const BYTES_PER_MB = 1024 * 1024;

// "image 3", "image 3 and image 5", "image 2, image 3 and image 5".
function listNames(names) {
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

// Shown under Submit when any upload failed, naming the images that failed (the form's own name
// for each), unless every one of several failed. Cloudinary's own message is never shown to the
// site owner.
class UploadError extends Error {
  constructor(failedNames, total) {
    const one = failedNames.length === 1;
    super(
      failedNames.length === total && total > 1
        ? ALL_FAILED_MESSAGE
        : `Couldn't upload ${listNames(failedNames)}. Press Submit to try again. ${one ? "If it keeps failing, delete it or choose another file." : "If they keep failing, delete them or choose other files."}`,
    );
    this.name = "UploadError";
  }
}

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// One try of one file to Cloudinary, returning { stored } or { failure }: why it failed, for the
// report only (Cloudinary's message, cut short, after its status). Every entry of `fields` is sent
// unchanged (an extra or renamed signed parameter breaks the signature), then the file as "file".
// This is the one fetch outside apiFetch: it goes to Cloudinary, not our API, so it carries no
// credentials and no CSRF header.
async function uploadOne(uploadUrl, fields, file) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  form.append("file", file);

  let response;
  try {
    response = await fetch(uploadUrl, { method: "POST", body: form });
  } catch {
    // No response at all: offline, or a request the browser refused itself.
    const connection = navigator.onLine ? "online" : "offline";
    return { failure: { reason: `network (${connection})`, retryable: true } };
  }
  if (!response.ok) {
    return {
      failure: {
        reason: await describeRefusal(response),
        retryable: response.status >= 500,
      },
    };
  }

  const { secure_url, width, height } = await response.json();
  return { stored: { src: secure_url, width, height } };
}

// "status 400: Invalid image file", or the status alone when Cloudinary sent no message.
async function describeRefusal(response) {
  const status = `status ${response.status}`;
  try {
    const { error } = await response.json();
    const message = error?.message?.slice(0, MAX_CLOUDINARY_MESSAGE);
    return message ? `${status}: ${message}` : status;
  } catch {
    return status;
  }
}

// What a report says of each failed file, never its name or contents: its place in the batch
// ("3 of 5"), its real format as sent and whether it was shrunk ("heic as picked"), and its size.
async function describeFailedFiles(failures, files, sent) {
  const formats = await Promise.all(
    failures.map(async ({ index }) => {
      const format = await readImageFormat(sent[index]);
      return `${format} ${sent[index] === files[index] ? "as picked" : "shrunk"}`;
    }),
  );
  return {
    positions: failures.map(({ index }) => `${index + 1} of ${files.length}`),
    formats,
    sizes: failures.map(
      ({ index }) => `${(sent[index].size / BYTES_PER_MB).toFixed(1)} MB`,
    ),
  };
}

// Retries a network failure or a 5xx after each RETRY_DELAYS_MS pause, with the same signature
// (it lasts an hour). A 4xx is never retried: a refused signature or file won't fix itself.
async function uploadWithRetries(uploadUrl, fields, file) {
  let result = await uploadOne(uploadUrl, fields, file);
  for (const delay of RETRY_DELAYS_MS) {
    if (!result.failure?.retryable) break;
    await pause(delay);
    result = await uploadOne(uploadUrl, fields, file);
  }
  return result;
}

// target: { websiteId, kind, galleryName? }, what the files are for, so the backend signs them into
// that website's subfolder for the kind (docs/api.md → Sign an Upload); files: the File objects.
// Returns { stored, failedIndexes }: stored holds each file's { src, width, height } as Cloudinary
// stored it, in the same order, or null for one that failed, and failedIndexes the places of the
// ones that failed, each reported to Sentry. Every file is tried, so a failure keeps the others.
// onProgress hears each step as the progress dialog words it: "Preparing photos…" while the files
// shrink, then "Uploading photos (done of total)…" before the uploads and as each one is stored
// (fetch has no upload progress events). A failed sign throws its ApiError
// (a 401 has already redirected to sign-in) and uploads nothing.
async function uploadImages(target, files, onProgress) {
  onProgress("Preparing photos…");
  const shrunk = await Promise.all(files.map(shrinkImage));

  const { uploadUrl, fields } = await apiFetch("/api/siteOwner/uploads/sign", {
    method: "POST",
    // Field by field: galleryName only for a gallery.
    body: {
      websiteId: target.websiteId,
      kind: target.kind,
      ...(target.kind === "gallery" ? { galleryName: target.galleryName } : {}),
    },
  });

  const stored = new Array(shrunk.length).fill(null);
  const failures = [];
  let done = 0;
  let next = 0;
  function reportUploads() {
    onProgress(`Uploading photos (${done} of ${shrunk.length})…`);
  }
  // Each worker takes the next file until none are left, so no more than MAX_PARALLEL_UPLOADS
  // uploads are ever in flight.
  async function worker() {
    while (next < shrunk.length) {
      const index = next;
      next += 1;
      const result = await uploadWithRetries(uploadUrl, fields, shrunk[index]);
      if (result.failure) {
        failures.push({ index, reason: result.failure.reason });
        continue;
      }
      stored[index] = result.stored;
      done += 1;
      reportUploads();
    }
  }

  reportUploads();
  const workerCount = Math.min(MAX_PARALLEL_UPLOADS, shrunk.length);
  await Promise.all(Array.from({ length: workerCount }, worker));

  if (failures.length === 0) return { stored, failedIndexes: [] };
  // In batch order, whichever upload finished first.
  failures.sort((a, b) => a.index - b.index);
  reportUploadFailure({
    failed: failures.length,
    total: shrunk.length,
    reasons: [...new Set(failures.map(({ reason }) => reason))],
    ...(await describeFailedFiles(failures, files, shrunk)),
  });
  return { stored, failedIndexes: failures.map(({ index }) => index) };
}

// images: a form's images, each { src, file?, name? }: a picked image's src is its object URL,
// file the File the site owner picked, and name what the form calls it ("image 3"), for the error.
// Uploads the picked ones and returns { storedBySrc, error }: a Map from the object URL of each one
// that uploaded to its stored { src, width, height }, and the UploadError naming the ones that
// failed, or null. With nothing picked it signs nothing and reports nothing. Each uploaded image's
// object URL is let go of; a failed one keeps its own for the retry. The form swaps the stored ones
// in itself, before showing the error, so a retry uploads only the rest and the form can keep
// anything else on the image (a gallery scales its crops).
// target: what the images are for (see uploadImages).
export async function uploadPicked(target, images, onProgress) {
  const picked = images.filter((image) => image.file);
  if (picked.length === 0) return { storedBySrc: new Map(), error: null };
  const { stored, failedIndexes } = await uploadImages(
    target,
    picked.map((image) => image.file),
    onProgress,
  );
  const storedBySrc = new Map();
  picked.forEach((image, index) => {
    if (!stored[index]) return;
    storedBySrc.set(image.src, stored[index]);
    releaseObjectUrl(image.src);
  });
  const error =
    failedIndexes.length === 0
      ? null
      : new UploadError(
          failedIndexes.map((index) => picked[index].name),
          picked.length,
        );
  return { storedBySrc, error };
}
