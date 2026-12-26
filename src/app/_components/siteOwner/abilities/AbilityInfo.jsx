// AbilityInfo: the "i" beside an ability's name in the Abilities aside, saying what the ability does.

"use client";

import { GoInfo } from "react-icons/go";
import InfoButton, { INFO_WIDTH } from "../../controls/InfoButton";

import styles from "../../../_styling/abilityInfo.module.css";

// Level with the ability's row, the box's right edge on the aside's left border, when the screen has
// room; else (a phone, where the aside fills the screen) under the row, as wide as it.
function placeBox(button) {
  const row = button.closest("li").getBoundingClientRect();
  const asideLeft = button.closest("aside").getBoundingClientRect().left;
  if (asideLeft >= INFO_WIDTH) {
    return {
      top: row.top,
      // A fixed box's right is measured from the screen less its scrollbar, which clientWidth
      // leaves out (innerWidth doesn't). 1px over, so its right border lies on the aside's border,
      // as the ⋮ lists' do on a line.
      right: document.documentElement.clientWidth - asideLeft - 1,
      width: INFO_WIDTH,
    };
  }
  return { top: row.bottom, left: row.left, width: row.width };
}

// label is the ability's name ("Photo Galleries"), info what it does.
export default function AbilityInfo({ label, info }) {
  return (
    <InfoButton
      info={
        <>
          <b className={styles.infoHeading}>How it works</b> {info}
        </>
      }
      placeBox={placeBox}
      className={styles.infoButton}
      aria-label={`About ${label}`}
    >
      <GoInfo aria-hidden="true" />
    </InfoButton>
  );
}
