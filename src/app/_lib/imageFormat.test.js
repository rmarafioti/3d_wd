// Tests for _lib/imageFormat.js: a file's real format read from its first bytes, whatever its name.

import { describe, expect, it } from "vitest";
import { readImageFormat } from "./imageFormat";
import { IMAGE_BYTES, imageFile } from "../../test/helpers";

describe("readImageFormat", () => {
  it.each([
    ["image/jpeg", "jpeg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
  ])("reads a %s file as %s", async (type, format) => {
    expect(await readImageFormat(imageFile("photo", type))).toBe(format);
  });

  it("reads an iPhone HEIC named .jpeg as heic", async () => {
    const file = imageFile(
      "drawing.jpeg",
      "image/jpeg",
      1024,
      IMAGE_BYTES.heic,
    );

    expect(await readImageFormat(file)).toBe("heic");
  });

  it("reads anything else as other", async () => {
    const file = imageFile("dog.gif", "image/gif", 1024, [0x47, 0x49, 0x46]);

    expect(await readImageFormat(file)).toBe("other");
  });

  it("says unreadable when the file's bytes can't be read", async () => {
    const file = imageFile("cloud.jpg");
    file.slice = () => ({
      arrayBuffer: () => Promise.reject(new Error("NotReadableError")),
    });

    expect(await readImageFormat(file)).toBe("unreadable");
  });
});
