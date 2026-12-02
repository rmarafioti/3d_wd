# Flows

Full behavioral spec for each frontend flow. `CLAUDE.md` holds the short, always-loaded rules (ownership checks, anti-patterns, patterns); this file holds the specific flow detail those rules apply to. Read on demand (`CLAUDE.md` → Read before). Request and response shapes for every call referenced here are in `docs/api.md`.

All pop-ups below are native `<dialog>` elements, never closed by clicking outside; which ones have no X or block Esc is in CLAUDE.md → Every pop-up is a native `<dialog>`.

---

## App Shell

**Root layout (`app/layout.js`):** wraps every page in `AuthProvider` (AuthContext, starts empty — it does **not** fetch), `Navbar` and `Footer`. `GoogleOAuthProvider` is **not** here; it wraps the sign-in page only.

**Navbar `HomeLink`:** a small client component that reads `useAuth()`: the link reading "3D | WD" in the logo font, with no underline, named "3D Web Dev home" for screen readers, the navbar's way home from any page.

- No user in context → links to `/` (the landing page and sign-in page).
- Admin → links to `/admin`; site owner → links to `/dashboard` (`HOME_BY_ROLE`), so a signed-in user always has a way back to their dashboard. Only signing out leads back to the landing page.

**Navbar rows and links:** the Navbar is a client component reading `useAuth()`. Its top row holds `HomeLink`, `DashboardTitle`, the mail icon (`MailLink`, signed in only, see Inbox), the trash icon (signed in only, see below) and `AuthButton`. Signed in, a second row under a light gray line holds the dashboard's text links (semibold, 4rem in from the left, pointer cursor, light gray behind the one under the pointer or reached with Tab, the gray meeting the lines above and below the row):

