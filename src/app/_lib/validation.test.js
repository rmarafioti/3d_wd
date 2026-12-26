// Tests for validation: every rule in docs/api.md → Validation rules at its boundaries, with its
// message word for word, and the Paragraph formatting → Rejected examples row for row.

import { afterEach, describe, expect, it, vi } from "vitest";
import { IMAGE_BYTES, imageFile } from "../../test/helpers";
import {
  isBlank,
  isHttpsUrl,
  isTooLong,
  isValidDate,
  isValidEmail,
  imageContentError,
  imageFileError,
  takenGalleryNames,
  validateGallery,
  validateGalleryImage,
  validateImage,
  validateLink,
  validateFaq,
  validateNewThread,
  validateParagraph,
  validatePost,
  validatePublishAt,
  validateReply,
  validateRequestNote,
  validateStaffProfile,
  validateUpdate,
  validateWebsite,
} from "./validation";

const VALID_IMAGE = {
  src: "https://res.cloudinary.com/demo/image/upload/v1/3dwd-dev/stevie/a.jpg",
  width: 800,
  height: 600,
  altText: "Stevie on the couch",
};
const VALID_POST = { postName: "Walk day" };

describe("isBlank", () => {
  it.each([undefined, null, "", "   ", "\n\t"])(
    "treats %j as blank",
    (value) => {
      expect(isBlank(value)).toBe(true);
    },
  );

  it("treats text with surrounding spaces as not blank", () => {
    expect(isBlank("  a  ")).toBe(false);
  });
});

describe("isTooLong", () => {
  it("allows exactly max characters and rejects max + 1", () => {
    expect(isTooLong("a".repeat(100), 100)).toBe(false);
    expect(isTooLong("a".repeat(101), 100)).toBe(true);
  });

  it("counts length after trimming", () => {
    expect(isTooLong(`  ${"a".repeat(100)}  `, 100)).toBe(false);
  });

  it("treats a missing value as not too long", () => {
    expect(isTooLong(null, 100)).toBe(false);
  });
});

describe("isValidEmail", () => {
  it.each(["rich@example.com", "  rich@example.com  ", "a.b+c@sub.example.co"])(
    "accepts %j",
    (value) => {
      expect(isValidEmail(value)).toBe(true);
    },
  );

  it.each([
    "",
    "rich",
    "rich@",
    "rich@example",
    "@example.com",
    "ri ch@example.com",
  ])("rejects %j", (value) => {
    expect(isValidEmail(value)).toBe(false);
  });
});

describe("isHttpsUrl", () => {
  it.each(["https://www.steviethedog.com", "  https://example.com/path?q=1  "])(
    "accepts %j",
    (value) => {
      expect(isHttpsUrl(value)).toBe(true);
    },
  );

  it.each([
    "http://example.com",
    "https://",
    "example.com",
    "ftp://example.com",
    "",
    null,
  ])("rejects %j", (value) => {
    expect(isHttpsUrl(value)).toBe(false);
  });
});

describe("isValidDate", () => {
  it.each(["2026-10-07", "2028-02-29", " 2026-01-31 "])(
    "accepts %j",
    (value) => {
      expect(isValidDate(value)).toBe(true);
    },
  );

  it.each([
    "2026-02-30",
    "2027-02-29",
    "2026-13-01",
    "2026-1-5",
    "07/10/2026",
    "",
  ])("rejects %j", (value) => {
    expect(isValidDate(value)).toBe(false);
  });
});

describe("validateWebsite", () => {
  it("needs nothing more when an existing website is picked", () => {
    expect(
      validateWebsite({ websiteId: "w1", websiteName: "", websiteUrl: "" }),
    ).toEqual({});
  });

  it("requires a name and an https:// URL for a new website, with the flows.md messages", () => {
    expect(
      validateWebsite({
        websiteId: "",
        websiteName: " ",
        websiteUrl: "http://x.com",
      }),
    ).toEqual({
      websiteName: "A website name is required",
      websiteUrl: "A valid URL starting with https:// is required",
    });
  });
});

