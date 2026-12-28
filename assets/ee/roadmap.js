// The roadmap: pick a book to open its details under its row, and see what comes before and after it. Without JavaScript the
// books are plain links to the course pages.

const $$ = (s, from = document) => [...from.querySelectorAll(s)];
const road = document.querySelector(".road");
const tools = document.querySelector(".road-tools");
const nodes = $$("[data-node]");
const byId = new Map(nodes.map((n) => [n.id, n]));
const needs = (n) => n.dataset.needs.split(" ").filter(Boolean);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let pick = null;

const peekOf = (n) => document.getElementById(`peek-${n.id}`);
/** Puts the details after the last book of the row, and points the notch at the book */
const place = () => {
  if (!pick) return;
  const peek = peekOf(pick);
  peek.remove(); // measured without it, or it would count as a row
  const row = $$("[data-node]", pick.parentNode).filter((n) => n.offsetTop === pick.offsetTop);
  row.at(-1).after(peek);
  peek.style.setProperty("--at", `${pick.offsetLeft + pick.offsetWidth / 2 - peek.offsetLeft}px`);
};
const choose = (next, { scroll = false, remember = true } = {}) => {
  const top = next?.getBoundingClientRect().top;
  if (pick) { peekOf(pick).hidden = true; pick.setAttribute("aria-expanded", "false"); }
  pick = next;
  const before = new Set();
  const collect = (n) => needs(n).forEach((id) => { if (!before.has(id)) { before.add(id); collect(byId.get(id)); } });
  if (pick) { collect(pick); show(""); }
  road.classList.toggle("has-pick", Boolean(pick));
  nodes.forEach((n) => {
    const after = Boolean(pick) && needs(n).includes(pick.id);
    n.classList.toggle("is-before", before.has(n.id));
    n.classList.toggle("is-after", after);
    n.classList.toggle("is-tied", n === pick || after || before.has(n.id));
  });
  if (remember) history.replaceState(null, "", pick ? `#${pick.id}` : location.pathname);
  if (!pick) return;
  peekOf(pick).hidden = false;
  pick.setAttribute("aria-expanded", "true");
  place();
  if (scroll) pick.scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" });
  else scrollBy({ top: pick.getBoundingClientRect().top - top, behavior: "instant" }); // closing a row above must not move the page
};
const show = (course) => {
  $$("button", tools).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.show === course)));
  nodes.forEach((n) => n.classList.toggle("is-off", Boolean(course) && n.dataset.course !== course));
};

nodes.forEach((n) => { n.setAttribute("aria-expanded", "false"); n.setAttribute("aria-controls", `peek-${n.id}`); });
tools.hidden = false;
tools.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { choose(null); show(b.dataset.show); } });
road.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  const n = e.target.closest("[data-node]");
  const tie = e.target.closest("[data-sub]");
  if (n) { e.preventDefault(); choose(n === pick ? null : n); }
  else if (tie) { e.preventDefault(); const to = byId.get(tie.dataset.sub); choose(to, { scroll: true }); to.focus({ preventScroll: true }); }
  else if (e.target.closest(".peek-close")) { const from = pick; choose(null); from.focus({ preventScroll: true }); }
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && pick) { const from = pick; choose(null); from.focus({ preventScroll: true }); } });
addEventListener("resize", place);
const open = () => { const n = byId.get(location.hash.slice(1)); if (n && n !== pick) choose(n, { scroll: true, remember: false }); };
addEventListener("hashchange", open);
open();
