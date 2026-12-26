// What the student has finished, kept in this browser.

const KEY = "student:progress";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
const write = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (_) { /* private windows can refuse */ } dispatchEvent(new Event("progress")); };

/** { good, of } of the best round, or undefined */
export const best = (id) => read()[id];
export const saveScore = (id, good, of) => {
  const all = read();
  if (!all[id] || good / of >= all[id].good / all[id].of) all[id] = { good, of };
  write(all);
};
export const last = () => read().last;
export const saveLast = (id) => write({ ...read(), last: id });