describe("validateImage", () => {
  it("accepts an image with a file and alt text", () => {
    expect(validateImage(VALID_IMAGE)).toEqual({});
  });

  it("asks for an image and alt text when both are missing", () => {
    expect(validateImage({ src: "", altText: "  " })).toEqual({
      src: "Choose an image.",
      altText: "Alt text is required.",
    });
  });

  it("allows 200 characters of alt text and rejects 201", () => {
    expect(validateImage({ ...VALID_IMAGE, altText: "a".repeat(200) })).toEqual(
      {},
    );
    expect(validateImage({ ...VALID_IMAGE, altText: "a".repeat(201) })).toEqual(
      { altText: "Alt text must be 200 characters or fewer." },
    );
  });
});

describe("imageFileError", () => {
  const MB = 1024 * 1024;

  it.each(["image/jpeg", "image/png", "image/webp"])("accepts %s", (type) => {
    expect(imageFileError({ type, size: MB })).toBeNull();
  });

  it.each(["image/gif", "image/svg+xml", "application/pdf", ""])(
    "refuses %j",
    (type) => {
      expect(imageFileError({ type, size: MB })).toBe(
        "Choose a jpg, png or webp image.",
      );
    },
  );

  it("allows 10 MB and refuses anything larger", () => {
    expect(imageFileError({ type: "image/png", size: 10 * MB })).toBeNull();
    expect(imageFileError({ type: "image/png", size: 10 * MB + 1 })).toBe(
      "Images must be 10 MB or smaller.",
    );
  });
});

describe("imageContentError", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])(
    "accepts a file that really is %s",
    async (type) => {
      expect(await imageContentError(imageFile("photo", type))).toBeNull();
    },
  );

  it("refuses an iPhone HEIC named .jpeg", async () => {
    const file = imageFile(
      "drawing.jpeg",
      "image/jpeg",
      1024,
      IMAGE_BYTES.heic,
    );

    expect(await imageContentError(file)).toBe(
      "This file isn't really a jpg, png or webp. Save it as a JPEG and try again.",
    );
  });

  it("refuses a file whose bytes can't be read", async () => {
    const file = imageFile("cloud.jpg");
    file.slice = () => ({
      arrayBuffer: () => Promise.reject(new Error("NotReadableError")),
    });

    expect(await imageContentError(file)).toBe(
      "This file can't be read as an image.",
    );
  });
});

describe("validateParagraph", () => {
  it("requires text that isn't blank after trimming", () => {
    expect(validateParagraph({ text: " \n " })).toEqual({
      text: "Paragraph is required.",
    });
  });

  it("allows 10000 characters and rejects 10001", () => {
    expect(validateParagraph({ text: "a".repeat(10000) })).toEqual({});
    expect(validateParagraph({ text: "a".repeat(10001) })).toEqual({
      text: "Paragraph must be 10000 characters or fewer.",
    });
  });

  it("accepts formatted text with a valid link", () => {
    expect(
      validateParagraph({
        text: "**Bold** and *italic* and [a link](https://example.com)",
      }),
    ).toEqual({});
  });

  // docs/api.md → Paragraph formatting → Rejected examples.
  it.each([
    [
      "[menu](http://example.com)",
      "Each link must be a valid URL starting with https://",
    ],
    [
      "[menu](javascript:alert(1))",
      "Each link must be a valid URL starting with https://",
    ],
    ["[ ](https://example.com)", "Each link needs link text."],
    [
      "**[menu](http://example.com)**",
      "Each link must be a valid URL starting with https://",
    ],
    [
      `[${"a".repeat(101)}](https://example.com)`,
      "Link text must be 100 characters or fewer.",
    ],
  ])("rejects %s", (text, message) => {
    expect(validateParagraph({ text })).toEqual({ text: message });
  });

  it("checks a link's text before its URL", () => {
    expect(validateParagraph({ text: "[ ](http://x)" })).toEqual({
      text: "Each link needs link text.",
    });
  });

  it("reports the first failing link in the text", () => {
    expect(
      validateParagraph({
        text: "[ok](https://example.com) [old](http://example.com) [ ](https://example.com)",
      }),
    ).toEqual({
      text: "Each link must be a valid URL starting with https://",
    });
  });
});

