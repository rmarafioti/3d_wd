// Tests for FaqBuilder, Create FAQs, and with it SectionBuilder's flow: where the section goes is
// asked first and sent last, the list's Edit, Move and Delete, the cancel gates, a refused save and
// a message that couldn't be sent.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FaqBuilder from "./FaqBuilder";
import { pressEscape } from "../../../../test/helpers";

const ABILITY = {
  id: "ab4",
  kind: "faqs",
  status: "added",
  turnedOn: true,
  placement: null,
  frame: null,
  requestNote: null,
  requestedAt: null,
};
const STEVIE = {
  id: "w1",
  websiteName: "Stevie The Dog",
  abilities: [ABILITY],
  posts: [],
  galleries: [],
  staffProfiles: [],
  faqs: [],
};
const PLACED = {
  ...STEVIE,
  abilities: [{ ...ABILITY, placement: "requested" }],
};
const WHERE = "Where should your FAQs go?";
const CANCEL_ALL = "Are you sure you want to cancel creating your FAQs?";

function setup({
  websites = [STEVIE],
  onSubmit = vi.fn().mockResolvedValue([]),
  onRequest = vi.fn().mockResolvedValue({}),
} = {}) {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  render(
    <FaqBuilder
      websites={websites}
      onSubmit={onSubmit}
      onRequest={onRequest}
      onSuccess={onSuccess}
      onClose={onClose}
    />,
  );
  const user = userEvent.setup();
  return { user, onSubmit, onRequest, onSuccess, onClose };
}

const button = (name) => screen.getByRole("button", { name });

async function sayWhere(user, note) {
  await user.type(screen.getByLabelText("Where on your website"), note);
  await user.click(button("Next"));
}

async function insertFaq(user, question, answer = "Yes.") {
  await user.type(screen.getByLabelText("Question"), question);
  await user.type(screen.getByLabelText("Answer"), answer);
  await user.click(button("Insert"));
}

async function addFaqs(user, ...questions) {
  for (const [index, question] of questions.entries()) {
    if (index > 0) await user.click(button("+ Add FAQ"));
    await insertFaq(user, question);
  }
}

async function pick(user, name, item) {
  await user.click(button(`Actions for ${name}`));
  await user.click(button(item));
}

function sentQuestions(onSubmit) {
  return onSubmit.mock.calls[0][0].faqs.map(({ question }) => question);
}

