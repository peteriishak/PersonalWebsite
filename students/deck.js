// The recall deck: every formula and definition of the seven questions, once each, in a drawer.
// Missed cards come first, then new ones, then those already known.

import { DEFINITIONS, FORMULAS } from "./formulas.js";
import { block, text, whole } from "./maths.js";
import { get, put } from "./progress.js";
import { QUESTIONS, TOPICS } from "./questions.js";
import { btn, el } from "./ui.js";

const CARDS = [...new Map(QUESTIONS.flatMap((q) => [
  ...q.defs.map((id) => [id, { id, topic: q.topic, front: DEFINITIONS[id][0], back: `<p>${text(DEFINITIONS[id][1])}</p>` }]),
  ...q.recall.map((id) => [id, { id, topic: q.topic, front: FORMULAS[id].name, formula: true, back: `${block(whole(FORMULAS[id].tex))}<p>${text(FORMULAS[id].say)}</p>` }]),
]).reverse()).values()].reverse();
export const deckSize = CARDS.length;

const drawer = document.getElementById("deck");
let list = [];
let at = 0;
let open = false;
let topic = "all";
let knew = 0;

const rank = (c) => ({ again: 0, undefined: 1, knew: 2 })[get("cards", c.id)];
const start = (only) => {
  topic = only;
  list = CARDS.filter((c) => topic === "all" || c.topic === topic).sort((a, b) => rank(a) - rank(b));
  at = 0; knew = 0; open = false;
  show();
};
const step = (by) => { const to = at + by; if (to < 0 || to > list.length) return; at = to; open = false; show(); };
const flip = () => { if (at < list.length) { open = !open; show(); } };
const grade = (value) => {
  if (!open || at >= list.length) return;
  put("cards", list[at].id, value);
  if (value === "knew") knew += 1;
  step(1);
};

const show = () => {
  const c = list[at];
  const pick = el("div", "choose", Object.entries({ all: "All", ...TOPICS }).map(([id, name]) => { const b = btn(name, () => start(id), "chip"); b.setAttribute("aria-pressed", String(id === topic)); return b; }));
  pick.setAttribute("role", "group");
  pick.setAttribute("aria-label", "Topic");
  const head = el("div", "deck-head", [el("h2", "", "Recall deck"), btn("Close", () => drawer.close(), "quiet")]);
  const line = el("div", "deck-line", [el("i")]);
  line.firstChild.style.width = `${(100 * at) / list.length}%`;
  if (!c) {
    const missed = list.filter((x) => get("cards", x.id) === "again").length;
    drawer.replaceChildren(head, pick, line, el("div", "deck-end", [
      el("p", "deck-score", `${knew} / ${list.length}`),
      el("p", "", missed ? `Known this round. ${missed} ${missed === 1 ? "card comes" : "cards come"} first next time.` : "Known this round. No missed cards left in this set."),
      btn("Go again", () => start(topic), "main"),
    ]));
    drawer.querySelector(".btn.main").focus();
    return;
  }
  const was = get("cards", c.id);
  const card = btn("", flip, `card${open ? " is-open" : ""}`);
  card.innerHTML = open
    ? `<span class="card-small">${text(c.front)}</span><span class="card-back">${c.back.replace(/<(\/?)(div|p)/g, "<$1span")}</span>`
    : `<span class="card-small">${c.formula ? "Say the formula" : "Say it in your own words"}</span><span class="card-front">${text(c.front)}</span>`;
  drawer.replaceChildren(head, pick, line,
    el("p", "deck-count", `Card ${at + 1} of ${list.length}${was === "again" ? ", missed last time" : was === "knew" ? ", known last time" : ""}`),
    card,
    open ? el("div", "row deck-row", [btn("Not yet", () => grade("again"), "miss"), btn("I knew it", () => grade("knew"), "main")]) : el("div", "row deck-row", [btn("Flip the card", flip, "main")]),
    el("p", "keys", "**Space** flips, **1** not yet, **2** I knew it, **←** **→** move"));
  card.focus({ preventScroll: true });
};

drawer.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const other = e.target.closest("button") && !e.target.closest(".card");
  if (e.key === " " && !other) { e.preventDefault(); if (!e.repeat) flip(); }
  else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  else if (e.key === "1") grade("again");
  else if (e.key === "2") grade("knew");
});
// Firefox presses a button when Space comes up, not when it goes down
drawer.addEventListener("keyup", (e) => { if (e.key === " " && e.target.closest(".card")) e.preventDefault(); });
drawer.addEventListener("click", (e) => { if (e.target === drawer) drawer.close(); });

export const openDeck = (only = "all") => { drawer.showModal(); start(only); };
