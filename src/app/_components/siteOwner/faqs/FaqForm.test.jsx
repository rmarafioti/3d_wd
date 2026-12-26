// Tests for FaqForm: when Submit is offered, the payloads, the cancel gate and a
// backend rejection.

import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FaqForm from "./FaqForm";
import { pressEscape } from "../../../../test/helpers";

const FAQ = {
  id: "f1",
  websiteId: "w1",
  websiteName: "Stevie The Dog",
  question: "When are you open?",
  answer: "Every day.",
  status: "published",
};

function setup({ onSubmit = vi.fn().mockResolvedValue(FAQ), ...props } = {}) {
  const onSuccess = vi.fn();
  const onClose = vi.fn();
  render(
    <FaqForm
      mode="create"
      websiteId="w1"
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      onClose={onClose}
      {...props}
    />,
  );
  return { user: userEvent.setup(), onSubmit, onSuccess, onClose };
}

const button = (name) => screen.getByRole("button", { name });
const question = () => screen.getByLabelText("Question");
const answer = () => screen.getByLabelText("Answer");

describe("FaqForm (create)", () => {
  it("disables Submit until both the question and the answer are filled in", async () => {
    const { user } = setup();
    await user.type(question(), "When are you open?");
    await user.type(answer(), "   ");
    expect(button("Submit")).toBeDisabled();

    await user.type(answer(), "Every day.");

    expect(button("Submit")).toBeEnabled();
  });

  it("sends the website, the trimmed fields with the formatting as typed, and draft when switched", async () => {
    const { user, onSubmit, onSuccess } = setup();
    await user.type(question(), " When are you open? ");
    await user.type(answer(), "**Every** day.");
    await user.click(screen.getByRole("switch", { name: "Published" }));

    await user.click(button("Submit"));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(FAQ));
    expect(onSubmit).toHaveBeenCalledWith({
      websiteId: "w1",
      question: "When are you open?",
      answer: "**Every** day.",
      status: "draft",
    });
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument();
  });

  it("closes at once while empty, and asks first on Cancel or Esc once something is typed", async () => {
    const { user, onClose } = setup();
    await user.click(button("Cancel"));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.type(question(), "When");
    pressEscape(screen.getByRole("dialog"));

    expect(
      await screen.findByText("Are you sure you want to cancel this FAQ?"),
    ).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(button("Yes, cancel"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("shows the backend's messages by their fields and keeps what was typed", async () => {
    const onSubmit = vi.fn().mockRejectedValue({
      message: "Please fix the highlighted fields.",
      fields: {
        question: "Question is required.",
        answer: "Answer is required.",
      },
    });
    const { user, onSuccess } = setup({ onSubmit });
    await user.type(question(), "When?");
    await user.type(answer(), "Every day.");

    await user.click(button("Submit"));

    expect(
      await screen.findByText("Please fix the highlighted fields."),
    ).toBeInTheDocument();
    expect(screen.getByText("Question is required.")).toBeInTheDocument();
    expect(screen.getByText("Answer is required.")).toBeInTheDocument();
    expect(question()).toHaveValue("When?");
    expect(button("Submit")).toBeEnabled();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe("FaqForm (edit)", () => {
  it("keeps Submit Edits disabled until something changes, then sends only the question and answer", async () => {
    const { user, onSubmit } = setup({ mode: "edit", faq: FAQ });
    expect(button("Submit Edits")).toBeDisabled();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    await user.type(answer(), " All year.");

    await user.click(button("Submit Edits"));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        question: "When are you open?",
        answer: "Every day. All year.",
      }),
    );
  });
});
