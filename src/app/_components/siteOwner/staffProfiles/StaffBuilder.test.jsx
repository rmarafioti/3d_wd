// Tests for StaffBuilder, Create Staff Profiles: a staff saved in order with one request, at most 5
// at once, each member edited in its own form, their photos' uploads, and the backend's per-member messages. The flow it
// shares with Create FAQs is tested in FaqBuilder.test.jsx.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StaffBuilder from "./StaffBuilder";
import {
  imageFile,
  mockFetch,
  stubImageLoading,
  stubImageShrinking,
  stubObjectUrls,
} from "../../../../test/helpers";

const FOLDER_URL =
  "https://res.cloudinary.com/demo/image/upload/v1792541844/3dwd-dev/steviethedog";
const UPLOAD_URL = "https://api.cloudinary.com/v1_1/demo/image/upload";
const SIGNATURE = {
  uploadUrl: UPLOAD_URL,
  fields: { folder: "3dwd-dev/steviethedog", signature: "0a1b2c" },
};
const STAFF_ABILITY = {
  id: "ab3",
  kind: "staffProfiles",
  status: "added",
  turnedOn: true,
  placement: "requested",
  frame: "square",
  requestNote: null,
  requestedAt: null,
};
const STEVIE = {
  id: "w1",
  websiteName: "Stevie The Dog",
  abilities: [STAFF_ABILITY],
  posts: [],
  galleries: [],
  staffProfiles: [],
  faqs: [],
};
const GOOD_BOYS = { ...STEVIE, id: "w2", websiteName: "Good Boys" };

function button(name, container = document.body) {
  return within(container).getByRole("button", { name });
}

function renderBuilder({
  websites = [STEVIE],
  onSubmit = vi.fn(),
  onRequest = vi.fn(),
} = {}) {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <StaffBuilder
      websites={websites}
      onSubmit={onSubmit}
      onRequest={onRequest}
      onSuccess={onSuccess}
      onClose={onClose}
    />,
  );
  return { user, onSubmit, onRequest, onSuccess, onClose };
}

// Names a new member and adds it to the staff, from its Name step.
async function addMember(user, name) {
  await user.type(screen.getByLabelText("Name"), name);
  await user.click(button("Next"));
  await user.click(button("Insert"));
}

// The same, with a main photo: a 4000 × 3000 file, which starts on its centred square crop.
async function addMemberWithPhoto(user, loads, name) {
  await user.type(screen.getByLabelText("Name"), name);
  await user.click(button("Next"));
  await user.click(button("Actions for main photo"));
  await user.click(button("Add"));
  const photoDialog = screen.getByRole("dialog", { name: "Add a main photo" });
  await user.upload(
    within(photoDialog).getByLabelText("Image"),
    imageFile(`${name}.jpg`),
  );
  loads.at(-1).load(4000, 3000);
  await user.type(within(photoDialog).getByLabelText("Alt Text"), name);
  await user.click(button("Save", photoDialog));
  await user.click(button("Insert"));
}

// Cloudinary's answer for the nth upload: a 4000 × 3000 file stored at 2500 × 1875.
function stored(n) {
  return {
    body: {
      secure_url: `${FOLDER_URL}/stored${n}.jpg`,
      width: 2500,
      height: 1875,
    },
  };
}

// A builder holding Jess and Sam, a photo each, Cloudinary answering `uploads` in order.
async function renderTwoPhotos(uploads) {
  const loads = stubImageLoading();
  stubObjectUrls();
  stubImageShrinking({ width: 4000, height: 3000 });
  const { calls } = mockFetch({
    "POST /api/siteOwner/uploads/sign": { body: { data: SIGNATURE } },
    [`POST ${UPLOAD_URL}`]: uploads,
  });
  const builder = renderBuilder({ onSubmit: vi.fn().mockResolvedValue([]) });
  await addMemberWithPhoto(builder.user, loads, "Jess");
  await builder.user.click(button("+ Add member"));
  await addMemberWithPhoto(builder.user, loads, "Sam");
  return { ...builder, calls };
}

// Each saved member's photo: 3000 × 3000 centred in the picked file, × 0.625 on the stored one.
function savedPhoto(n, altText) {
  return {
    src: `${FOLDER_URL}/stored${n}.jpg`,
    width: 2500,
    height: 1875,
    altText,
    crop: { x: 313, y: 0, width: 1875, height: 1875 },
  };
}

function staffRows() {
  const staff = screen.getByRole("region", { name: "Staff" });
  return within(staff)
    .getAllByRole("listitem")
    .map((row) => row.textContent);
}

