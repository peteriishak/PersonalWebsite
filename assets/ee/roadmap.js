// The map: pick a subcourse to see what comes before it, what it opens, and its topics.

const $ = (s, from = document) => from.querySelector(s);
const $$ = (s, from = document) => [...from.querySelectorAll(s)];
const [map, panel, tools] = [$(".map"), $(".map-panel"), $(".map-tools")];
const wires = $$(".map-wires path");
const wide = matchMedia("(min-width: 1000px)");
tools.hidden = false;
panel.hidden = true;

const paint = (id) => {
  map.classList.toggle("has-pick", Boolean(id));
  const back = new Set();
  const collect = (to) => wires.filter((w) => w.dataset.to === to).forEach((w) => { back.add(w); collect(w.dataset.from); });
  collect(id);
  const next = new Set(wires.filter((w) => w.dataset.from === id));
  wires.forEach((w) => { w.classList.toggle("is-before", back.has(w)); w.classList.toggle("is-after", next.has(w)); });
  const before = new Set([...back].map((w) => w.dataset.from));
  const after = new Set([...next].map((w) => w.dataset.to));
  $$(".map-node").forEach((n) => {
    const k = n.dataset.node;
    n.classList.toggle("is-pick", k === id);
    n.classList.toggle("is-before", before.has(k));
    n.classList.toggle("is-after", after.has(k));
  });
  // later paths are drawn on top
  [...back, ...next].forEach((w) => w.parentNode.append(w));
};
let pick = "";
const choose = (id) => {
  pick = id;
  paint(id);
  panel.hidden = !id;
  $$(".map-node").forEach((n) => (n.dataset.node === id ? n.setAttribute("aria-current", "true") : n.removeAttribute("aria-current")));
  if (!id) return;
  const item = document.getElementById(`map-${id}`);
  const body = $(".sb-body", item).cloneNode(true);
  const list = document.createElement("ul");
  list.className = "map-topics";
  $$(".topics li > span:first-child", item).forEach((t) => { const li = document.createElement("li"); li.textContent = t.textContent; list.append(li); });
  $(".sb-topics", body).replaceChildren(list, $(".ties", body), $(".btn-second", body));
  const h = document.createElement("h2");
  h.innerHTML = $(".sb-name", item).innerHTML;
  $(".sb-text", body).prepend(h);
  panel.replaceChildren(body);
};
map.addEventListener("click", (e) => {
  const n = e.target.closest(".map-node");
  if (!n || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  choose(n.dataset.node === pick ? "" : n.dataset.node);
});
map.addEventListener("pointerover", (e) => { const n = e.target.closest(".map-node"); if (n && e.pointerType === "mouse") paint(n.dataset.node); });
map.addEventListener("pointerleave", () => paint(pick));
panel.addEventListener("click", (e) => { const a = e.target.closest("[data-sub]"); if (a) { e.preventDefault(); choose(a.dataset.sub); } });

const view = (v) => {
  $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== v; });
  $$("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
  $(".map-fold").hidden = v !== "list";
  $(".map-hint").hidden = v !== "map";
};
$$("[data-view]").forEach((b) => b.addEventListener("click", () => view(b.dataset.view)));
$$("[data-fold]").forEach((b) => b.addEventListener("click", () => $$(".sb").forEach((d) => { d.open = b.dataset.fold === "open"; })));
const fit = () => { view(wide.matches ? "map" : "list"); $("[data-view=map]").parentNode.hidden = !wide.matches; };
wide.addEventListener("change", fit);
fit();
