// Tests for StaffBuilder, Create Staff Profiles: a staff of at least one member, saved in order
// with one request, at most 5 at once, and the backend's per-member messages.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StaffBuilder from "./StaffBuilder";

const STAFF_ABILITY = {
  id: "ab3",
  kind: "staffProfiles",
  status: "added",
  turnedOn: true,
  placement: null,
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
};
const GOOD_BOYS = { ...STEVIE, id: "w2", websiteName: "Good Boys" };

function button(name, container = document.body) {
  return within(container).getByRole("button", { name });
}

function renderBuilder({ websites = [STEVIE], onSubmit = vi.fn() } = {}) {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <StaffBuilder
      websites={websites}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      onClose={onClose}
    />,
  );
  return { user, onSubmit, onSuccess, onClose };
}

// Names a new member and adds it to the staff, from its Name step.
async function addMember(user, name) {
  await user.type(screen.getByLabelText("Name"), name);
  await user.click(button("Next"));
  await user.click(button("Add staff member"));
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

  it("lists a member read only, with no ⋮ menu", async () => {
    const { user } = renderBuilder();

    await addMember(user, "M1");

    expect(staffRows()).toEqual(["M1"]);
    expect(
      screen.queryByRole("button", { name: "Actions for M1" }),
    ).not.toBeInTheDocument();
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