describe("StaffBuilder", () => {
  it("saves a staff of one member with only a name", async () => {
    const onSubmit = vi.fn().mockResolvedValue([]);
    const { user, onSuccess } = renderBuilder({ onSubmit });

    await addMember(user, "Jess Rivera");
    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith({
      websiteId: "w1",
      status: "published",
      profiles: [
        {
          name: "Jess Rivera",
          bio: null,
          email: null,
          emailText: null,
          photo: null,
          links: [],
          portfolio: [],
        },
      ],
    });
  });

  it("picks the website first when there is more than one", async () => {
    const onSubmit = vi.fn().mockResolvedValue([]);
    const { user } = renderBuilder({
      websites: [STEVIE, GOOD_BOYS],
      onSubmit,
    });
    expect(button("Next")).toBeDisabled();

    await user.selectOptions(screen.getByLabelText("Website"), "w2");
    await user.click(button("Next"));
    await addMember(user, "Jess Rivera");
    await user.click(button("Submit"));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].websiteId).toBe("w2");
  });

  it("sends the members in the order they were added, in one request", async () => {
    const onSubmit = vi.fn().mockResolvedValue([]);
    const { user } = renderBuilder({ onSubmit });
    await addMember(user, "Jess");
    for (const name of ["Sam", "Ana"]) {
      await user.click(button("+ Add member"));
      await addMember(user, name);
    }

    await user.click(button("Submit"));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0].profiles.map((p) => p.name)).toEqual([
      "Jess",
      "Sam",
      "Ana",
    ]);
  });

  it("asks where the staff goes first, and sends it once the staff is saved", async () => {
    const unplaced = {
      ...STEVIE,
      abilities: [{ ...STAFF_ABILITY, placement: null }],
    };
    const onSubmit = vi.fn().mockResolvedValue([]);
    const { user, onRequest } = renderBuilder({
      websites: [unplaced],
      onSubmit,
    });
    expect(
      screen.getByRole("dialog", {
        name: "Where should your staff profiles go?",
      }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Where on your website"), "A page.");
    await user.click(button("Next"));
    await addMember(user, "Jess");
    expect(onRequest).not.toHaveBeenCalled();
    await user.click(button("Submit"));

    await waitFor(() =>
      expect(onRequest).toHaveBeenCalledWith("ab3", "A page."),
    );
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("edits a member already in the list, from its own review view", async () => {
    const onSubmit = vi.fn().mockResolvedValue([]);
    const { user } = renderBuilder({ onSubmit });
    await addMember(user, "Jess");

    await user.click(button("Actions for Jess"));
    await user.click(button("Edit"));
    const editor = screen.getByRole("dialog", { name: "Edit staff member" });
    expect(button("Save", editor)).toBeDisabled();
    await user.click(button("Actions for name", editor));
    await user.click(button("Edit", editor));
    await user.type(screen.getByLabelText("Name"), " Rivera");
    await user.click(screen.getAllByRole("button", { name: "Save" }).at(-1));
    await user.click(button("Save"));
    await user.click(button("Submit"));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].profiles.map((p) => p.name)).toEqual([
      "Jess Rivera",
    ]);
  });

  it("stops adding at 5 members, saying more can be added once the staff is saved", async () => {
    const { user } = renderBuilder();
    await addMember(user, "M1");

    for (const n of [2, 3, 4, 5]) {
      await user.click(button("+ Add member"));
      await addMember(user, `M${n}`);
    }

    expect(staffRows()).toHaveLength(5);
    expect(button("+ Add member")).toBeDisabled();
    expect(
      screen.getByText(
        "*Add up to 5 staff members here. You can add more once the staff is saved.",
      ),
    ).toBeInTheDocument();
  });

  it("shows a refusal's message under Submit and each field message on its member, keeping them all", async () => {
    const error = Object.assign(
      new Error("Please fix the highlighted fields."),
      { fields: { "profiles.1.email": "Enter a valid email address." } },
    );
    const onSubmit = vi.fn().mockRejectedValue(error);
    const { user, onSuccess } = renderBuilder({ onSubmit });
    await addMember(user, "Jess");
    await user.click(button("+ Add member"));
    await addMember(user, "Sam");

    await user.click(button("Submit"));

    expect(
      await screen.findByText("Please fix the highlighted fields."),
    ).toBeInTheDocument();
    expect(staffRows()).toEqual(["Jess", "SamEnter a valid email address."]);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("uploads every member's photo, then saves each with its own, the crop scaled", async () => {
    const { user, calls, onSubmit, onSuccess } = await renderTwoPhotos([
      stored(1),
      stored(2),
    ]);

    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(calls[0].body).toEqual({ websiteId: "w1", kind: "staffProfile" });
    expect(onSubmit.mock.calls[0][0].profiles.map((p) => p.photo)).toEqual([
      savedPhoto(1, "Jess"),
      savedPhoto(2, "Sam"),
    ]);
  });

  it("saves nothing when a photo fails, names it, and uploads only that one again", async () => {
    const { user, calls, onSubmit, onSuccess } = await renderTwoPhotos([
      stored(1),
      {
        status: 400,
        body: { error: { message: "Image file format gif not allowed" } },
      },
      stored(2),
    ]);
    await user.click(button("Submit"));
    expect(
      await screen.findByText(
        "Couldn't upload Sam, photo. Press Submit to try again. If it keeps failing, delete it or choose another file.",
      ),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(calls.filter((call) => call.path === UPLOAD_URL)).toHaveLength(3);
    expect(onSubmit.mock.calls[0][0].profiles.map((p) => p.photo)).toEqual([
      savedPhoto(1, "Jess"),
      savedPhoto(2, "Sam"),
    ]);
  });

  it("closes at once from the Name step before anything is entered", async () => {
    const { user, onClose } = renderBuilder();

    await user.click(button("Cancel"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("asks before cancelling a staff with a member", async () => {
    const { user, onClose } = renderBuilder();
    await addMember(user, "Jess");

    await user.click(button("Close"));

    expect(
      screen.getByText("Are you sure you want to cancel creating your staff?"),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("leaves an empty later new member at once, keeping the staff as it was", async () => {
    const { user } = renderBuilder();
    await addMember(user, "Jess");
    await user.click(button("+ Add member"));

    await user.click(button("Cancel"));

    expect(
      screen.queryByRole("button", { name: "Yes, cancel" }),
    ).not.toBeInTheDocument();
    expect(staffRows()).toEqual(["Jess"]);
  });

  it("asks before leaving a later new member with a name entered, and leaves it once confirmed", async () => {
    const { user } = renderBuilder();
    await addMember(user, "Jess");
    await user.click(button("+ Add member"));
    await user.type(screen.getByLabelText("Name"), "Sam");

    await user.click(button("Cancel"));
    await user.click(button("Yes, cancel"));

    expect(staffRows()).toEqual(["Jess"]);
  });
});
