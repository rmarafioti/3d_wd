// galleryImages: a list of gallery-shaped images (a gallery's images, a staff profile's portfolio)
// in the form: its form values, its payload, a move, the upload swap and a new mobile shape.

import { optional } from "./validation";
import { reshapeCrop, scaleCrop } from "./crops";

// A new image has no file yet; src, width and height are set together once one is picked.
export const EMPTY_IMAGE = {
  src: "",
  width: null,
  height: null,
  altText: "",
  caption: "",
  thumbnailCrop: null,
  mobileCrop: null,
};

// Form values for a stored image: it keeps its id (and uses it as its key), and a null caption
// becomes "", so its input is controlled.
export function imageToFormValues(image) {
  return {
    key: image.id,
    id: image.id,
    src: image.src,
    width: image.width,
    height: image.height,
    altText: image.altText,
    caption: image.caption ?? "",
    thumbnailCrop: image.thumbnailCrop,
    mobileCrop: image.mobileCrop,
  };
}

// One image in the contract's shape, once it is uploaded. The client-only key is dropped, id is
// only sent for an image that already exists, and a missing crop is null.
export function toImagePayload(image) {
  const { id, src, width, height, altText, caption } = image;
  return {
    ...(id ? { id } : {}),
    src,
    width,
    height,
    altText: altText.trim(),
    caption: optional(caption),
    thumbnailCrop: image.thumbnailCrop ?? null,
    mobileCrop: image.mobileCrop ?? null,
  };
}

// The list with the item at index moved by offset (-1 up, 1 down).
export function moveItem(list, index, offset) {
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(index + offset, 0, item);
  return next;
}

// An image after Submit's upload (storedBySrc: uploadPicked's map from a picked file's src to its
// stored { src, width, height }): the stored src and size in place of the file, and its crops
// scaled from the picked size to the stored one. An image that wasn't uploaded is returned as is.
export function withStoredImage(image, storedBySrc) {
  const stored = storedBySrc.get(image.src);
  if (!stored) return image;
  const { file: _file, ...rest } = image;
  const picked = { width: image.width, height: image.height };
  return {
    ...rest,
    ...stored,
    thumbnailCrop: scaleCrop(image.thumbnailCrop, picked, stored, "thumbnail"),
    mobileCrop: scaleCrop(image.mobileCrop, picked, stored, "mobile"),
  };
}

// Every mobile crop redrawn in a new shape (aspect, from MOBILE_SHAPES) around its own centre, in
// its image's own pixels, so none is lost and all share the shape.
export function withMobileShape(images, aspect) {
  return images.map((image) =>
    image.mobileCrop
      ? {
          ...image,
          mobileCrop: reshapeCrop(image.mobileCrop, aspect, {
            width: image.width,
            height: image.height,
          }),
        }
      : image,
  );
}
