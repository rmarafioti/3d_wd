// The landing page's five-year cost chart at the hourly worth the visitor picks, drawn from a real
// table so screen readers read the numbers.

"use client";

import { useId, useState } from "react";
import ChartReveal from "./ChartReveal";

import styles from "../../_styling/costChart.module.css";

// From the "3DWD Proposal charts" sheet (its Model tab): the hours a platform site takes, and
// each option's yearly fees (November 2026).
const YEARS = 5;
const WEEKS = 52 * YEARS;
const HOSTING_A_YEAR = 240;

// The visitor's hourly worth, from $25 to $200 in $5 steps. The server renders the first, and a
// page load always starts from it.
const MIN_RATE = 25;
const MAX_RATE = 200;
const RATE_STEP = 5;
const RATES = Array.from(
  { length: (MAX_RATE - MIN_RATE) / RATE_STEP + 1 },
  (_, index) => MIN_RATE + index * RATE_STEP,
);

// The owner builds a platform site themselves; a 3D Web Dev site is built for them.
const PLATFORM_BUILDING_HOURS = 12.5;

// The owner answers messages either way: an hour a week on a platform site, half that on a site
// built around the business.
const PLATFORM_MESSAGE_HOURS = 1 * WEEKS;
const BUILT_SITE_MESSAGE_HOURS = 0.5 * WEEKS;

// The parts of each bar, in their order along it.
const PARTS = [
  { key: "fees", label: "Up-Front Cost & Fees", className: styles.feesSegment },
  { key: "building", label: "DIY Build", className: styles.buildingSegment },
  {
    key: "messages",
    label: "Customer Communication",
    className: styles.messagesSegment,
  },
];

// 3D Web Dev's own options are marked to stand out. The Business site's build includes its first
// year of Hosting.
const OPTIONS = [
  {
    name: "Square Online Free",
    fees: 0,
    buildingHours: PLATFORM_BUILDING_HOURS,
    messageHours: PLATFORM_MESSAGE_HOURS,
  },
  {
    name: "Wix Core",
    fees: 348 * YEARS,
    buildingHours: PLATFORM_BUILDING_HOURS,
    messageHours: PLATFORM_MESSAGE_HOURS,
  },
  {
    name: "Squarespace + Acuity",
    fees: 420 * YEARS,
    buildingHours: PLATFORM_BUILDING_HOURS,
    messageHours: PLATFORM_MESSAGE_HOURS,
  },
  {
    name: "3DWD Starter Site",
    ours: true,
    fees: 700 + HOSTING_A_YEAR * YEARS,
    buildingHours: 0,
    messageHours: BUILT_SITE_MESSAGE_HOURS,
  },
  {
    name: "3DWD Business Site",
    ours: true,
    fees: 2000 + HOSTING_A_YEAR * (YEARS - 1),
    buildingHours: 0,
    messageHours: BUILT_SITE_MESSAGE_HOURS,
  },
];

// The chart's full height or width stands for $10,000, so a higher hourly worth grows the bars
// until the longest reaches it; past that, the longest stays at full size and the rest are drawn
// to it, so the bars never leave the chart.
const SCALE_FLOOR = 10000;

// The page has one chart, so its title and note can be named by fixed ids.
const TITLE_ID = "cost-chart-title";
const NOTE_ID = "cost-chart-note";

// An option's cost in each part, its hours counted at the visitor's hourly worth.
function partCosts(option, rate) {
  return {
    fees: option.fees,
    building: option.buildingHours * rate,
    messages: option.messageHours * rate,
  };
}

function total(costs) {
  return PARTS.reduce((sum, { key }) => sum + costs[key], 0);
}

