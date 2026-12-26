// pillTones: the Pill tone for a post's, gallery's, staff profile's or FAQ's status and for each
// kind of mail, so every place showing one reads the same colour.

// The pill that says what a mail item is: an update can't be replied to, a message (a thread, as
// the API calls it) can.
export const MAIL_TONE = { update: "plain", message: "brass" };

// A post's, gallery's, staff profile's or FAQ's status: "published" on, "draft" red.
export function statusTone(status) {
  return status === "published" ? "on" : "red";
}
