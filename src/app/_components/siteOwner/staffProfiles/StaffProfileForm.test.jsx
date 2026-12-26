// Tests for StaffProfileForm, "Add a staff member" and Edit Staff Profile, through
// StaffMemberEditor: only the name required, the photo's centred crop in the frame, links,
// portfolio, the upload and payload, Edit's full submission and backend errors.

import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StaffProfileForm from "./StaffProfileForm";
import { staffProfileToFormValues } from "../../../_lib/staffProfiles";
import {
  imageFile,
  mockFetch,
  stubImageLoading,
  stubImageShrinking,
  stubObjectUrls,
} from "../../../../test/helpers";

// react-easy-crop is third-party UI: a stub reports the crop the test sets, and the aspect given.
const cropper = vi.hoisted(() => ({ pixels: null, aspects: [] }));

vi.mock("react-easy-crop", () => ({
  default: function FakeCropper({ aspect, onCropComplete }) {
    useEffect(() => {
      cropper.aspects.push(aspect);
      onCropComplete({}, cropper.pixels);
    });
    return null;
  },
}));

const FOLDER_URL =
  "https://res.cloudinary.com/demo/image/upload/v1792541844/3dwd-dev/steviethedog";
const UPLOAD_URL = "https://api.cloudinary.com/v1_1/demo/image/upload";
const SIGNATURE = {
  uploadUrl: UPLOAD_URL,
  fields: { folder: "3dwd-dev/steviethedog", signature: "0a1b2c" },
};
const PROFILE = {
  id: "s1",
  websiteId: "w1",
  websiteName: "Stevie The Dog",
  name: "Jess Rivera",
  slug: "jess-rivera",
  bio: "Groomer.",
  email: "jess@example.com",
  emailText: null,
  photo: {
    src: `${FOLDER_URL}/photo.jpg`,
    width: 800,
    height: 1000,
    altText: "Jess",
    crop: { x: 0, y: 0, width: 800, height: 1000 },
  },
  links: [{ text: "Instagram", url: "https://instagram.com/jess" }],
  status: "published",
  publishAt: null,
  publishedAt: "2026-11-01T00:00:00.000Z",
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  portfolio: [
    {
      id: "i1",
      src: `${FOLDER_URL}/cut.jpg`,
      width: 800,
      height: 600,
      altText: "A cut",
      caption: null,
      thumbnailCrop: null,
      mobileCrop: null,
    },
  ],
};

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

function mockUploads(uploads) {
  return mockFetch({
    "POST /api/siteOwner/uploads/sign": { body: { data: SIGNATURE } },
    [`POST ${UPLOAD_URL}`]: uploads,
  }).calls;
}

function dialog(title) {
  return screen.getByRole("dialog", { name: title });
}

function button(name, container = document.body) {
  return within(container).getByRole("button", { name });
}

// The review view's toolbar row whose text starts with label.
function toolbarRow(label) {
  const toolbar = screen.getByRole("region", {
    name: "Staff profile contents",
  });
  return within(toolbar)
    .getAllByRole("listitem")
    .find((row) => row.textContent.startsWith(label));
}

// Opens a toolbar row's ⋮ and picks an item.
async function rowAction(user, menuLabel, item) {
  await user.click(button(menuLabel));
  await user.click(button(item));
}

function renderForm({ mode = "create", frame = "square", profile, onSubmit }) {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <StaffProfileForm
      mode={mode}
      websiteId="w1"
      frame={frame}
      initialValues={profile && staffProfileToFormValues(profile)}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      onClose={onClose}
    />,
  );
  return { user, onSuccess, onClose };
}

async function nameMember(user, name = "Jess Rivera") {
  await user.type(screen.getByLabelText("Name"), name);
  await user.click(button("Next"));
}

