// Tests for _lib/staffProfiles.js's memberUploads: the picked files a member holds, each named for
// an upload error.

import { describe, expect, it } from "vitest";
import { memberUploads } from "./staffProfiles";
import { imageFile } from "../../test/helpers";

const STORED = {
  src: "https://res.cloudinary.com/demo/image/upload/v1/3dwd-dev/stevie/one.jpg",
};

function pickedImage(name) {
  return { src: `blob:${name}`, file: imageFile(name) };
}

describe("memberUploads", () => {
  it("names the picked photo and portfolio images by their place, leaving stored ones out", () => {
    const member = {
      photo: pickedImage("face.jpg"),
      portfolio: [STORED, pickedImage("two.jpg")],
    };

    expect(memberUploads(member).map((image) => image.name)).toEqual([
      "photo",
      "portfolio image 2",
    ]);
  });

  it("puts the member's name first when the form saves several members", () => {
    const member = { photo: null, portfolio: [pickedImage("one.jpg")] };

    expect(memberUploads(member, "Ana")[0]).toMatchObject({
      src: "blob:one.jpg",
      name: "Ana, portfolio image 1",
    });
  });
});
