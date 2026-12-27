import { text } from "./maths.js";

/** el("p", "note", "text with $maths$") or el("div", "row", [nodes and strings]) */
export const el = (tag, cls = "", inside = []) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  for (const c of [inside].flat()) {
    if (c === null || c === undefined || c === false) continue;
    if (typeof c === "string") node.insertAdjacentHTML("beforeend", text(c));
    else node.append(c);
  }
  return node;
};
export const html = (tag, cls, s) => { const node = el(tag, cls); node.innerHTML = s; return node; };
export const btn = (label, on, cls = "") => {
  const b = el("button", cls === "chip" || cls.startsWith("card") ? cls : `btn ${cls}`.trim(), label);
  b.type = "button";
  b.addEventListener("click", on);
  return b;
};
