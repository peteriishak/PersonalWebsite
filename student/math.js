// Exact fractions, straight lines, and the small notation used to write maths in the lessons.
// Nothing here touches the page, so the tests can load it too.

/* ------------------------------------------------------------- fractions */

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** A fraction in lowest terms with a positive denominator: fr(4, -6) is -2/3. */
export const fr = (n, d = 1) => {
  if (!d) throw new Error("A fraction can't have 0 below the line");
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g + 0, d: (s * d) / g };
};
export const add = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => fr(a.n * b.n, a.d * b.d);
export const div = (a, b) => fr(a.n * b.d, a.d * b.n);
export const neg = (a) => fr(-a.n, a.d);
export const val = (a) => a.n / a.d;
export const eq = (a, b) => Boolean(a?.d && b?.d) && a.n === b.n && a.d === b.d;
export const isInt = (a) => a.d === 1;

/** Reads what a student types: "3", "-2/3", "٤", "0.5", "− 1". Anything else is null. */
export const parse = (text) => {
  const s = String(text).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[−–—]/g, "-").replace(/[،,٫]/g, ".").replace(/\s|\+/g, "");
  let m = /^(-?)(\d{1,5})\/(-?)(\d{1,5})$/.exec(s);
  if (m) return Number(m[4]) ? fr((m[1] ? -1 : 1) * (m[3] ? -1 : 1) * Number(m[2]), Number(m[4])) : null;
  m = /^(-?)(\d{0,5})(?:\.(\d{1,4}))?$/.exec(s);
  if (!m || !(m[2] || m[3])) return null;
  const tens = 10 ** (m[3] || "").length;
  return fr((m[1] ? -1 : 1) * (Number(m[2] || 0) * tens + Number(m[3] || 0)), tens);
};

/* ----------------------------------------------------------------- lines */

// A line is { m, c } for y = mx + c, or { x } when it is vertical.
export const line = (m, c) => ({ m, c });
export const vertical = (x) => ({ x });
export const isVertical = (l) => !l.m;

/** The slope from A to B, or null when the line is vertical. */
export const slope = ([x1, y1], [x2, y2]) => (x1 === x2 ? null : fr(y2 - y1, x2 - x1));
export const through = (a, b) => {
  const m = slope(a, b);
  return m ? withSlope(m, a) : vertical(fr(a[0]));
};
export const withSlope = (m, [x, y]) => line(m, sub(fr(y), mul(m, fr(x))));
export const yAt = (l, x) => add(mul(l.m, fr(x)), l.c);
export const onLine = (l, [x, y]) => (isVertical(l) ? eq(l.x, fr(x)) : eq(yAt(l, x), fr(y)));
export const xCut = (l) => (isVertical(l) ? l.x : l.m.n ? neg(div(l.c, l.m)) : null);
export const yCut = (l) => (isVertical(l) ? null : l.c);
/** "same", "parallel", "perpendicular" or "neither" */
export const relation = (a, b) => {
  if (isVertical(a) && isVertical(b)) return eq(a.x, b.x) ? "same" : "parallel";
  if (isVertical(a) || isVertical(b)) return (isVertical(a) ? b : a).m.n === 0 ? "perpendicular" : "neither";
  if (eq(a.m, b.m)) return eq(a.c, b.c) ? "same" : "parallel";
  return eq(mul(a.m, b.m), fr(-1)) ? "perpendicular" : "neither";
};
export const crossing = (a, b) => {
  if (["same", "parallel"].includes(relation(a, b))) return null;
  if (isVertical(a)) return [a.x, add(mul(b.m, a.x), b.c)];
  if (isVertical(b)) return crossing(b, a);
  const x = div(sub(b.c, a.c), sub(a.m, b.m));
  return [x, add(mul(a.m, x), a.c)];
};
/** Whole numbers A, B, C with Ax + By = C, no common factor, and A above 0 (or B, when A is 0). */
export const standard = (l) => {
  if (isVertical(l)) return [l.x.d, 0, l.x.n];
  const k = (l.m.d * l.c.d) / gcd(l.m.d, l.c.d);
  let abc = [-l.m.n * (k / l.m.d), k, l.c.n * (k / l.c.d)];
  const g = gcd(gcd(abc[0], abc[1]), abc[2]);
  const s = abc[0] < 0 || (abc[0] === 0 && abc[1] < 0) ? -1 : 1;
  return abc.map((v) => (s * v) / g + 0);
};
export const fromStandard = (a, b, c) => (b ? line(fr(-a, b), fr(c, b)) : vertical(fr(c, a)));

/* -------------------------------------------------- writing it as maths */

// The notation: letters are italic, - and * become real signs, x_1 is a subscript, {a|b} is a fraction,
// and [x:...] [y:...] [2:...] give a part the colour of x, of y, or of the second line.
// In a sentence, maths goes between two $ signs and **bold** works as usual.

