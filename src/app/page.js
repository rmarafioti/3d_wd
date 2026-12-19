// Landing page: public and static for SEO, with every section of the Pitch. A Server Component with
// no data fetching; its small client islands handle the motion, the cost chart and the contact form.

import Image from "next/image";
import ContactForm from "./_components/landing/ContactForm";
import SectionLink from "./_components/landing/SectionLink";
import BackToTop from "./_components/landing/BackToTop";
import RevealSection from "./_components/landing/RevealSection";
import LandingUrl from "./_components/landing/LandingUrl";
import CostChart from "./_components/landing/CostChart";
import FilmCountdown from "./_components/landing/FilmCountdown";
import StructuredData from "./_components/landing/StructuredData";
import { SECTION_IDS, MAIN_CONTENT_ID } from "./_lib/landingSections";
import richPhoto from "./_images/rich-marafioti.jpg";

import cinemaStyles from "./_styling/cinemaTheme.module.css";
import styles from "./_styling/landing.module.css";
import fadeStyles from "./_styling/pageFade.module.css";

// The one address search engines should list for this page, on staging too (metadataBase in the
// root layout makes it absolute). Only here, so no other page inherits it.
export const metadata = { alternates: { canonical: "/" } };

function ContactLink() {
  return (
    <SectionLink
      id={SECTION_IDS.contact}
      className={`actionButton ${cinemaStyles.buttonLink}`}
    >
      Contact me
    </SectionLink>
  );
}

