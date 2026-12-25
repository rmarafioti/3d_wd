// Tests for FormattedMessage: a list in an update's body or a thread message shows as bullets.

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import FormattedMessage from "./FormattedMessage";

describe("FormattedMessage", () => {
  it("shows a message's list as a list, apart from the text around it", () => {
    render(
      <FormattedMessage text={"Please send:\n- Photos\n- Hours\nThanks"} />,
    );

    const items = within(screen.getByRole("list")).getAllByRole("listitem");

    expect(items.map((item) => item.textContent)).toEqual(["Photos", "Hours"]);
    expect(screen.getByText("Please send:")).toBeInTheDocument();
    expect(screen.getByText("Thanks")).toBeInTheDocument();
  });
});