describe("StaffProfileForm (create)", () => {
  it("saves a member with only a name, every other part empty", async () => {
    const onSubmit = vi.fn().mockResolvedValue(PROFILE);
    const { user, onSuccess } = renderForm({ onSubmit });
    expect(button("Next")).toBeDisabled();

    await nameMember(user, " Jess Rivera ");
    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(PROFILE));
    expect(onSubmit).toHaveBeenCalledWith({
      websiteId: "w1",
      name: "Jess Rivera",
      bio: null,
      email: null,
      emailText: null,
      photo: null,
      links: [],
      portfolio: [],
      status: "published",
    });
  });

  it("starts a picked photo on the largest centred crop of the frame, scaled to the stored size", async () => {
    const loads = stubImageLoading();
    stubObjectUrls();
    stubImageShrinking({ width: 4000, height: 3000 });
    const calls = mockUploads([stored(1)]);
    const onSubmit = vi.fn().mockResolvedValue(PROFILE);
    const { user, onSuccess } = renderForm({ onSubmit });
    await nameMember(user);

    await rowAction(user, "Actions for main photo", "Add");
    const photoDialog = dialog("Add a main photo");
    expect(button("Save", photoDialog)).toBeDisabled();
    await user.upload(
      within(photoDialog).getByLabelText("Image"),
      imageFile("jess.jpg"),
    );
    loads.at(-1).load(4000, 3000);
    await user.type(within(photoDialog).getByLabelText("Alt Text"), "Jess");
    expect(
      within(photoDialog).getByRole("img", { name: "Photo crop" }),
    ).toBeInTheDocument();
    await user.click(button("Save", photoDialog));
    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    // Signed into the website's staff subfolder.
    expect(calls[0].body).toEqual({ websiteId: "w1", kind: "staffProfile" });
    // 4000 × 3000 in a square: 3000 × 3000 centred (x 500), then × 0.625 for 2500 × 1875.
    expect(onSubmit.mock.calls[0][0].photo).toEqual({
      src: `${FOLDER_URL}/stored1.jpg`,
      width: 2500,
      height: 1875,
      altText: "Jess",
      crop: { x: 313, y: 0, width: 1875, height: 1875 },
    });
  });

  it("crops the photo in the frame's own shape, with no shape to choose", async () => {
    const loads = stubImageLoading();
    stubObjectUrls();
    const { user } = renderForm({ frame: "portrait", onSubmit: vi.fn() });
    await nameMember(user);
    await rowAction(user, "Actions for main photo", "Add");
    const photoDialog = dialog("Add a main photo");
    await user.upload(
      within(photoDialog).getByLabelText("Image"),
      imageFile("jess.jpg"),
    );
    loads.at(-1).load(4000, 3000);
    cropper.aspects = [];
    cropper.pixels = { x: 0, y: 0, width: 2400, height: 3000 };

    await user.click(
      await within(photoDialog).findByRole("button", { name: "Edit crop" }),
    );
    const cropDialog = dialog("Crop photo");

    await waitFor(() => expect(cropper.aspects.at(-1)).toBe(4 / 5));
    expect(within(cropDialog).queryByLabelText("4:5")).not.toBeInTheDocument();
  });

  it("checks a link's URL with the backend's words", async () => {
    const { user } = renderForm({ onSubmit: vi.fn() });
    await nameMember(user);
    await rowAction(user, "Actions for links", "Add");
    const linkDialog = dialog("Add a link");
    await user.type(within(linkDialog).getByLabelText("Link text"), "Shop");

    await user.type(
      within(linkDialog).getByLabelText("Link URL"),
      "http://shop.example.com",
    );
    await user.tab();

    expect(
      within(linkDialog).getByText(
        "Must be a valid URL starting with https://",
      ),
    ).toBeInTheDocument();
    expect(button("Save", linkDialog)).toBeDisabled();
  });

  it("checks an email with the backend's words", async () => {
    const { user } = renderForm({ onSubmit: vi.fn() });
    await nameMember(user);
    await rowAction(user, "Actions for email", "Add");
    const emailDialog = dialog("Add email");

    await user.type(
      within(emailDialog).getByLabelText(/^Email(?! text)/),
      "jess@",
    );
    await user.tab();

    expect(
      within(emailDialog).getByText("Enter a valid email address."),
    ).toBeInTheDocument();
    expect(button("Save", emailDialog)).toBeDisabled();
  });

  it("sends the email with the words its link shows, blank meaning the default", async () => {
    const onSubmit = vi.fn().mockResolvedValue(PROFILE);
    const { user, onSuccess } = renderForm({ onSubmit });
    await nameMember(user);

    await rowAction(user, "Actions for email", "Add");
    const emailDialog = dialog("Add email");
    const linkText = within(emailDialog).getByLabelText(/Email text/);
    expect(linkText).toHaveAttribute("placeholder", "Contact me");
    await user.type(
      within(emailDialog).getByLabelText(/^Email(?! text)/),
      "jess@example.com",
    );
    await user.type(linkText, "Email me");
    await user.click(button("Save", emailDialog));

    expect(screen.getByRole("link", { name: "Email me" })).toHaveAttribute(
      "href",
      "mailto:jess@example.com",
    );
    await user.click(button("Submit"));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      email: "jess@example.com",
      emailText: "Email me",
    });
  });

  it("lists the name, then the main photo, with an add ? pill on each part not there yet and no Add Image button", async () => {
    const { user } = renderForm({ onSubmit: vi.fn() });

    await nameMember(user);

    const toolbar = screen.getByRole("region", {
      name: "Staff profile contents",
    });
    const rows = within(toolbar)
      .getAllByRole("listitem")
      .map((row) => row.textContent);
    expect(rows.slice(0, 2)).toEqual(["Name: Jess Rivera", "Main photoadd ?"]);
    expect(within(toolbar).getAllByText("add ?")).toHaveLength(5);
    expect(
      screen.queryByRole("button", { name: "Add Image" }),
    ).not.toBeInTheDocument();
  });

  it("adds to the portfolio from its own ⋮", async () => {
    const { user } = renderForm({ onSubmit: vi.fn() });
    await nameMember(user);

    await rowAction(user, "Actions for portfolio", "Add");

    expect(dialog("Add an image")).toBeInTheDocument();
  });

  it("offers add another link on Links until 4 links, then nothing", async () => {
    const onSubmit = vi.fn().mockResolvedValue(PROFILE);
    const { user, onSuccess } = renderForm({ onSubmit });
    await nameMember(user);

    expect(toolbarRow("Links")).toHaveTextContent("add ?");
    for (const n of [1, 2, 3, 4]) {
      await rowAction(user, "Actions for links", "Add");
      const linkDialog = dialog("Add a link");
      await user.type(within(linkDialog).getByLabelText("Link text"), `L${n}`);
      await user.type(
        within(linkDialog).getByLabelText("Link URL"),
        `https://example.com/${n}`,
      );
      await user.click(button("Save", linkDialog));
      if (n < 4)
        expect(toolbarRow("Links")).toHaveTextContent("add another link");
    }

    expect(
      screen.queryByRole("button", { name: "Actions for links" }),
    ).not.toBeInTheDocument();
    expect(toolbarRow("Links")).not.toHaveTextContent("add");
    await user.click(button("Submit"));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].links).toEqual(
      [1, 2, 3, 4].map((n) => ({
        text: `L${n}`,
        url: `https://example.com/${n}`,
      })),
    );
  });
});

