// objectUrls: letting go of a picked file's object URL once nothing shows it any more.

// A stored image's src is a Cloudinary URL and needs nothing.
export function releaseObjectUrl(src) {
  if (src?.startsWith("blob:")) URL.revokeObjectURL(src);
}