function dollars(amount) {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

// One part of a bar, printed with its own cost, so the total beside the bar reads as the parts
// added up. Its share of the chart's scale draws every bar to the same scale; the styling turns it
// into a height (columns) or a width (phone bars). A part that costs nothing isn't drawn.
function BarSegment({ amount, share, className }) {
  if (amount === 0) return null;
  return (
    <span
      className={`${styles.segment} ${className}`}
      style={{ "--share": share }}
    >
      {dollars(amount)}
    </span>
  );
}

export default function CostChart({ id }) {
  const rateId = useId();
  const [rate, setRate] = useState(MIN_RATE);

  const rows = OPTIONS.map((option) => {
    const costs = partCosts(option, rate);
    return { ...option, costs, total: total(costs) };
  });
  const scale = Math.max(SCALE_FLOOR, ...rows.map((row) => row.total));

  function handleRateChange(event) {
    setRate(Number(event.target.value));
  }

  return (
    <figure id={id} className={styles.costChart}>
      {/* Above the chart's box rather than a caption inside it, so the table is named by the title
          and described by the note through their ids. */}
      <figcaption className={styles.chartCaption}>
        {/* A heading, so The Numbers' link focuses it and screen readers can jump to the chart. */}
        <h3 id={TITLE_ID} tabIndex={-1} className={styles.chartTitle}>
          Total cost over five years
        </h3>
        <span>
          Pick your hourly worth to see how much money you&apos;ll save with
          3DWD.
        </span>
        <span id={NOTE_ID} className={styles.chartNote}>
          Counts your time at the hourly worth you pick: about 12 hours to build
          a site yourself, and one hour a week answering messages, cut to half
          an hour with a site built around your business.
        </span>
      </figcaption>
      <ChartReveal className={styles.chartBox}>
        <div className={styles.chartHead}>
          {/* The table's own headers name the parts for screen readers. The legend
              heads the box, so the names under the bars aren't crowded by it. */}
          <ul className={styles.legend} aria-hidden="true">
            {PARTS.map(({ key, label, className }) => (
              <li key={key}>
                <span className={`${styles.swatch} ${className}`} />
                {label}
              </li>
            ))}
          </ul>
          <span className={styles.ratePicker}>
            <label htmlFor={rateId}>What&apos;s your hourly worth?</label>
            <select id={rateId} value={rate} onChange={handleRateChange}>
              {RATES.map((option) => (
                <option key={option} value={option}>
                  ${option} an hour
                </option>
              ))}
            </select>
          </span>
        </div>
        <div className={styles.chartBody}>
          {/* The title again, as the bars' axis on a wider screen; the table is already named by
              it, so screen readers skip this copy. */}
          <div className={styles.axis} aria-hidden="true">
            <span className={styles.axisTitle}>Total cost over five years</span>
          </div>
          <table
            className={styles.chartTable}
            aria-labelledby={TITLE_ID}
            aria-describedby={NOTE_ID}
          >
            <thead className={styles.visuallyHidden}>
              <tr>
                <th scope="col">Option</th>
                {PARTS.map(({ key, label }) => (
                  <th key={key} scope="col">
                    {label}
                  </th>
                ))}
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.name}
                  className={`${styles.chartRow} ${row.ours ? styles.ourRow : ""}`}
                >
                  <th scope="row" className={styles.optionName}>
                    {/* 3DWD on its own line, over the site's name. The space before the break
                        keeps the words apart for screen readers. */}
                    {row.ours ? (
                      <>
                        3DWD <br />
                        {row.name.replace("3DWD ", "")}
                      </>
                    ) : (
                      row.name
                    )}
                  </th>
                  {PARTS.map(({ key }) => (
                    <td key={key} className={styles.visuallyHidden}>
                      {dollars(row.costs[key])}
                    </td>
                  ))}
                  {/* The bar repeats the hidden cells' numbers, so screen readers skip it. */}
                  <td className={styles.bar} aria-hidden="true">
                    {PARTS.map(({ key, className }) => (
                      <BarSegment
                        key={key}
                        amount={row.costs[key]}
                        share={row.costs[key] / scale}
                        className={className}
                      />
                    ))}
                  </td>
                  <td className={styles.total}>{dollars(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartReveal>
    </figure>
  );
}
