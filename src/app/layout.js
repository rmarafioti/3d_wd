// Root layout: loads the fonts and wraps every page in AuthProvider and NavProvider (both start
// empty and never fetch), the landing page's skip link, Navbar and Footer.

import { Syne, Barlow_Semi_Condensed } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "./_context/AuthContext";
import { NavProvider } from "./_context/NavContext";
import Navbar from "./_layout/Navbar";
import Footer from "./_layout/Footer";
import SkipLink from "./_components/landing/SkipLink";
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION } from "./_lib/site";

// Downloaded at build time and served from our own origin, so the CSP's font-src 'self' allows
// them. globals.css names them --logoFont, --headerFont and --copyFont.
// Syne is a variable font: one file holds every weight the headings and logo use.
const syne = Syne({
  subsets: ["latin"],
  variable: "--fontSyne",
});
// Barlow Semi Condensed Regular for copy, narrower than Syne so the two contrast, and SemiBold
// so bold text uses a real face rather than a faked bold.
const barlow = Barlow_Semi_Condensed({
  weight: ["400", "600"],
  subsets: ["latin"],
  variable: "--fontBarlow",
});

// The link preview a shared link shows; its image is opengraph-image.png beside this file, and
// metadataBase makes its address absolute, as previews need.
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${syne.variable} ${barlow.variable}`}>
      <body>
        <AuthProvider>
          <NavProvider>
            <SkipLink />
            <Navbar />
            {/* The page's main landmark, for screen readers' "jump to main". */}
            <main>{children}</main>
            <Footer />
          </NavProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
