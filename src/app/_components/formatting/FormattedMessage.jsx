// FormattedMessage: an update's body or a thread message as it reads, its formatting rendered and
// its line breaks kept.

import FormattedText from "./FormattedText";

import styles from "../../_styling/formattedText.module.css";

export default function FormattedMessage({ text }) {
  return (
    <div className={styles.message}>
      <FormattedText text={text.trim()} />
    </div>
  );
}
