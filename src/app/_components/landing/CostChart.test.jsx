// Tests for CostChart: each option's five-year parts and total, from the "3DWD Proposal charts"
// sheet's inputs, with half the messages time on a 3D Web Dev site, at the hourly worth picked.

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CostChart from "./CostChart";

// Each row as the sheet's inputs give it, at $25 an hour: option, up-front and fees, building
// it, messages, total.
const SHEET_ROWS = [
  ["Square Online Free", "$0", "$313", "$6,500", "$6,813"],
  ["Wix Core", "$1,740", "$313", "$6,500", "$8,553"],
  ["Squarespace + Acuity", "$2,100", "$313", "$6,500", "$8,913"],
  ["3DWD Starter Site", "$1,900", "$0", "$3,250", "$5,150"],
  ["3DWD Business Site", "$2,960", "$0", "$3,250", "$6,210"],
];

// The same rows at $50 an hour: only the time doubles.
const FIFTY_AN_HOUR_ROWS = [
  ["Square Online Free", "$0", "$625", "$13,000", "$13,625"],
  ["Wix Core", "$1,740", "$625", "$13,000", "$15,365"],
  ["Squarespace + Acuity", "$2,100", "$625", "$13,000", "$15,725"],
  ["3DWD Starter Site", "$1,900", "$0", "$6,500", "$8,400"],
  ["3DWD Business Site", "$2,960", "$0", "$6,500", "$9,460"],
];

function tableRows() {
  const table = screen.getByRole("table", {
    name: "Total cost over five years",
  });
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [
      within(row).getByRole("rowheader").textContent,
      ...within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ]);
}

function ratePicker() {
  return screen.getByRole("combobox", { name: "What's your hourly worth?" });
}

describe("CostChart", () => {
  it("reads each option's up-front cost, building time, messages time and five-year total at $25 an hour", () => {
    render(<CostChart />);

    expect(ratePicker()).toHaveDisplayValue("$25 an hour");
    expect(tableRows()).toEqual(SHEET_ROWS);
  });

  it("offers an hourly worth from $25 to $200 in $5 steps", () => {
    render(<CostChart />);

    const options = within(ratePicker()).getAllByRole("option");

    expect(options).toHaveLength(36);
    expect(options[0]).toHaveTextContent("$25 an hour");
    expect(options[1]).toHaveTextContent("$30 an hour");
    expect(options.at(-1)).toHaveTextContent("$200 an hour");
  });

  it("counts the owner's time at the hourly worth picked", async () => {
    const user = userEvent.setup();
    render(<CostChart />);

    await user.selectOptions(ratePicker(), "$50 an hour");

    expect(tableRows()).toEqual(FIFTY_AN_HOUR_ROWS);
  });
});