describe("validatePost", () => {
  it("accepts the required fields alone", () => {
    expect(validatePost(VALID_POST)).toEqual({});
  });

  it("requires a website only when requireWebsite is set", () => {
    expect(validatePost({ ...VALID_POST, websiteId: "" })).toEqual({});
    expect(
      validatePost({ ...VALID_POST, websiteId: "" }, { requireWebsite: true }),
    ).toEqual({
      websiteId: "Website is required.",
    });
  });

  it("reports missing required fields with the backend's messages", () => {
    expect(validatePost({ postName: " " })).toEqual({
      postName: "Post name is required.",
    });
  });

  it("enforces every max length at max + 1", () => {
    expect(
      validatePost({
        postName: "a".repeat(101),
        header: "a".repeat(151),
        slug: "a".repeat(61),
        subHeader: "a".repeat(201),
      }),
    ).toEqual({
      postName: "Post name must be 100 characters or fewer.",
      header: "Header must be 150 characters or fewer.",
      slug: "Web address must be 60 characters or fewer.",
      subHeader: "Sub header must be 200 characters or fewer.",
    });
  });

  it("allows every field at exactly its max length", () => {
    expect(
      validatePost({
        postName: "a".repeat(100),
        header: "a".repeat(150),
        slug: "a".repeat(60),
        subHeader: "a".repeat(200),
      }),
    ).toEqual({});
  });

  it("allows a blank web address, and refuses one with no letter or digit", () => {
    expect(validatePost({ ...VALID_POST, slug: " " })).toEqual({});
    expect(validatePost({ ...VALID_POST, slug: "My First Post!" })).toEqual({});
    expect(validatePost({ ...VALID_POST, slug: "!!!" })).toEqual({
      slug: "Web address needs at least one letter or digit.",
    });
  });

  it("checks postDate only when one is given", () => {
    expect(validatePost({ ...VALID_POST, postDate: "" })).toEqual({});
    expect(validatePost({ ...VALID_POST, postDate: "2026-02-30" })).toEqual({
      postDate: "Enter a valid date (YYYY-MM-DD).",
    });
  });
});

describe("validatePublishAt", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("passes while no date is picked, since the draft isn't scheduled", () => {
    expect(validatePublishAt(" ")).toBeNull();
  });

  it("rejects a date that isn't real", () => {
    expect(validatePublishAt("2030-02-30")).toBe(
      "Enter a valid date and time.",
    );
  });

  it("rejects today, whose midnight has passed, and passes tomorrow", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2030, 10, 20, 8, 0) });

    expect(validatePublishAt("2030-11-20")).toBe(
      "Pick a go-live date after today.",
    );
    expect(validatePublishAt("2030-11-21")).toBeNull();
  });

  it("passes the stored date on Edit, even once it has passed", () => {
    const storedPublishAt = new Date(2020, 10, 20).toISOString();

    expect(validatePublishAt("2020-11-20", { storedPublishAt })).toBeNull();
  });
});

describe("takenGalleryNames", () => {
  const WEBSITE = {
    id: "w1",
    galleries: [
      { id: "g1", galleryName: " Our Interior " },
      { id: "g2", galleryName: "Artwork" },
    ],
  };

  it("lists the website's gallery names, trimmed and lowercased", () => {
    expect(takenGalleryNames(WEBSITE)).toEqual(["our interior", "artwork"]);
  });

  it("leaves out the gallery being edited, so it can keep its own name", () => {
    expect(takenGalleryNames(WEBSITE, "g1")).toEqual(["artwork"]);
  });

  it("is empty before a website is chosen", () => {
    expect(takenGalleryNames(undefined)).toEqual([]);
  });
});