describe("StaffProfileForm (edit)", () => {
  it("sends the full form, clearing what was deleted with null and keeping image ids", async () => {
    const onSubmit = vi.fn().mockResolvedValue(PROFILE);
    const { user, onSuccess } = renderForm({
      mode: "edit",
      profile: PROFILE,
      onSubmit,
    });

    await rowAction(user, "Actions for bio", "Delete");
    await rowAction(user, "Actions for main photo", "Delete");
    await rowAction(user, "Actions for link 1", "Delete");
    await user.click(button("Submit Edits"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Jess Rivera",
      bio: null,
      email: "jess@example.com",
      emailText: null,
      photo: null,
      links: [],
      portfolio: [
        {
          id: "i1",
          src: `${FOLDER_URL}/cut.jpg`,
          width: 800,
          height: 600,
          altText: "A cut",
          caption: null,
          thumbnailCrop: null,
          mobileCrop: null,
        },
      ],
    });
  });

  it("keeps Submit Edits disabled until something changes", async () => {
    const { user } = renderForm({
      mode: "edit",
      profile: PROFILE,
      onSubmit: vi.fn(),
    });
    expect(button("Submit Edits")).toBeDisabled();

    await rowAction(user, "Actions for bio", "Delete");

    expect(button("Submit Edits")).toBeEnabled();
  });

  it("shows the backend's field messages under their rows, and keeps everything entered", async () => {
    const error = Object.assign(
      new Error("Please fix the highlighted fields."),
      {
        fields: { "links.0.url": "Link URL is required." },
      },
    );
    const onSubmit = vi.fn().mockRejectedValue(error);
    const { user, onSuccess } = renderForm({
      mode: "edit",
      profile: PROFILE,
      onSubmit,
    });
    await rowAction(user, "Actions for bio", "Delete");

    await user.click(button("Submit Edits"));

    expect(
      await screen.findByText("Please fix the highlighted fields."),
    ).toBeInTheDocument();
    expect(toolbarRow("Instagram")).toHaveTextContent("Link URL is required.");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("closes at once while nothing has changed", async () => {
    const { user, onClose } = renderForm({
      mode: "edit",
      profile: PROFILE,
      onSubmit: vi.fn(),
    });

    await user.click(button("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("asks before closing once something has changed", async () => {
    const { user, onClose } = renderForm({
      mode: "edit",
      profile: PROFILE,
      onSubmit: vi.fn(),
    });
    await rowAction(user, "Actions for bio", "Delete");

    await user.click(button("Close"));

    expect(onClose).not.toHaveBeenCalled();
    expect(
      screen.getByText("Are you sure you want to cancel your changes?"),
    ).toBeInTheDocument();
  });
});
