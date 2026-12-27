// What Peter has done, kept in this browser only.
//   learn  "question/step"     seen
//   cards  formula or definition: "knew" or "again"
//   parts  "question/part"     "solved" alone, or "shown" after opening the steps

const KEY = "students:peter:eec222";
const empty = () => ({ learn: {}, cards: {}, parts: {}, last: "" });
let state;
try { state = { ...empty(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch (_) { state = empty(); }

const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* private windows can refuse */ }
  dispatchEvent(new Event("progress"));
};
export const get = (kind, id) => state[kind][id];
export const put = (kind, id, value) => { if (state[kind][id] !== value) { state[kind][id] = value; save(); } };
export const last = () => state.last;
export const setLast = (where) => { state.last = where; save(); };
export const reset = () => { state = empty(); save(); };

/** { done, of, level } for one question. The level looks only at recall and solving, not at reading. */
export const score = (q) => {
  const knew = q.recall.filter((f) => get("cards", f) === "knew").length;
  const solved = q.verify.filter((p) => get("parts", `${q.id}/${p.id}`) === "solved").length;
  const seen = q.learn.filter((_, i) => get("learn", `${q.id}/${i}`)).length;
  const tested = q.recall.length + q.verify.length;
  const tried = q.recall.some((f) => get("cards", f)) || q.verify.some((p) => get("parts", `${q.id}/${p.id}`));
  const share = (knew + solved) / tested;
  const level = share >= 0.8 ? "ready" : share >= 0.4 ? "getting" : tried ? "shaky" : seen ? "reading" : "new";
  return { done: knew + solved + seen, of: tested + q.learn.length, level };
};
export const LEVELS = { new: "Not started", reading: "Reading", shaky: "Shaky", getting: "Getting there", ready: "Exam ready" };
