// staffProfiles: one staff member in the profile forms: its form values, what still holds it back,
// its payload, its picked files and the swap after their upload.

import { isBlank, optional, validateStaffProfile } from "./validation";
import { cropIssues, scaleCrop } from "./crops";
import {
  imageToFormValues,
  toImagePayload,
  withStoredImage,
} from "./galleryImages";
import { FRAMES } from "./abilities";
import { publishAtToDate } from "./publishAt";

// A new member: only the name is ever required.
export function emptyMember() {
  return {
    key: crypto.randomUUID(),
    name: "",
    bio: "",
    email: "",
    emailText: "",
    photo: null,
    links: [],
    portfolio: [],
  };
}

// Form values for a StaffProfile loaded by useStaffProfile: nulls become "", each link gets a
// client-only key, and each portfolio image keeps its id. status and the stored publishAt are read,
// never sent.
export function staffProfileToFormValues(profile) {
  return {
    key: profile.id,
    status: profile.status,
    publishAt: profile.publishAt,
    publishDate: publishAtToDate(profile.publishAt),
    name: profile.name,
    bio: profile.bio ?? "",
    email: profile.email ?? "",
    emailText: profile.emailText ?? "",
    photo: profile.photo,
    links: profile.links.map((link) => ({
      key: crypto.randomUUID(),
      text: link.text,
      url: link.url,
    })),
    portfolio: profile.portfolio.map(imageToFormValues),
  };
}

// Whether a member can be inserted or submitted: its own fields pass, and its portfolio's crops
// are consistent. Each link, photo and image was checked in its own dialog first.
export function memberIsValid(member) {
  return (
    Object.keys(validateStaffProfile(member)).length === 0 &&
    cropIssues(member.portfolio).messages.length === 0
  );
}

// One member in the contract's shape, once its files are uploaded: blank optional fields as null,
// so an edit clears them; links and portfolio as the whole lists.
export function toProfilePayload(member) {
  const { photo } = member;
  return {
    name: member.name.trim(),
    bio: optional(member.bio),
    email: optional(member.email),
    // The backend keeps the words only with an email; null shows the default.
    emailText: isBlank(member.email) ? null : optional(member.emailText),
    photo: photo
      ? {
          src: photo.src,
          width: photo.width,
          height: photo.height,
          altText: photo.altText.trim(),
          crop: photo.crop,
        }
      : null,
    links: member.links.map((link) => ({
      text: link.text.trim(),
      url: link.url.trim(),
    })),
    portfolio: member.portfolio.map(toImagePayload),
  };
}

// Every picked file a member holds, its photo's and its portfolio's, for uploadPicked, each named
// for an upload error ("photo", "portfolio image 3"), after the member's name when one form saves
// several members ("Ana, portfolio image 3").
export function memberUploads(member, memberName) {
  const prefix = memberName ? `${memberName}, ` : "";
  return [
    member.photo && { ...member.photo, name: `${prefix}photo` },
    ...member.portfolio.map((image, index) => ({
      ...image,
      name: `${prefix}portfolio image ${index + 1}`,
    })),
  ].filter((image) => image?.file);
}

// Every picked file's object URL a member holds, so a form can let go of them.
export function memberObjectUrls(member) {
  return [member.photo, ...member.portfolio]
    .map((image) => image?.src)
    .filter((src) => src?.startsWith("blob:"));
}

// A member after Submit's upload: each uploaded file's stored src and size in its place, and its
// crops scaled to the stored size. frame: the website's FRAMES key, the photo crop's shape.
export function withStoredMember(member, storedBySrc, frame) {
  let { photo } = member;
  const stored = photo && storedBySrc.get(photo.src);
  if (stored) {
    const { file: _file, ...rest } = photo;
    const picked = { width: photo.width, height: photo.height };
    const kind = FRAMES[frame].aspect === 1 ? "thumbnail" : "mobile";
    photo = {
      ...rest,
      ...stored,
      crop: scaleCrop(photo.crop, picked, stored, kind),
    };
  }
  return {
    ...member,
    photo,
    portfolio: member.portfolio.map((image) =>
      withStoredImage(image, storedBySrc),
    ),
  };
}
