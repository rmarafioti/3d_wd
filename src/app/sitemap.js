// sitemap.xml: the landing page, the one page for search. No lastModified, since a build date
// would claim the page changes on every deploy.

import { SITE_URL } from "./_lib/site";

export default function sitemap() {
  return [{ url: `${SITE_URL}/` }];
}