describe("validateGallery", () => {
  const VALID_GALLERY = { galleryName: "Our Interior", title: "", copy: "" };

  it("passes a gallery with only its name", () => {
    expect(validateGallery(VALID_GALLERY)).toEqual({});
  });

  it("requires a website only when asked (Create)", () => {
    expect(
      validateGallery(
        { ...VALID_GALLERY, websiteId: "" },
        { requireWebsite: true },
      ),
    ).toEqual({ websiteId: "Website is required." });
  });

  it("requires a gallery name that isn't blank", () => {
    expect(validateGallery({ ...VALID_GALLERY, galleryName: "  " })).toEqual({
      galleryName: "Gallery name is required.",
    });
  });

  it("refuses a name the website already has, in any case, with the backend's 409 message", () => {
    expect(
      validateGallery(
        { ...VALID_GALLERY, galleryName: " OUR interior " },
        { takenNames: ["our interior"] },
      ),
    ).toEqual({ galleryName: "A gallery with this name already exists." });
  });

  it("refuses every field one past its max length, and allows it at the max", () => {
    expect(
      validateGallery({
        galleryName: "a".repeat(101),
        title: "a".repeat(151),
        copy: "a".repeat(2001),
      }),
    ).toEqual({
      galleryName: "Gallery name must be 100 characters or fewer.",
      title: "Title must be 150 characters or fewer.",
      copy: "Copy must be 2000 characters or fewer.",
    });
    expect(
      validateGallery({
        galleryName: "a".repeat(100),
        title: "a".repeat(150),
        copy: "a".repeat(2000),
      }),
    ).toEqual({});
  });
});

describe("validateGalleryImage", () => {
  it("checks an image as a post image, plus a caption of at most 300 characters", () => {
    expect(
      validateGalleryImage({ ...VALID_IMAGE, caption: "a".repeat(300) }),
    ).toEqual({});
    expect(
      validateGalleryImage({ ...VALID_IMAGE, caption: "a".repeat(301) }),
    ).toEqual({ caption: "Caption must be 300 characters or fewer." });
    expect(validateGalleryImage({ ...VALID_IMAGE, altText: "" })).toEqual({
      altText: "Alt text is required.",
    });
  });
});

describe("validateRequestNote", () => {
  it("requires a note that isn't blank", () => {
    expect(validateRequestNote({ requestNote: " \n " })).toEqual({
      requestNote: "Request note is required.",
    });
  });

  it("allows 1000 characters and refuses 1001", () => {
    expect(validateRequestNote({ requestNote: "a".repeat(1000) })).toEqual({});
    expect(validateRequestNote({ requestNote: "a".repeat(1001) })).toEqual({
      requestNote: "Request note must be 1000 characters or fewer.",
    });
  });
});

describe("validateUpdate", () => {
  it("requires a title and a body that aren't blank after trimming", () => {
    expect(validateUpdate({ title: " ", body: " \n " })).toEqual({
      title: "Title is required.",
      body: "Body is required.",
    });
  });

  it("allows a 120-character title and a 10000-character body, and rejects one more", () => {
    expect(
      validateUpdate({ title: "a".repeat(120), body: "b".repeat(10000) }),
    ).toEqual({});
    expect(
      validateUpdate({ title: "a".repeat(121), body: "b".repeat(10001) }),
    ).toEqual({
      title: "Title must be 120 characters or fewer.",
      body: "Body must be 10000 characters or fewer.",
    });
  });

  it("checks the body's links with the paragraph link rules", () => {
    expect(
      validateUpdate({ title: "News", body: "See [menu](http://x.com)" }),
    ).toEqual({ body: "Each link must be a valid URL starting with https://" });
  });
});

