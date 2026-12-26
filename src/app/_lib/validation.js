// validation: the frontend copy of docs/api.md → Validation rules, UX only (the backend re-checks).
// Every check trims first, so a field holding only spaces counts as empty.

import { findLinks } from "./postFormatting";
import { readImageFormat } from "./imageFormat";
import { toPublishAt } from "./publishAt";
import { MAX_ALT_TEXT, MAX_PARAGRAPH, POST_FIELDS } from "./postFields";
import { toPostSlug } from "./postSlug";
import { GALLERY_FIELDS, MAX_CAPTION } from "./galleryFields";
import { MAX_LINK_TEXT, STAFF_PROFILE_FIELDS } from "./staffProfileFields";
import { MAX_ANSWER, MAX_QUESTION } from "./faqFields";
import { MAX_MESSAGE, MAX_SUBJECT, MAX_UPDATE_BODY } from "./inboxFields";

// Deliberately loose (something@something.something); the backend has the final say.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// An image file the site owner can pick (docs/api.md → Endpoints, Notes): Cloudinary is signed
// to accept only these formats, and the frontend checks the size before uploading.
const IMAGE_FILE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;
// Exported so ImageField shows the same words when the browser can't draw a picked file.
export const UNREADABLE_IMAGE_MESSAGE = "This file can't be read as an image.";
const DISGUISED_IMAGE_MESSAGE =
  "This file isn't really a jpg, png or webp. Save it as a JPEG and try again.";
// Paragraph link messages, word for word from docs/api.md → Paragraph formatting.
const LINK_URL_MESSAGE = "Each link must be a valid URL starting with https://";
const LINK_TEXT_REQUIRED_MESSAGE = "Each link needs link text.";
const LINK_TEXT_TOO_LONG_MESSAGE = "Link text must be 100 characters or fewer.";
// The backend's 409 for a taken gallery name, word for word (docs/api.md → Error messages), which
// the form also shows before submit. Exported so GalleryForm can show it without waiting for blur.
export const GALLERY_NAME_TAKEN_MESSAGE =
  "A gallery with this name already exists.";

export function isBlank(value) {
  return (value ?? "").trim() === "";
}

// An optional text field as the contract wants it: trimmed, or null when blank.
export function optional(value) {
  return isBlank(value) ? null : value.trim();
}

export function isTooLong(value, max) {
  return (value ?? "").trim().length > max;
}

export function isValidEmail(value) {
  return EMAIL_PATTERN.test((value ?? "").trim());
}

export function isHttpsUrl(value) {
  try {
    return new URL((value ?? "").trim()).protocol === "https:";
  } catch {
    return false;
  }
}

