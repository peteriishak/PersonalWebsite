// The roadmap has to be in a possible order, the figures have to obey the circuit laws, and every answer is worked out again here.

import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import { MACROS } from "../assets/ee/lib/format.js";
import { solve } from "../assets/ee/lib/solve.js";
import { GIVEN, PULSE, SHAPES, area } from "../assets/ee/figs/charge-and-current.js";
import { FOUR, absorbed } from "../assets/ee/figs/voltage-and-power.js";
import { CURVES, RHO } from "../assets/ee/figs/ohms-law.js";
import { bench } from "../assets/ee/figs/kirchhoffs-current-law.js";
import { loopVolts, potentialAt, twoLoops } from "../assets/ee/figs/kirchhoffs-voltage-law.js";
import { BOOKS, COURSES, LESSONS, LEVELS, SUBS, booksOf, lessonsOf, subById, usedBy } from "../scripts/ee/data.mjs";
import { ANIMALS } from "../scripts/ee/animals.mjs";
import { LESSON_ART } from "../scripts/ee/art.mjs";
import { CONTENT } from "../scripts/ee/lessons.mjs";

const root = new URL("../", import.meta.url);
const near = (a, b, what = "", tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${what}: ${a} against ${b}`);
const lib = { exports: {} };
new Function("module", "exports", fs.readFileSync(new URL("assets/vendor/katex-0.19.3/katex.min.js", root), "utf8"))(lib, lib.exports);

test("the roadmap can be studied in order", () => {
  assert.deepEqual(COURSES.map((c) => c.name), ["Circuit Theory", "Electromagnetics", "Electronics", "Mathematics", "Signals and Systems", "Software"]);
  assert.equal(LEVELS.length, 5);
  assert.equal(new Set(SUBS.map((s) => s.id)).size, SUBS.length);
  for (const s of SUBS) {
    assert.ok(LEVELS.some((l) => l.n === s.level) && COURSES.some((c) => c.slug === s.course) && s.topics.length, s.id);
    for (const n of s.needs) assert.ok(subById.get(n).level < s.level, `${s.id} needs ${n}`);
    for (const b of booksOf(s)) assert.ok(BOOKS[b], `${s.id} uses ${b}`);
  }
  for (const id of Object.keys(BOOKS)) assert.ok(usedBy(id).length && COURSES.some((c) => c.slug === BOOKS[id].home), id);
});

test("every ready lesson has its text, its figures and its page, and the others have none", () => {
  LESSONS.forEach((l, i) => assert.equal(l.n, i + 1));
  assert.equal(SUBS.reduce((n, s) => n + lessonsOf(s.id).length, 0), LESSONS.length);
  const ready = LESSONS.filter((l) => l.slug);
  assert.deepEqual(ready.map((l) => l.slug), Object.keys(CONTENT));
  const order = fs.readFileSync(new URL("assets/ee/ee.js", root), "utf8");
  for (const l of ready) {
    const code = fs.readFileSync(new URL(`assets/ee/figs/${l.slug}.js`, root), "utf8");
    const mounted = /mount\(\{([\s\S]*?)\}\)/.exec(code)[1];
    for (const f of [...CONTENT[l.slug].parts.map((p) => p.fig), "problem"]) assert.match(mounted, new RegExp(`\\b${f}\\b`), `${l.slug} ${f}`);
    const html = fs.readFileSync(new URL(`ee/circuit-theory/${l.slug}/index.html`, root), "utf8");
    assert.ok(!/katex-error|undefined|NaN/.test(html), l.slug);
    assert.ok(order.includes(`"${l.slug}"`));
  }
});

test("every course and subcourse has its own animal, and every ready lesson its drawing", () => {
  assert.deepEqual(Object.keys(ANIMALS).sort(), [...COURSES.map((c) => c.slug), ...SUBS.map((s) => s.id)].sort());
  assert.equal(new Set(Object.values(ANIMALS).map(([name]) => name)).size, Object.keys(ANIMALS).length);
  for (const id of Object.keys(ANIMALS)) assert.ok(fs.existsSync(new URL(`assets/ee/animals/${id}.webp`, root)), id);
  assert.deepEqual(Object.keys(LESSON_ART), Object.keys(CONTENT));
});

test("links between the pages lead somewhere, and no book is offered as a file", () => {
  const pages = fs.readdirSync(new URL("ee/", root), { recursive: true }).filter((f) => f.endsWith("index.html"));
  assert.equal(pages.length, 3 + COURSES.length + Object.keys(CONTENT).length);
  for (const p of pages) {
    const html = fs.readFileSync(new URL(`ee/${p}`, root), "utf8");
    assert.ok(!/\.pdf|\u2014/i.test(html.replace(/<script[\s\S]*?<\/script>/g, "")), p);
    for (const [, href] of html.matchAll(/href="(\/ee\/[^"]*|#[^"]+)"/g)) {
      const [path, id] = href.split("#");
      const target = path ? fs.readFileSync(new URL(`.${path}index.html`, root), "utf8") : html;
      if (id && id !== "top") assert.ok(target.includes(`id="${id}"`), `${p} links to ${href}`);
    }
  }
});

test("every formula in the lessons renders", () => {
  const walk = (x, out = []) => { if (typeof x === "string") out.push(x); else if (x && typeof x === "object") Object.values(x).forEach((y) => walk(y, out)); return out; };
  const show = (tex) => assert.doesNotThrow(() => lib.exports.renderToString(tex, { macros: { ...MACROS }, strict: "error" }), tex);
  for (const c of Object.values(CONTENT)) {
    for (const s of walk(c)) {
      const bits = s.split("$");
      assert.equal(bits.length % 2, 1, s);
      bits.filter((_, i) => i % 2).forEach(show);
    }
    [...c.problem.steps.map((x) => x[1]), ...c.sums.map((x) => x[0])].forEach(show);
  }
});

test("the solver keeps charge and energy", () => {
  const parts = [
    { id: "V", type: "V", from: "a", to: "0", value: 12 }, { id: "R1", type: "R", from: "a", to: "b", value: 3 }, { id: "R2", type: "R", from: "b", to: "0", value: 7 },
    { id: "R3", type: "R", from: "b", to: "c", value: 5 }, { id: "I", type: "I", from: "0", to: "c", value: 2 }, { id: "R4", type: "R", from: "c", to: "0", value: 11 }];
  const { part } = solve(parts, "0");
  for (const n of ["a", "b", "c", "0"]) near(parts.reduce((s, p) => s + (p.from === n ? part[p.id].i : 0) - (p.to === n ? part[p.id].i : 0), 0), 0, `KCL at ${n}`);
  near(Object.values(part).reduce((s, p) => s + p.p, 0), 0, "power");
  near(part.V.v - part.R1.v - part.R2.v, 0, "KVL");
  assert.throws(() => solve([{ id: "V", type: "V", from: "a", to: "0", value: 10 }, { id: "W", type: "V", from: "a", to: "0", value: 6 }], "0"));
});

test("lesson 1: slopes and areas", () => {
  for (const [k, s] of Object.entries(SHAPES)) for (const t of [0.1, 0.4, 0.9, 1.7]) near((s.q(t + 1e-5) - s.q(t - 1e-5)) / 2e-5, s.i(t), k, 1e-6);
  near(area(0, 6), 2 + 8 + (4 * (4 / 3)) / 2 - (2 * (2 / 3)) / 2 - 2, "area");
  near(area(0.5, 2.5), 7.5, "area shown first");
  assert.equal(PULSE.length, 5);
  const slope = GIVEN.slice(1).map(([t, q], i) => (q - GIVEN[i][1]) / (t - GIVEN[i][0]));
  assert.deepEqual(slope, [40, 0, -20]);
});

test("lesson 2: signs and the power balance", () => {
  assert.deepEqual([absorbed(4, 3, true, true), absorbed(4, 3, false, true), absorbed(4, 3, true, false), absorbed(4, 3, false, false)], [12, -12, -12, 12]);
  assert.deepEqual(FOUR.map((x) => x.k * x.v * x.i), [-72, 30, 56, -14]);
  assert.equal(FOUR.reduce((s, x) => s + x.k * x.v * x.i, 0), 0);
});

test("lesson 3: resistance and curves", () => {
  near((RHO.copper * 20) / 1.5e-6, 0.22933, "20 m of copper", 1e-4);
  assert.ok(RHO.carbon / RHO.copper > 2000);
  for (const s of [-1, -0.3, 0.2, 0.9]) near(CURVES.resistor(s)[0] / CURVES.resistor(s)[1], 0.12, "120 ohm");
  const [low, high] = [CURVES.diode(0.02), CURVES.diode(1)];
  assert.ok(low[0] > 0.6 && high[0] < 0.8 && CURVES.diode(-1)[1] < 0, "diode turns on near 0.7 V");
});

test("lessons 4 and 5: the circuits on the page", () => {
  const b = bench(12, 1.5).part;
  for (const [id, i] of [["R4", 1.5], ["R6", 1], ["R3", 2]]) near(b[id].i, i, id);
  for (let V = 0; V <= 24; V += 3) for (let I = 0; I <= 4; I += 0.5) { const p = bench(V, I).part; near(p.R4.i + I, p.R6.i + p.R3.i, "node b"); }
  const { v } = loopVolts(12, [1, 2, 3]);
  assert.deepEqual(v, [2, 4, 6]);
  near(potentialAt(4, 12, v), 0, "back where it began");
  near(potentialAt(1, 12, v), 12, "after the source");
  const t = twoLoops(12, 4).part;
  assert.deepEqual(["R1", "R2", "R3"].map((k) => Math.round(t[k].v * 1e9) / 1e9), [5, 3, 7]);
  const node = solve([{ id: "I", type: "I", from: "0", to: "a", value: 5 }, ...[2, 4, 12].map((value) => ({ id: `R${value}`, type: "R", from: "a", to: "0", value }))], "0");
  near(node.node.a, 6, "solved problem of lesson 4");
  const loop = solve([{ id: "A", type: "V", from: "a", to: "0", value: 24 }, { id: "R4", type: "R", from: "a", to: "b", value: 4 }, { id: "B", type: "V", from: "b", to: "c", value: 6 }, { id: "R5", type: "R", from: "c", to: "0", value: 5 }], "0").part;
  near(loop.R4.i, 2, "solved problem of lesson 5");
  assert.deepEqual([loop.A.p, loop.B.p, loop.R4.p, loop.R5.p].map(Math.round), [-48, 12, 16, 20]);
});

test("the questions", () => {
  const WORKED = {
    "charge-and-current": [1.5 * 2 * 60, "To the right", 10 * 2 + 2],
    "voltage-and-power": [60 / 12, "Supplies 18 W", (1.5 * 40) / 60],
    "ohms-law": [(9 / 1800) * 1000, "The flatter line", "The same"],
    "kirchhoffs-current-law": [7 + 2 - 4, "One", "40 mA leaves"],
    "kirchhoffs-voltage-law": [20 - 5 - 8, "This circuit can't exist", ((9 - 2) / 350) * 1000],
  };
  const places = new Set();
  for (const [slug, answers] of Object.entries(WORKED)) CONTENT[slug].quiz.forEach((q, i) => {
    if (q.options) { assert.equal(q.options[q.right][0], answers[i]); assert.match(q.options[q.right][1], /^Right\./); places.add(q.right); return; }
    near(q.answer, answers[i], slug);
    for (const [slip] of q.slips) assert.ok(Math.abs(slip - q.answer) > 0.02 * Math.abs(q.answer), `${slug}: slip ${slip} is too close to the answer`);
  });
  assert.equal(places.size, 3, "the right option isn't always in the same place");
});