describe("validateFaq", () => {
  it("requires a question and an answer", () => {
    expect(validateFaq({ question: " ", answer: "" })).toEqual({
      question: "Question is required.",
      answer: "Answer is required.",
    });
  });

  it("allows a 300-character question and a 5000-character answer, and rejects one more", () => {
    expect(
      validateFaq({ question: "a".repeat(300), answer: "b".repeat(5000) }),
    ).toEqual({});
    expect(
      validateFaq({ question: "a".repeat(301), answer: "b".repeat(5001) }),
    ).toEqual({
      question: "Question must be 300 characters or fewer.",
      answer: "Answer must be 5000 characters or fewer.",
    });
  });

  it("checks the answer's links, never the question's", () => {
    const link = "[us](http://x.com)";

    expect(validateFaq({ question: link, answer: link })).toEqual({
      answer: "Each link must be a valid URL starting with https://",
    });
  });
});

describe("validateNewThread", () => {
  it("requires a subject and a message", () => {
    expect(validateNewThread({ subject: "", message: "" })).toEqual({
      subject: "Subject is required.",
      message: "Message is required.",
    });
  });

  it("allows a 120-character subject and a 5000-character message, and rejects one more", () => {
    expect(
      validateNewThread({
        subject: "a".repeat(120),
        message: "b".repeat(5000),
      }),
    ).toEqual({});
    expect(
      validateNewThread({
        subject: "a".repeat(121),
        message: "b".repeat(5001),
      }),
    ).toEqual({
      subject: "Subject must be 120 characters or fewer.",
      message: "Message must be 5000 characters or fewer.",
    });
  });

  it("checks the message's links, the link text before its URL", () => {
    expect(
      validateNewThread({ subject: "Hi", message: "[ ](http://x.com)" }),
    ).toEqual({ message: "Each link needs link text." });
  });
});

describe("validateReply", () => {
  it("requires a message", () => {
    expect(validateReply({ message: " \n " })).toEqual({
      message: "Message is required.",
    });
  });

  it("allows a 5000-character message, and rejects one more", () => {
    expect(validateReply({ message: "b".repeat(5000) })).toEqual({});
    expect(validateReply({ message: "b".repeat(5001) })).toEqual({
      message: "Message must be 5000 characters or fewer.",
    });
  });

  it("checks the message's links", () => {
    expect(validateReply({ message: "See [menu](http://x.com)" })).toEqual({
      message: "Each link must be a valid URL starting with https://",
    });
  });
});

describe("validateStaffProfile", () => {
  it("requires only the name, trimmed", () => {
    expect(validateStaffProfile({ name: "  " })).toEqual({
      name: "Name is required.",
    });
    expect(validateStaffProfile({ name: "Jess", bio: "", email: "" })).toEqual(
      {},
    );
  });

  it("allows a name, bio and email text at their limits", () => {
    expect(
      validateStaffProfile({
        name: "x".repeat(100),
        bio: "x".repeat(2000),
        email: "jess@example.com",
        emailText: "x".repeat(100),
      }),
    ).toEqual({});
  });

  it("refuses a name, bio or email text over its limit, and an email that isn't one", () => {
    expect(
      validateStaffProfile({
        name: "x".repeat(101),
        bio: "x".repeat(2001),
        email: "jess@",
        emailText: "x".repeat(101),
      }),
    ).toEqual({
      name: "Name must be 100 characters or fewer.",
      bio: "Bio must be 2000 characters or fewer.",
      email: "Enter a valid email address.",
      emailText: "Email text must be 100 characters or fewer.",
    });
  });
});

describe("validateLink", () => {
  it("allows link text at its limit", () => {
    expect(
      validateLink({ text: "x".repeat(100), url: "https://example.com" }),
    ).toEqual({});
  });

  it("requires its text and an https:// URL, with the backend's words", () => {
    expect(validateLink({ text: " ", url: "" })).toEqual({
      text: "Link text is required.",
      url: "Link URL is required.",
    });
    expect(
      validateLink({ text: "x".repeat(101), url: "http://example.com" }),
    ).toEqual({
      text: "Link text must be 100 characters or fewer.",
      url: "Must be a valid URL starting with https://",
    });
    expect(validateLink({ text: "Shop", url: "https://example.com" })).toEqual(
      {},
    );
  });
});
