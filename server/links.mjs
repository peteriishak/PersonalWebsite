// Every outbound link that goes through /go/<slug>. This list is the only place /go/ can send
// people, so it can't be used to redirect to other sites. In the HTML, the link keeps its real
// address and carries data-go="<slug>"; track.js swaps in the /go/ address on click.
//
// Amazon links are left out on purpose: affiliate links go straight to Amazon, unchanged, and
// their clicks are counted by /api/click instead.

export const LINKS = {
  electrotik: { name: "Electrotik", url: "https://electrotik.io" },
  larklaunch: { name: "LarkLaunch", url: "https://larklaunch.com" },
  signalbee: { name: "SignalBee", url: "https://signalbee.app" },
  larkbeat: { name: "LarkBeat", url: "https://larkbeat.com" },
  roadmapit: { name: "Roadmapit", url: "https://roadmapit.xyz" },

  larkaura: { name: "LarkAura", url: "https://github.com/peteriishak/LarkAura" },
  diskwise: { name: "Diskwise", url: "https://github.com/peteriishak/Diskwise" },
  printforge: { name: "PrintForge", url: "https://github.com/peteriishak/PrintForge" },

  x: { name: "X", url: "https://x.com/peteriishak" },
  linkedin: { name: "LinkedIn", url: "https://www.linkedin.com/in/peteriishak" },
  github: { name: "GitHub", url: "https://github.com/peteriishak" },
  medium: { name: "Medium", url: "https://medium.com/@peteriishak" },
  youtube: { name: "YouTube", url: "https://www.youtube.com/@bylarklabs" },
  instagram: { name: "Instagram", url: "https://www.instagram.com/bylarklabs" },
  tiktok: { name: "TikTok", url: "https://www.tiktok.com/@bylarklabs" },
  kofi: { name: "Ko-fi", url: "https://ko-fi.com/peteriishak" },

  claude: { name: "Claude", url: "https://claude.ai" },
  gemini: { name: "Gemini", url: "https://gemini.google.com" },
  elevenlabs: { name: "ElevenLabs", url: "https://elevenlabs.io" },
  hetzner: { name: "Hetzner", url: "https://www.hetzner.com/cloud" },
  cloudflare: { name: "Cloudflare", url: "https://www.cloudflare.com" },
  coolify: { name: "Coolify", url: "https://coolify.io" },
  resend: { name: "Resend", url: "https://resend.com" },
  posthog: { name: "PostHog", url: "https://posthog.com" },
  obsidian: { name: "Obsidian", url: "https://obsidian.md" },
  ahrefs: { name: "Ahrefs", url: "https://ahrefs.com" },

  arduino: { name: "Arduino IDE", url: "https://www.arduino.cc/en/software" },
  kicad: { name: "KiCad", url: "https://www.kicad.org/" },
  platformio: { name: "PlatformIO", url: "https://platformio.org/" },
  pulseview: { name: "PulseView", url: "https://sigrok.org/wiki/PulseView" },
};

// Counted under these names, but not reached through /go/: the price form and the free sample on /playbook/.
export const COUNTED = {
  playbook: { name: "Playbook checkout", destination: "whop.com" },
  "playbook-cta": { name: "Get the Playbook button", destination: "Price form" },
  "playbook-sample": { name: "Free sample", destination: "PDF" },
};

export const getLink = (slug) => (Object.hasOwn(LINKS, slug) ? LINKS[slug] : null);

/** Keeps only what a UTM value or label needs: lowercase letters, digits and dashes. */
export const slugify = (value, max = 60) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, max)
    .replace(/^-+|-+$/g, "");

/** "/" -> home, "/me/" -> me, "/blog/my-post/" -> blog-my-post */
export const pageName = (pathname) => slugify(pathname, 80) || "home";

export const withUtm = (url, { campaign, content }) => {
  const u = new URL(url);
  u.searchParams.set("utm_source", "peterishak.dev");
  u.searchParams.set("utm_medium", "referral");
  u.searchParams.set("utm_campaign", campaign);
  if (content) u.searchParams.set("utm_content", content);
  return u.href;
};
