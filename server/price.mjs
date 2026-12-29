// Pay what you want for the playbook, in US cents. The page, the checkout and the admin panel all read this file.

export const MIN = 100;
export const NOTE_BELOW = 500; // paying less than this also takes a short note
export const NOTE_LENGTH = [10, 1000];
export const MAX = 50000;
export const CHOICES = [100, 500, 1000, 1500];
export const SUGGESTED = 1000;

export const dollars = (cents) => `$${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;

/** "10", "$10", "10.50" or 10 -> cents. Anything else is null. */
export const parseAmount = (value) => {
  const s = String(value ?? "").trim().replace(/^\$\s*/, "").replace(/^(\d+),(\d{1,2})$/, "$1.$2");
  return /^\d{1,6}(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null;
};
