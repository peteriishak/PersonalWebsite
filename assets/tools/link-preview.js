import { $, el } from "./lib.js";

let imageSize = null;

const picture = (src, alt) => {
  const box = el("div", { className: "lp-img" });
  if (!src) { box.textContent = "No image"; return box; }
  const img = el("img", { alt: alt || "", referrerPolicy: "no-referrer" });
  img.addEventListener("error", () => { box.textContent = "Image didn't load"; });
  img.src = src;
  box.append(img);
  return box;
};
const app = (name, card) => el("div", { className: "lp-app" }, el("h3", { textContent: name }), card);

const measureImage = (src) => new Promise((done) => {
  if (!src) return done(null);
  const img = new Image();
  img.referrerPolicy = "no-referrer";
  img.onload = () => done({ w: img.naturalWidth, h: img.naturalHeight });
  img.onerror = () => done({ failed: true });
  img.src = src;
  setTimeout(() => done(null), 8000);
});

const cards = (d) => {
  const title = d.og.title || d.title || d.host;
  const text = d.og.description || d.description;
  const xImage = d.twitter.image || d.og.image;
  const xTitle = d.twitter.title || title;
  const x = el("div", { className: "lp-card lp-x" }, picture(xImage, d.og.imageAlt), el("em", { textContent: xTitle }));
  const li = el("div", { className: "lp-card lp-li" }, picture(d.og.image), el("div", {}, el("b", { className: "clamp2", textContent: title }), el("span", { textContent: d.host })));
  const site = el("span", {});
  if (d.icon) {
    const icon = el("img", { alt: "", referrerPolicy: "no-referrer" });
    icon.addEventListener("error", () => icon.remove());
    icon.src = d.icon;
    site.append(icon);
  }
  site.append(d.og.siteName || d.host);
  const slackBody = el("div", {}, site, el("b", { textContent: title }), el("p", { textContent: text }));
  if (d.og.image) slackBody.append(picture(d.og.image));
  const short = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")} …` : s);
  const google = el("div", { className: "lp-card lp-google" }, el("span", { textContent: d.canonical || d.url }),
    el("b", { textContent: short(d.title || title, 62) }), el("p", { textContent: short(d.description || "Google will pick a sentence from the page.", 158) }));
  $("#cards").replaceChildren(app("X", x), app("LinkedIn", li), app("Slack", el("div", { className: "lp-card lp-slack" }, slackBody)), app("Google", google));
};

const ICON = {
  good: '<svg class="lp-good" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Good"><path d="M5 12.5 10 17.5 19 7"/></svg>',
  bad: '<svg class="lp-bad" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" role="img" aria-label="Needs work"><path d="M12 5v9M12 18.6v.1"/></svg>',
};

const checks = (d) => {
  const list = [];
  const add = (good, name, note) => list.push({ good, name, note });
  const len = d.title.length;
  add(len > 0 && len <= 60, "Page title", !len ? "Missing. Add a <title> tag." : len > 60 ? `${len} characters. Google usually cuts titles after about 60.` : `${len} characters. Fits.`);
  const dl = d.description.length;
  add(dl >= 50 && dl <= 160, "Description", !dl ? "Missing. Add a meta description so Google doesn't choose for you." : dl > 160 ? `${dl} characters. The end will be cut off after about 160.` : dl < 50 ? `Only ${dl} characters. You have room to say more.` : `${dl} characters. Fits.`);
  add(Boolean(d.og.title), "og:title", d.og.title || "Missing. Apps will fall back to the page title.");
  add(Boolean(d.og.description), "og:description", d.og.description || "Missing. Some apps will show no text.");
  if (!d.og.image) add(false, "og:image", "Missing. This is the one people notice. Add a 1200 by 630 picture.");
  else if (imageSize?.failed) add(false, "og:image", "There's a tag, but the picture didn't load here. Open its address and check it works.");
  else if (imageSize) {
    const ratio = imageSize.w / imageSize.h;
    add(imageSize.w >= 1200 && ratio > 1.7 && ratio < 2.1, "og:image", `${imageSize.w} by ${imageSize.h} pixels.${imageSize.w < 1200 ? " Make it 1200 wide or more so it stays sharp." : ratio <= 1.7 || ratio >= 2.1 ? " Most apps will crop it. 1200 by 630 fits best." : " A good size."}`);
  } else add(true, "og:image", d.og.image);
  add(d.twitter.card === "summary_large_image", "X card", d.twitter.card === "summary_large_image" ? "Set to the large picture." : d.twitter.card ? `Set to "${d.twitter.card}". Use summary_large_image for the big picture.` : "Missing. Add twitter:card with the value summary_large_image.");
  add(Boolean(d.canonical), "Canonical address", d.canonical || "Missing. It tells search engines which address is the main one.");
  if (d.status >= 400) add(false, "Page status", `The page answered with error ${d.status}, so the tags may belong to an error page.`);
  const bad = list.filter((c) => !c.good).length;
  $("#check-title").textContent = bad ? `${bad} ${bad === 1 ? "thing" : "things"} to improve` : "Everything looks good";
  $("#checks").replaceChildren(...list.sort((a, b) => a.good - b.good).map((c) => {
    const li = el("li");
    li.innerHTML = ICON[c.good ? "good" : "bad"];
    li.append(el("div", {}, el("b", { textContent: c.name }), el("p", { textContent: c.note })));
    return li;
  }));
};

let request = 0;
const check = async () => {
  const url = $("#url").value.trim();
  const mine = (request += 1);
  $("#error").textContent = "";
  if (!url) { $("#error").textContent = "Paste a web address first."; $("#url").focus(); return; }
  $("#go").disabled = true;
  $("#go").textContent = "Checking…";
  try {
    const res = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "That page could not be checked. Try again in a minute.");
    imageSize = await measureImage(d.og.image);
    if (mine !== request) return;
    $("#out").hidden = false;
    $("#hint").hidden = true;
    cards(d);
    checks(d);
  } catch (err) {
    if (mine !== request) return;
    $("#out").hidden = true;
    $("#error").textContent = err instanceof TypeError ? "No connection. Check your internet and try again." : err.message;
  } finally {
    if (mine === request) { $("#go").disabled = false; $("#go").textContent = "Check link"; }
  }
};
$("#form").addEventListener("submit", (e) => { e.preventDefault(); check(); });
$("#try").addEventListener("click", () => { $("#url").value = "peterishak.dev"; check(); });
