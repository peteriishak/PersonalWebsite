// Helpers shared by the tools.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const trim = (n, digits = 3) => String(Number(n.toPrecision(digits)));

/** 4700, "Ω" -> "4.7 kΩ" */
export const si = (value, unit, digits = 3) => {
  if (!Number.isFinite(value)) return "not possible";
  if (value === 0) return `0 ${unit}`;
  const steps = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]];
  const rounded = Number(value.toPrecision(digits));
  // Nobody writes 470 mΩ on a resistor
  if (unit === "Ω" && Math.abs(rounded) < 1) return `${rounded} Ω`;
  const [size, prefix] = steps.find(([s]) => Math.abs(rounded) >= s * 0.999999) || steps.at(-1);
  return `${trim(rounded / size, digits)} ${prefix}${unit}`;
};

/** "4.7k", "4k7", "220", "1M", "0.5" -> ohms, or NaN */
export const parseOhms = (text) => {
  const s = String(text).trim().replace(/\s|ohms?|Ω|Ω/gi, "").replace(",", ".");
  let m = /^(\d*\.?\d+|\d+\.)([kmgr]?)$/i.exec(s);
  const size = (p) => ({ "": 1, r: 1, R: 1, k: 1e3, K: 1e3, m: 1e6, M: 1e6, g: 1e9, G: 1e9 })[p];
  if (m) return Number(m[1]) * size(m[2]);
  m = /^(\d+)([kmgr])(\d+)$/i.exec(s);
  return m ? Number(`${m[1]}.${m[3]}`) * size(m[2]) : NaN;
};

const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
export const series = (name, from, to) => {
  const out = [];
  for (let e = -2; e < 8; e += 1) for (const b of name === "E12" ? E12 : E24) out.push(Number((b * 10 ** e).toPrecision(2)));
  return out.filter((v) => v >= from * 0.999 && v <= to * 1.001);
};
export const nextUp = (value, name = "E12") => series(name, 0.1, 1e8).find((v) => v >= value * 0.9999);
export const nearest = (value, name = "E24") =>
  series(name, 0.1, 1e8).reduce((a, b) => (Math.abs(b - value) < Math.abs(a - value) ? b : a));

/** Reads a number box joined to a unit list. Returns NaN when it is empty. */
export const measure = (input) => {
  if (input.value.trim() === "") return NaN;
  const unit = input.parentElement.querySelector("select");
  return Number(input.value) * (unit ? Number(unit.value) : 1);
};

/** Buttons that act like a choice of one. */
export const segmented = (root, onChange) => {
  const buttons = $$("button", root);
  const set = (value) => buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === value)));
  buttons.forEach((b) => b.addEventListener("click", () => { set(b.dataset.value); onChange(b.dataset.value); }));
  return set;
};

export const size = (bytes) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

export const download = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = el("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

export const copy = async (button, text) => {
  const before = button.dataset.label || button.textContent;
  button.dataset.label = before;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch (_) {
    button.textContent = "Couldn't copy";
  }
  clearTimeout(button.timer);
  button.timer = setTimeout(() => { button.textContent = before; }, 1600);
};

/** A drop area that also opens the file picker. */
export const dropzone = (zone, onFiles) => {
  const input = $("input[type=file]", zone);
  input.addEventListener("change", () => { onFiles([...input.files]); input.value = ""; });
  const stop = (e) => e.preventDefault();
  addEventListener("dragover", stop);
  addEventListener("drop", stop);
  zone.addEventListener("dragover", () => zone.classList.add("is-over"));
  zone.addEventListener("dragleave", () => zone.classList.remove("is-over"));
  zone.addEventListener("drop", (e) => { zone.classList.remove("is-over"); onFiles([...e.dataTransfer.files]); });
};
