// The lecture's examples and every question are worked out again here, and every lesson needs its figures, formulas and links.

import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import * as m from "../assets/antenna/lib/model.js";
import { MACROS } from "../assets/ee/lib/format.js";
import { LESSONS } from "../scripts/antenna/lessons.mjs";
import { SHEET } from "../scripts/antenna/sheet.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
const near = (a, b, what = "", tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b)), `${what}: ${a} against ${b}`);
const lib = { exports: {} };
new Function("module", "exports", read("assets/vendor/katex-0.19.3/katex.min.js"))(lib, lib.exports);

test("every lesson has its figures and its page", () => {
  assert.equal(LESSONS.length, 10);
  for (const l of LESSONS) {
    const mounted = /mount\(\{([\s\S]*?)\}\)/.exec(read(`assets/antenna/figs/${l.slug}.js`))[1];
    const figs = [...l.parts.map((p) => p.fig), ...l.problems.map((_, i) => (i ? `problem${i + 1}` : "problem"))];
    for (const f of figs) assert.match(mounted, new RegExp(`\\b${f}\\b`), `${l.slug} ${f}`);
    const html = read(`antenna/${l.slug}/index.html`);
    for (const f of figs) assert.ok(html.includes(`data-fig="${f}"`), `${l.slug} shows ${f}`);
  }
});

