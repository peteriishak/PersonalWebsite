// Which lessons are done. Kept in this browser only. Marks the lesson lists and points "Start" at the next lesson.

const KEY = "ee-progress";
export const progress = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
export const save = (slug, patch) => {
  const all = progress();
  all[slug] = { ...all[slug], ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (_) { /* private mode: the lesson still works */ }
};

const ORDER = [["charge-and-current", "Charge and Current"], ["voltage-and-power", "Voltage and Power"], ["ohms-law", "Ohm\u2019s Law"], ["kirchhoffs-current-law", "Kirchhoff\u2019s Current Law"], ["kirchhoffs-voltage-law", "Kirchhoff\u2019s Voltage Law"]];
const done = progress();
for (const row of document.querySelectorAll("[data-lesson-row]")) {
  if (!done[row.dataset.lessonRow]?.done) continue;
  row.classList.add("is-done");
  row.querySelector(".l-s").textContent = "Done";
}
const go = document.querySelector("[data-continue]");
if (go && Object.keys(done).length) {
  const next = ORDER.find(([slug]) => !done[slug]?.done);
  if (next) { go.href = `/ee/circuit-theory/${next[0]}/`; go.textContent = `Continue with ${next[1]}`; } else { go.textContent = "Go over the lessons again"; }
}
// On a small screen the bar scrolls sideways: start it where you are.
const here = document.querySelector(".ee-bar [aria-current]");
if (here) { const bar = here.parentNode; bar.scrollLeft = here.offsetLeft - (bar.clientWidth - here.offsetWidth) / 2; }
