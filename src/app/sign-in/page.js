// Sign-in page (Server Component), laid out as a landing page section in its cinema look: reads
// ?expired=1 on the server, renders SignInForm, then a Contact me link for anyone with no account.

import SignInForm from "../_components/auth/SignInForm";
import { SECTION_IDS } from "../_lib/landingSections";

import cinemaStyles from "../_styling/cinemaTheme.module.css";
import landingStyles from "../_styling/landing.module.css";
import styles from "../_styling/signIn.module.css";
import fadeStyles from "../_styling/pageFade.module.css";

// Not for search: kept out of results, though crawlers may read it (robots.js).
export const metadata = { robots: { index: false } };

export default async function SignInPage({ searchParams }) {
  const params = await searchParams;

  return (
    <article
      className={`${cinemaStyles.cinema} ${landingStyles.landing} ${fadeStyles.pageFade}`}
    >
      <section className={landingStyles.section}>
        <h1>Sign In</h1>
        <SignInForm expired={params.expired === "1"} />
        {/* A plain link, a full page load, so the landing page arrives with its own policy. */}
        <div className={styles.noAccount}>
          <p>Don&apos;t have an account?</p>
          <a
            href={`/#${SECTION_IDS.contact}`}
            className={`actionButton ${cinemaStyles.buttonLink}`}
          >
            Contact me
          </a>
        </div>
      </section>
    </article>
  );
}