// A real calendar date in YYYY-MM-DD form. The round trip through Date rejects dates that
// match the pattern but don't exist (2026-02-30 would roll over to March).
export function isValidDate(value) {
  const trimmed = (value ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const date = new Date(`${trimmed}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(trimmed)
  );
}

// Validates a WebsitePicker value. A picked existing website needs nothing more; a new
// website needs a name and an https:// URL. Returns { fieldName: message } for each failure.
// These messages are the ones docs/flows.md lists for Create an Account.
export function validateWebsite({ websiteId, websiteName, websiteUrl }) {
  const errors = {};
  if (websiteId) return errors;
  if (isBlank(websiteName)) errors.websiteName = "A website name is required";
  if (!isHttpsUrl(websiteUrl))
    errors.websiteUrl = "A valid URL starting with https:// is required";
  return errors;
}

// Messages below match the backend's field messages word for word, unless noted.

// Checks a picked image file before it is kept: jpg, png or webp, at most 10 MB. Returns the
// message for a refused file, or null. These messages are the form's own (docs/flows.md).
export function imageFileError(file) {
  if (!IMAGE_FILE_TYPES.includes(file.type))
    return "Choose a jpg, png or webp image.";
  if (file.size > MAX_IMAGE_FILE_BYTES)
    return "Images must be 10 MB or smaller.";
  return null;
}

// The formats a picked file's bytes may hold: the same three as IMAGE_FILE_TYPES.
const IMAGE_FORMATS = ["jpeg", "png", "webp"];

// The check imageFileError can't make: a file's type comes from its name, so an iPhone's HEIC
// saved as ".jpeg" passes it, then fails at Submit. Reads the file's first bytes; a file that
// can't be read at all (a photo still in the cloud) is refused too. Resolves to a message, or
// null for a real jpg, png or webp.
export async function imageContentError(file) {
  const format = await readImageFormat(file);
  if (format === "unreadable") return UNREADABLE_IMAGE_MESSAGE;
  return IMAGE_FORMATS.includes(format) ? null : DISGUISED_IMAGE_MESSAGE;
}

// Validates one image element (the Add / Edit image dialog's Insert). Returns
// { fieldName: message } for each failure. src is set together with width and height (a picked
// file's once it loads, or the stored image's), so an image with a src always has its size. The
// src message is the form's own; the alt text messages match the backend's word for word.
export function validateImage({ src, altText }) {
  const errors = {};
  if (isBlank(src)) errors.src = "Choose an image.";
  if (isBlank(altText)) errors.altText = "Alt text is required.";
  else if (isTooLong(altText, MAX_ALT_TEXT))
    errors.altText = tooLongMessage("Alt text", MAX_ALT_TEXT);
  return errors;
}

// Validates one link in a paragraph, from findLinks or the editor's Link panel. Returns
// { linkText, url } messages for each failure.
export function validateParagraphLink({ linkText, url }) {
  const errors = {};
  if (isBlank(linkText)) errors.linkText = LINK_TEXT_REQUIRED_MESSAGE;
  else if (isTooLong(linkText, 100))
    errors.linkText = LINK_TEXT_TOO_LONG_MESSAGE;
  if (!isHttpsUrl(url)) errors.url = LINK_URL_MESSAGE;
  return errors;
}

// The message for the first failing [link text](url) in a paragraph, or null when every link
// passes. A link's text is checked before its URL, as on the backend.
function linkErrorIn(text) {
  for (const link of findLinks(text)) {
    const errors = validateParagraphLink(link);
    if (errors.linkText) return errors.linkText;
    if (errors.url) return errors.url;
  }
  return null;
}

// A field's message for text over its limit, as the backend words it.
function tooLongMessage(label, max) {
  return `${label} must be ${max} characters or fewer.`;
}

// A required plain text field with a limit (an update's title, a thread's subject, an FAQ's
// question). Returns the message, or null.
function requiredTextError(text, label, max) {
  if (isBlank(text)) return `${label} is required.`;
  if (isTooLong(text, max)) return tooLongMessage(label, max);
  return null;
}

// Validates text that may hold paragraph formatting (docs/api.md → Paragraph formatting): a post
// paragraph, an update's body, a thread message or an FAQ's answer. Returns the message, or null. Only the ends are
// trimmed when sent, so line breaks inside the text, and its markup, count toward the length.
export function formattedTextError(text, label, max) {
  return requiredTextError(text, label, max) ?? linkErrorIn(text);
}

// Keeps only the fields that have a message.
function withoutNulls(errors) {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message),
  );
}

// Validates one paragraph element (the paragraph dialogs' Insert).
export function validateParagraph({ text }) {
  return withoutNulls({
    text: formattedTextError(text, "Paragraph", MAX_PARAGRAPH),
  });
}

// Validates an update (docs/api.md → Validation rules, Updates): the admin's send and edit forms.
export function validateUpdate({ title, body }) {
  return withoutNulls({
    title: requiredTextError(title, "Title", MAX_SUBJECT),
    body: formattedTextError(body, "Body", MAX_UPDATE_BODY),
  });
}

// Validates a new thread's subject and first message (docs/api.md → Validation rules, Threads).
// The admin's account comes from the Accounts aside, so it needs no check here.
export function validateNewThread({ subject, message }) {
  return withoutNulls({
    subject: requiredTextError(subject, "Subject", MAX_SUBJECT),
    message: formattedTextError(message, "Message", MAX_MESSAGE),
  });
}

// Validates a reply in a thread (docs/api.md → Validation rules, Threads).
export function validateReply({ message }) {
  return withoutNulls({
    message: formattedTextError(message, "Message", MAX_MESSAGE),
  });
}

// Validates an FAQ (docs/api.md → Validation rules, FAQs). Its website is chosen
// before it, never typed with it.
export function validateFaq({ question, answer }) {
  return withoutNulls({
    question: requiredTextError(question, "Question", MAX_QUESTION),
    answer: formattedTextError(answer, "Answer", MAX_ANSWER),
  });
}

// Validates the top-level fields of the Create / Edit a Post form (each body element is checked
// by validateParagraph or validateImage before it is inserted). websiteId is only checked when
// requireWebsite is set (Create); Edit has no Website field.
export function validatePost(
  { websiteId, postName, postDate, header, slug, subHeader },
  { requireWebsite = false } = {},
) {
  const errors = {};
  if (requireWebsite && isBlank(websiteId))
    errors.websiteId = "Website is required.";
  if (isBlank(postName)) errors.postName = "Post name is required.";
  else if (isTooLong(postName, POST_FIELDS.postName.max))
    errors.postName = tooLongMessage("Post name", POST_FIELDS.postName.max);
  if (!isBlank(postDate) && !isValidDate(postDate))
    errors.postDate = "Enter a valid date (YYYY-MM-DD).";
  if (isTooLong(header, POST_FIELDS.header.max))
    errors.header = tooLongMessage("Header", POST_FIELDS.header.max);
  // Blank is allowed: the backend makes it from the header. Its length counts as typed.
  if (isTooLong(slug, POST_FIELDS.slug.max))
    errors.slug = tooLongMessage("Web address", POST_FIELDS.slug.max);
  else if (!isBlank(slug) && !toPostSlug(slug))
    errors.slug = "Web address needs at least one letter or digit.";
  if (isTooLong(subHeader, POST_FIELDS.subHeader.max))
    errors.subHeader = tooLongMessage("Sub header", POST_FIELDS.subHeader.max);
  return errors;
}

// A draft's publish date (docs/api.md → Validation rules, publishAt), as the form's local date. A
// blank date isn't scheduled. The day must be after today (its midnight, which is what is sent,
// must be in the future), except the date already stored (storedPublishAt, on Edit), which the
// backend also accepts once it has passed. Returns the message, or null.
export function validatePublishAt(
  publishDate,
  { storedPublishAt = null } = {},
) {
  if (isBlank(publishDate)) return null;
  if (!isValidDate(publishDate)) return "Enter a valid date and time.";
  const time = new Date(toPublishAt(publishDate)).getTime();
  if (storedPublishAt && time === new Date(storedPublishAt).getTime())
    return null;
  if (time <= Date.now()) return "Pick a go-live date after today.";
  return null;
}

// The names a gallery can't take (docs/api.md → Validation rules): the website's other
// galleries' names, trimmed and lowercased, since names are unique ignoring case. ownId leaves
// out the gallery being edited, so it can keep its own name. website: a website from
// GET /api/siteOwner/websites, or undefined before one is chosen.
export function takenGalleryNames(website, ownId) {
  return (website?.galleries ?? [])
    .filter((gallery) => gallery.id !== ownId)
    .map((gallery) => gallery.galleryName.trim().toLowerCase());
}

// Validates the top-level fields of the Create / Edit a Gallery form (each image is checked by
// validateGalleryImage before it is inserted). websiteId is only checked when requireWebsite is
// set (Create). takenNames is takenGalleryNames' list: a taken name is refused before submit, with
// the backend's 409 message, word for word, and the 409 stays the backend's fallback.
export function validateGallery(
  { websiteId, galleryName, title, copy },
  { requireWebsite = false, takenNames = [] } = {},
) {
  const errors = {};
  if (requireWebsite && isBlank(websiteId))
    errors.websiteId = "Website is required.";
  if (isBlank(galleryName)) errors.galleryName = "Gallery name is required.";
  else if (isTooLong(galleryName, GALLERY_FIELDS.galleryName.max))
    errors.galleryName = tooLongMessage(
      "Gallery name",
      GALLERY_FIELDS.galleryName.max,
    );
  else if (takenNames.includes(galleryName.trim().toLowerCase()))
    errors.galleryName = GALLERY_NAME_TAKEN_MESSAGE;
  if (isTooLong(title, GALLERY_FIELDS.title.max))
    errors.title = tooLongMessage("Title", GALLERY_FIELDS.title.max);
  if (isTooLong(copy, GALLERY_FIELDS.copy.max))
    errors.copy = tooLongMessage("Copy", GALLERY_FIELDS.copy.max);
  return errors;
}

// Validates one gallery image (the Add / Edit image dialog's Insert): a post image's checks, plus
// its optional caption. Its crops are made by the crop tool in the shape the backend needs, so
// they need no check here.
export function validateGalleryImage(image) {
  const errors = validateImage(image);
  if (isTooLong(image.caption, MAX_CAPTION))
    errors.caption = tooLongMessage("Caption", MAX_CAPTION);
  return errors;
}

// Validates a staff profile's own fields (docs/api.md → Validation rules, Staff profiles): only the
// name is required.
export function validateStaffProfile({ name, bio, email, emailText }) {
  const errors = {};
  const {
    name: nameField,
    bio: bioField,
    emailText: emailTextField,
  } = STAFF_PROFILE_FIELDS;
  if (isBlank(name)) errors.name = "Name is required.";
  else if (isTooLong(name, nameField.max))
    errors.name = tooLongMessage("Name", nameField.max);
  if (isTooLong(bio, bioField.max))
    errors.bio = tooLongMessage("Bio", bioField.max);
  if (!isBlank(email) && !isValidEmail(email))
    errors.email = "Enter a valid email address.";
  if (isTooLong(emailText, emailTextField.max))
    errors.emailText = tooLongMessage("Email text", emailTextField.max);
  return errors;
}

// Validates one of a staff profile's links (the link dialog's Save), with the backend's messages.
export function validateLink({ text, url }) {
  const errors = {};
  if (isBlank(text)) errors.text = "Link text is required.";
  else if (isTooLong(text, MAX_LINK_TEXT))
    errors.text = tooLongMessage("Link text", MAX_LINK_TEXT);
  if (isBlank(url)) errors.url = "Link URL is required.";
  else if (!isHttpsUrl(url))
    errors.url = "Must be a valid URL starting with https://";
  return errors;
}

// Validates an ability's request form (docs/api.md → Validation rules, Abilities): where on their
// website the site owner wants the ability's content to appear. Line breaks inside are kept.
export function validateRequestNote({ requestNote }) {
  const errors = {};
  if (isBlank(requestNote)) errors.requestNote = "Request note is required.";
  else if (isTooLong(requestNote, 1000))
    errors.requestNote = "Request note must be 1000 characters or fewer.";
  return errors;
}
