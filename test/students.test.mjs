// The answers on /students/ come from formulas. Here the circuits are run step by step in time instead,
// and the two have to agree. The rest checks that every text renders and that known slips are caught.

import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const lib = { exports: {} };
new Function("module", "exports", fs.readFileSync(new URL("../assets/vendor/katex-0.19.3/katex.min.js", import.meta.url), "utf8"))(lib, lib.exports);
globalThis.katex = lib.exports;

const { BOOST, BUCK, INVERTER, buck, buckBoost, inverter } = await import("../students/values.js");
const { QUESTIONS, boxes, lessons } = await import("../students/questions.js");
const { UNITS, judge, parse } = await import("../students/check.js");
const { block, inline, text } = await import("../students/maths.js");

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${what}: ${a} against ${b}`);

/** One period of a regulator with ideal ripple: returns what a scope would show */
const scope = ({ k, f, L, C, up, down, load, feeds }) => {
  const N = 40000;
  const dt = 1 / f / N;
  const di = (up * k) / (f * L);
  const mean = feeds === "both" ? load : load / (1 - k);
  let i = mean - di / 2;
  let v = 0;
  const seen = { i: [], v: [], q: [] };
  for (let s = 0; s < N; s += 1) {
    const on = s < k * N;
    seen.i.push(i); seen.v.push(v); seen.q.push(on ? i : 0);
    v += (((feeds === "both" || !on ? i : 0) - load) * dt) / C;
    i += ((on ? up : -down) * dt) / L;
  }
  const span = (x) => x.reduce((m, y) => Math.max(m, y), -Infinity) - x.reduce((m, y) => Math.min(m, y), Infinity);
  return { dI: span(seen.i), dV: span(seen.v), peak: Math.max(...seen.q.filter((_, j) => j % 4 === 0), i), Is: seen.q.reduce((a, b) => a + b, 0) / N, back: i - (mean - di / 2) };
};

test("buck-boost problem against a run in time", () => {
  const x = buckBoost(BOOST);
  const s = scope({ ...BOOST, up: BOOST.Vs, down: -x.Va, load: BOOST.Ia, feeds: "off" });
  near(x.Va, -4, 1e-9, "Va");
  assert.ok(Math.abs(s.back) < 1e-3, "the current comes back to where it started");
  near(x.dI, s.dI, 2e-3, "ripple current");
  near(x.dVc, s.dV, 2e-2, "ripple voltage");
  near(x.Is, s.Is, 2e-3, "supply current");
  near(x.Ip, x.IL + s.dI / 2, 2e-3, "peak current");
  near((BOOST.Vs * BOOST.k) / (BOOST.f * x.LcExact) / 2, x.IL, 1e-9, "at the exact Lc the current touches zero");
});

test("buck problem against a run in time", () => {
  const x = buck(BUCK);
  const s = scope({ k: x.k, f: BUCK.f, L: x.L, C: x.C, up: BUCK.Vs - BUCK.Va, down: BUCK.Va, load: x.Ia, feeds: "both" });
  assert.ok(Math.abs(s.back) < 1e-3);
  near(s.dI, BUCK.dI, 2e-3, "L gives the ripple current on the sheet");
  near(s.dV, BUCK.dVc, 2e-3, "C gives the ripple voltage on the sheet");
  near((BUCK.Va * (1 - x.k)) / (BUCK.f * x.Lc) / 2, x.Ia, 1e-9, "at Lc the current touches zero");
  near(((BUCK.Vs * x.k * (1 - x.k)) / (8 * x.L * x.Cc * BUCK.f ** 2)) / 2, BUCK.Va, 1e-9, "at Cc the voltage touches zero");
});

test("RLC inverters against a run in time", () => {
  for (const R of [20, 10]) {
    const { L, C, f, Vs } = INVERTER;
    const x = inverter(R);
    const N = 20000;
    const dt = 1 / f / N;
    let [i, v, sum] = [0, 0, 0];
    const wave = [];
    for (let cycle = 0; cycle < 60; cycle += 1) {
      for (let s = 0; s < N; s += 1) {
        i += (((s < N / 2 ? Vs : -Vs) - R * i - v) / L) * dt;
        v += (i / C) * dt;
        if (cycle === 59) { sum += i * i; wave.push(i); }
      }
    }
    const Io = Math.sqrt(sum / N);
    const part = (g) => (2 / N) * wave.reduce((s, y, k) => s + y * g((2 * Math.PI * k) / N), 0);
    const [a, b] = [part(Math.sin), part(Math.cos)];
    near(x.I1, Math.hypot(a, b), 2e-3, "fundamental");
    near(x.lead, (Math.atan2(b, a) * 180) / Math.PI, 5e-3, "lead angle");
    near(x.Io, Io, 3e-3, "rms current");
    near(x.Po, Io * Io * R, 5e-3, "power");
    near(x.HF, Math.sqrt(2 * Io * Io - a * a - b * b) / Math.hypot(a, b), 1.5e-2, "harmonic factor");
    near(x.truePeak, Math.max(...wave), 2e-2, "real peak");
    near(x.tQ + x.tD, 1 / 120, 1e-9, "both times fill half a period");
  }
  const x = inverter(10);
  for (const [got, book] of [[x.I1, 18.1], [x.I01, 12.8], [x.HF, 0.1864], [x.Po, 1695], [x.Is, 7.7], [x.IQ, 9.2], [x.onDeg, 130.26]]) near(got, book, 5e-3, "textbook example");
});

test("answers: the right one passes in every unit, known slips don't", () => {
  for (const q of QUESTIONS) for (const p of q.parts) {
    assert.ok(p.points || p.curves || p.intervals || boxes(p).length, `${q.id}/${p.id}`);
    for (const f of boxes(p)) {
      const where = `${q.id}/${p.id} ${f.tex}`;
      for (const [unit, size] of Object.entries(UNITS[f.dim])) assert.ok(judge(f, String(Number((f.answer / size).toPrecision(4))), unit).ok, `${where} in ${unit}`);
      assert.ok(judge(f, String(Number((f.answer / Object.values(UNITS[f.dim])[0]).toPrecision(3))), Object.keys(UNITS[f.dim])[0]).ok, `${where} with 3 figures`);
      assert.ok(!judge(f, String(f.answer * 1.3), Object.keys(UNITS[f.dim])[0]).ok, where);
      for (const [value, why] of f.traps || []) {
        const said = judge(f, String(value / Object.values(UNITS[f.dim])[0]), Object.keys(UNITS[f.dim])[0]);
        assert.ok(!said.ok, `${where} accepts ${value}`);
        assert.equal(said.say, why, `${where} at ${value}`);
      }
    }
  }
  const Lc = QUESTIONS.find((q) => q.id === "buck").parts[3].fields[0];
  assert.match(judge(Lc, "5.83", "µH").say, /10\^\{3\}/);
  assert.match(judge(Lc, "5.83", "").say, /unit/);
  for (const [s, v] of [["5/12", 5 / 12], ["−4", -4], ["0,42", 0.42], ["4e-7", 4e-7], ["4x10^-7", 4e-7], [" .5 ", 0.5]]) assert.equal(parse(s), v, s);
  for (const s of ["", "abc", "1/0", "1/2/3", "4 V"]) assert.equal(parse(s), null, s);
});

test("every text renders, and the list is the four questions of the sheets", () => {
  assert.deepEqual(QUESTIONS.map((q) => [q.id, q.marks, q.parts.length]), [["buck-boost", 10, 5], ["bridge-resistive", 5, 3], ["buck", 6, 4], ["bridge-rlc", 20, 9]]);
  for (const q of QUESTIONS) {
    if (q.sheet.items.length) assert.equal(q.sheet.items.length, q.parts.length, `${q.id}: one part for each item`);
    for (const s of lessons(q)) assert.ok(s.label && s.title && s.why.length && s.steps.length, `${q.id} ${s.label}`);
  }
  const BLOCK = new Set(["steps"]);
  const INLINE = new Set(["tex", "pre", "post", "mark"]);
  const walk = (o, key) => {
    if (typeof o === "string") {
      assert.ok(!/undefined|NaN/.test(o), o);
      if (BLOCK.has(key)) block(o); else if (INLINE.has(key)) inline(o); else { text(o); assert.ok(!/[\^\\]|sqrt/.test(o.replace(/\$[^$]*\$/g, "")), `raw maths in: ${o}`); }
    } else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, Array.isArray(o) ? key : k);
  };
  walk(QUESTIONS);
});

test("the model text of the bridge question has every point the check looks for", () => {
  for (const p of QUESTIONS[1].parts.filter((x) => x.points)) {
    const plain = [...p.model, ...p.steps].join(" ").replace(/[$_{}\\]/g, "");
    for (const [point, find] of p.points) assert.ok(find.test(plain), point);
  }
});