/** A number in that notation: 3, -3, {2|3}, -{2|3} */
export const S = (a) => (a.d === 1 ? String(a.n) : `${a.n < 0 ? "-" : ""}{${Math.abs(a.n)}|${a.d}}`);
/** The same with brackets when it is negative, for putting after another sign */
export const P = (a) => (a.n < 0 ? `(${S(a)})` : S(a));
export const n = (v) => S(fr(v));
export const p = (v) => P(fr(v));
export const pt = (x, y) => `(${typeof x === "object" ? S(x) : x}, ${typeof y === "object" ? S(y) : y})`;
/** 1 and "x" is x, -1 is -x, 2/3 is {2|3}x */
export const times = (a, letter = "x") => (a.d === 1 && Math.abs(a.n) === 1 ? (a.n < 0 ? "-" : "") + letter : S(a) + letter);
/** " + 3" or " - 3", and nothing for 0 */
export const plus = (a, show = (v) => S(v)) => (a.n === 0 ? "" : ` ${a.n < 0 ? "-" : "+"} ${show(a.n < 0 ? neg(a) : a)}`);

const same = (s) => s;
const right = (l, cy) => (l.m.n === 0 ? cy(S(l.c)) : times(l.m) + (l.c.n ? plus(l.c, (v) => cy(S(v))) : ""));
/** y = 2x + 3, y = 3 or x = 2. With `colour`, c takes the colour of y. */
export const eqLine = (l, colour = false) => (isVertical(l) ? `x = ${S(l.x)}` : `y = ${right(l, colour ? (s) => `[y:${s}]` : same)}`);
/** y - 3 = 2(x - 1), with the signs already tidied: y + 3 = 2(x + 1) */
export const eqPoint = (m, [x, y]) => {
  const inside = `x${plus(fr(-x))}`;
  const k = m.n === 0 ? "0" : m.d === 1 && Math.abs(m.n) === 1 ? (m.n < 0 ? "-" : "") : S(m);
  return `y${plus(fr(-y))} = ${m.n === 0 ? "0" : x === 0 ? times(m) : k ? `${k}(${inside})` : inside}`;
};
export const eqStandard = (a, b, c) => {
  const first = a ? times(fr(a)) : "";
  const second = b ? (first ? plus(fr(b), (v) => times(v, "y")) : times(fr(b), "y")) : "";
  return `${first}${second} = ${c}`;
};

/* ------------------------------------------------------ notation to HTML */

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SIGNS = { "-": "−", "*": "×" };

const until = (s, i, stops) => {
  let depth = 0;
  for (; i < s.length; i += 1) {
    if (depth === 0 && stops.includes(s[i])) return i;
    if ("{[".includes(s[i])) depth += 1;
    if ("}]".includes(s[i])) depth -= 1;
  }
  throw new Error(`Unfinished maths: ${s}`);
};
const render = (s) => {
  let out = "";
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c === "{") {
      const bar = until(s, i + 1, "|");
      const end = until(s, bar + 1, "}");
      out += `<span class="fr"><span>${render(s.slice(i + 1, bar))}</span><span>${render(s.slice(bar + 1, end))}</span></span>`;
      i = end;
    } else if (c === "[") {
      const end = until(s, i + 1, "]");
      out += `<span class="c-${s[i + 1]}">${render(s.slice(i + 3, end))}</span>`;
      i = end;
    } else if (c === "_") {
      out += `<sub>${esc(s[i + 1])}</sub>`;
      i += 1;
    } else if (/[A-Za-z]/.test(c)) out += `<i>${c}</i>`;
    else out += SIGNS[c] || esc(c);
  }
  return out;
};
/** The same maths as plain text, for screen readers and for comparing answers. */
export const plain = (s) => {
  let out = s;
  for (let before = ""; before !== out;) {
    before = out;
    out = out.replace(/\[\w:([^[\]]*)\]/g, "$1").replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, a, b) => {
      const wrap = (v) => (/^[\w.]*$/.test(v) ? v : `(${v})`);
      return `${wrap(a)}/${wrap(b)}`;
    });
  }
  return out.replace(/-/g, "−").replace(/\*/g, "×").replace(/_(\w)/g, "$1");
};

export const math = (s) => `<bdi class="m" dir="ltr" role="math" aria-label="${esc(plain(s)).replace(/"/g, "&quot;")}"><span aria-hidden="true">${render(s)}</span></bdi>`;
/** A sentence with maths in it, to HTML */
export const t = (s) => {
  // A full stop or a comma stays on the same line as the maths before it, and so does "و" with the maths after it
  const tied = s.replace(/(\sو ?)?(\$[^$]*\$)([.،؛:؟!)]*)/g, (_, and = "", m, end) => (and || end ? `${and && " "}\u0001${and.slice(1)}${m}${end}\u0002` : m));
  return tied.split("$").map((part, i) => (i % 2 ? math(part) : esc(part))).join("")
    .replace(/\u0001/g, '<span class="tied">').replace(/\u0002/g, "</span>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
};
