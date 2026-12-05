// Sign-in page (Server Component), in the landing page's cinema look: reads ?expired=1 on the
// server and renders SignInForm, which holds the Google button and the sign-in dialog.

import SignInForm from "../_components/auth/SignInForm";

import cinema from "../_styling/cinemaTheme.module.css";
import styles from "../_styling/signIn.module.css";
import fade from "../_styling/pageFade.module.css";

export default async function SignInPage({ searchParams }) {
  const params = await searchParams;

  return (
    <article className={`${cinema.cinema} ${fade.pageFade}`}>
      <h1 className={styles.header}>Sign In</h1>
      <SignInForm expired={params.expired === "1"} />
    </article>
  );
}
