// What a lesson page does around its figures: the bar of steps, the solved problem and the questions.

import { progress, save } from "./ee.js";

const slug = document.querySelector("[data-lesson]").dataset.lesson;
save(slug, { seen: true });

/* The bar shows which part is on screen */
const marks = [...document.querySelectorAll(".steps a")];
const now = document.querySelector(".steps-now");
const title = now.textContent;
const parts = marks.map((a) => document.querySelector(a.hash));
const spy = () => {
  const line = innerHeight * 0.4;
  const at = parts.reduce((k, p, i) => (p.getBoundingClientRect().top < line ? i : k), -1);
  marks.forEach((a, i) => (i === at ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current")));
  now.textContent = at < 0 ? title : marks[at].title;
};
addEventListener("scroll", spy, { passive: true });
spy();

/* A solved problem opens one step at a time, and the drawing follows */
for (const solve of document.querySelectorAll(".solve")) {
  const steps = [...solve.querySelectorAll(".solution > li")];
  const foot = solve.querySelector(".solve-foot");
  const [forward, again] = [foot.querySelector("[data-next]"), foot.querySelector("[data-again]")];
  const fig = solve.querySelector("[data-fig]");
  let n = 0;
  const show = () => {
    steps.forEach((s, i) => { s.hidden = i >= n; s.classList.toggle("is-now", i === n - 1); });
    fig.handle?.step(n);
    forward.hidden = n === steps.length;
    forward.textContent = n ? "Next step" : "Show the first step";
    again.hidden = n === 0;
  };
  foot.hidden = false;
  forward.addEventListener("click", () => { n += 1; show(); if (n === steps.length) again.focus(); });
  again.addEventListener("click", () => { n = 0; show(); forward.focus(); });
  fig.addEventListener("ready", show);
  show();
}

/* Questions. A wrong answer gets the reason for that mistake when there is one. */
const forms = [...document.querySelectorAll(".q")];
const right = new Set(progress()[slug]?.right || []);
const number = (s) => {
  const clean = s.trim().replace(/[\u2212\u2013]/g, "-").replace(/\s/g, "").replace(",", ".").replace(/[a-z\u03a9\u00b5]+$/i, "");
  return clean === "" ? NaN : Number(clean);
};
forms.forEach((form, k) => {
  const says = [...form.querySelectorAll(".q-say")];
  const tell = (when, ok) => {
    says.forEach((p) => { p.hidden = p.dataset.when !== String(when); p.classList.toggle("is-right", ok); });
    form.classList.toggle("is-right", ok);
    if (!ok) return;
    right.add(k);
    save(slug, { right: [...right], done: right.size === forms.length || progress()[slug]?.done });
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const target = Number(form.dataset.right);
    if (!("number" in form.dataset)) {
      const pick = form.querySelector("input:checked");
      if (pick) tell(pick.value, Number(pick.value) === target);
      return;
    }
    const x = number(form.querySelector("input").value);
    if (Number.isNaN(x)) return tell("empty", false);
    const near = (a) => Math.abs(x - a) <= Math.abs(a) * 0.01 + 1e-9;
    if (near(target)) return tell("right", true);
    const slip = says.map((p) => p.dataset.when).find((w) => !Number.isNaN(Number(w)) && near(Number(w)));
    return tell(slip ?? "wrong", false);
  });
});
