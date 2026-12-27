// Text and maths. Text is plain with $TeX$ and **bold** in it. A formula marks what can be hidden with ⟦ ⟧.

const MACROS = { "\\u": "\\,\\mathrm{#1}", "\\uH": "\\,\\mu\\mathrm{H}", "\\uF": "\\,\\mu\\mathrm{F}", "\\us": "\\,\\mu\\mathrm{s}" };
const kept = new Map();
const render = (tex, displayMode) => {
  const key = `${displayMode}${tex}`;
  if (!kept.has(key)) {
    kept.set(key, globalThis.katex.renderToString(tex, {
      displayMode, macros: { ...MACROS }, throwOnError: true, strict: (code) => (code === "htmlExtension" ? "ignore" : "warn"), trust: (c) => c.command === "\\htmlData",
    }));
  }
  return kept.get(key);
};
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const inline = (tex) => render(tex, false);
export const block = (tex) => `<div class="eq">${render(tex, true)}</div>`;
export const text = (s) => s.split(/\$([^$]+)\$/).map((part, i) => (i % 2 ? inline(part) : escape(part).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"))).join("");

export const blanks = (tex) => (tex.match(/⟦/g) || []).length;
export const whole = (tex) => tex.replace(/⟦/g, "{").replace(/⟧/g, "}");
/** The formula with its blanks. `open` holds the numbers of those already shown. */
export const cloze = (tex, open) => {
  let i = -1;
  return block(tex.replace(/⟦([^⟧]*)⟧/g, (_, inside) => {
    i += 1;
    return open.has(i) ? `\\htmlData{open=${i}}{${inside}}` : `\\htmlData{blank=${i}}{\\;?\\;}`;
  }));
};

/** A number for a formula: 3 significant figures unless asked, never as 1e-7 */
export const num = (v, figures = 3) => {
  const s = Number(v.toPrecision(figures));
  return Math.abs(s) >= 1e4 ? String(Math.round(s)) : String(s);
};
