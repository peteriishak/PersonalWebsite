// GET /go/<slug>: records the click, adds the UTM tags and
// redirects. ?at= is the spot on the page. When a /go/ link is posted somewhere else, ?from=
// names the place, for example /go/larklaunch?from=x-bio.

import { getLink, pageName, slugify, withUtm } from "../links.mjs";
import { recordClick, refererPath } from "../track.mjs";

export default async function handler(req, res) {
  const slug = String(req.query.slug || "");
  const link = getLink(slug);

  res.setHeader("Cache-Control", "no-store");
  if (!link) {
    // Old links to the checkout go to the page where the price is chosen
    res.statusCode = 302;
    res.setHeader("Location", slug === "playbook" ? "/playbook/#get" : "/");
    return res.end();
  }

  const path = refererPath(req);
  const campaign = path ? pageName(path) : slugify(req.query.from) || "shared-link";
  const placement = slugify(req.query.at);
  const location = withUtm(link.url, { campaign, content: placement });

  if (req.method === "GET") {
    recordClick(req, {
      link: slug,
      link_name: link.name,
      kind: "outbound",
      destination: new URL(link.url).hostname.replace(/^www\./, ""),
      page: campaign,
      placement,
      utm_source: "peterishak.dev",
      utm_medium: "referral",
      utm_campaign: campaign,
      utm_content: placement,
    });
  }

  res.statusCode = 302;
  res.setHeader("Location", location);
  res.end();
}