describe("FaqBuilder", () => {
  it("asks where the FAQs go first, and sends that only once they are saved", async () => {
    const order = [];
    const { user, onSubmit, onRequest, onSuccess } = setup({
      onSubmit: vi.fn(async () => order.push("save")),
      onRequest: vi.fn(async () => order.push("message")),
    });
    expect(screen.getByRole("dialog", { name: WHERE })).toBeInTheDocument();
    await sayWhere(user, " The contact page. ");
    await insertFaq(user, " Are you open? ", "**Every** day.");
    expect(onRequest).not.toHaveBeenCalled();

    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(undefined));
    expect(onSubmit).toHaveBeenCalledWith({
      websiteId: "w1",
      status: "published",
      faqs: [{ question: "Are you open?", answer: "**Every** day." }],
    });
    expect(onRequest).toHaveBeenCalledWith("ab4", "The contact page.");
    expect(order).toEqual(["save", "message"]);
  });

  it("goes straight to the first FAQ when the section already has its place, and sends no message", async () => {
    const { user, onRequest, onSuccess } = setup({ websites: [PLACED] });
    await insertFaq(user, "Open?");
    expect(screen.queryByText("Placement:")).not.toBeInTheDocument();

    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onRequest).not.toHaveBeenCalled();
  });

  it("asks where only once the website is chosen", async () => {
    const other = { ...PLACED, id: "w2", websiteName: "Good Boys" };
    const { user } = setup({ websites: [STEVIE, other] });

    await user.selectOptions(screen.getByLabelText("Website"), "w1");
    await user.click(button("Next"));

    expect(screen.getByRole("dialog", { name: WHERE })).toHaveTextContent(
      "Stevie The Dog",
    );
  });

  it("sends the message as edited from the list", async () => {
    const { user, onRequest } = setup();
    await sayWhere(user, "The contact page.");
    await insertFaq(user, "Open?");

    await pick(user, "placement", "Edit");
    const note = screen.getByLabelText("Where on your website");
    expect(note).toHaveValue("The contact page.");
    await user.clear(note);
    await user.type(note, "The home page.");
    await user.click(button("Save"));
    await user.click(button("Submit"));

    await waitFor(() =>
      expect(onRequest).toHaveBeenCalledWith("ab4", "The home page."),
    );
  });

  it("lists each FAQ by its question alone", async () => {
    const { user } = setup({ websites: [PLACED] });

    await insertFaq(user, "Open?", "Every day.");

    const list = screen.getByRole("region", { name: "FAQs" });
    expect(within(list).getByText("Open?")).toBeInTheDocument();
    expect(within(list).queryByText("Every day.")).not.toBeInTheDocument();
  });

  it("edits, moves and deletes FAQs before anything is saved", async () => {
    const { user, onSubmit } = setup({ websites: [PLACED] });
    await addFaqs(user, "One", "Two", "Three");

    await pick(user, "Three", "Move Three up");
    await pick(user, "One", "Delete");
    expect(
      screen.getByText('Are you sure you want to delete the FAQ "One"?'),
    ).toBeInTheDocument();
    await user.click(button("Delete"));
    await pick(user, "Two", "Edit");
    expect(button("Save")).toBeDisabled();
    await user.type(screen.getByLabelText("Question"), "!");
    await user.click(button("Save"));
    await user.click(button("Submit"));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(sentQuestions(onSubmit)).toEqual(["Three", "Two!"]);
  });

  it("keeps an FAQ as it was when its edit is discarded", async () => {
    const { user, onSubmit } = setup({ websites: [PLACED] });
    await insertFaq(user, "Open?");
    await pick(user, "Open?", "Edit");
    await user.type(screen.getByLabelText("Question"), " Really?");

    await user.click(button("Cancel"));
    await user.click(button("Discard changes"));
    await user.click(button("Submit"));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(sentQuestions(onSubmit)).toEqual(["Open?"]);
  });

  it("can't submit an empty list, and cancelling a new FAQ goes back to it", async () => {
    const { user, onClose } = setup({ websites: [PLACED] });
    await insertFaq(user, "Open?");
    await pick(user, "Open?", "Delete");
    await user.click(button("Delete"));
    expect(button("Submit")).toBeDisabled();

    await user.click(button("+ Add FAQ"));
    await user.click(button("Cancel"));

    expect(
      screen.getByRole("dialog", { name: "Create FAQs" }),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes the first step at once while empty, and asks once something is typed", async () => {
    const { user, onClose } = setup();
    await user.click(button("Cancel"));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText("Where on your website"), "Home");
    pressEscape(screen.getByRole("dialog", { name: WHERE }));

    expect(await screen.findByText(CANCEL_ALL)).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("asks before the first FAQ's Cancel drops the message, and sends nothing", async () => {
    const { user, onClose, onSubmit, onRequest } = setup();
    await sayWhere(user, "Home");

    await user.click(button("Cancel"));
    expect(screen.getByText(CANCEL_ALL)).toBeInTheDocument();
    await user.click(button("Yes, cancel"));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onRequest).not.toHaveBeenCalled();
  });

  it("keeps everything and sends no message when the save is refused, each message on its FAQ until it changes", async () => {
    const onSubmit = vi.fn().mockRejectedValue({
      message: "Please fix the highlighted fields.",
      fields: { "faqs.1.answer": "Answer is required." },
    });
    const { user, onRequest, onSuccess } = setup({ onSubmit });
    await sayWhere(user, "Home");
    await addFaqs(user, "One", "Two");

    await user.click(button("Submit"));

    expect(
      await screen.findByText("Please fix the highlighted fields."),
    ).toBeInTheDocument();
    const rows = within(screen.getByRole("region", { name: "FAQs" }));
    expect(
      rows.getByText("Answer is required.").closest("li"),
    ).toHaveTextContent("Two");
    expect(onRequest).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();

    await pick(user, "Two", "Edit");
    expect(
      within(screen.getByRole("dialog", { name: "Edit FAQ" })).getByText(
        "Answer is required.",
      ),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Answer"), " Always.");
    await user.click(button("Save"));

    expect(screen.queryByText("Answer is required.")).not.toBeInTheDocument();
  });

  it("drops the backend's messages once a move changes which FAQ they name", async () => {
    const onSubmit = vi.fn().mockRejectedValue({
      message: "Please fix the highlighted fields.",
      fields: { "faqs.1.answer": "Answer is required." },
    });
    const { user } = setup({ websites: [PLACED], onSubmit });
    await addFaqs(user, "One", "Two");
    await user.click(button("Submit"));
    await screen.findByText("Answer is required.");

    await pick(user, "Two", "Move Two up");

    expect(screen.queryByText("Answer is required.")).not.toBeInTheDocument();
  });

  it("finishes with the unsent message when the FAQs save but it can't be sent", async () => {
    const error = new Error("Something went wrong. Please try again.");
    const { user, onSuccess } = setup({
      onRequest: vi.fn().mockRejectedValue(error),
    });
    await sayWhere(user, "Home");
    await insertFaq(user, "Open?");

    await user.click(button("Submit"));

    await waitFor(() =>
      expect(onSuccess).toHaveBeenCalledWith({
        abilityId: "ab4",
        requestNote: "Home",
        error,
      }),
    );
  });
});
