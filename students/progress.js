// What Peter has written and got right, kept in this browser only.
//   drafts  question -> { box: text }        done  "question/part": true

const KEY = "students:peter:eec222:2";
const empty = () => ({ drafts: {}, done: {}, last: "" });
let state;
try { state = { ...empty(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch (_) { state = empty(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* private windows can refuse */ } };

export const draft = (q) => state.drafts[q] || {};
export const write = (q, box, value) => { (state.drafts[q] ||= {})[box] = value; save(); };
export const clear = (q) => { delete state.drafts[q]; save(); };
export const isDone = (q, part) => Boolean(state.done[`${q}/${part}`]);
export const setDone = (q, part) => { state.done[`${q}/${part}`] = true; save(); };
export const last = () => state.last;
export const setLast = (where) => { state.last = where; save(); };
