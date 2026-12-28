// Sheet 3: one press per question, the reason right away, and a score. Answers stay in this browser.

const KEY = "antenna-sheet-3";
const sets = [...document.querySelectorAll(".mcq")];
const score = document.querySelector(".sheet-score");
const reset = document.querySelector("[data-reset]");
let picks = {};
try { picks = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { /* private mode: it still works */ }

const show = () => {
  let [done, good] = [0, 0];
  sets.forEach((set, k) => {
    const [pick, right] = [picks[k], Number(set.dataset.right)];
    const answered = pick !== undefined;
    set.classList.toggle("is-answered", answered);
    for (const b of set.querySelectorAll("[data-pick]")) {
      const i = Number(b.dataset.pick);
      b.disabled = answered;
      b.classList.toggle("is-right", answered && i === right);
      b.classList.toggle("is-wrong", answered && i === pick && i !== right);
    }
    const why = set.querySelector(".mcq-why p");
    why.hidden = !answered;
    why.firstElementChild.textContent = pick === right ? "Right." : `Not this one. The answer is ${"abcd"[right]}.`;
    why.classList.toggle("is-right", pick === right);
    if (answered) { done += 1; good += pick === right ? 1 : 0; }
  });
  score.textContent = done === sets.length ? `All answered, ${good} of ${sets.length} right` : done ? `${done} of ${sets.length} answered, ${good} right` : `0 of ${sets.length} answered`;
  reset.hidden = !done;
  try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch (_) { /* as above */ }
};
sets.forEach((set, k) => set.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pick]");
  if (b && picks[k] === undefined) { picks[k] = Number(b.dataset.pick); show(); }
}));
reset.addEventListener("click", () => { picks = {}; show(); sets[0].querySelector("button").focus(); });
show();
