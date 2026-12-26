// The exercises in /student/ make up their own numbers. These tests make thousands of them and work out each
// answer again from the words of the question, without the code that made it.

import assert from "node:assert/strict";
import { test } from "node:test";

import { crossing, eqLine, eqPoint, eqStandard, fr, line, parse, plain, relation, standard, t, val, vertical } from "../student/math.js";
import { SETS, finalQuestions, lessonQuestions } from "../student/questions.js";

const near = (a, b) => Math.abs(a - b) < 1e-9;
/** Reads "2x + 3y = 6", "y = -{1|2}x + 4" or "3y = 6x - 9" as numbers, by trying it at three points: Ax + By = C */
const read = (s) => {
  const js = s.replace(/\[\w:([^\]]*)\]/g, "$1").replace(/\{([^|}]*)\|([^}]*)\}/g, "(($1)/($2))").replace(/(\d|\))\s*(?=[xy(])/g, "$1*");
  const f = new Function("x", "y", `return (${js.split("=")[0]}) - (${js.split("=")[1]})`);
  const c = f(0, 0);
  return { A: f(1, 0) - c, B: f(0, 1) - c, C: -c };
};
const slopeOf = ({ A, B }) => -A / B;
const cutOf = ({ B, C }) => C / B;
const maths = (s) => [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const points = (s) => maths(s).map((m) => /\((-?\d+), (-?\d+)\)$/.exec(m)).filter(Boolean).map((m) => [Number(m[1]), Number(m[2])]);
const equations = (s) => maths(s).filter((m) => /=/.test(m) && /[xy]/.test(m) && !/[mk]/.test(m));
const number = (s) => val(parse(plain(s).replace(/−/g, "-").replace(/[()]/g, "")));
const between = ([x1, y1], [x2, y2]) => (y2 - y1) / (x2 - x1);
const good = (q) => q.options.find((o) => o.ok).s;
const inside = (s) => maths(s)[0];
const KIND = (a, b) => (near(a, b) ? "متوازيان" : near(a * b, -1) ? "متعامدان" : "لا متوازيان ولا متعامدان");
const got = (q) => q.fields.map((f) => val(f.answer));
const slopes = (q) => maths(q.prompt).map((m) => /^m_\d = (.+)$/.exec(m)).filter(Boolean).map((m) => number(m[1]));
const passes = (l, [x, y]) => near(l.A * x + l.B * y, l.C);
const mc = ([m, c]) => ({ A: -m, B: 1, C: c });

// One check for each generator, in the order of SETS. Questions that only have a drawing are checked by their own marks.
const CHECKS = {
  slope: [
    null, null,
    (q) => near(got(q)[0], between(...points(q.prompt))),
    (q) => { const [a, b] = points(q.prompt); assert.equal(good(q), a[0] === b[0] ? "غير معرّف" : "$0$"); return a[0] === b[0] || a[1] === b[1]; },
    (q) => near(got(q)[0], between(...points(q.prompt))),
    (q) => { const [, x, y] = /\((-?\d+), (-?\d+)\)/.exec(q.prompt); const [, x2] = /\((-?\d+), k\)/.exec(q.prompt); const m = number(maths(q.prompt)[2]); return near((got(q)[0] - y) / (x2 - x), m); },
  ],
  parallel: [
    (q) => near(number(inside(good(q))), slopes(q)[0]),
    (q) => { const [a, b, c, d] = points(q.prompt); return (good(q) === "نعم") === near(between(a, b), between(c, d)); },
    (q) => near(got(q)[0], between(...points(q.prompt))),
    (q) => { const [a, b, c] = points(q.prompt); return (good(q) === "نعم") === near((b[0] - a[0]) * (c[1] - a[1]), (b[1] - a[1]) * (c[0] - a[0])); },
    (q) => { const [, x, y] = /\((-?\d+), (-?\d+)\)/.exec(q.prompt); const [, x2] = /\((-?\d+), k\)/.exec(q.prompt); const m = number(maths(q.prompt)[2]); return near((got(q)[0] - y) / (x2 - x), m); },
  ],
  perpendicular: [
    (q) => near(number(inside(good(q))) * slopes(q)[0], -1),
    (q) => good(q) === KIND(...slopes(q)),
    (q) => good(q) === (/أفقي و/.test(q.prompt) ? "غير معرّف" : "$0$"),
    (q) => near(got(q)[0] * between(...points(q.prompt)), -1),
    (q) => { const [a, b, c, d] = points(q.prompt); return good(q) === KIND(between(a, b), between(c, d)); },
    (q) => { const [k, m] = maths(q.prompt); return near((got(q)[0] / Number(/\|(\d+)/.exec(k)[1])) * number(m), -1); },
  ],
  intercepts: [
    null,
    (q) => { const [, name] = /المقطع \$(\w)\$/.exec(q.prompt); return inside(good(q)) === `${name === "x" ? "y" : "x"} = 0`; },
    (q) => { const l = read(equations(q.prompt)[0]); return near(l.A * got(q)[0], l.C) && near(l.B * got(q)[1], l.C); },
    (q) => { const l = read(equations(q.prompt)[0]); const [x, y] = points(good(q))[0]; return x === 0 && passes(l, [x, y]); },
    (q) => q.options.every((o) => Boolean(o.ok) === passes(read(inside(o.s)), [0, 0])),
    (q) => { const l = read(equations(q.prompt)[0]); return near(l.A * got(q)[0], l.C) && near(l.B * got(q)[1], l.C); },
  ],
  equation: [
    (q) => { const l = read(equations(q.prompt)[0]); return near(got(q)[0], slopeOf(l)) && near(got(q)[1], cutOf(l)); },
    (q) => { const [m, , at] = maths(q.prompt); const l = read(inside(good(q))); return near(slopeOf(l), number(m)) && near(cutOf(l), Number(/, (-?\d+)\)/.exec(at)[1])); },
    null,
    (q) => (good(q) === "نعم") === passes(read(equations(q.prompt)[0]), points(q.prompt)[0]),
    (q) => { const l = read(equations(q.prompt)[0]); return near(got(q)[0], slopeOf(l)) && near(got(q)[1], cutOf(l)); },
    (q) => { const m = slopeOf(read(equations(q.prompt)[0])); const want = /يوازي/.test(q.prompt) ? "متوازيان" : "متعامدان"; return q.options.every((o) => (KIND(m, slopeOf(read(inside(o.s)))) === want) === Boolean(o.ok)); },
  ],
  point: [
    (q) => { const m = number(maths(q.prompt)[0]); return q.options.every((o) => { const l = read(inside(o.s)); return (near(slopeOf(l), m) && passes(l, points(q.prompt)[0])) === Boolean(o.ok); }); },
    (q) => near(got(q)[0], number(maths(q.prompt)[0])) && passes(mc(got(q)), points(q.prompt)[0]),
    (q) => points(q.prompt).slice(0, 2).every((p) => passes(mc(got(q)), p)),
    (q) => near(got(q)[0], slopeOf(read(equations(q.prompt)[0]))) && passes(mc(got(q)), points(q.prompt)[0]),
    (q) => near(got(q)[0] * slopeOf(read(equations(q.prompt)[0])), -1) && passes(mc(got(q)), points(q.prompt)[0]),
  ],
  standard: [
    (q) => near(number(inside(good(q))), slopeOf(read(equations(q.prompt)[0]))),
    (q) => { const a = read(equations(q.prompt)[0]); return q.options.every((o) => { const b = read(inside(o.s)); return (near(slopeOf(a), slopeOf(b)) && near(cutOf(a), cutOf(b))) === Boolean(o.ok); }); },
    (q) => { const l = read(equations(q.prompt)[0]); return near(got(q)[0], slopeOf(l)) && near(got(q)[1], cutOf(l)); },
    (q) => good(q) === KIND(...equations(q.prompt).map((e) => slopeOf(read(e)))),
    (q) => { const e = maths(q.prompt)[0]; const b = Number(/ (\d+)y/.exec(e)[1]); return near(-got(q)[0] / b, number(maths(q.prompt)[1])); },
  ],
  drawing: [
    null,
    ...[1, 2, 3].map((i) => (q) => (i === 2 ? q.pairs.every((p) => p.points.every((at) => passes(read(p.s), at))) : q.check(q.points) === "" && q.points.every((at) => passes(read(equations(q.prompt)[0]), at)) && q.check([[0, 0], [0, 0]]) !== "")),
    (q) => q.check(q.points) === "" && q.points.every((at) => passes(read(equations(q.prompt)[0]), at) && Math.abs(at[0]) <= 6 && Math.abs(at[1]) <= 6),
  ],
};

