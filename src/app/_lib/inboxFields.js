// inboxFields: the inbox's length limits (docs/api.md → Validation rules, Updates and Threads),
// written only here: validation.js and the inbox's forms read them.

// An update's title and a thread's subject.
export const MAX_SUBJECT = 120;
// A thread's message, the first and each reply.
export const MAX_MESSAGE = 5000;
export const MAX_UPDATE_BODY = 10000;
