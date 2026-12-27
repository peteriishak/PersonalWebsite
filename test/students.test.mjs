// The answers on /students/ come from formulas. Here the circuits are run step by step in time instead,
// and the two have to agree. The rest checks that every text renders and that known slips are caught.

import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const lib = { exports: {} };
new Function("module", "exports", fs.readFileSync(new URL("../assets/vendor/katex-0.19.3/katex.min.js", import.meta.url), "utf8"))(lib, lib.exports);
globalThis.katex = lib.exports;

const { BOOST, BUCK, INVERTER, buck, buckBoost, inverter, onOff, phase } = await import("../students/values.js");
const { QUESTIONS, TOPICS } = await import("../students/questions.js");
const { DEFINITIONS, FORMULAS } = await import("../students/formulas.js");
const { UNITS, judge, parse } = await import("../students/check.js");
const { blanks, block, cloze, text, whole } = await import("../students/maths.js");

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${what}: ${a} against ${b}`);
const rms = (f, n = 20000) => Math.sqrt(Array.from({ length: n }, (_, i) => f((i + 0.5) / n) ** 2).reduce((a, b) => a + b, 0) / n);

test("AC choppers: rms of the drawn waveforms", () => {
  const sine = (t) => Math.SQRT2 * Math.sin(2 * Math.PI * t);
  for (const [n, m] of [[1, 3], [3, 2], [5, 1]]) near(onOff(n, m).vo, rms((x) => { const t = x * (n + m); return t < n ? sine(t) : 0; }), 1e-3, `on-off ${n}/${m}`);
  for (const a of [15, 60, 90, 150]) {
    near(phase(a).vo, rms((x) => ((x * 360) % 180 >= a ? sine(x) : 0)), 2e-3, `full-wave ${a}`);
    const cut = (x) => (x >= 0.5 || x * 360 >= a ? sine(x) : 0);
    near(phase(a, true).vo, rms(cut), 2e-3, `half-wave ${a}`);
    near(phase(a, true).dc, Array.from({ length: 20000 }, (_, i) => cut((i + 0.5) / 20000)).reduce((s, v) => s + v, 0) / 20000, 5e-3, `half-wave average ${a}`);
  }
});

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
  for (const q of QUESTIONS) for (const p of q.verify) {
    assert.ok(p.points || p.fields, `${q.id}/${p.id}`);
    for (const f of p.fields || []) {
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
  const Lc = QUESTIONS.find((q) => q.id === "buck-problem").verify[3].fields[0];
  assert.match(judge(Lc, "5.83", "µH").say, /10\^\{3\}/);
  assert.match(judge(Lc, "5.83", "").say, /unit/);
  for (const [s, v] of [["5/12", 5 / 12], ["−4", -4], ["0,42", 0.42], ["4e-7", 4e-7], ["4x10^-7", 4e-7], [" .5 ", 0.5]]) assert.equal(parse(s), v, s);
  for (const s of ["", "abc", "1/0", "1/2/3", "4 V"]) assert.equal(parse(s), null, s);
});

test("every formula and text renders, and the list is the seven questions", () => {
  assert.deepEqual(QUESTIONS.map((q) => q.id), ["ac-choppers", "bridge-resistive", "buck-theory", "buck-boost", "buck-problem", "rlc-20", "rlc-10"]);
  const used = new Set(QUESTIONS.flatMap((q) => q.recall));
  assert.deepEqual([...used].sort(), Object.keys(FORMULAS).sort(), "each formula belongs to a question");
  assert.deepEqual([...new Set(QUESTIONS.flatMap((q) => q.defs))].sort(), Object.keys(DEFINITIONS).sort());
  for (const f of Object.values(FORMULAS)) {
    assert.ok(blanks(f.tex) > 0, f.name);
    block(whole(f.tex));
    const hidden = cloze(f.tex, new Set());
    assert.equal((hidden.match(/data-blank/g) || []).length, blanks(f.tex), f.name);
    text(f.name); text(f.say);
  }
  for (const s of Object.values(DEFINITIONS).flat()) text(s);
  const TEX = new Set(["tex", "uses", "steps", "given", "convert"]);
  const walk = (o, key) => {
    if (typeof o === "string") {
      assert.ok(!/undefined|NaN/.test(o), o);
      if (TEX.has(key)) block(o); else { text(o); assert.ok(!/[\^\\]|sqrt/.test(o.replace(/\$[^$]*\$/g, "")), `raw maths in: ${o}`); }
    } else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, Array.isArray(o) ? key : k);
  };
  walk(QUESTIONS);
  assert.ok(QUESTIONS.every((q) => q.topic in TOPICS));
});