for (const [id, set] of Object.entries(SETS)) {
  test(`exercises: ${id}`, () => {
    set.forEach((make, i) => {
      for (let k = 0; k < 1500; k += 1) {
        const q = make();
        const where = `${id} ${i}: ${q.prompt}`;
        for (const s of [q.prompt, q.hint, ...(q.solution || []), ...(q.options || []).flatMap((o) => [o.s, o.why])]) {
          assert.equal(typeof s, "string", where);
          assert.ok(!/undefined|NaN|null|Infinity|\[object/.test(s), `${where} -> ${s}`);
          assert.ok(!/\{[^|}]*\|0\}/.test(s), `nothing is divided by 0: ${s}`);
          t(s); // throws when the notation is broken
        }
        if (q.kind === "choice") {
          assert.equal(q.options.filter((o) => o.ok).length, 1, where);
          assert.equal(new Set(q.options.map((o) => plain(o.s))).size, q.options.length, `${where} repeats a choice`);
          assert.ok(q.options.every((o) => o.why), `${where} has a choice with no reason`);
        }
        if (q.kind === "fields") {
          const answers = q.fields.map((f) => f.answer);
          for (const wrong of [answers.map((a) => fr(-a.n, a.d)), answers.map((a) => fr(a.d, a.n || 1)), answers.map(() => fr(7, 9)), [...answers].reverse()]) assert.equal(typeof q.diagnose(wrong), "string", where);
          for (const a of answers) assert.ok(Math.abs(a.n) < 100 && a.d < 20, `${where} has an ugly answer`);
        }
        const check = CHECKS[id][i];
        if (check) assert.ok(check(q), `${where} -> ${q.options ? good(q) : JSON.stringify(q.fields || q.points)}`);
      }
    });
  });
}

