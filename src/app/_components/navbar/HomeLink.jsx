// HomeLink: the Navbar's logo (3D glasses), a link to the signed-in user's dashboard or, signed out,
// to /. On the landing page itself it scrolls back to the top.

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../../_hooks/useAuth";
import { HOME_BY_ROLE } from "../../_lib/roles";
import { scrollToTop } from "../../_lib/landingSections";
import glasses from "../../_images/3d-glasses.svg";

import styles from "../../_styling/navbar.module.css";

export default function HomeLink() {
  const { user } = useAuth();
  const pathname = usePathname();

  function handleClick(event) {
    // A modified click (a new tab or window) keeps the browser's own behaviour.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (pathname !== "/") return;
    event.preventDefault();
    scrollToTop();
  }

  return (
    <Link
      // AuthContext is filled only by the dashboard layouts, so on the landing and sign-in pages
      // it is /.
      href={user ? HOME_BY_ROLE[user.role] : "/"}
      onClick={handleClick}
      className={styles.homeLink}
      aria-label="3D Web Dev home"
    >
      <Image
        src={glasses}
        alt=""
        width={160}
        height={42}
        loading="eager"
        className={styles.logoGlasses}
      />
    </Link>
  );
}
