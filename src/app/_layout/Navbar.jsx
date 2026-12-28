// Navbar: the home link, dashboard title, mail and trash icons and Sign in / out, then the user's
// links, or signed out the landing page's sections, which under 1024px move into a hamburger menu.

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GoTrash } from "react-icons/go";
import { useAuth } from "../_hooks/useAuth";
import { useNav } from "../_hooks/useNav";
import InfoButton, { INFO_WIDTH } from "../_components/controls/InfoButton";
import HomeLink from "../_components/navbar/HomeLink";
import DashboardTitle from "../_components/navbar/DashboardTitle";
import AuthButton from "../_components/auth/AuthButton";
import MailLink from "../_components/navbar/MailLink";
import SectionLink from "../_components/landing/SectionLink";
import { DELETED_BY_ROLE } from "../_lib/roles";
import { LANDING_SECTIONS } from "../_lib/landingSections";

import styles from "../_styling/navbar.module.css";

// The signed-out pages, which show the landing page's section links. Not every page with no user:
// a dashboard's user is empty while the layout fetches it, and the links would flash there.
const SIGNED_OUT_PATHS = ["/", "/sign-in"];

// A greyed link's note: under the link, or in the menu under its row, as wide as it; kept inside the
// screen's right edge.
function placeNote(button) {
  const row = button.closest("li").getBoundingClientRect();
  const width = Math.max(row.width, INFO_WIDTH);
  const lastLeft = document.documentElement.clientWidth - width;
  return { top: row.bottom, left: Math.min(row.left, lastLeft), width };
}

// The signed-in user's links, or null when no one is signed in. next/link is fine here: every
// dashboard page has the nonce policy, so a client-side route between them keeps the right one
// (the plain-link rule is for static → session pages). The site owner's come from the dashboard's
// data (createLinks); one with a disabledNote is greyed.
function navLinks(user, siteOwnerLinks) {
  if (!user) return null;
  if (user.role === "admin") {
    return [
      { label: "Create an Account", href: "/admin/createAccount" },
      { label: "Send a Notification", href: "/admin/notifications" },
      { label: "Audit Events", href: "/admin/auditEvents" },
    ];
  }
  return siteOwnerLinks;
}

// A section link: on the landing page it scrolls there; elsewhere it is a plain link, a full page
// load, since the landing page has its own static policy.
function LandingSectionLink({ section, isLanding, onNavigate }) {
  if (!isLanding) {
    return (
      <a href={`/#${section.id}`} className={styles.navLink}>
        {section.label}
      </a>
    );
  }
  return (
    <SectionLink
      id={section.id}
      onNavigate={onNavigate}
      className={styles.navLink}
    >
      {section.label}
    </SectionLink>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const { siteOwnerLinks } = useNav();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef(null);
  const menuButtonRef = useRef(null);
  const showsSections = !user && SIGNED_OUT_PATHS.includes(pathname);
  const isLanding = pathname === "/";
  const links = navLinks(user, siteOwnerLinks);
  const hasMenu = Boolean(links) || showsSections;

  // Listens only while the menu is open.
  useEffect(() => {
    if (!menuOpen) return;
    function handlePointerDown(event) {
      if (!navRef.current.contains(event.target)) setMenuOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current.focus();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <nav
      ref={navRef}
      className={`${styles.nav} ${showsSections ? styles.oneRow : ""}`}
    >
      <div className={`${styles.topRow} ${links ? styles.ruledRow : ""}`}>
        <HomeLink />
        <DashboardTitle />
        <div className={styles.navActions}>
          {user && <MailLink role={user.role} />}
          {/* Recently Deleted, with no badge; it stays in the top row under 1024px. */}
          {user && (
            <Link
              href={DELETED_BY_ROLE[user.role]}
              aria-label="Recently Deleted"
              title="Recently Deleted"
              className={styles.iconLink}
            >
              <GoTrash aria-hidden="true" />
            </Link>
          )}
          {/* Signed in, Sign out moves into the menu under 1024px; Sign in never does. */}
          <div className={links ? styles.desktopOnly : undefined}>
            <AuthButton />
          </div>
          {hasMenu && (
            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="nav-links"
              onClick={() => setMenuOpen((current) => !current)}
              className={styles.menuButton}
            >
              {/* Three lines that turn into an X while the menu is open (navbar.module.css). */}
              <span aria-hidden="true" className={styles.burger} />
            </button>
          )}
        </div>
      </div>
      {hasMenu && (
        // Under 1024px, the menu: it slides down from under the top row (navbar.module.css).
        <div
          className={`${styles.menuPanel} ${menuOpen ? styles.menuOpen : ""}`}
        >
          <ul
            id="nav-links"
            className={`${styles.links} ${links ? "" : styles.sectionLinks}`}
          >
            {links ? (
              <>
                {links.map((link) => (
                  <li key={link.href}>
                    {link.disabledNote ? (
                      // It goes nowhere, so it is a button saying why. aria-disabled, not disabled,
                      // which would keep the pointer and Tab from reaching the note.
                      <InfoButton
                        info={link.disabledNote}
                        placeBox={placeNote}
                        aria-disabled="true"
                        className={`${styles.navLink} ${styles.disabledLink}`}
                      >
                        {link.label}
                      </InfoButton>
                    ) : (
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className={styles.navLink}
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
                <li className={styles.menuSignOut}>
                  <AuthButton className={styles.navLink} withIcon />
                </li>
              </>
            ) : (
              LANDING_SECTIONS.map((section) => (
                <li key={section.id}>
                  <LandingSectionLink
                    section={section}
                    isLanding={isLanding}
                    onNavigate={() => setMenuOpen(false)}
                  />
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </nav>
  );
}