test("each lesson and the challenge have a full set", () => {
  for (const id of Object.keys(SETS)) assert.equal(lessonQuestions(id)().length, SETS[id].length);
  const all = finalQuestions();
  assert.equal(all.length, 12);
  assert.ok(all.every((q) => q.lesson in SETS));
});

test("the ways to write one line agree", () => {
  for (let n = -5; n <= 5; n += 1) for (const d of [1, 2, 3, 4]) for (let c = -4; c <= 4; c += 1) {
    const l = line(fr(n, d), fr(c));
    const [a, b] = [read(eqLine(l)), read(eqStandard(...standard(l)))];
    assert.ok(near(slopeOf(a), n / d) && near(cutOf(a), c), eqLine(l));
    assert.ok(near(slopeOf(b), n / d) && near(cutOf(b), c), eqStandard(...standard(l)));
    const p = read(eqPoint(fr(n, d), [d, n + c]));
    assert.ok(near(slopeOf(p), n / d) && near(cutOf(p), c), eqPoint(fr(n, d), [d, n + c]));
  }
  assert.equal(eqLine(vertical(fr(3))), "x = 3");
  assert.equal(relation(vertical(fr(1)), line(fr(0), fr(2))), "perpendicular");
  assert.equal(relation(vertical(fr(1)), vertical(fr(2))), "parallel");
  assert.equal(crossing(line(fr(1), fr(0)), line(fr(1), fr(2))), null);
  assert.deepEqual(crossing(line(fr(1), fr(0)), line(fr(-1), fr(4))).map(val), [2, 2]);
});

test("answers are read the way students type them", () => {
  for (const [s, n, d] of [["3", 3, 1], ["-2/3", -2, 3], ["−4", -4, 1], ["4/-6", -2, 3], ["0.5", 1, 2], ["٣/٤", 3, 4], [" + 2 ", 2, 1], ["-.25", -1, 4], ["0", 0, 1]]) assert.deepEqual(parse(s), { n, d }, s);
  for (const s of ["", "-", "/", "3/0", "x", "2x", "1/2/3", "."]) assert.equal(parse(s), null, s);
});
