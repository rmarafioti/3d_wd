// shrinkImage: re-encodes a picked image as a JPEG in the browser before upload (a PNG with
// transparency stays PNG), so it goes up well under 1 MB, without its metadata (docs/api.md → Notes).

// Cloudinary keeps nothing larger anyway (the signed c_limit,w_2500,h_2500).
const MAX_SIDE = 2500;
const JPEG_QUALITY = 0.85;

// The canvas's toBlob as a promise; null when the browser can't encode the image.
function encode(canvas, type) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, JPEG_QUALITY));
}

// Whether any pixel is see-through. Reads the whole canvas, since a few transparent pixels at an
// edge would blend away at a smaller size; a canvas that can't be read counts as transparent, so
// the PNG stays as it was.
function hasTransparency(context, width, height) {
  try {
    const { data } = context.getImageData(0, 0, width, height);
    for (let alpha = 3; alpha < data.length; alpha += 4) {
      if (data[alpha] < 255) return true;
    }
    return false;
  } catch {
    return true;
  }
}

// file: a File already checked by ImageField (jpg, png or webp, at most 10 MB). Returns the
// shrunk File, or the original when the browser can't decode or encode it, so Submit never fails
// here: the original is still a valid upload, and Cloudinary scales it down itself.
export async function shrinkImage(file) {
  let bitmap;
  try {
    // "from-image" applies the photo's EXIF orientation, so a photo the phone saved rotated
    // isn't uploaded sideways once its metadata is gone.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  // Every photo is re-encoded, however small, so its metadata (a phone photo's GPS location among
  // it) never goes up.
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    // A PNG with transparency stays PNG, so a logo keeps it; everything else becomes JPEG, since
    // an opaque PNG photo or artwork is several MB, and every crop Cloudinary cuts from it is too.
    const keepsPng =
      file.type === "image/png" &&
      hasTransparency(context, canvas.width, canvas.height);
    const blob = await encode(canvas, keepsPng ? "image/png" : "image/jpeg");
    if (!blob) return file;

    const name =
      file.name.replace(/\.[^.]*$/, "") + (keepsPng ? ".png" : ".jpg");
    return new File([blob], name, { type: blob.type });
  } catch {
    return file;
  } finally {
    bitmap.close();
  }
}