test("the pages are clean, private and linked properly", () => {
  const pages = fs.readdirSync(new URL("antenna/", root), { recursive: true }).filter((f) => f.endsWith("index.html"));
  assert.equal(pages.length, 3 + LESSONS.length);
  for (const p of pages) {
    const html = read(`antenna/${p}`);
    assert.ok(!/katex-error|undefined|NaN|\.pdf|\u2014/i.test(html.replace(/<script[\s\S]*?<\/script>/g, "")), p);
    assert.match(html, /<meta name="robots" content="noindex/, p);
    for (const [, href] of html.matchAll(/href="(\/antenna\/[^"]*|#[^"]+)"/g)) {
      const [path, id] = href.split("#");
      const target = path ? read(`.${path}index.html`) : html;
      if (id && id !== "top") assert.ok(target.includes(`id="${id}"`), `${p} links to ${href}`);
    }
  }
  assert.ok(!read("pages-sitemap.xml").includes("/antenna/"));
});

test("every formula renders", () => {
  const walk = (x, out = []) => { if (typeof x === "string") out.push(x); else if (x && typeof x === "object") Object.values(x).forEach((y) => walk(y, out)); return out; };
  const show = (tex) => assert.doesNotThrow(() => lib.exports.renderToString(tex, { macros: { ...MACROS }, strict: "error" }), tex);
  for (const l of LESSONS) {
    for (const s of walk(l)) { const bits = s.split("$"); assert.equal(bits.length % 2, 1, s); bits.filter((_, i) => i % 2).forEach(show); }
    [...l.problems.flatMap((p) => p.steps.map((x) => x[1])), ...l.sums.map((x) => x[0])].forEach(show);
  }
});

test("the examples of the lectures", () => {
  near(m.isotropic(1000, 1e4), 7.96e-7, "power density at 10 km");
  const far = m.regions(1, 0.1); near(far.r1, 1.96, "R1"); near(far.r2, 20, "R2");
  near(m.dB(3000 / 500), 7.78, "front to back");
  near(m.quickD(120, 120), 2.78, "quick directivity in degrees", 0.01);
  near(m.directivity(m.cosine(1)), 4, "exact directivity of cos");
  near(m.efficiency(73, 2) * 10, 9.73, "gain");
  near(m.apertureOf(900, 0.3), 6.45, "aperture");
  near(m.bandwidth(5e6, 100), 5e4, "bandwidth");
  near(m.shortRr(1 / 15), 3.51, "short dipole"); near(m.efficiency(3.5, 1.5), 0.7, "its efficiency");
  near(m.wavelength(5e6) / 2, 30, "half-wave length");
  near(m.loopRr(m.loopArea(0.25), 2), 4.7, "one turn", 0.01); near(m.loopRr(m.loopArea(0.25), 2, 5), 117, "five turns", 0.01);
  const h = { C: Math.PI, S: 0.75, N: 10, lam: 3 }; near(m.helixGain(h), 41.1, "helix gain"); near(m.helixWidth(h), 31.4, "helix beamwidth");
  near(m.hornGain(0.1, 0.1), 100, "horn gain"); near(m.hornD(0.1, 0.1), 75, "horn directivity"); near(m.hornGain(0.1, 0.01), 1e4, "at 30 GHz");
});

test("the patterns behave like the real ones", () => {
  near(m.directivity(m.short), 1.5, "short dipole"); near(m.directivity(m.dipole(0.5)), 1.643, "half-wave dipole", 3e-3);
  near(2 * (m.deg(m.halfPower(m.dipole(0.5), Math.PI / 2)) - 90), 78.1, "its beamwidth", 2e-3);
  for (const half of [0.2, 1, Math.PI / 2, 3]) near(m.coneFor(m.cone(half)), half, "cone");
  near(m.cone(Math.PI), 4 * Math.PI, "whole sphere");
  near(m.reflected(75, 300), 0.36, "mismatch"); assert.equal(m.reflected(75, 75), 0);
  assert.deepEqual([30e6, 31e6, 1e9, 1.1e9].map(m.feedFor), ["line", "coax", "coax", "horn"]);
  near(m.response(m.bandwidth(5, 100) / 2 + 5, 5, 100), 0.5, "half power at the edge of the band", 0.02);
});

test("the questions", () => {
  const WORKED = {
    "what-an-antenna-does": [m.wavelength(100e6) / 2, "A horn", "Part of the power comes back"],
    "power-around-an-antenna": [8 / 4, "4π", m.regions(2, 0.1).r2],
    "radiation-pattern": [m.dB(2000 / 20), "At −3 dB", "A, the narrow one"],
    directivity: [m.quickD(20, 10), "It stays the same", (0.3 / 0.4) * 100],
    "impedance-and-gain": [200 / 2 ** 2, m.efficiency(36, 4) * 100, "B"],
    "aperture-and-bandwidth": [2 * 3, m.bandwidth(100, 50), "It becomes four times larger"],
    "dipole-antennas": [m.shortRr(1 / 20), "Straight up and down", m.wavelength(150e6) / 2],
    "loop-antennas": [4 ** 2 * 2, "16 times larger", "Straight through the ring"],
    "helical-antennas": [20 * 2, "To the sides", Math.PI * 0.5],
    "horn-antennas": [m.hornGain(0.02, 0.1), "Sectoral E-plane", m.hornWidth(0.28, 1, 0.05).E],
  };
  assert.deepEqual(Object.keys(WORKED), LESSONS.map((l) => l.slug));
  const places = new Set();
  for (const l of LESSONS) l.quiz.forEach((q, i) => {
    const want = WORKED[l.slug][i];
    if (q.options) { assert.equal(q.options[q.right][0], want); assert.match(q.options[q.right][1], /^Right\./); places.add(q.right); return; }
    near(q.answer, want, l.slug);
    for (const [slip] of q.slips) assert.ok(Math.abs(slip - q.answer) > 0.02 * Math.abs(q.answer), `${l.slug}: slip ${slip} is too close`);
  });
  assert.equal(places.size, 3);
});

test("the sheet", () => {
  assert.deepEqual(SHEET.map((q) => q.n), [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12]);
  assert.equal(SHEET.map((q) => "abcd"[q.right]).join(""), "cccbaccc" + "dab");
  for (const q of SHEET) assert.ok(LESSONS.find((l) => l.slug === q.see[0]).parts[q.see[1] - 1], `question ${q.n}`);
});