// A client's own website, opened in a new tab; noreferrer sends it no referrer and no handle
// back to this page.
function ClientLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function Home() {
  return (
    // tabIndex -1 on the article and the headings: the skip link, the section links and Back to top
    // move focus to them, so Tab continues from there.
    <article
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className={`${cinemaStyles.cinema} ${styles.landing} ${fadeStyles.pageFade}`}
    >
      <StructuredData />
      <LandingUrl />
      <RevealSection className={styles.section}>
        <FilmCountdown>
          {/* The space before the break keeps the words apart for screen readers. */}
          <h1 tabIndex={-1}>
            Now showing, <br />
            your business.
          </h1>
          <p>
            Custom websites for Chicago&apos;s small businesses, from shops and
            studios to salons and pet care.
          </p>
          <p>
            A website that brings in the customers you want and gives you back
            the time you spend answering messages. Designed in your own voice
            and built for you, so you never have to take on the tech yourself.
          </p>
          <ContactLink />
        </FilmCountdown>
      </RevealSection>

      <RevealSection className={styles.section}>
        <h2>A steady stream of new customers awaits.</h2>
        <p>
          My website rebuilds have resulted in significant growth in customer
          reach, with some clients seeing 6x customer traffic. Over the years I
          have maintained lasting relationships with my clients. Here&apos;s
          what the right website can do for you:
        </p>
        <ul className={styles.points}>
          <li>
            <strong>Well-informed customers.</strong> Your site answers their
            specific questions clearly and correctly, so they reach out knowing
            what they want.
          </li>
          <li>
            <strong>More engagement.</strong> People who find your site get in
            touch instead of moving on, helping build your customer base.
          </li>
          <li>
            <strong>Time for the real work.</strong> Your site guides each
            customer from first impression to booking, so there&apos;s less
            back-and-forth and more time for running your business.
          </li>
        </ul>
      </RevealSection>

      <RevealSection className={styles.section}>
        <h2>Give your website a leading role.</h2>
        <p>
          You&apos;re great at what you do, and your customers know it. But how
          do you tell everyone else?
        </p>
        <h3 className={styles.subheading}>Where are you starting from?</h3>
        <ul className={styles.points}>
          <li>
            <strong>Live, but quiet.</strong> Your site is up, but it isn&apos;t
            bringing in the work it could.
          </li>
          <li>
            <strong>Started, then stuck.</strong> You made a real start on your
            own, then the business needed you more.
          </li>
          <li>
            <strong>Not started.</strong> You know you want one, and
            haven&apos;t had the time to begin.
          </li>
        </ul>
        <p>Wherever you are, I can take it from here.</p>
      </RevealSection>

      <RevealSection id={SECTION_IDS.whyMe} className={styles.section}>
        <h2 tabIndex={-1}>Writer, director and crew? All on your own?</h2>
        <p>
          Drag-and-drop platforms and AI builders hand you the tools, not the
          answers. Every decision is still yours, from which pages you need to
          what customers should see first and how they book. And the parts that
          matter most, like security, backups and coming up on Google search,
          are easy to miss when you don&apos;t know to ask about them.
        </p>
        <p>
          When something stops working, someone has to find the problem and fix
          it. That&apos;s where I come in.
        </p>
        <p>
          You&apos;re already great at what you do, let me handle building the
          website for you. Count the hours a site takes to build and run
          yourself, and one built with me costs less over five years, allowing
          you to focus on parts of your business that matter to you most:
        </p>
        <CostChart id={SECTION_IDS.numbers} />
      </RevealSection>

      <RevealSection className={styles.section}>
        <h2>All the best sites start with a great script.</h2>
        <p>
          Before anything is designed, I learn how your business runs, what you
          want your site to do, and what your customers need to know before they
          contact you. I guarantee:
        </p>
        <ul className={styles.points}>
          <li>
            <strong>A site that looks like you.</strong> Your brand, your style
            and your customers shape it, from our first design onward.
          </li>
          <li>
            <strong>Easy for your customers to use.</strong> Clear pages that
            load fast, work on any device, and come up when people search on
            Google.
          </li>
          <li>
            <strong>Forms that ask the right questions.</strong> They cover what
            you need to know up front, so you can reply without a round of
            follow-up questions. And because every request arrives in the same
            shape, it is easy to see what customers ask for most, and where your
            business is strongest.
          </li>
          <li>
            <strong>Update it yourself.</strong> You have autonomy over your own
            site. Write updates and blog posts, create and edit photo galleries,
            and set your business hours, all on your own. Your site updates
            within moments.
          </li>
          <li>
            <strong>Someone to handle the details.</strong> I take care of the
            things you shouldn&apos;t have to think about, like security,
            backups and a site everyone can use.
          </li>
        </ul>
      </RevealSection>

      <RevealSection id={SECTION_IDS.howIWork} className={styles.section}>
        <h2 tabIndex={-1}>A co-director on set, from the first take.</h2>
        <p>
          Working with me, there&apos;s always a person on the other end, and
          launch isn&apos;t the end.
        </p>
        <ul className={styles.points}>
          <li>
            <strong>Collaborate.</strong> We talk through your business, your
            customers and what you want your site to do, and I offer options at
            different prices.
          </li>
          <li>
            <strong>Design.</strong> You see your site take shape, and you can
            be as involved as you like.
          </li>
          <li>
            <strong>Build.</strong> I build it and test it, so it is fast,
            secure and easy to use.
          </li>
          <li>
            <strong>Launch.</strong> Your site goes live, and you start sharing
            updates, blog posts, photo galleries and more, all on your own.
          </li>
        </ul>
      </RevealSection>

      <RevealSection id={SECTION_IDS.pricing} className={styles.section}>
        <h2 tabIndex={-1}>Pricing made simple. No investigator required.</h2>
        <p>
          Every site is custom designed, and the possibilities are endless, from
          illustration to animations, all quoted with your build.
        </p>
        <ul className={styles.cardGroup}>
          <li className={styles.card}>
            <h3 className={styles.cardTitle}>
              Starter site
              <span className={styles.price}>from $700</span>
            </h3>
            <p>An effective landing page that brings in business.</p>
          </li>
          <li className={styles.card}>
            <h3 className={styles.cardTitle}>
              Business site
              <span className={styles.price}>from $2,000</span>
            </h3>
            <p>
              Several pages, with booking or quote forms set up around your
              services. First year of hosting included.
            </p>
          </li>
          <li className={styles.card}>
            <h3 className={styles.cardTitle}>
              Full build
              <span className={styles.price}>from $5,000</span>
            </h3>
            <p>
              A business site, plus tools and workflows built for how you work.
            </p>
          </li>
        </ul>
        <p>
          Payment plans available. Changes after launch start at $75 an hour.
        </p>
        <h3 className={styles.subheading}>
          Then one yearly plan keeps it running.
        </h3>
        <ul className={styles.cardGroup}>
          <li className={styles.card}>
            <h4 className={styles.cardTitle}>
              Hosting
              <span className={styles.price}>$240 a year</span>
            </h4>
            <p>
              Your site online, secure and backed up, with the 3DWD Client
              Portal to manage your own updates.
            </p>
          </li>
          <li className={styles.card}>
            <h4 className={styles.cardTitle}>
              Partner
              <span className={styles.price}>$640 a year</span>
            </h4>
            <p>
              Everything in Hosting, plus four check-ins a year, where we go
              over who visits your site and how they find it, plan new features
              (built at the hourly rate), and answer your questions, so your
              site keeps growing with your business.
            </p>
          </li>
        </ul>
        <ContactLink />
        <h3 className={styles.subheading}>No sequel needed.</h3>
        <p>
          You&apos;re never locked in. Every site I build can be handed over if
          you choose to leave. Keep it running on its yearly plan, move it to
          another developer, or take your posts and photos with you. Your domain
          is always in your name.
        </p>
      </RevealSection>

      <RevealSection id={SECTION_IDS.about} className={styles.section}>
        <h2 tabIndex={-1}>From experience, I know what makes the cut.</h2>
        {/* The photo comes first, on the left, so Rich looks across at the text; above it at
            phone width. */}
        <div className={styles.aboutRow}>
          <Image
            src={richPhoto}
            alt="Rich Marafioti"
            className={styles.aboutPhoto}
            unoptimized
          />
          <div className={styles.aboutText}>
            <p>
              I spent twenty years on the owner&apos;s side of a small business:
            </p>
            <ul className={`${styles.points} ${styles.bullets}`}>
              <li>
                <strong>Worked independently for ten years,</strong> with a
                waitlist of up to four months.
              </li>
              <li>
                <strong>Owned my own business for ten years,</strong> and more
                than doubled its profits.
              </li>
              <li>
                <strong>Built the systems my business ran on.</strong> Booking,
                scheduling, client intake and waitlists.
              </li>
              <li>
                <strong>Ran its marketing.</strong> A mailing list of 3,000
                customers and a social following of close to 10,000.
              </li>
            </ul>
          </div>
        </div>
        <p>
          Now I design and build websites across Chicago for owners like I was,
          busy, hands-on and doing it all themselves. Running a business taught
          me how a site should speak to your customers. As a graduate of the
          Rhode Island School of Design, I bring an eye for aesthetics and
          design, and from my training at Fullstack Academy and more than three
          years working in tech, the engineering skills to build it.
        </p>

        <h3 className={styles.subheading}>The reviews are in.</h3>
        <figure className={styles.quote}>
          <blockquote>
            <p>
              &quot;Rich is extremely reliable, efficient, and
              knowledgeable!&quot;
            </p>
          </blockquote>
          <figcaption>
            Owner,{" "}
            <ClientLink href="https://www.gbgrooming.com/">
              GB Grooming
            </ClientLink>
          </figcaption>
        </figure>
        <figure className={styles.quote}>
          <blockquote>
            <p>
              &quot;Easy to work with, knowledgeable, understanding and all
              around good experience from idea to execution.&quot;
            </p>
          </blockquote>
          <figcaption>
            Owner,{" "}
            <ClientLink href="https://www.legacytattoochicago.com/">
              Legacy Tattoo Chicago
            </ClientLink>
          </figcaption>
        </figure>
      </RevealSection>

      <RevealSection id={SECTION_IDS.contact} className={styles.section}>
        <h2 tabIndex={-1}>Let&apos;s put your story on the big screen.</h2>
        <p>
          Fill out the form below to tell me about your business and what you
          want your site to do. Not sure where to start? I&apos;ll begin with a
          free 15-minute review of your current site, or your plans for one,
          then come back with what I&apos;d change first and a few options at
          different prices, and you pick what fits. All fields are required.
        </p>
        <ContactForm />
      </RevealSection>
      <BackToTop />
    </article>
  );
}