- Admin: **Create an Account** (`/admin/createAccount`), **Send a Notification** (`/admin/notifications`, see Inbox) and **Audit Events** (`/admin/auditEvents`).
- Site owner: **Create a Post** (`/dashboard?create=post`), **Create a Gallery** (`/dashboard?create=gallery`) once any of their websites has Photo Galleries (see Abilities), and **Create Staff Profiles** (`/dashboard?create=staffProfiles`) once any has Staff Profiles: a link while one of those websites has no staff yet, else greyed plain text marked `aria-disabled` (a website's staff is built once, see Staff Profiles). The dashboard layout knows this from the websites it fetches and tells the Navbar through `NavContext`, since the Navbar sits above the dashboards in the root layout. From any page, a link opens its form on `/dashboard` (see Get All Websites).

Signed out, on the landing and sign-in pages, the second row holds the landing page's section links **Why Me**, **How I Work**, **Pricing**, **About Me** and **Contact Me** (`LANDING_SECTIONS` in `_lib/landingSections.js`), styled as the signed-in links and not fixed in place, so the row scrolls away with the page. On the landing page each is a `SectionLink` (see Landing page); on the sign-in page each is a plain link to `/#why-me`, `/#how-i-work`, `/#pricing`, `/#about` or `/#contact` (a full page load, so the landing page arrives with its own policy, see Proxy). No other page shows them: a dashboard's user is empty only while its layout fetches it.

**Navbar trash icon:** for both roles, after the mail icon, a thin-lined trash bin (`GoTrash`, from GitHub's Octicons in `react-icons/go`) linking to the role's Recently Deleted (`/admin/deleted` or `/dashboard/deleted`, `DELETED_BY_ROLE`), named "Recently Deleted" for screen readers. It has no badge, and stays in the top row at phone width.

**Phone menu:** at phone width, signed in, the second row and the top row's Sign out are hidden (the mail and trash icons stay), and a hamburger icon button (named "Menu", with `aria-expanded`) sits where Sign out was. It opens the links, then Sign out, listed like the links rather than as a purple button, as a menu under the navbar, each item's highlight running the menu's width, over the page and above the asides; open, its icon is an X. It is a disclosure, like the ⋮ menus, not a `<dialog>`: it closes on Esc (focus back on the hamburger), on a click outside it, and once a link is picked. Signed out (the landing and sign-in pages), the hamburger holds the section links alone and Sign in stays in the top row beside it.

**Navbar `AuthButton`:** a small client component that reads `useAuth()`.

- No user in context → reads "Sign in" and links to `/sign-in` with a plain link (a full page load, not a client-side route), so `/sign-in` arrives with its own Content Security Policy rather than keeping the landing page's (see Proxy).
- User in context → reads "Sign out". On click: `POST /api/auth/logout` (which ends every session of the account), clear AuthContext, then a full page load to `/`.

On the landing page and sign-in page the context is always empty (signed-in users never reach them — see Proxy), so they always show "Sign in". On the dashboards the layouts have filled the context, so they always show "Sign out".

**Navbar `DashboardTitle`:** a small client component that reads `useAuth()` and names the dashboard, replacing a heading on the dashboard pages.

- No user in context → shows nothing (the landing page and sign-in page).
- Admin → "Admin Dashboard".
- Site owner → "{name}'s Dashboard", with the site owner's name from `/me`.
- At phone width it is hidden, so the top row holds only the home link and the menu.

**Landing page (`/`):** static (see Proxy), with no data fetching: a Server Component whose client islands send the contact form, scroll to a section and back to the top, fade the sections in, and draw the cost chart. Every section of the Pitch tab of Rich's master doc, in its order, its copy word for word from the Pitch tab (its bracketed photo, diagram and button notes left out): Hero ("Now showing: your business."), Proof ("A steady stream of new customers awaits."), "Your website should work as hard as you do." ("Where are you starting from?" as a sub-heading), Why Me ("Why not just do it yourself?", ending with the cost chart), "It starts with your business and your customers.", How I Work ("A person to work with, every step of the way."), Pricing ("Pricing made simple. No investigator required.", the build tiers and the yearly plans as two groups of cards, each titled with its name and, on a second line, its price ("from $700", "$240 a year"), with no comma between them, "Payment plans available…" between the groups, then "No sequel needed."), About ("From experience, I know what makes the cut.", then "The reviews are in.", each quote's business name linking to its website in a new tab) and Contact ("Let's put your story on the big screen."). **Cost chart (`CostChart`):** a client island, rendered by the server at $25 an hour, so the page stays static: under its title "Total cost over five years", the line "Pick your hourly worth to see how much money you'll save with 3DWD." and its italic note ("Counts your time at the hourly worth you pick: …"), each option (Square Online Free, Wix Core, Squarespace + Acuity, 3DWD Starter Site, 3DWD Business Site) is a vertical column (up to 16rem, its total above it and its name under it), a horizontal bar at phone width, of up to three parts, stacked from the foot, each printed with its own cost and drawn to one scale, with the total beside it, the legend and chart boxed like the cards (the title and note above the box), the legend heading the box over a light gray line from border to border, and, on a wider screen, every column standing on one light gray line, also from border to border, above the names, with the same space between the columns as between the last column and the right border, and the title again up the left side as the bars' axis (grey italic, a little larger than the note, read from the bottom up and centred along the bars, hidden from screen readers and at phone width): "Up-Front Cost & Fees" in the purple, "DIY Build" in `silver` and "Customer Communication" in `rgb(230, 230, 230)`; a part that costs nothing isn't drawn. The two 3DWD rows stand out: their names and totals in semibold, the totals in the purple. It is a real table whose part cells are hidden from sight, so screen readers read the numbers; the bars are hidden from them. The box's head holds the legend and, in its own cell at the right end, ruled off from the legend by a light gray line (under the legend, ruled off above it, at phone width), the hourly worth picker: "What's your hourly worth?" in smaller text over a select only as wide as its words from "$25 an hour" to "$200 an hour" in $5 steps, starting at $25 on every page load and kept nowhere. The owner's time (DIY Build and Customer Communication) is counted at the picked rate; the up-front cost and fees never change. The chart's full height (16rem), or full width at phone width, stands for $10,000: a higher rate grows the bars over 0.6s until the longest reaches it, and past $10,000 the longest stays at full size and the rest are drawn to it, so a bar never leaves the box (redrawn at once with reduced motion). Its numbers come from the inputs of Rich's "3DWD Proposal charts" sheet (Model tab): the owner's time at the picked rate, 12.5 hours to build a platform site (a 3D Web Dev site is built for them), and an hour a week answering messages on a platform site, half that on a 3D Web Dev site; Wix $348 and Squarespace + Acuity $420 a year; the 3D Web Dev builds' low ends with $240 a year Hosting (the Business site's first year included). Upkeep isn't counted until there are figures for it. Its box is `ChartReveal`, a client island: while the chart is below the screen its bars lie flat and its numbers and totals are out of sight; once it reaches the middle 40% of the screen, the bars grow from their line over 1.2s (up on a wider screen, out from the left border at phone width), then the numbers and totals fade in. A chart scrolled past stays grown, the server renders it grown, so it reads the same with no JavaScript, and with reduced motion nothing moves. At phone width each bar sits above its name, the bars start at the box's left border, their baseline, and the totals sit in their own column at the right border, each level with its bar's printed costs and centred in its column, ruled off from the bars by one light gray line that runs from the legend's line to the bottom border, with a light gray line between each option and the next, and the same space above and below each; the longest part gives way so a bar never runs into the totals. A short part is drawn tall or wide enough for its printed cost. Every section heading (`h1`, `h2`) is Syne Bold and every sub-heading Syne Regular, through the global heading rules (see Fonts); a card's name ("Starter site", "Hosting"), "No sequel needed." and "The reviews are in." are Syne Bold, a card's price Syne Regular. The Hero and Pricing each end with a "Contact me" link drawn as a button. Every link to a section (these and the navbar's) is a `SectionLink`: a `#id` hash link that, once the page has loaded, scrolls to its section, stopping 2rem above it (the section's `scroll-margin-top`, which the browser also keeps on a jump to `/#…`) so the heading has room above it, with an eased scroll slower than the browser's own (850ms, longer with distance, up to 1.4s), which stops as soon as the visitor scrolls, touches or presses a key (instant when the device asks for reduced motion, `prefers-reduced-motion: reduce`), leaves the URL at "/" with no hash and moves focus to the section's heading (`tabIndex={-1}`), so Tab continues from there; a modified click (a new tab) is left to the browser. Past the first screen, a round purple Back to top button (an up arrow, named "Back to top") sits fixed in the bottom right corner; it scrolls to the top, eased or instant by the same rule, and moves focus to the hero heading. The page fades in over 2s as it loads, as the sign-in page does (`pageFade.module.css`), and each section counts as on screen only while it reaches the middle 40% of the screen: it fades up into place as it gets there and fades out upward once it passes above, so the one leaving fades out as the next fades in (`RevealSection`); the server renders every section visible, so the page reads the same with no JavaScript, and with reduced motion nothing fades. A refresh always returns to the top of `/`: `LandingUrl` clears a section hash the visitor arrived with (the sign-in page's `/#…` links) once the browser has scrolled to it, and turns off the browser's scroll restoring while the page is open. "Skip to content" (`SkipLink`, rendered by the root layout on `/` only, so it comes before the Navbar) is the first Tab stop, off screen until focused, and jumps past both navbar rows to the page's content. No photos yet: they wait for Rich. The layout's meta description stays "Websites that do real work for small businesses.".

**Contact form (`ContactForm`):** up to 30rem wide (600px at the 20px base, wider than the global form's 400px), full width at phone width. Name, Business Name, Email, "Where are you starting from?" (a select: "Choose one", then "I have a website, but it isn't bringing in work", "I started a website, but didn't finish it", "I don't have a website yet", sent as their keys `has_website`, `unfinished_website`, `no_website`) and "What do you want your site to do?" (a text area), all required, under the note "All fields required" in grey italics (each field is also `required`, for screen readers); the limits (`docs/api.md` → Validation rules, Contact form) are the fields' `maxLength`. The messages are listed under Submit, in the fields' order: a field's once it is left, and every one on Submit, which moves focus to the first field with one; each field with one is `aria-invalid` and described by it (`aria-describedby`). The messages, word for word from the backend's (`docs/api.md` → Validation rules, Contact form): "Name is required." / "Name must be 100 characters or fewer.", "Business name is required." / "Business name must be 100 characters or fewer.", "Email is required." / "Enter a valid email address.", "Choose where you're starting from.", "Tell me what you want your site to do." / "Your answer must be 2000 characters or fewer.".

- **Send:** a valid Submit sends `POST /api/contact` through `useContact` (trimmed fields, the key, and the honeypot `contactCode`, a text input hidden from sight, the tab order, screen readers and autofill, so only a bot fills it). Submit reads "Sending…" and is disabled while it is out.
- **Success:** the form is replaced by "Your message is on its way! I'll get back to you soon.", a status that takes focus. A caught bot gets the same answer.
- **Rejected:** a 400's `fields` messages are listed under Submit like the frontend's, ahead of them, and editing a field clears its backend message; "Please fix the highlighted fields." isn't shown, since no field is highlighted. Any other error (the 429 "Too many requests. Please try again later.", a 500, no connection) shows its `error.message` under Submit. Everything typed stays.

**Fonts:** three, loaded by `next/font/google` in `layout.js` (served from our own origin, so the CSP needs no font host), and one neutral, all named in `globals.css`: `--logoFont` (Syne Bold 700: the navbar's home link), `--headerFont` (Syne: Bold 700 for every `h1` and `h2`, the section headers; Regular 400 for `h3` to `h6`, the sub-headers), `--copyFont` (Prompt Light 300: all other text, with Prompt SemiBold 600 for bold text) and `--neutralFont` (plain Arial or Helvetica, the system's own, loaded from nowhere). Syne is a variable font, loaded as one file; Prompt loads its two weights. A website's content is always in `--neutralFont` wherever the site owner writes or reads it, for every ability: the fields of every step and dialog in the post, gallery and staff forms, the previews (headings included), and the saved post, gallery and staff profile pages' values, paragraphs and captions; their labels, headings and buttons keep the portal's fonts. The portal's fonts aren't the website's, so the content is kept plain rather than shown in a style it won't have there. The Abilities aside's "i" explanation is in `--neutralFont` too. Text is sized from one base, `html`'s 125% (20px at the browser's default), and every font size is in `rem` or `em`, so all text and the `rem` spacing around it scale together in proportion.

**Proxy (`src/proxy.js`):** runs on every page request (not the API, Next's static files and images, the favicon or prefetches) and does two jobs.

- **Content Security Policy, by page type** (`_lib/contentSecurityPolicy.js`). A static page, listed in `STATIC_PATHS` (only `/` today), gets a fixed policy: its prerendered HTML can't carry a nonce, so its scripts are allowed with `'unsafe-inline'`, which is safe only because it shows no user content and holds no session. Its `connect-src` also allows the API origin (`NEXT_PUBLIC_API_BASE_URL`), for the contact form's `POST /api/contact`. Every other page gets a fresh nonce per request, set on the request and the response, with `script-src 'self' 'nonce-…' 'strict-dynamic'`; Next stamps the nonce on its own scripts, and scripts they add (the Google sign-in script) are trusted through `'strict-dynamic'`. Those pages render per request for this: `/sign-in` reads `searchParams`, and the `/dashboard` and `/admin` layouts call `connection()`. A page not listed as static gets the nonce policy, so a forgotten static page breaks loudly rather than a session page going quietly weak. A policy belongs to the document, so a link from a static page to a session page is a full page load ("Sign in" in `AuthButton`). Every page also gets `Referrer-Policy`, `Permissions-Policy`, HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Cross-Origin-Opener-Policy: same-origin-allow-popups` (so the Google sign-in pop-up can still report back) from `next.config.mjs`, and both policies carry `frame-ancestors 'none'` (the newer form of `X-Frame-Options`). On production, both policies' `connect-src` also allow Sentry's ingest origin, read from `NEXT_PUBLIC_SENTRY_DSN` (Error reporting).
- **Redirect**, on `/` and `/sign-in` only: if the request has a `session` cookie, redirect to `/dashboard`. It never decodes the cookie. An admin redirected to `/dashboard` is sent on to `/admin` by the dashboard layout. A signed-in user who wants the landing page signs out first, which routes them there. If the cookie is stale, the backend clears it on the first 401, so the user is never stuck in a redirect loop.

**Error reporting (`_lib/sentry.js`):** on production only (`NEXT_PUBLIC_SENTRY_DSN` set), an unexpected error in the browser, uncaught or caught by the root error page (`global-error.js`), is sent to Sentry, which emails the admin. It starts in `instrumentation-client.js`, before the app's own code, on every page. An event carries the error and the page's path only: never the query string, cookies, headers, the user, breadcrumbs (console output, clicks or typed text), form values or any post, gallery or request note text, and there is no tracing or Session Replay. An `apiFetch` error is never sent: the user already sees it, and the backend reports its own 500s. A Submit whose image uploads still fail after their retries is sent as one "Image upload failed" event tagged with how many of how many failed and why ("network", "status 503"), never the file, its name or the upload URL and fields. Nothing changes on screen: a render error still shows Next's default error page. Errors in the server's rendering aren't reported (the server renders no user data). Locally and on staging it is off and sends nothing.

**Dashboard layouts (`dashboard/layout.js`, `admin/layout.js`):** small Server Components that only make the route render per request (for the nonce, see Proxy) and render the client layouts in `_layout/DashboardLayout.jsx` and `_layout/AdminLayout.jsx`. Those render no user data on the server. On load, they call `GET /api/auth/me`.

- While loading: render nothing but a minimal "Loading…" text.
- 401: handled by `apiFetch` (redirect to `/sign-in?expired=1`).
- Any other error: show the API's `error.message` instead of the page.
- Role matches the section: store the user in AuthContext and render the page.
- Role doesn't match: site owner on `/admin` → `/dashboard`; admin on `/dashboard` → `/admin`.

**Session expiry:** any 401 from any call other than login → `apiFetch` does a full page load to `/sign-in?expired=1`, which resets all client state and so clears AuthContext. The sign-in page, seeing `expired=1`, shows the text "Your session expired, please sign in again." above the Google button.

**Local development setup (done once, with the MVP's login step):**

- Add a `rewrites()` entry in `next.config.mjs` that proxies `/api/:path*` to `${API_PROXY_TARGET}/api/:path*`, only when `API_PROXY_TARGET` is set. This makes frontend and backend appear same-origin during development, so the session cookie works over plain HTTP with the same attributes production uses, less its `Secure` flag (backend `docs/endpoints.md` → Session Cookie).
- Locally `NEXT_PUBLIC_API_BASE_URL` is empty, so `apiFetch` calls relative `/api/...` paths and the rewrite forwards them. In production it is `https://api.3dwebdev.com`.
- Add `http://localhost:3000` and `https://3dwebdev.com` as authorized JavaScript origins on the Google OAuth client.

---

## Login

On the landing page (`/`) the Navbar's "Sign in" button routes the user to `/sign-in`. The sign-in page holds the Google sign-in button (`GoogleLogin` from `@react-oauth/google`, inside `GoogleOAuthProvider` with `NEXT_PUBLIC_GOOGLE_CLIENT_ID`). When the user clicks "Sign in with Google" they are prompted for their Google credentials — however they have set up their Google sign-in security.

If the Google step succeeds, the returned `credential` (a signed Google ID token) is sent with `POST /api/auth/login`. To compensate for latency, a dialog opens reading "Signing in…" while the request is in flight. It has no X: it ends on its own, by routing away on success or by changing to the error below, which brings the X.

- **Success:** the backend sets the httpOnly `session` cookie (every later request carries it automatically) and returns `{ role }` in the JSON body, just for that one moment. The frontend reads it once and routes to `/admin` (admin) or `/dashboard` (site_owner). The layout there then calls `/me` and fills AuthContext.
- **Error (401):** the same dialog changes to the backend's message "You are not authorized to log in." followed by "contact us" — a `mailto:` link to `NEXT_PUBLIC_ADMIN_CONTACT_EMAIL`. The dialog's X closes it, leaving the user on `/sign-in` to try again.
- **Any other error:** the same dialog shows the backend's `error.message` without the "contact us" link, for example "Too many requests. Please try again later." (429, after too many sign-in attempts).
- **Google step fails or is cancelled:** no request is sent; nothing is shown beyond Google's own UI.

For validation purposes, as a final check: confirm the cookie has landed by checking the `Set-Cookie` response header in the Network tab (the cookie can't be read from JS — that's by design).

If an already signed-in user lands on `/` or `/sign-in` directly, the proxy redirects them straight to their dashboard. We can assume a signed-in user wants their dashboard, not the static homepage, and doesn't need to log in again. To reach the landing page they sign out, which routes them there.

## Sign Out

"Sign out" in the Navbar → `POST /api/auth/logout` → clear AuthContext → a full page load to `/`. Logout ends every session of the account, not just this browser's: the next request from any other browser where the user is signed in gets a 401 and goes to `/sign-in?expired=1` (Session expiry). If the request fails, still clear AuthContext and load `/` (the cookie expires on its own). It is a full page load, not a client-side route, because the client router cache may still hold the proxy's signed-in redirect for `/`, which would bounce the user back to `/dashboard`; a full load asks the server, so the proxy sees the cookie is gone. If the logout request failed and the cookie is still there, the proxy sends the user to a freshly loaded dashboard, which is correct: they are still signed in.

---

## Admin Dashboard (`/admin`)

Hooks used: `useAccounts()`, `useAllWebsites()`, both called once by the admin layout's `AdminDataProvider` and read through `useAdminData()`, so the page and the Accounts aside share the same lists.

`/admin` shows only "Choose an action from the menu.": no section shows until the admin picks one of the Navbar's links. The admin dashboard has two parts, plus the Audit Events page (below) at `/admin/auditEvents`:

1. **Create an Account** — its own page, `/admin/createAccount`: the form described below.
2. **Accounts aside** — rendered by the admin layout, so it is present on every `/admin` route. It sits at the top right of the admin content, below the Navbar, and is **closed by default** on every page load. Closed, it shows only its toggle: a triangle icon with the text "Accounts", or only the icon at phone width (the button is still named "Accounts" for screen readers, with `aria-expanded`). The triangle points right when closed and down when open, like the marker on each website's disclosure. Opening it overlays the page content with the list of websites and their site owners (Get All Accounts below); the same toggle closes it. It is a disclosure panel, not a pop-up, so it is not a `<dialog>`.

### Get All Accounts

Hook used: `useAccounts()` → `GET /api/admin/accounts`

Lists every website that has a site owner, by website rather than by account, since a website can have more than one site owner. The accounts the API returns are grouped by website, each website listed once, sorted by name. Opened, the aside first shows only the website names, each a disclosure (native `<details>`, closed by default), its row carrying the website's "active"/"inactive" pill at its right, like every row with a pill. Opening one shows the website's URL (linked, opening in a new tab), then each site owner linked to it: **Site Owner:** with the account's "active"/"inactive" pill and a ⋮ menu (`ActionsMenu`, named "Actions for {name}") at the right, then {name} and **Email:** {email}. The ⋮ offers **"Message"**, which starts a thread with that site owner (Inbox → Start a thread), then **"Link a Website"**, which links another website to that account. Then the website's Abilities (below). An account with no website isn't listed: it doesn't count yet. With no websites at all, the list shows "No site owner accounts yet."

Under each website's site owners, one **"Abilities"** section lists the abilities the website has (see Abilities), in the catalog's order (Posts, Photo Galleries, then Staff Profiles; one it hasn't added is left out). Each ability is a disclosure, closed by default so the list stays short, whose summary reads its name with its status pill beside it in a row ("added", "live", or "off"), for Posts a "requested" placement pill while they wait to be placed (none once placed live, since the status pill already reads "live"), and its Live switch (below), a click on which never opens or closes it. Opened, it shows, for Posts, **Placement note:** with the site owner's note (line breaks kept) once they have sent it, right under the header that holds their placement pill, then its items by name, each with its "published" / "draft" pill beside it. Each gallery has its own note instead, inside its dropdown. A line under each ability (its row, items and note) sets it apart from the next, and a lighter line sits under "Abilities" and, while it is open, under each ability's row, with its items a little below it. Every line meets the aside's left border:

- **Posts:** each post's name, in the order returned (which posts are listed: `docs/api.md` → Notes, `GET /api/admin/accounts`), or "No posts yet."
- **Staff Profiles:** shown like Posts (its "requested" pill, its **Placement note:**, one Live switch while requested), with **Photo shape:** "Square" or "Portrait (4:5)" (its `frame`) above the note, then each member's name in the site owner's order with its "published" / "draft" pill, or "No staff profiles yet."
- **Photo Galleries:** each gallery's name, itself a disclosure, closed by default. Opened, it shows **Gallery Code:** {slug}, the code the site owner sees on their dashboard, so the two can name the same gallery; then, once its request message is sent, **Placement:** with its placement pill ("requested" or "live") and, while requested and only once Photo Galleries is live, the gallery's own Live switch (below), and right under it **Placement note:** with that gallery's own note (line breaks kept) once sent; then **Photos:** {imageCount}, **Thumbnails:** Yes / No and **Mobile crop:** Yes / No, each a row with its label at the left and its value at the right (`imageCount`, `hasThumbnails`, `hasMobileCrops`: `docs/api.md` → Notes, `GET /api/admin/accounts`), so the administrator can see what the site owner cropped, which Cloudinary's Media Library never shows (crops are rectangles applied to a URL, not uploaded files). A website with none shows "No galleries yet."

**Live switches:** a `Toggle`, off, with the pills' colours, wherever the admin can set something live. Going live can't be undone (`docs/api.md` → Notes, an ability's `status`), so each asks first with `ConfirmDialog` ("Set live" and "Cancel"), and once live its switch is gone. On confirm the request is sent, then the list refetches; a failure shows the backend's `error.message` in a dialog and the switch stays off.

- **Photo Galleries:** in its row while it is `added`, named "Photo Galleries live for {Website Name}". "Set Photo Galleries live for {Website Name}? Only do this once the gallery component is in their website." Sends `PATCH /api/admin/abilities/:id/status` with `{ status: "live" }`.
- **Posts:** in its row while their placement is `requested`, named "Posts live for {Website Name}": one switch for their placement, and for the ability while it is still added (what the route sets: `docs/api.md` → Notes, an ability's `status`). "Set Posts live for {Website Name}? Only do this once it shows on their website and they have approved it." Same route.
- **Each gallery:** in its dropdown's Placement row while it is `requested` and Photo Galleries is live, named "{Gallery Name} live on {Website Name}". "Set {Gallery Name} live on {Website Name}? Only do this once it shows on their website and they have approved it." Sends `PATCH /api/admin/galleries/:id/placement` with `{ placement: "live" }` (`useAccounts().setGalleryLive`).

The confirmation wording is for Rich to confirm in the browser.

Every row with a pill (a website, an ability, a post, a gallery) has its name at the left and its pill (and any switch) at the right, so the pills line up. Everything in the list spans the aside's width, so opening a disclosure never shifts the spacing of what is around it. The list refetches after a successful Create an Account or Link a Website. The administrator never sees post content or gallery images here: only names, statuses, counts and flags.

### Get All Websites (admin)

Hook used: `useAllWebsites()` → `GET /api/admin/websites`

Fetches every active website (`id`, `websiteName`, `url`, `active` — a `WebsiteSummary`). Because this request is database wide it is admin-only. It powers the `WebsitePicker` in Create an Account and Link a Website, so the administrator can attach an existing website instead of creating a duplicate. Refetch after a successful create/link that created a new website.

### WebsitePicker (shared by Create an Account and Link a Website)

Because a website can have more than one site owner (for example, two people managing one business's site), an account may be linked to a website that already exists. The picker handles both cases:

- It opens with the note "Add a new website or choose from the list.", then **Website Name** and **Website URL** to type a new website, then, below them, a dropdown labelled **"Choose an existing website"** (the admin types a new one, or picks one from the list). Its first option, selected by default, is **"Choose a website"**; below it every existing website from `useAllWebsites()`, by name.
- **Nothing chosen ("Choose a website"):** Website Name and Website URL are empty, editable and required. The Website URL field has the placeholder "https://www.yourwebsite.com" (an example format, not a real site).
- **An existing website chosen:** Website Name and Website URL above fill in with that website's values and become **locked** (read-only). Choosing a different website swaps the values. Choosing "Choose a website" again clears and unlocks both fields.
- The picker reports either `{ websiteId }` (existing) or `{ websiteName, websiteUrl }` (new) to the form that uses it.

### Create an Account

Hooks used: `useAccounts()` (`createAccount`), `useAllWebsites()`

The Navbar's "Create an Account" link opens `/admin/createAccount`, whose "Create an Account" section holds a form:

- **Site Owner Name** — required.
- **Site Owner Email** — required, valid email format.
- **WebsitePicker** — Website Name (required) and Website URL (required, must be a full `https://` URL) when adding a new website; locked and pre-filled when an existing website is picked.

Each field's limit is the contract's (`docs/api.md` → Validation rules).

The Submit button stays disabled until every required field is filled and valid. On click, all fields are validated again before anything is sent. Frontend validation messages render **below the Submit button**:

- A site owner name is required
- A site owner email is required
- A valid email address is required
- A website name is required
- A valid URL starting with https:// is required

The payload is `{ name, email, websiteId }` for an existing website, or `{ name, email, websiteName, websiteUrl }` for a new one → `POST /api/admin/accounts`.

- **Backend error:** render `error.message` below the Submit button (and any `error.fields` messages next to their fields). The form keeps everything the administrator typed. The messages it can get are in `docs/api.md` → Error messages the frontend displays.
- **Success, new website** (`credentials` present in the response): open `CredentialRevealModal` showing the website name, URL, API key and webhook secret, and one "Copy all" button that copies all four as "Label: value" lines (Website Name, Website Url, API KEY, Webhook Secret), plus the warning "Copy these now! They will never be shown again." It closes only with its Close button (no outside click, no Esc). Once closed the values cannot be retrieved. The account list refetches as soon as the request succeeds; on close, clear the form and refetch the website list.
- **Success, existing website** (no `credentials`): show a dialog reading "Account created and linked to [Website Name]. No new API key or webhook secret was generated. The website's existing credentials are unchanged." The account list refetches as soon as the request succeeds; on close, clear the form.

### Link a Website

Hooks used: `useAccounts()` (`linkWebsite`), `useAllWebsites()`

Gives an existing site owner another website. Picking "Link a Website" from a site owner's ⋮, in a website's dropdown, opens a dialog titled "Link a website to [Account Name]" containing the `WebsitePicker` and a Submit button. Same validation and error display as Create an Account (errors below Submit, data kept).

Payload `{ websiteId }` or `{ websiteName, websiteUrl }` → `POST /api/admin/accounts/:id/websites`.

- **Error:** render `error.message` below Submit. The messages it can get are in `docs/api.md` → Error messages the frontend displays.
- **Success, new website** (`credentials` present): close the form dialog and open `CredentialRevealModal` exactly as in Create an Account. The account list refetches as soon as the request succeeds; the website list refetches when the reveal closes.
- **Success, existing website:** the dialog reads "[Website Name] linked to [Account Name]. No new API key or webhook secret was generated. The website's existing credentials are unchanged." The account list refetches as soon as the request succeeds.

### Audit Events (`/admin/auditEvents`)

Hooks used: `useAuditEventMonths()` → `GET /api/admin/auditEvents/months`, and `useAuditEvents(query)` → `GET /api/admin/auditEvents?month=YYYY-MM&cursor=`, or `?from=&to=&cursor=` for a picked day (`auditEventsQuery`)

The read-only audit log, so the administrator can answer "who did what?" without SQL from the Render Shell. Reached from the Navbar's "Audit Events" link. It is an `/admin` route, so the admin layout role-gates it (a site owner goes to `/dashboard`) and the Accounts aside is there too. Nothing on it edits, deletes or exports an event.

- **Heading:** "Audit Events".
- **Layout:** centred like the Create an Account page, in a block as wide as the table: the heading at the table's left edge with the month controls right beside it on one row (wrapping under it on a narrow screen), then the Date field and Hide my sign-ins at the left edge, each on its own row, then the table, then Load more.
- **Month:** one UTC calendar month at a time, named above the table ("October 2026") between two icon buttons, a left chevron ("Previous month" for screen readers and on hover) and a right chevron ("Next month"). The page first loads the months that have events (`GET /api/admin/auditEvents/months`, newest first), then opens on the newest of them. Each chevron steps only through those months, to the nearest one either side of the month shown, skipping any month without events, and is disabled at its end of the list. With no events at all, the current month's empty state shows with both chevrons disabled. If the months can't load, the API's `error.message` shows in place of the table. The month sent is `YYYY-MM` in UTC; switching months shows "Loading…" until the new month arrives, and a response for a month already left is never shown.
- **Date:** a native date field labelled "Date" (the browser's own calendar picker), at most today. Picking a day shows only that day in the admin's own time zone, matching the local Created at: `from` is its local midnight and `to` the next, both sent as UTC instants, with Load more paging within the day. The month name moves to that day's month. "Date" and its field sit centred on one line. While a day is picked a "Clear" button beside the field returns to the whole month, and either chevron also leaves the day for the month it steps to. An empty day shows "No audit events on this day." A rejected range (a `400`, "Please fix the highlighted fields.", with the reason in `error.fields`; the page only ever sends one valid day) shows the API's `error.message` in place of the table.
- **The table:** a read-only columnar table, like a data set, one row per event, newest first (as returned). Columns: Created at, Actor email, Action, Target type, Target id, IP, Metadata. An event's `id` is a backend key and is never shown; it is used only as the `cursor`. Created at shows in the admin's local time. Metadata shows as compact `key: value` pairs (`websiteId: …`, `reason: no_account`). A field the event doesn't have (`null`) is an empty cell, except a scheduled publish's actor (`metadata.scheduled`, `docs/api.md` → Notes, `GET /api/admin/auditEvents`), which reads "Scheduled". At phone width the table scrolls sideways inside its own box.
- **Load more:** while `nextCursor` isn't `null`, a "Load more" button under the table requests the next page of the same month (`cursor` set to `nextCursor`) and adds it to the end of the table. It reads "Loading…" (disabled) meanwhile, and goes once `nextCursor` is `null`. If it fails, the API's `error.message` shows under it, the rows stay, and the button can be pressed again.
- **Page counter:** beside Load more, while the table has rows, "Page {N} of {pages}", at the default page size (no `limit` is sent; `docs/api.md` → Notes, `GET /api/admin/auditEvents`). `pages` is the latest response's, since events written while paging can raise it; N is counted on the page: 1 for the first load, one more per Load more, and back to 1 when the month or day changes. It stays on the last page, where Load more is gone.
- **Hide my sign-ins:** a `Toggle` (named "Hide my sign-ins") beside the text "Hide my sign-ins", **off by default** on every page load. On, it hides only rows whose `action` is `auth.login_succeeded` or `auth.logout` and whose `actorEmail` is the signed-in admin's own email (from `/me`). Failed logins (`auth.login_failed`) and every change always show. The API always returns every row; the hiding is on the page only. It is off by default because a takeover of the admin's Google account would sign in under the admin's own email, and only the `ip` and time would give it away.
- **States:** while the month loads, "Loading…". An empty month shows "No audit events this month." (an empty state, not an error). When every row of the month is hidden by Hide my sign-ins, "No audit events to show. Your sign-ins are hidden." Any other error shows the API's `error.message` in place of the table.

---

## Inbox

How the admin and site owners reach each other in the Client Portal. Two kinds of item (`docs/api.md` → Notes, Updates and threads):

- An **update** is one way, with no reply: the admin's site-wide update (`kind` `general`) or one the backend writes by itself (`automatic`).
- A **thread** is a conversation between one site owner and the admin, which either side starts and both reply to.

Neither sends an email (the emails the backend sends are in backend `docs/endpoints.md` → Request Emails and Inquiry Emails). No inbox form has a preview: the formatting shows once the update or message is sent.

**Deleting mail is per viewer:** each side deletes from their own mailbox only, into that viewer's Recently Deleted (`docs/api.md` → Notes, Deleting mail is per viewer).

**Ticking and deleting** (both mailboxes, `DeleteSelectedButton`, `useDeletedActions(role)` → `POST /api/siteOwner/deleted` or `POST /api/admin/deleted` with `{ items: [{ type, id }] }`):

- **Each row** starts with a checkbox named "Select {title or subject}", outside the update's summary, so ticking never opens an update. It sits level with the row's top line, so it doesn't move when an update opens.
- **The selection row**, under the heading's light gray line, at the right, while the mailbox has items: a **Select all** box (it ticks every loaded row, or unticks them all; partly ticked when only some are) and **Delete**.
- **Delete:** a red button, disabled while nothing is ticked, "Deleting…" while in flight. One ticked item isn't confirmed, since Restore undoes it. Two or more are gated by `ConfirmDialog`, "Delete {n} messages? You can restore them for 30 days.", with "Delete" and "Cancel". A thread goes as `type: "thread"`. More than 100 ticked go as several requests of 100.
- **After:** the ticks clear, the mailbox is fetched again and the badge counts again. No success dialog. Items the API couldn't delete (its `failed` list) are named in a dialog, "Couldn't delete: {name} ({message}); …", and a request that fails shows its `error.message`; both are held by the page, since an emptied mailbox hides the button. A deleted thread can come back by itself (`docs/api.md` → Notes, A reply brings a thread back).

### Mail icon (`MailLink`)

Hook used: `useUnreadCount(role)` → `GET /api/admin/threads/unreadCount` (admin: `threads`) or `GET /api/siteOwner/notifications/unreadCount` (site owner: `updates + threads`)

In the Navbar's top row, before Sign out, for both roles, and still there at phone width beside the hamburger.

- **The icon:** a thin-lined envelope (the same icon set as the hamburger and its X) linking to `/admin/messages` or `/dashboard/messages`.
- **The badge:** while anything is unread, a small green dot (the "published" pill's green) over the icon's top right corner, with no number. Screen readers hear "Messages, {n} unread", or "Messages" with nothing unread. A failed count shows no badge.
- **When it counts again:** on load, on every page change, and when a page marks something read (`NavContext`'s `refreshUnread`). It never polls.

### Send a Notification (`/admin/notifications`)

Hook used: `useInboxActions("admin")` (`sendUpdate`) → `POST /api/admin/notifications`

- **Heading:** "Send a Notification", then "Sent to every active site owner."
- **The form:**
  - **Title**: required, with its count.
  - **Body**: the paragraph editor (Paragraph formatting), its note "*Line breaks you add will show."
  - **Send**: disabled until both are valid.
  - The limits and messages are the contract's (`docs/api.md` → Validation rules: the text field messages, such as "Title is required.", and the link messages). A backend `error.fields` message shows under its field, and `error.message` under Send. What was typed stays.
- **Once sent:** the admin goes to their mailbox (`/admin/messages`), where the update is at the top with its read tally. There is no success dialog, and this page lists no sent updates.

### Messages, admin (`/admin/messages`)

Hooks used: `useMailbox("admin")` → `GET /api/admin/notifications?cursor=` and `GET /api/admin/threads?cursor=`, `useSelection`, `useDeletedActions("admin")` (Ticking and deleting), and `useInboxActions("admin")` (`editUpdate` → `PATCH`, `withdrawUpdate` → `DELETE /api/admin/notifications/:id`)

- **Heading:** "Messages", with a light gray line under it, then Select all and **Delete** under the line while the mailbox has items (Ticking and deleting).
- **The list:** the updates the admin sent and every site owner's threads in **one list**, newest first (an update by when it was sent, a thread by its latest message), merged as in the site owner's mailbox, with Load more. Each item is one row that never wraps, at any width: when the row runs out of space, only its title is cut with "…" (the full title shows on hover), and its time is the short local date and time with no seconds ("11/9/26, 9:14 AM", `formatMailTime` in `_lib/mailTime.js`):
  - **A sent update:** the plain "update" pill, its title (taking the spare width), "Read by {readCount} of {recipientCount}" and its sent local time, then a ⋮ (`ActionsMenu`, "Actions for {title}") beside the row. It shows counts only: the admin never sees which site owner read it. The row opens in place (a `<details>`, with the account list's triangle after the pill, pointing right when closed and down when open) to show the body, formatted, 1rem under the row, and "Edited {local time}" once edited.
  - **A thread:** the purple "message" pill, its subject (a link to the thread, taking the spare width), the site owner's name, the latest message's local time and, while unread, a green "unread" pill (the mail badge's green) at the right, with the subject semibold. It has no ⋮.
- **Edit** (the ⋮): a dialog "Edit update", "Site owners who already read it will see the new text.", the Title and Body, and **Save**, disabled until the title or body changes. Read state is kept. On save the mailbox is fetched again.
- **Withdraw** (the ⋮): gated by `ConfirmDialog`, "Withdraw "{title}"? It will be removed from every mailbox.", with "Withdraw" and "Cancel". On confirm the mailbox is fetched again. A failure shows the API's `error.message` in a dialog. Withdrawing is for everyone and for good (`docs/api.md` → Notes, The administrator can edit an update).
- **Delete** (a ticked row, Ticking and deleting): a sent update leaves the admin's mailbox only, with its read tally; site owners keep it. That is not Withdraw.
- **States:** "Loading…", the API's `error.message` in place of the list, and "No messages yet."

### Messages, site owner (`/dashboard/messages`)

Hooks used: `useMailbox("site_owner")` → `GET /api/siteOwner/notifications?cursor=` and `GET /api/siteOwner/threads?cursor=`, `useSelection`, `useDeletedActions("site_owner")` (Ticking and deleting), and `useInboxActions("site_owner")`

- **Heading:** "Messages", with a **Message Admin** button (Start a thread) at its right and a light gray line under both, then Select all and **Delete** under the line while the mailbox has items (Ticking and deleting).
- **The list:** updates and threads in **one list**, newest first: an update by when it was sent, a thread by its latest message. Each row has:
  - a pill saying what it is, "update" (plain) or "message" (purple);
  - its title or subject, semibold while unread;
  - its short local date and time ("11/9/26, 9:14 AM"), on one row that never wraps, as in the admin's mailbox: when it runs out of space only the title is cut with "…" (the full title shows on hover);
  - while unread, a green "unread" pill (the mail badge's green) at the right. A read item has no pill. When a thread is unread is the contract's (`docs/api.md` → Notes, a thread's `unread`).
- **An update** opens in place (a `<details>`, with the account list's triangle after its pill, pointing right when closed and down when open) to show its body, formatted, 1rem under the row, with no reply. Opening an unread one marks it read (`POST /api/siteOwner/notifications/:id/read`), then the badge counts again.
- **A thread** links to `/dashboard/messages/{id}`.
- **Delete:** a ticked row (Ticking and deleting); the admin keeps their copy. No row has a ⋮.
- **Merging two paged lists:** an item is shown only once it can't be outranked. While either list has more pages, items older than that list's oldest loaded item wait, since its next page may hold a newer one. Load more fetches the next page of the list holding them back.
- **States:** "Loading…", the API's `error.message` in place of the list, and "No messages yet."

### A thread (`/admin/messages/[id]`, `/dashboard/messages/[id]`)

Hooks used: `useThread(role, id)` → `GET /api/{admin|siteOwner}/threads/:id`, and `useInboxActions(role)`

`ThreadView`, the same for both roles:

- **Heading:** the subject; for the admin, "With {site owner name}" under it.
- **The messages:** oldest first. Each has a top line with an arrow and its author's name at the left and its local date and time at the right, then its body formatted with line breaks kept. The arrow says which side wrote it, from the viewer's side: ↗ for one they sent, ↙ for one they received (thin-lined, from the same icon set as the mail icon, and named "Sent" or "Received" for screen readers). The arrow and name sit in a pill: light gray on every message the viewer sent, light blue on every one they received, so the two sides read apart down the thread. Every message lines up on the left, with no indent.
- **Read state:** opening the thread marks it read (`POST .../threads/:id/read`, safe to repeat), then the badge counts again.
- **Reply:** a **Reply** button under the messages, at the right. The page shows no reply form until it is pressed.
- **The Reply dialog (`ReplyDialog`):**
  - Titled "Reply to {subject}", with the X.
  - A **Message** field: the paragraph editor, with the contract's limit (`docs/api.md` → Validation rules).
  - **Send reply**: "Sending…" while in flight.
  - On success the dialog closes and the user goes straight back to the dashboard (`/admin` for the admin, `/dashboard` for the site owner), with no success dialog.
  - On failure, what was typed stays, and the API's `error.message` shows under the button, such as "Too many requests. Please try again later." (a site owner over the thread messages rate limit, backend `docs/endpoints.md` → Middleware Stack).
- **A full thread:** a `409` "This thread is full. Start a new thread." shows in the Reply dialog with a **Start a new thread** button. It replaces the Reply dialog with Start a thread, for the same site owner (the admin) or for the admin (the site owner).
- **Not found:** "Thread not found." shows in place of the thread.

### Start a thread (`StartThreadDialog`)

From the site owner's "Message Admin", the admin's ⋮ → Message in the Accounts aside, and a full thread's "Start a new thread".

- **The dialog:** titled "Message Admin" or "Message {Account Name}". It has:
  - **Subject**: required;
  - **Message**: the paragraph editor;
  - **Send**, disabled until both are valid (the limits: `docs/api.md` → Validation rules).
- **The request:** `POST /api/siteOwner/threads` with `{ subject, message }`, or `POST /api/admin/threads` with `{ accountId, subject, message }`.
- **On success:** the dialog closes and the new thread's page opens. There is no success dialog.
- **On failure:** what was typed stays. `error.fields` messages show under their fields, and `error.message` under Send ("Account not found.", the 429).

---

## Site Owner Dashboard (`/dashboard`)

### Get All Websites (site owner)

Hook used: `useWebsites()` → `GET /api/siteOwner/websites`

Fetches the site owner's active websites, each with its abilities (see Abilities) and summaries of its posts, its galleries and its staff profiles (in the site owner's order). Rendered with no page heading (`WebsiteList`), one section per website: its heading reads "Website: {websiteName}", then a "Posts" heading, then, once the posts' request form was sent (their `placement` isn't null), a **Placement:** row with the posts' placement pill ("requested" purple, "live" green), shown whether or not the website has posts, so a live placement with no posts yet reads as intended, then the website's post table (`PostTable`), then, only once the website has the Photo Galleries ability (see Abilities), a "Galleries" heading over its gallery table (`GalleryTable`, see Gallery table), then, only once it has Staff Profiles, its staff (Staff Profiles → The staff on /dashboard). The post table is like the Audit Events table: one row per post and the columns **Created**, **Post Name**, **Status**, **Live on** and a last column holding the row's ⋮ menu (see Post actions menu; its heading "Actions" is for screen readers only). Created is the post's `createdAt` as a local date: every post has one, while Post Date is optional and is only what the site owner shows on their website. Post Name links to `/dashboard/post/{id}`; Status is the indicator pill reading "published" or "draft". Live on is a local date ("Nov 20, 2026", `liveOnDate`), read straight from the fields: `publishedAt` (when a published post went live) or else `publishAt` (a scheduled draft's publish date, see Publish date), and "No publish date selected" when both are `null`. Only a published post has the first and only a draft the second. The tables take the section's width, so they line up, and their columns grow with their contents; only the post name wraps, once the section is at its widest. At phone width the table turns on its side: each post is a block of its own, the column names down the left and the post's values on the right (Created, Post Name, Status, Live on, then the Actions button, see Post actions menu), so it fits the screen; it has no sideways-scrolling box, which would clip the ⋮ menus. Posts are ordered by `createdAt`, newest first (as returned). A website with no posts shows "No posts yet." A site owner with no websites sees "You have no websites yet." On desktop the section is as wide as its widest table, from 30rem (so a website with no posts or galleries doesn't squeeze it) to 40rem, and the screen's width at phone width.

The Navbar's **Create a Post** and **Create a Gallery** links (App Shell) open their forms here: `/dashboard?create=post` or `?create=gallery`, followed from any page or with the dashboard already open. The form opens once the websites have loaded, since they fill its Website dropdown, and `?create=` is dropped from the address once read, so a refresh or Back doesn't reopen it. Create a Gallery's Website dropdown lists only the websites with Photo Galleries; with none, `?create=gallery` opens nothing. Create Staff Profiles offers only the websites with Staff Profiles and no staff yet; with none, `?create=staffProfiles` opens nothing. The dashboard layout fetches the websites once (`SiteOwnerDataContext`), and the page reads them from there.

The same data also fills the website dropdown in Create a Post and Create a Gallery, and gives the gallery forms the names already taken.

### Gallery table

Under each website's "Galleries" heading, a table with one row per gallery (published and draft, newest first as returned) and the columns **Gallery Name** (linked to `/dashboard/gallery/{id}`), **Gallery Code**, **Status** (the "published" / "draft" pill), **Live on** (as in the post table), **Placement** (once the gallery's request form was sent, its placement pill: "requested" until the administrator sets it live, then "live"; empty before then) and the row's ⋮ menu. It has no Created column. At phone width it turns on its side like the post table, one block per gallery with the column names down the left; the name and the code wrap. A website with no galleries shows "No galleries yet." The Gallery Code is the gallery's `slug`, shown so the site owner can tell Rich which gallery goes where on their website. It never follows the name, so renaming can't break the website (`docs/api.md` → Notes, a gallery's `slug`). "Slug" is our technical word and the site owner never sees it.

Each row's ⋮ (`RowActionsMenu`, named "Actions for {galleryName}") works like the post table's: **View** (`/dashboard/gallery/{id}`), **Edit** (`/dashboard/gallery/{id}?edit=1`), **"Status to draft"** / **"Status to publish"** (`PATCH /api/siteOwner/galleries/:id/status`, straight away, then the list refetches; a failure shows in a dialog) and **Delete** (the confirmation in Delete a Gallery, then the list refetches and the gallery leaves its table; a failure shows in a dialog).

### Post actions menu

Each row of the post table ends in a ⋮ button (`RowActionsMenu`, shared with the gallery table), named "Actions for {postName}" for screen readers, with `aria-expanded`: shortcuts to what the post page offers, which keeps its own Edit Post, Delete Post and Published switch.

- Closed by default. Clicking ⋮ opens a short list over the rows below, its top on the row's bottom line and its right edge flush with the table's: **View**, **Edit**, the status item, **Delete**, in that order.
- **At phone width,** where the table turns on its side, the ⋮ gives way to a full-width **Actions** button at the foot of the row's block, with the asides' triangle (pointing right while closed, down while open); tapping it opens the same list. Its name for screen readers stays "Actions for {postName}". The gallery table's menu does the same.
- It is a disclosure, not an ARIA menu: plain links and a button, each reached with Tab. The item under the pointer, or reached with Tab, is highlighted light gray. It closes on Esc (focus goes back to ⋮), on a click outside it (so opening another row's menu closes this one), and once an item is picked.
- **View:** goes to `/dashboard/post/{id}`.
- **Edit:** goes to `/dashboard/post/{id}?edit=1`, where the post page opens Edit Post's review view as soon as the post has loaded, then drops `?edit=1` from the address so a refresh or Back doesn't reopen it. Closing it or submitting leaves the site owner on the post page, as with Edit Post (see Edit a Post).
- **Status:** reads **"Status to draft"** on a published post and **"Status to publish"** on a draft (worded so it reads as the row's Status column), and saves the other status straight away (`PATCH /api/siteOwner/posts/:id/status` with `{ status }`, see Draft / Publish), with no confirmation, since the same item undoes it. Once it succeeds the list refetches (keeping its rows meanwhile) and the row's pill shows the new status; the site owner stays on `/dashboard`, with no success dialog. A failure shows the backend's `error.message` in a dialog and the row stays as it was.
- **Delete:** opens the same confirmation as the post page's Delete Post (see Delete a Post), on `/dashboard`. On the `204` the list refetches (keeping its rows meanwhile) and the post leaves its table; the site owner stays on `/dashboard`, with no success dialog. A failure shows the backend's `error.message` in a dialog and the post stays listed.

### Create a Post

Hook used: `usePosts()` (`create`), plus `useWebsites()` for the Website dropdown

Creating a post is a short run of dialogs, each with one job, leading into a review view where the whole post is previewed and every part of it can be changed. Each dialog is a `PostStepDialog`: its title stays put while its content scrolls, and it ends in **Cancel** and its own button. The steps and the Add / Edit dialogs have no X: Cancel is the way out, and an X beside it would look like a second, different one. The review view, the large dialog with the preview, has no Cancel button and keeps its X in the top right instead, which asks first. Esc works as Cancel everywhere. Only the review view's **Submit** saves anything; until then everything is held in the browser.

1. **"Name your post":** **Post Name** (required, with a character count) and its help text "Only you see this, it's how you find the post on your dashboard." When the site owner has more than one website, a **Website** dropdown sits above it ("Choose a website" to start, required); with one website it is chosen without asking. **Next** stays disabled until both are valid. **Cancel** closes the dialog at once, since only a name is lost.
2. **"Post details":** the note "These fields are optional.", then **Post Date** (help text "Shown on your website so visitors know how recent the post is."), **Header**, **Web address** and **Sub Header**, each limited field with its character count. Cancel / Next. The Web address is the post's `slug` (see Web address below).
3. **"Write your first paragraph":** the note "One paragraph is required for a post.", then the paragraph's fields (see Post body dialogs). Cancel / **Insert**, disabled until the paragraph passes its check.
4. **The review view,** titled "Create a Post" (see below).

From step 2 on, **Cancel**, Esc and the review view's X ask first, with `ConfirmDialog`: "Are you sure you want to cancel this post?", with **"Yes, cancel post"** (everything entered is dropped and the dialogs close) and **"Keep editing"** (back where the site owner was, with nothing lost).

**Web address** (the post's `slug`, its readable address on the client website; the rule and its messages are in `docs/api.md` → Notes, a post's `slug`, and Validation rules): help text "Your post's web address is made from your header, or you can enter your own. With neither, it gets a short code, such as k3x9p2qa. Once saved, it can't be edited." The field holds only the address the site owner types. While it is blank, even once cleared, the address the backend will make from the header shows as its placeholder, in slug form (`_lib/postSlug.js`, the backend's rule), following the header as it is typed in the step or saved from its toolbar dialog. A blank field is sent as `null`, so the backend makes the address from the header. What the site owner types is put in slug form as they type, so the field always shows what will be saved: "My First Post" shows as `my-first-post`, and characters an address can't hold never appear (`!!!` leaves it empty). One hyphen stays at the end while typing, so the next word joins on, and is trimmed once the field is left. Changing the text in the middle can move the cursor to the end, since the field's text changes under it. The form can't know whether the backend will change an address made from the header; the saved post shows the real one.

A field's character count ("42 / 100") always sits right above the field, at its right edge: on a line of its own under its help note when it has one (so the note keeps its full width), otherwise at the end of its label's line (`FieldLabel`). A note never comes between the count and the field.

All fields go through the same frontend validation used everywhere else, UX only, never the actual gate. A post's limits and messages are the contract's (`docs/api.md` → Validation rules). A field's message shows under it once it has been left.

**The review view** sits in one wide dialog with three parts side by side. At phone width they stack: the Add buttons, the toolbar with Submit, then the preview.

- **The Add buttons** on the left, with no heading since they explain themselves: **Add Paragraph** and **Add Image**. The review view has no Cancel button: its X in the top right is its one way out, and asks first, as above. Each Add opens its dialog on top of the review view (see Post body dialogs). At the paragraph limit Add Paragraph is disabled with "Maximum of 5 paragraphs" under it; at the image limit, Add Image with "Maximum of 5 images".
- **The preview** in the middle (see Post preview).
- **The toolbar** on the right (`PostToolbar`): one row for every part of the post, top to bottom, each with a ⋮ menu (the shared `ActionsMenu`, the same disclosure as the post table's, named "Actions for post name", "Actions for date", "Actions for paragraph 2"…). Each of the post's own fields reads its label in bold, then its value ("Post Name: Walk day", "Header: A walk"); every row stays on one line, cut off with an ellipsis, so the toolbar keeps its width:
  - **Post name** (it never shows on the website, so it is here rather than in the preview): Edit.
  - **Date, header, web address and sub header:** Edit and Delete. While empty, the row reads "No date", "No header", "No web address" or "No sub header" and its menu offers only **Add**. Delete empties the field, with no confirmation, since Add brings it back. The web address row shows the address as it will be saved: the site owner's own, or else the one made from the header, with Edit (to enter their own) and Delete only on their own; "No web address" only when there is neither.
  - **"Body":** a heading on a light grey line separates the post's own fields above from its body below, so the two read apart. A list-level backend message for the body (`body`) shows under it.
  - **Each body element,** in order: a paragraph icon and the paragraph's first words (without their markup), or the image itself, as a small square thumbnail (cropped to fill it, with a light gray border), and its alt text, cut off with an ellipsis. Its menu offers Edit, a **Move up** arrow when there is an element above it and a **Move down** arrow when there is one below (icon buttons named "Move paragraph 2 up" for screen readers, showing "Move up" / "Move down" on hover), and Delete, except on the only paragraph, since every post needs one. A move reorders the toolbar and the preview together and leaves the menu open, so an element can be moved several places; Edit and Delete close it. Deleting an element needs no confirmation: nothing is saved until Submit.
  - Under the list: **Status**, the Published switch (the shared `Toggle`, named "Published" for screen readers) reading "draft" / "published" either side, on by default, so a new post is published. Off saves the post as a draft so it can be published later. Help text: "Set a post to published for it to be live on your website, or draft to save it and publish it at a later date."
  - While the switch is on draft, the **publish date** under it (see Publish date).
  - Then **Submit** (Submit rather than Publish, since what the Status switch says is what's submitted), disabled until the post is valid.

Every Edit or Add from the toolbar opens its own dialog on top of the review view, working on a copy: the post only changes on its **Save** (a field) or **Insert** (a paragraph or image). Its **Cancel** (or Esc) closes only that dialog, without asking, and leaves the post as it was. A field's dialog is titled "Edit header", "Add a date"… ("Add" while the field is empty) and holds that one field.

**The progress dialog.** While Submit runs, the Submit button is disabled and a small dialog (`SubmitProgressDialog`) sits on top of the review view, naming the step under way, with three animated dots after it (held still when the device asks for less motion): "Preparing photos…" while the new photos are shrunk, "Uploading photos (1 of 3)…" counted as each upload finishes ("(0 of 3)" until the first does), then "Saving your post…" ("Saving your gallery…" in the gallery form). A post with no new photos goes straight to the saving step. It has no X and ignores Esc, since a step can't be stopped part way. On success it closes with the form; on an error it closes and the error shows under Submit as below, with nothing the site owner typed lost. Screen readers hear each step through its `role="status"` line.

On Submit → `POST /api/siteOwner/posts` with `{ websiteId, postName, header, slug, subHeader, postDate, status, publishAt, body }` (`slug` is the address the site owner typed, `null` when blank) (`status` is `published` or `draft`; `publishAt` only on a draft, see Publish date) (empty optional fields sent as `null`; `body` is the elements in order, `{ type: 'paragraph', text }` or `{ type: 'image', image: { src, width, height, altText } }`). The backend validates it again and checks the website is the session account's, whatever the form already checked.

**Images upload on Submit,** by the steps, size, quality and file checks in `docs/api.md` → Notes, Images are uploaded. When the body has new images, Submit first shrinks each one in the browser (`_lib/shrinkImage.js`), keeping its orientation (so a photo the phone saved rotated stays upright) and a PNG's transparency. Every photo is re-encoded, however small, so its metadata, including a phone photo's GPS location, never leaves the browser. The file checks apply to the file as picked. If the browser can't shrink a file, the picked file goes up as it is. Then Submit requests the `UploadSignature` for the post's website and what the images are for (`POST /api/siteOwner/uploads/sign` with `{ websiteId, kind }`, through `apiFetch`; `kind` is `post` here, `gallery` with the form's `galleryName` for a gallery, `staffProfile` for both staff forms, so each lands in its own subfolder of the website's folder: `docs/api.md` → Sign an Upload), uploads each new image to its `uploadUrl` (every entry of `fields` unchanged, plus the image as `file`; this request goes to Cloudinary, not our API, so it carries no cookie and no CSRF header), no more than 3 at a time, then saves the post with each new image's `src`, `width` and `height` from Cloudinary's response. An upload that fails on the network or with a 5xx is tried twice more, after 1 second and then 3 seconds, with the same signature; a 4xx is never retried. If any upload still fails, every other image is still uploaded, the post isn't saved, and the error shows under Submit (Cloudinary's own message is never shown) with everything entered kept: "Your images couldn't be uploaded, please try again." when none uploaded, or "2 of your 10 images couldn't be uploaded. Press Submit to try them again." (with the counts, and "try it again" when one failed) when some did. A failed sign shows the backend's message the same way ("Website not found.", or "Too many requests. Please try again later." over the upload-signing limit) and uploads nothing. Images that did upload keep their Cloudinary `src`, whether some uploads or the save failed, so submitting again uploads only the rest and never one twice. The backend's check on each image `src`, and its message, are in `docs/api.md` → Validation rules.

**Known limitation, saved for later:** if a site owner with more than one website submits, the images upload but the save fails, and they then switch the Website dropdown, the images are still in the first website's folder and the backend answers "Invalid image." The fix, once an account has two websites: when the website changes, put the picked file back on every image uploaded for another website, so Submit uploads it again.

**Form timeout:** an open Create / Edit Post times out 20 hours after it opened: its dialogs close and a message dialog reads "This form was open for 20 hours, so it timed out. Nothing was saved. Please open it again." The images it held were only in the browser, so nothing is left behind. The time is checked every minute and whenever the site owner returns to the tab, so a computer waking from sleep times out on time. The session can expire first, and the browser can't read when (the cookie is httpOnly), so each return to the tab also calls `GET /api/auth/me`: an expired session's 401 goes to `/sign-in?expired=1` like any other (Session expiry), which clears the form. Submit signs before it uploads, so an expired session never uploads anything.

- **Success:** close the dialogs and refetch `useWebsites()`, so the new post appears in its website's table on `/dashboard`. There is no success dialog: the new row shows the post was created.
- **Failure:** the backend's `error.message` renders under Submit (a taken web address's "A post with this web address already exists." among them, since it has no `fields`), and each `error.fields` message under the toolbar row it belongs to (`postName` under the post name, `body.2.text` under the third element…) and in that row's Edit dialog. Everything entered stays, so nothing needs to be retyped.

### Post body dialogs (shared by Create a Post and Edit a Post)

The post body is an ordered array of elements, each a paragraph or an image, so the client website can interleave text and photos. An element joins the body only through its dialog's **Insert**, and Insert is disabled until the element passes its check, so the body never holds a blank paragraph or an unfinished image.

- **Paragraph dialog** ("Write your first paragraph" in step 3, "Add a paragraph" or "Edit paragraph" from the review view): the paragraph's Bold / Italic / Link buttons, a textarea (required) with its character count at the far end of the format buttons' row, just above it, the help text "Line breaks you add will show on your website.", and the links list (see Paragraph formatting). Only the ends are trimmed when sent, so the line breaks inside are kept. Its formatting markup is sent exactly as typed. "Paragraph is required." shows once a blank textarea has been left; a bad link or too long text shows its message straight away.
- **Image dialog** ("Add an image" or "Edit image"): an **Image** file picker and **Alt Text** (required, with its character count). Images live in 3DWD's Cloudinary account; nobody types or pastes an image URL. A picked file is checked before it is kept (the formats and size limit: `docs/api.md` → Notes, Images are uploaded): another format shows "Choose a jpg, png or webp image.", a file over the size limit "Images must be 10 MB or smaller.", and a file the browser can't read as an image "This file can't be read as an image." The picked image is held in the browser until Submit, shown from memory (an object URL) as a small thumbnail above the picker, and, once inserted, in the preview. Once an image is shown, the note "*Choose another file to replace this image." sits under it. While an image is picked and its alt text is blank, the note "Alt text is required to insert the image." shows above the Alt Text field, since the alt text is easy to forget once the image is there. Picking a new file for an existing image, then cancelling, keeps the post's image.
- **Width and height** are never entered: a picked image's are read from the file to show it, and on Submit they come from Cloudinary's response (a large photo is shrunk to the contract's size before it is uploaded, `docs/api.md` → Notes, Images are uploaded). An existing image keeps its stored size.
- **One paragraph is required:** Create's step 3 is the first paragraph, and the toolbar never offers Delete on the only paragraph. If the backend still rejects the body, its "Add at least one paragraph." shows under the toolbar's "Body" heading.
- **Limits:** the paragraph and image limits per post are the contract's (`docs/api.md` → Validation rules); the Add buttons enforce them (above).
- **Backend field messages** show under their toolbar row: `body.N.text` and `body.N.type` under that element, `body.N.image.<field>` under that image, and `body` (list-level) under the toolbar's "Body" heading. They also show in that element's Edit dialog. Adding, moving or deleting an element shifts the indexes, so the backend's `body.N.…` messages are dropped then rather than shown on the wrong element; the list-level `body` message is dropped too, since the list it described has changed. Inserting an edited element, or saving a field, drops its own messages.
- In Edit, existing images keep their `image.id`; new images and every paragraph have no id.

### Paragraph formatting (in the paragraph dialogs)

A paragraph's text can hold bold, italic, bold and italic together, and links, written as `**bold**`, `*italic*`, `***both***` and `[link text](https://…)`. Bold, italic and bold-italic text may contain links (`**[our menu](https://…)**`); link text is plain. The rules and the exact rendering are in `docs/api.md` → Paragraph formatting; the text is stored exactly as typed.

- Above each paragraph's textarea sit three icon buttons: a bold B, an italic I and a chain link. They work like a text editor's. For screen readers they are named by the paragraph's position, "Bold text in paragraph 2", "Italic text in paragraph 2", "Link text in paragraph 2"; on hover each shows its name and shortcut, for example "Bold (Ctrl+B or ⌘B)".
- **Shortcuts:** Ctrl or Cmd + B, I and K press Bold, Italic and Link while the cursor is in the paragraph.
- **Pressed:** Bold shows as pressed (`aria-pressed`, filled purple) while the cursor or highlighted words are in bold or bold-italic text, Italic while they are in italic or bold-italic text, and Link while its Add panel is open. Bold and Italic can both be pressed.
- **Highlighted words:** Bold / Italic switch their part of the format around the words and keep them highlighted: plain words become `**…**` / `*…*`; Italic on bold words gives `***…***`; Bold off on those leaves `*…*`; switching off the last one removes the markers. Spaces at either end of the highlight stay outside the markers, so the formatting applies.
- **Just the cursor:**
  - Away from any formatted words, Bold / Italic put an empty pair (`****` / `**`) at the cursor with the cursor between the markers, so what is typed next is formatted. This is the only time a click adds new markers: once a space is typed after a run's last `*`, the cursor is away from it again.
  - With the cursor in formatted words (anywhere from just after the opening markers to just before the closing ones), or in an empty pair, Bold / Italic switch their part of the format for the whole run, and the cursor keeps its place in the words. Bold then Italic in an empty pair gives `******`, so what is typed is bold and italic. In `***Hello World***` with the cursor after the `d`, Bold leaves `*Hello World*` and Italic leaves `**Hello World**`. Switching off the last part removes the markers.
  - With the cursor in a run's markers (for example between the two closing `*` of `**bold**`), or just outside them, a click moves the cursor back into the words and changes nothing. Between the markers the buttons show the run's format; just outside them typing is plain, so they don't.
  - Clicks never pile up stars. Just outside an empty `****` or `******`, a click moves the cursor into its middle. Right against stars that aren't a format the editor can read (for example `** word**`, where a space follows the opening marker), a click does nothing.
  - Before the site owner has clicked into the paragraph, the cursor counts as being at the end of its text.
- Markers with only a space after the opening one (`** **`, `* *`, `5 * 3 * 2`) are never treated as a format, so no button shows as pressed there.
- Bold and Italic are never disabled for one another. All three buttons are disabled for a highlight that runs over a line break, since formatting never crosses one, and while the cursor is inside a link's markup (its brackets, text, URL, or its own bold markers) or a highlight covers any part of a link, a whole link included. Bold and Italic format words and characters, never a link: a link's look is set only in its Link panel, and links are managed from the paragraph's links list.
- **Link** opens the Link panel above the textarea to add a link at the highlighted words or the cursor, and shows as pressed while it is open; clicking it again closes the panel, as "Cancel" does. A link can be added inside bold or italic text. On the website and in the preview, a link is underlined (the browser's default for a link) and, by default, bold.
- **The Link panel** (adding, and editing from the links list):
  - **Link text:** when adding from highlighted words, it shows them locked (read-only), so the site owner sees exactly which words become the link; otherwise (nothing highlighted, or editing) it is a field to type into.
  - **Link URL.**
  - **Bold toggle** ("Bold link", the same icon button as the toolbar's, pressed when on): the only look a link can be given. It is **on by default** for a new link, so a link is written `**[menu](https://…)**`; switching it off writes `[menu](https://…)`. Editing a link shows its bold and switches it on or off. There is no Italic for links. When the link sits inside larger bold or italic words (typed by hand, or a link added inside bold text: `**see [map](https://…) now**`), it takes that look on and can't have its own: the toggle shows it and is disabled, with the note "Bold from the words around it." / "Italic from the words around it." / "Bold and italic from the words around it." A hand-typed italic link keeps its italic when its Bold is switched.
  - **"Add link" / "Update link"** and **"Cancel".** As in the other forms, each field is checked with the contract messages, shown under the field once it has been left ("Each link needs link text." / "Link text must be 100 characters or fewer." under Link text; "Each link must be a valid URL starting with https://" under Link URL, the same `https://` check as the image and website URLs), and the button stays disabled until both fields are valid. "Update link" also stays disabled until something has changed: the text, the URL or its Bold. Saving writes the link into the text and closes the panel. "Cancel" closes it with the text unchanged. Editing the paragraph's text while it is open also closes it, so the place it would write to is never stale.
- **Links list:** under the textarea, each paragraph that has links lists them in a "Links in this paragraph" disclosure (native `<details>`, closed by default, so it stays out of the way until wanted), read from the text every time, so links typed by hand appear too. Each row shows the link text and its URL, with an edit (pencil) and a delete (trash can) icon button on the same line, and the link's own message under them if it fails its check. The icons show "Edit link" / "Delete link" on hover and are named for screen readers by the link's position: "Edit link 1 in paragraph 2", "Delete link 1 in paragraph 2".
  - **Edit** opens the Link panel under that row, filled in with the link's text, URL and bold, and shows as pressed (filled purple, `aria-pressed`) while it is open; clicking it again closes the panel. "Update link" rewrites just that link (with its own bold / italic markers) and leaves the rest of the text alone.
  - **Delete** removes the link and keeps its words, and any bold of its own around them, then closes the list: "See [our menu](https://…) today" becomes "See our menu today", and `**[menu](https://…)**` becomes `**menu**`.
- Typing the markup by hand works the same way.
- Every link in the text is checked, the link text before its URL, and the first failing link's message shows under the paragraph: "Each link needs link text." / "Link text must be 100 characters or fewer." / "Each link must be a valid URL starting with https://". The backend's `body.N.text` message shows there too.

### Post preview (in the review view)

The review view shows the post as it will read on the website, so the site owner sees their bold, italic and links in action before saving. It shows the current, unsaved values; nothing is saved until Submit. The client website's own styling isn't applied (Post preview v1).

- **Content**, in order: the post date first, so a reader sees how recent the post is before anything else; then the header (as a heading) and the sub header, each only when filled in; then the body in order. Each paragraph shows with its line breaks and its formatting, through the same `FormattedText` as the post page. Each image shows at its width and height (Next.js `<Image>`, unoptimized, so neither the picked file's object URL nor a Cloudinary URL needs a host list); a picked image shows from memory, before it is uploaded. The post name isn't shown: it never appears on the website, and it heads the toolbar instead.
- It is always shown beside the toolbar (below it at phone width); it has no hide toggle.

### Get a Post by ID

Hook used: `usePost(id)` → `GET /api/siteOwner/posts/:id`

Each post on `/dashboard` links to `/dashboard/post/{id}`. This page shows everything about the post: website name, post name, published/draft pill, post date, header, **Web address** (the `slug`, read only, with "*This can't be edited." on the "Web address:" line and the slug under it), sub header, the body in order (each paragraph with its line breaks kept via `white-space: pre-line` and its formatting rendered by `FormattedText`, with links opening in a new tab; each image shown at its stored size, unoptimized and scaled to fit the page, with "Alt Text: {altText}" beneath it), plus created and last-updated dates. An empty post date, header or sub header shows "None". A draft also shows its publish date under the switch, to set, change or clear right there (see Publish date). It is where the site owner reaches the post's operations: "Edit Post" and "Delete Post" side by side at the end of the page (see Delete a Post), and the Published switch to the right of the pill (see Draft / Publish). A 404 shows "Post not found." with a link back to `/dashboard`.

### Edit a Post

Hook used: `usePost(id)` (`update`)

On `/dashboard/post/{id}` an "Edit Post" button (or, from `/dashboard`, a post's ⋮ menu → Edit, see Post actions menu) opens the review view of Create a Post straight away, titled "Edit Post", filled in from the post already loaded by `usePost(id)` (including its body). There are no steps to walk again: every part is changed from the toolbar, and the Add buttons add paragraphs and images, with the same dialogs, checks and limits. Three differences from Create:

- **No Website field:** a post never moves to another website.
- **No Status switch:** status changes only through the Published switch on the post page, or the ⋮ menu's status item. A draft shows its publish date instead, under a "Publish date" heading (see Publish date).
- **Web address read only:** its toolbar row shows the slug with no ⋮ menu and "*This can't be edited." after it, on the same line, and editing the header leaves it as it is.

The X and Esc close it at once while nothing has changed. Once something has, they ask first: "Are you sure you want to cancel your changes?", with **"Discard changes"** and **"Keep editing"**.

On Submit → `PATCH /api/siteOwner/posts/:id` with the full form `{ postName, header, subHeader, postDate, body }` (never `slug`), plus `publishAt` on a draft: `body` in its new order, existing images carry their `image.id`, new ones don't, removed ones are simply absent. How the backend applies it is in `docs/api.md` → Notes, `PATCH /api/siteOwner/posts/:id`.

New images upload on Submit exactly as in Create a Post; existing images keep their `image.id`, `src`, `width` and `height` and are not uploaded again. The form timeout applies here too.

- **Success:** close the dialog and stay on `/dashboard/post/{id}`, which already shows the updated post so the site owner can check the edit landed. There is no success dialog.
- **Failure:** as in Create a Post: the backend's `error.message` under Submit, field messages under their toolbar rows; everything entered stays.

### Draft / Publish

Hook used: `usePost(id)` (`setStatus`); the ⋮ menu's status item uses `usePosts()` (`setStatus`)

A post's `status` is `published` or `draft` (what each means: `docs/api.md` → Notes, a post's `status`). A draft is not a delete: Delete a Post is its own action.

On `/dashboard` and `/dashboard/post/{id}` every post shows a "published" or "draft" pill. On `/dashboard/post/{id}`, to the right of the pill, a **Published switch** (the shared `Toggle`, named "Published" for screen readers) reads "draft" on its left and "published" on its right, and is on when the post is published. Its track is the pill's green when published and red when a draft; the Status switch in Create a Post is coloured the same. The switch follows the post's saved status: it only moves once the request succeeds, and it is disabled while the request is in flight.

- **Switching it off (draft)** sends `{ status: "draft" }` immediately.
- **Switching it on (publish)** sends `{ status: "published" }` immediately.

There is no confirmation and no success dialog: a status change is undone with the same switch, so the change is one motion. `ConfirmDialog` is for actions that can't be undone in one step, such as Delete a Post.

Request: `PATCH /api/siteOwner/posts/:id/status` with `{ status: "draft" }` or `{ status: "published" }`.

- **Failure:** render the backend's `error.message` in a dialog; the switch and the pill stay as they were.
- **Success:** the pill and the switch change to the new status; the site owner stays on `/dashboard/post/{id}`. The response's `publishAt` is shown as it is (publishing clears it: `docs/api.md` → Notes, `publishAt`), and the publish date field goes with the draft.

### Publish date

A draft post or gallery may be given a publish date: a day, never a time, on which it publishes by itself (when and how: `docs/api.md` → Notes, `publishAt`). It is edited in place in the review view's toolbar, with no dialog (`PublishDateField`, shared by the post and gallery forms):

- **Where:** in Create, under the Status switch while it is on draft; in Edit of a draft, under a "Publish date" heading in its place; and on the post and gallery pages of a draft, under the Published switch (`PublishDateEditor`), so turning the switch off shows it at once and the date is never only reachable through Edit. A published item never shows it, and its request leaves `publishAt` out.
- **On the pages:** the field starts on the saved date (empty when none), with **Clear** on the left and **Set publish date** on the right, sharing the field's width. Set publish date saves the picked date on its own (`PATCH /api/siteOwner/posts/:id/publishAt` or `/galleries/:id/publishAt` with `{ publishAt }`, `usePost(id)` / `useGallery(id)` `setPublishAt`) and is disabled until a valid date other than the saved one is picked. Once saved, the site owner goes back to `/dashboard`, whose list refetches on arrival, so the row's Live on shows the new date. Clear clears the saved date the same way (`{ publishAt: null }`) and stays on the page, the emptied field showing it, or only empties the field when nothing is saved; both buttons always show, and Clear is disabled while the field is empty and nothing is saved. (In the forms, Clear alone shows only once a date is picked.) Both are disabled while a save is in flight. A refusal shows the backend's `fields.publishAt` (or its `error.message`) under the field, with the picked date kept.
- **The field:** the note "*Keep it as a draft, or pick a date for it to publish by itself.", then **Date** (a native date field, empty to start, whose picker starts at tomorrow, since today's midnight has passed). The date shows only in the field itself, with no line repeating it. Once a date is picked, a **Clear** button under it, as wide as Submit and white like the Audit Events date field's Clear, fading to Submit's purple on hover, empties it, so the draft stays unscheduled. Then the form's note: for a post, "Your post is listed by the day it was created, so you may want to set its Post Date to the publish day."; for a gallery, "Your gallery also needs its placement before it shows on your website."
- **Checks:** the backend's, word for word: "Enter a valid date and time." and "Pick a go-live date after today.", shown once the field is left, with Submit disabled meanwhile. Edit accepts the stored date unchanged even once it has passed (`docs/api.md` → Validation rules, `publishAt`). A backend message on `publishAt` ("Only a draft can have a go-live date.", if the item was published meanwhile) shows under the field.
- **Sent:** midnight at the start of the picked day in the browser's time zone, as an ISO instant (`toPublishAt`, `_lib/publishAt.js`). Create sends it with `status: "draft"` (`null` without a date); Edit of a draft sends it every time, an instant or `null`, so the edit stays a full form.
- **Shown:** the dashboard tables' Live on column (Get All Websites, Gallery table), and the field itself on the post and gallery pages. The backend clears it in the cases `docs/api.md` → Notes, `publishAt` lists; the page shows whatever is returned.
- **Audit Events:** a scheduled publish's actor cell reads "Scheduled" (how its row is marked: `docs/api.md` → Notes, `GET /api/admin/auditEvents`).

### Delete a Post

Hook used: `usePosts()` (`remove`)

A draft stays on the dashboard; deleting removes a post the site owner no longer wants, from the dashboard and the website. It is a soft delete: for a while the post is listed on Recently Deleted and can be restored, then it is gone for good (`docs/api.md` → Notes, `DELETE /api/siteOwner/posts/:id` and Recently Deleted).

On `/dashboard/post/{id}` a **"Delete Post"** button sits beside "Edit Post", apart from the Published switch. A post's ⋮ menu on `/dashboard` offers the same delete (see Post actions menu). Clicking it opens `ConfirmDialog` reading "Delete {postName}? It will be removed from your dashboard and your website. You can restore it from Recently Deleted for 30 days." (`deletePostMessage` in `_lib/postFields.js`, so both places read the same), with a "Delete Post" button and "Cancel". It has no X, so the site owner makes the choice. Cancel or Esc close it and send nothing.

Request, on confirm: `DELETE /api/siteOwner/posts/:id`, no body (it carries `X-CSRF-Protection: 1` like every write). The confirm dialog closes, and the page's "Delete Post" button reads "Deleting…", disabled with "Edit Post", while the request is in flight.

- **Success (`204`, no body):** go to `/dashboard`, where the post is no longer listed. Its old URL now shows "Post not found." with the link back to `/dashboard` (Get a Post by ID).
- **Failure:** render the backend's `error.message` in a dialog (for example "Post not found." if it was already deleted); the site owner stays on the post page and can try again.

### Recently Deleted (`/dashboard/deleted`, `/admin/deleted`)

Hooks used: `useDeleted(role)` → `GET /api/siteOwner/deleted?cursor=` or `GET /api/admin/deleted?cursor=`, `useSelection`, and `useDeletedActions(role)` (`restore`) → `POST /api/siteOwner/deleted/restore` or `POST /api/admin/deleted/restore` with `{ items: [{ type, id }] }`

`RecentlyDeleted`, the same for both roles, reached from the Navbar's trash icon. Each route sits under its role's layout, which role-gates it. The site owner's lists their posts, galleries, staff profiles, updates and threads; the admin's, their updates and threads.

- **Heading:** "Recently Deleted", then "Deleted posts, galleries, staff profiles and messages can be restored for 30 days." (site owner) or "Deleted messages can be restored for 30 days." (admin).
- **The table** (`DeletedItemTable`, styled like the post table): one list, newest deletion first, as returned. **Type** (a pill: "post", "gallery", "staff profile" and "update" plain, "message" purple, as in the mailbox), **Website** (site owner only, for an account with more than one website; empty for mail), **Name** (the post name, gallery name, update title or thread subject, plain text, not a link: a deleted item's page is "not found") and **Days left**, after a first column of checkboxes, each named "Select {name}", with a **Select all** box in its header (it ticks every loaded row, or unticks them all; partly ticked when only some are). No row has its own Restore. Days left is counted from `restorableUntil` only, never from a 30 of the page's own, rounded up: "{n} days", or "1 day" on the last day.
- **Restore:** one button above the table, at its right edge, for the ticked rows, disabled while nothing is ticked, "Restoring…" while in flight. No confirmation (deleting again undoes it). More than 100 ticked go as several requests of 100. Once everything ticked is restored, the user goes back to the dashboard (`/dashboard` or `/admin`), with no success dialog. What a restored item comes back as is in `docs/api.md` → Notes, Recently Deleted. The site owner's websites are fetched again when a post, gallery or staff profile was restored, and the badge counts again when mail was. Restoring is partial: if any item fails (the API's `failed` list), the user stays on the page, the ticks clear and the list is fetched again from the start, so the restored rows leave it and the failed ones stay listed, named in a dialog, "Couldn't restore: {name} ({message}); …", such as a gallery whose name another gallery has taken since ("A gallery with this name already exists.": the site owner renames the other gallery first) or an item whose window has passed (its type's "not found"). A request that fails shows its `error.message`.
- **Load more:** only while `nextCursor` isn't `null`, as on Audit Events: "Loading…" meanwhile, its error under it, the rows kept.
- **States:** "Loading…", the API's `error.message` in place of the table, and the empty state "Nothing has been deleted in the last 30 days."

---

## Abilities (site owner)

Hook used: `useAbilities()` (`add`, `request`, `setTurnedOn`, `remove`); the abilities come with each website from `useWebsites()`

An **ability** is something the Client Portal lets a site owner update on their website themselves: **Posts**, **Photo Galleries** and **Staff Profiles** today. The model, its `status` (`added` → `live`), its `placement` (`requested` → `live`, one for Posts and one per gallery) and `turnedOn`, is in `docs/api.md` → Notes, from "An ability is something…" to `turnedOn`. Posts can't be removed; Photo Galleries and Staff Profiles are added by the site owner. The frontend keeps the catalog of kinds and their labels (`_lib/abilities.js`); a kind a website hasn't added isn't in its `abilities`.

### Abilities aside

On every `/dashboard` route (the dashboard, the post, gallery and staff profile pages and Recently Deleted), at the top right of the page, rendered by the dashboard layout like the admin's Accounts aside (`AbilitiesAside`), and reading the same websites as the page, so a change in either shows in both: **closed by default**, its toggle a triangle icon with the text "Abilities" (only the icon at phone width, still named "Abilities" for screen readers, with `aria-expanded`). Open, it lists each of the site owner's websites under a "Website: {websiteName}" heading, one section per website, and under it one row per ability in the catalog, each with a line under it: its name, its pill, and a ⋮ menu where there is something to offer (the shared `ActionsMenu`, named "Actions for Photo Galleries on {websiteName}").

- **Pill** (the shared `Pill`, its word from `abilityPillLabel`): the status, **added** (white with a light gray border) or **live** (green), or **off** (red) while live and turned off, reusing the app's colours. On Posts and Staff Profiles, while their placement is `requested`, a second **requested** pill (purple) sits beside it; once placed live there is only the status pill. Each gallery's placement is on its page (Get a Gallery by ID) and in its gallery table row (Gallery table). Two pills say what the site owner can do next: **"add ?"** (white with a light gray border, like added) on an ability the website hasn't added, and **"turn on ?"** (red) in place of "off" on a live ability that is turned off. They are display only: the ⋮ does the action. The admin's list keeps "off", and never lists an ability not added.
- **Info:** an "i" button (`AbilityInfo`, named "About {ability}") just before each ability's name says what the ability does, in a box fixed to the screen outside the aside's scrolling list (so it never stretches or is clipped by it): level with the row, its right edge on the aside's left border, when the screen has room, else (a phone) under the row, as wide as it. It shows on hover, on keyboard focus and on a tap (iPhone Safari doesn't focus a tapped button), closing when the pointer leaves, focus moves on, Esc is pressed or anything scrolls (a fixed box wouldn't follow). Screen readers read it as the button's description. Posts: "Write posts with text and photos, add bold, italics and links, and preview each post before it goes up. Publish it to your website or keep it as a draft. Tell us once where your posts should go, and we'll reply promptly by email with a mockup to approve." Photo Galleries: "Create photo galleries of up to 30 photos each, with an optional square thumbnail and mobile crop for every photo. Give each gallery a title and copy, then tell us where on your website it should go. We'll reply promptly by email with a mockup to approve." Staff Profiles: "Add a profile for each member of your staff, with a photo, bio, contact email, links and a portfolio of up to 20 photos, in the order you choose. Tell us once where your staff should go, and we'll reply promptly by email with a mockup to approve." The admin's list has none.
- **Menu**, only what the ability's state allows:
  - **"Edit placement"** on Posts and Staff Profiles, once its request form was sent (`requestedAt` set), whatever its status: opens the request dialog's edit (Changing the placement).
  - **"+ Add"** while the website doesn't have it. Sends `POST /api/siteOwner/abilities` with `{ websiteId, kind }` straight away. It is also how a removed ability is added back, with its galleries or profiles if still in time (`docs/api.md` → Notes, `DELETE /api/siteOwner/abilities/:id`). Staff Profiles asks first, in `FrameDialog` ("Add Staff Profiles to {websiteName}"): the contract's question, "If you use a main photo for each staff member (a profile photo), which shape: square or portrait?", as two radio choices, **Square** and **Portrait (4:5)**, the note "*Chosen once: if Staff Profiles was added before, its first shape is kept.", then Cancel and **Add** (disabled until a shape is picked, "Adding…" in flight), which sends `{ websiteId, kind, frame }`. A failure shows under the buttons and the dialog stays. Like `ConfirmDialog`, it has no X beside its Cancel.
  - **"Turn Off"** / **"Turn On"** only while `live`, for every ability. Sends `PATCH /api/siteOwner/abilities/:id/turnedOn` with `{ turnedOn }` straight away, with no confirmation, since the same item undoes it. A menu choice rather than a switch.
  - **"Remove"** once added, for Photo Galleries and Staff Profiles, never Posts. It asks first with `ConfirmDialog`: "Your galleries will be hidden now and deleted for good after 30 days. Add Photo Galleries again before {date} to get them back." (for Staff Profiles: "Your staff profiles will be hidden now and deleted for good after 30 days. Add Staff Profiles again before {date} to get them back."), where {date} is the end of the contract's retention window, counted from now (`docs/api.md` → Notes, `DELETE /api/siteOwner/abilities/:id`), as a local date ("December 2, 2026"), with "Remove" and "Cancel". On confirm, `DELETE /api/siteOwner/abilities/:id`.
  - A row with nothing to offer (Posts while `added` with no form sent yet) has no ⋮; its space is kept, so every row's pill lines up. The list opens from the row, its top on the row's bottom line and its right edge on the row's, like the post table's menus.
- After each success the websites refetch, so the pill, the dashboard's tables and Create a Gallery all follow. A failure shows the backend's `error.message` in a dialog (for example "This ability has already been added.").
- While a website doesn't have Photo Galleries, its "Galleries" heading and table are hidden, and Create a Gallery shows only when some website has it (Get All Websites). The same holds for Staff Profiles, its section and Create Staff Profiles.

### Request dialog

Hooks used: `useAbilities()` (`request`, `editRequest`) for posts and staff profiles, `useGalleries()` (`request`) and `useGallery(id)` (`editRequest`) for a gallery

The site owner tells us where on their website their content should appear, in a required dialog (`AbilityRequestDialog`) the dashboard opens whenever one is pending:

- **Posts:** once the website has a post and the posts' form was never sent (`placement` null). Once sent, it never asks again, whatever happens to the posts (`docs/api.md` → Notes, an ability's `status`, Posts); the site owner changes it only through Edit placement (see Changing the placement). Posts already live without a form (`placement` live, `requestedAt` null) ask nothing. Title "Where should your posts go?", then "Tell us where on {websiteName} you'd like them to appear. We'll send you a mockup to approve before they go live." Sends `POST /api/siteOwner/abilities/:id/request` with `{ requestNote }`.
- **Staff Profiles:** as for posts, once the website has a staff profile (whichever create made it) and the ability's form was never sent. Title "Where should your staff profiles go?", then "Tell us where on {websiteName} you'd like them to appear. We'll send you a mockup to approve before they go live." Sends `POST /api/siteOwner/abilities/:id/request`.
- **Photo Galleries:** every gallery says where it goes, since two galleries are assumed to go in different places: any gallery whose `requestedAt` is `null` (a new one). Title "Where should {galleryName} go?", then "Tell us where on {websiteName} you'd like this gallery to appear. We'll send you a mockup to approve before it goes live." Sends `POST /api/siteOwner/galleries/:id/request` with `{ requestNote }`.

Either way that placement (the posts', or the gallery's) becomes `requested` (`docs/api.md` → Notes, an ability's `status`), so the administrator's pill flags the new note and its Live switch shows. It opens right after the post or gallery is saved, since the list refetches, and again on every visit until it is sent, so it can't be skipped. It waits while a Create form is open. With several pending, they come one at a time.

**Deleting a gallery** changes nothing on the ability: its placement goes with it. The dashboard's list refetches after its ⋮ Delete, and returning to `/dashboard` from the gallery page fetches the websites again (the dashboard layout keeps them across `/dashboard` pages), so the tables and pills show it gone.

- **Where on your website:** a textarea, required, with its character count (the limit: `docs/api.md` → Validation rules); line breaks are kept. "Request note is required." once it has been left blank.
- **Submit**, disabled until the note is valid, reads "Sending…" while the request is in flight. On success the websites refetch and the dialog closes. A failure shows the backend's `error.message` under Submit (and a `requestNote` field message under the field), and the dialog stays.
- It has no X and no Cancel, and Esc doesn't close it: sending it is the only way on.
- Sending it emails the administrator (backend `docs/endpoints.md` → Request Emails): Rich replies to the site owner with a styling mockup, and once the client approves, the administrator sets the ability live (Get All Accounts).

**Changing the placement:** a message already sent can be edited, live or not, from **"Edit placement"**: for posts or staff profiles, the ability's ⋮ in the Abilities aside; for a gallery, the button under its page's Placement (Get a Gallery by ID). It opens the same dialog with the same title and message, prefilled with the note sent (empty for a gallery sent before notes were kept), with two differences: **Cancel** on the left (and Esc) closes it, sending nothing, and **Submit** stays disabled until the note has changed. Submit sends `PATCH` to the same path the first message used, with `{ requestNote }`, which puts that placement back to `requested` (`docs/api.md` → Notes, an ability's `status`, Changing where it goes), so its pill reads "requested" until the administrator sets it live again. On success the aside's websites refetch (posts), or the gallery page shows the returned note (a gallery; the dashboard's pill follows on its next load). A blank note shows "Request note is required.", and a `409` its `error.message` under Submit, as for the first message.

The wording of the titles, messages and field label is for Rich to confirm in the browser.

---

## Photo Galleries (site owner)

A gallery is a section of a client website showing a series of photos (an artwork portfolio, the inside of a business). A website has galleries only once the site owner adds the Photo Galleries ability to it (see Abilities). A website can have many galleries, each a list of images in order (how many: `docs/api.md` → Validation rules). Galleries work like posts (`docs/api.md` → Notes, `galleryName` and `DELETE /api/siteOwner/galleries/:id`): `draft` / `published`, restorable from Recently Deleted, and the same image upload on Submit. Each image may also have two optional crops: a square **thumbnail** and a **mobile** crop at least as tall as it is wide. Request and response shapes are in `docs/api.md`.

### Create a Gallery

Hook used: `useGalleries()` (`create`), plus `useWebsites()` for the Website dropdown and the names already taken

Built like Create a Post (`GalleryForm`, with the same `PostStepDialog`s, cancel gate, form timeout and Submit progress), one intent per dialog:

1. **"Name your gallery":** **Gallery Name** (required, with its count) and its help text "Only you see this, it's how you find the gallery on your dashboard." With more than one website, a **Website** dropdown sits above it, as in Create a Post. A gallery's name is unique among its website's galleries (`docs/api.md` → Validation rules): a name that website's galleries already have shows "A gallery with this name already exists." as soon as it is typed (the backend's 409 message, word for word), and **Next** stays disabled. Only the chosen website's galleries count. **Cancel** closes at once.
2. **"Gallery details":** the note "These fields are optional.", then **Title** and **Copy** (a textarea, plain text, help text "Line breaks you add will show on your website."), each with its count. Cancel / Next.
3. **"Add your first image":** the note "One image is required for a gallery.", then the image's fields (see Gallery image dialog). Cancel / **Insert**.
4. **The review view,** titled "Create a Gallery".

From step 2 on, Cancel, Esc and the review view's X ask "Are you sure you want to cancel creating this gallery?", with **"Yes, cancel"** and **"Keep editing"**.

**The review view** has the post review view's three parts:

- **Add Image** on the left, disabled at the image limit with "Maximum of 30 images" under it.
- **The preview** in the middle (`GalleryPreview`): the title, the copy with its line breaks, then the images whole, in order, each with its caption under it, side by side at a fixed width (two to a row at phone width) and wrapping onto as many rows as they need. How the website lays the images out, and where it uses the crops, is up to the website.
- **The toolbar** on the right (`GalleryToolbar`), each row with a ⋮ menu, and each of the gallery's own fields reading its label in bold, then its value ("Gallery Name: Our Interior", "Title: Inside"), as in the post toolbar: **Gallery name** (Edit); **Title** and **Copy** (Edit and Delete, or only Add while empty: "No title", "No copy"); an **"Images"** heading (a list-level backend message for `images` shows under it); then each image by its small square thumbnail (as in the post toolbar) and its alt text, with Edit, Move up / Move down arrows where it can move, and Delete, except on the only image, since every gallery needs one. Under the images, in a list of its own, the **Mobile Shape** row (Edit, only while an image has a mobile crop, see Consistent crops). Under "Images", what the gallery's crops still lack (see Consistent crops), and under each image the crop it needs. Under the list, the **Status** switch ("Published", on by default; help text "Set a gallery to published for it to be live on your website, or draft to save it and publish it at a later date."), the publish date under it while it is on draft (see Publish date), and **Submit**.

Edit / Add from the toolbar opens its own dialog on a copy, as in Create a Post: **Save** (a field) or **Insert** (an image) changes the gallery, **Cancel** leaves it as it was. Renaming checks the name the same way; a gallery keeps its own name.

**Submit** uploads the new images first, exactly as Create a Post does (each photo shrunk, the progress dialog ending in "Saving your gallery…", one signature, each new file to Cloudinary, nothing saved if one fails), then `POST /api/siteOwner/galleries` with `{ websiteId, galleryName, title, copy, status, publishAt, images }` (`publishAt` only on a draft) (blank optional fields as `null`; each image `{ src, width, height, altText, caption, thumbnailCrop, mobileCrop }`, a missing crop `null`). Each new image's crops are first scaled to the stored size (see Crops).

- **Success:** close the dialogs and refetch `useWebsites()`, so the new gallery appears in its website's table. No success dialog.
- **Failure:** the backend's `error.message` under Submit (a taken name's 409, "A gallery with this name already exists.", among them), each `error.fields` message under its toolbar row (`galleryName`, `images.2.caption`, `images.2.thumbnailCrop`…) and in that row's dialog. Adding, moving or deleting an image drops the `images.N.…` messages and the list's `images` message, as for a post body. Everything entered stays.

### Gallery image dialog

"Add your first image" (step 3), "Add an image" or "Edit image":

- **Image** and **Alt Text:** the same file picker, checks and notes as a post image (Post body dialogs).
- **Caption:** optional, with its count and the note "Optional. Shown with the image on your website."
- **Crops:** the heading "Crops" with "*Optional" beside it, then a **Thumbnail** row, with the note "*A square version for your gallery's grid. Clicking it opens the full image.", and a **Mobile** row, with the note "*A taller version shown on phones, so the image fills more of the screen." (`GalleryCropField`, each note under its label). Each shows a small picture of its crop once there is one, and **"Crop for thumbnail"** / **"Crop for mobile"** (it reads **"Edit crop"** once there is a crop) and, once there is one, **"Remove crop"**, the buttons stacked in a column beside the crop's picture rather than under it, to save space. Both are disabled until an image is picked. **Picking another file clears both crops**, since they were drawn on the image it replaces. A crop's backend message shows under its row.
- **Insert** stays disabled until the image has a file and alt text, the caption fits, and its crops follow the gallery's (see Consistent crops). A crop row the other images make required reads "*Required, since your other images have one."

**The crop dialog** (`CropDialog`, "Crop for thumbnail" or "Crop for mobile", on top of the image's dialog, Cancel / **Save**): the image under a fixed-shape frame, dragged to place it and zoomed with the wheel, a pinch, or the **Zoom** slider (`react-easy-crop`). The thumbnail's frame is square. The gallery's first mobile crop has a **Shape** choice: **4:5** (the default), 3:4, 9:16 or 1:1; later ones are cropped in the gallery's shape (see Consistent crops). Re-opening a crop starts from it, in its shape. Save keeps the crop on the image's working copy; Cancel leaves it as it was.

### Consistent crops

A gallery's crops are consistent, so the website's grid and phone layout work: all or none for each kind of crop, and one mobile shape (the rules: `docs/api.md` → Validation rules, Crops across a gallery). The form steers the site owner so incomplete crops are never submitted:

- **The image dialog:** a crop the gallery's other images have is marked "*Required, since your other images have one.", and Insert waits for it. A new image can't join the gallery without the crops the others have.
- **The mobile shape** is one setting for the whole gallery. The first mobile crop sets it: its crop dialog shows the Shape choices above the frame, each previewing live on the photo, and Save sets the shape. Every later mobile crop is cropped in that shape, with no Shape choices. Once any image has a mobile crop, the toolbar shows a **Mobile Shape** row ("**Mobile Shape:** 4:5") whose ⋮ offers Edit: the "Edit mobile shape" dialog, with the note "*Changing the shape reshapes every image's mobile crop around its centre. You can adjust each one afterwards.", the Shape choices and Cancel / **Save** (disabled until another shape is picked). Save redraws every mobile crop in the new shape around its own centre, at its height, shrunk to fit its image, so nothing is lost and the gallery is never left in two shapes.
- **The review view:** adding a crop to one image, or removing it from one, can leave the others out of step. Each such image's toolbar row then says what it needs ("Needs a thumbnail crop.", "Needs a mobile crop.", "Mobile crop is a different shape."), the gallery's messages show under "Images" ("Add a thumbnail crop to every image, or remove them all.", "Add a mobile crop to every image, or remove them all.", "Every mobile crop must be the same shape."), and **Submit** stays disabled until every image matches, or the crop is removed from all of them.
- "Same shape" is the contract's tolerance on each mobile crop's width / height (`docs/api.md` → Validation rules, Crops across a gallery), which allows for whole-pixel rounding (a 4:5 crop stored as 750 × 938).

### Crops

A crop is `{ x, y, width, height }` in the **stored** image's pixels (`docs/api.md` → Notes, Crops). The crop tool works on the image the browser shows: a picked file at its own size, or a stored image at its stored size. A large file is shrunk to the contract's size before it is uploaded (`docs/api.md` → Notes, Images are uploaded), keeping its orientation and proportions, so on Submit each new image's crops are scaled by its stored size, as Cloudinary returns it, over its picked size (`scaleCrop` in `_lib/crops.js`), rounded to whole pixels and kept inside the image: the thumbnail exactly square, the mobile crop at least as tall as it is wide, as the backend checks. A stored image's crops are sent as they are.

### Get a Gallery by ID

Hook used: `useGallery(id)` → `GET /api/siteOwner/galleries/:id`

`/dashboard/gallery/{id}`, built like the post page: website name, gallery name, the published / draft pill with the Published switch, then **Gallery Code** (the `slug`), **Placement** (once its request form was sent: its placement pill beside the label, "requested" until the administrator sets it live, then "live", then the note, with its line breaks, or "None" for a gallery sent before notes were kept, with an "Edit placement" button just under it, see Changing the placement), a draft's publish date field under the switch (see Publish date), Title and Copy (with its line breaks), then, under an "Images:" heading, the images two to a row on desktop (one at phone width), each as a row of three labelled columns, **Main** (the image, smaller than a post's photo, in its stored proportions), **Thumbnail** and **Mobile** (each crop's picture, or "None"), wrapping on a narrow screen, with its Caption and Alt Text under the row, then created and last-updated dates. An empty title, copy, caption or crop shows "None". "Edit Gallery" and "Delete Gallery" sit side by side at the end. A 404 shows "Gallery not found." with a link back to `/dashboard`. `?edit=1` (the ⋮ menu's Edit) opens Edit once the gallery has loaded, then drops itself from the address.

### Edit a Gallery

Hook used: `useGallery(id)` (`update`), plus `useSiteOwnerData()` (the dashboard layout's `useWebsites()`) for the names already taken

"Edit Gallery" opens the review view straight away, titled "Edit Gallery", filled in from the gallery (each image with its id, caption and crops). No Website field and no Status switch; a draft shows its publish date under a "Publish date" heading (see Publish date). The names the website's other galleries have come from the websites the dashboard layout fetched, so one is refused before submit; the backend's 409 still catches a name the list doesn't show yet. The X and Esc close it at once while nothing has changed, then ask "Are you sure you want to cancel your changes?" ("Discard changes" / "Keep editing").

On Submit → `PATCH /api/siteOwner/galleries/:id` with the full form `{ galleryName, title, copy, images }`, plus `publishAt` on a draft: images in their new order, existing ones with their `id`, removed ones absent. New images upload first as in Create a Gallery. Renaming never changes the slug (the Gallery Code, see Gallery table). Success closes the form and the page shows the edit (no success dialog); a failure shows as in Create a Gallery.

### Gallery Draft / Publish

Hook used: `useGallery(id)` (`setStatus`); the ⋮ menu's status item uses `useGalleries()` (`setStatus`)

As for a post: the Published switch on the gallery page (and the ⋮ menu's status item) sends `PATCH /api/siteOwner/galleries/:id/status` with `{ status: "draft" }` or `{ status: "published" }` straight away, with no confirmation and no success dialog. The switch moves only once the request succeeds; a failure shows in a dialog.

### Delete a Gallery

Hook used: `useGalleries()` (`remove`)

"Delete Gallery" on the gallery page, or the ⋮ menu's Delete, opens `ConfirmDialog`: "Delete {galleryName}? It will be removed from your dashboard and your website. You can restore it from Recently Deleted for 30 days." (`deleteGalleryMessage` in `_lib/galleryFields.js`, so both places read the same), with "Delete Gallery" and "Cancel". On confirm, `DELETE /api/siteOwner/galleries/:id`; the page's button reads "Deleting…" meanwhile. Success (`204`) goes to `/dashboard` (from the page) or refetches the list (from the ⋮ menu). A failure shows the backend's `error.message` in a dialog.

---

## Staff Profiles (site owner)

One business is one website, and its **staff** is one team: the Staff Profiles ability, which the site owner adds from the Abilities aside with its photos' shape (`FrameDialog`, see Abilities aside). Its members are the **staff profiles**, each one person with a page of their own on the client website, in the site owner's order (the model, limits and rules: `docs/api.md` → Notes, "A **staff profile**…", and Validation rules, Staff profiles). Only a member's name is ever required: the form never makes the site owner fill in the rest.

### The staff on /dashboard

Under each website with Staff Profiles (Get All Websites), a "Staff Profiles" heading, a **Placement:** row like the posts' once the ability's request form was sent, then `StaffProfileTable`, built like the gallery table: **Name** (linked to `/dashboard/staffProfile/{id}`), **Status** (the "published" / "draft" pill), **Live on** (as in the post table) and the row's ⋮ (`RowActionsMenu`): **View**, **Edit** (`?edit=1`), **"Move {name} up"** / **"Move {name} down"** where the row can move, the status item and **Delete**. Rows are in the order returned, the site owner's. A move sends the whole new order (`PATCH /api/siteOwner/staffProfiles/order` with `{ websiteId, ids }`), then the websites refetch; another move waits until they have, and a failure shows in a dialog. The status item and Delete work as the gallery table's, with Delete's confirmation from `deleteStaffProfileMessage` (below).

Before the staff exists the table reads "No staff yet. Use Create Staff Profiles to add your staff." Once it exists, an **"Add a staff member"** button, on the Placement line at its right, flush with the table's right edge, opens the one-member form for that website, disabled at the website's limit with "Maximum of 15 staff profiles" under it (the backend's 409 is the fallback).

### Create Staff Profiles

Hook used: `useStaffProfiles()` (`createStaff`), plus `useWebsites()` for the websites offered

The Navbar's **Create Staff Profiles** (App Shell) builds a website's staff once, in `StaffBuilder`. With more than one website, it starts on "Choose the website" (only the websites with Staff Profiles and no staff yet); then "Add a staff member" opens for the first member. Each member is added on a copy in `StaffMemberEditor` (below) and joins the staff on **"Add staff member"** (nothing is saved until the staff's own Submit). The builder's review view, titled "Create Staff Profiles" and as wide as its dialog, lists the members under "Staff members", by name and read only, with no ⋮ (each was finished in its own form, and the order and edits are made on `/dashboard` once the staff is saved; a refusal's per-member messages show under their names); **"+ Add member"**, disabled at the batch's limit with "*Add up to 5 staff members here. You can add more once the staff is saved." (the backend's message, word for word); one **Status** switch for the whole staff ("Published", on by default; help text "Set your staff to published for them to be live on your website, or draft to save them and publish them at a later date."), the publish date under it on draft (see Publish date, note "Your staff profiles also need their placement before they show on your website."); and **Submit**.

**Submit** works as Create a Gallery's: every member's new files upload first, in one run (nothing saved if one fails), crops scaled to the stored size, the progress dialog ending in "Saving your staff…", then one `POST /api/siteOwner/staffProfiles/batch` with `{ websiteId, status, publishAt?, profiles }`, each profile as the one-member form sends it, in the builder's order. It is all or nothing: success closes the form and the websites refetch; a refusal saves nothing, shows `error.message` under Submit and each `profiles.N.…` message on that member's row and in its editor, keeping everything entered.

From the first member's Name step, Cancel or Esc close at once while nothing is entered; after that they ask "Are you sure you want to cancel creating your staff?" (**"Yes, cancel"** / **"Keep editing"**). Cancelling a later member's editor leaves the staff as it was, asking first once anything is entered: "Are you sure you want to cancel adding this staff member?" (**"Yes, cancel"** / **"Keep editing"**).

### A staff member's form

`StaffMemberEditor` draws one member's steps and dialogs for both the builder and `StaffProfileForm` ("Add a staff member", and Edit Staff Profile from the profile page), which own its saving:

1. **"Add a staff member":** **Name** (required, with its count). Next leads to the review view.
2. **The review view,** built like the gallery's, with the preview on the left (with no line on its left, as nothing stands beside it) (`StaffProfilePreview`, in the toolbar's order: the name, the photo in its frame, the bio with its line breaks, the email as a `mailto:` link in its email text, "Contact me" while that is blank, the links, the portfolio) and the toolbar on the right (`StaffProfileToolbar`); it has no Add Image button, since the portfolio is added to from its own row. The toolbar, in order: **Name** (Edit); **Main photo** (its small cropped picture under the words, Edit and Delete); **Bio** and **Email** (Edit and Delete). Anything not there yet reads its own name with an **"add ?"** pill (white with a light gray border, as in the Abilities aside) and Add in its ⋮: "Main photo", "Bio", "Email". Every pill sits at the right of its row, against its ⋮, on the name's line while both fit, wrapping under the name only when they don't, so a long pill ("add another image") never squeezes it. Then a **Links** row, its pill "add ?" with no links and "add another link" once there is one, its ⋮ offering Add, both gone once the profile has its 4; each link follows as a row of its own, by its text (Edit, Move up / Move down, Delete). Then a **Portfolio** row, its pill and ⋮ working the same way up to its limit ("add another image"), with the list's messages under it; its images follow exactly as a gallery's (`ImageListRows`, with the crop messages and the Mobile Shape row, see Consistent crops), except that the only image can be deleted. Then the form's footer: **"Add staff member"** (builder: it puts the member in the staff, then returns to the staff, where "+ Add member" adds another), or the Status switch and its publish date (create) or the publish date (Edit of a draft), and **Submit**.

Each part opens its own dialog on a copy, as in Create a Gallery: **Bio** (a textarea, "Line breaks you add will show on your website."), **Email** with its **Email text** in one dialog, like a paragraph link's text and URL: first the words its link shows, **Email text** (note "The words your website links to this email. Left blank, it shows \"Contact me\".", placeholder "Contact me", with its count), then the email (note "Shown on your website as a link with the words above."); blank words are sent as `null`, the backend's default, and deleting the email deletes its words; the toolbar's Email row reads the email, then its email text in brackets), a **link** ("Add a link" / "Edit link", note "A social profile, a booking page or a personal website.", **Link text** with its count and **Link URL** with the placeholder `https://`), the **photo** (below) and a **portfolio image** (the Gallery image dialog, shared: `GalleryImageDialog`). The checks are the backend's, word for word: "Name is required.", "Enter a valid email address.", "Email text must be 100 characters or fewer.", "Link text is required.", "Link URL is required.", "Must be a valid URL starting with https://", and each limit's "… must be N characters or fewer.".

**The main photo** ("Add a main photo" / "Edit main photo", note "Your website shows every staff photo in one shape: {square / portrait (4:5)}."): the post image's file picker and alt text, and, once a file is picked, its crop. A picked file starts on the largest crop of the frame's shape, centred (`centredCrop`), shown beside **"Edit crop"**, which opens `CropDialog` titled "Crop photo" ("Drag and zoom to choose the part of this photo your website shows."), locked to the frame, with no shape to choose. Picking another file starts its crop afresh. Save waits for a file, alt text and a crop. On Submit the crop is scaled to the stored size like a gallery crop (see Crops).

**Submit** (`StaffProfileForm`): its new files upload first, then `POST /api/siteOwner/staffProfiles` with `{ websiteId, name, bio, email, emailText, photo, links, status, publishAt?, portfolio }`, or Edit's `PATCH /api/siteOwner/staffProfiles/:id` with `{ name, bio, email, emailText, photo, links, publishAt?, portfolio }`, the full form: blank optional fields as `null` (which clears them; `emailText` is `null` too while there is no email), `links` and `portfolio` as the whole lists, portfolio images in order with their `id`. Success closes the form with no dialog (the dashboard's list refetches, or the page shows the edit); a failure shows as in Create a Gallery, each `error.fields` message under its row (`name`, `email`, `links.2.url`, `photo.crop`, `portfolio.3.caption`, `portfolio`). The X and Esc close at once while nothing has changed, then ask: "Are you sure you want to cancel adding this staff member?" (**"Yes, cancel"**) or "Are you sure you want to cancel your changes?" (**"Discard changes"**), with **"Keep editing"**.

### Get a Staff Profile by ID

Hook used: `useStaffProfile(id)` → `GET /api/siteOwner/staffProfiles/:id`

`/dashboard/staffProfile/{id}`, built like the gallery page: website name, "Name: {name}", the pill with the Published switch, a draft's publish date field under it (see Publish date), **Web address:** {slug} with "*This can't be edited." (made from the name once, never changed), **Photo** (in its frame), **Bio** (with its line breaks), **Email** (the email, then its link text in brackets, "Contact me" while blank), **Links** (each opening in a new tab), then the portfolio under "Portfolio:" in the gallery page's image grid (`GalleryImageGrid`), and created and last-updated dates; an empty part reads "None". **"Edit Staff Profile"** and **"Delete Staff Profile"** sit side by side at the end; Edit waits for the dashboard layout's websites, which give the frame. A 404 shows "Staff profile not found." with a link back to `/dashboard`. `?edit=1` opens Edit once loaded, then drops itself from the address. Status and the publish date work as on the gallery page (`PATCH /api/siteOwner/staffProfiles/:id/status` and `/publishAt`).

### Delete a staff member

Hook used: `useStaffProfiles()` (`remove`)

From the page or the ⋮ menu, `ConfirmDialog` ("Delete Staff Profile" / "Cancel"): "Delete {name}? It will be removed from your dashboard and your website. You can restore it from Recently Deleted for 30 days." For the website's last member, deleting it deletes the staff: "Delete {name}? {name} is your last staff member, so your staff will be deleted. You can restore it from Recently Deleted for 30 days, or start again with Create Staff Profiles." (`deleteStaffProfileMessage` in `_lib/staffProfileFields.js`). On confirm, `DELETE /api/siteOwner/staffProfiles/:id`; the page goes to `/dashboard`, the ⋮ refetches the list. The ability keeps its frame and placement (`docs/api.md` → Notes, Deleting every profile), and Create Staff Profiles turns back on for that website. A restored member comes back last (Recently Deleted).

The wording of the dialogs, notes and the Navbar link's disabled look is for Rich to confirm in the browser.
