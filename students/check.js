// Reads what Peter types, with its unit, and says what is wrong when it is wrong.

export const UNITS = {
  volt: { V: 1, mV: 1e-3 },
  amp: { A: 1, mA: 1e-3 },
  ohm: { "Ω": 1, "kΩ": 1e3 },
  henry: { H: 1, mH: 1e-3, "µH": 1e-6 },
  farad: { F: 1, mF: 1e-3, "µF": 1e-6, nF: 1e-9 },
  second: { s: 1, ms: 1e-3, "µs": 1e-6 },
  watt: { W: 1, kW: 1e3 },
  angle: { "°": 1, rad: 180 / Math.PI },
  ratio: { "no unit": 1, "%": 0.01 },
};

/** "5/12", "-4", "−4", "0,42" and "4e-7" are all fine. Returns null when it isn't a number. */
export const parse = (given) => {
  const s = String(given).trim().replace(/[−–]/g, "-").replace(",", ".").replace(/\s+/g, "").replace(/[x×*]10\^?\(?(-?\d+)\)?$/i, "e$1");
  const one = "[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?";
  const m = new RegExp(`^(${one})(?:/(${one}))?$`, "i").exec(s);
  if (!m) return null;
  const v = Number(m[1]) / (m[2] === undefined ? 1 : Number(m[2]));
  return Number.isFinite(v) ? v : null;
};

export const close = (a, b, tol) => Math.abs(a - b) <= Math.abs(b) * tol + 1e-15;

/** { ok, say } for one box. field: { answer, dim, tol, traps: [[value, why]], anySign, hint } */
export const judge = (field, typed, unit) => {
  const { answer, tol = 0.02, traps = [], anySign, hint } = field;
  const v = parse(typed);
  if (v === null) return { ok: false, say: String(typed).trim() ? "I can't read that as a number. Write it like 0.42, 5/12 or 4e-7." : "This one is still empty.", empty: true };
  if (!unit) return { ok: false, say: "Pick the unit too. A number with no unit loses the mark.", empty: true };
  const given = v * UNITS[field.dim][unit];
  if (close(given, answer, tol) || (anySign && close(-given, answer, tol))) return { ok: true, say: "" };
  // Two slips can land near each other, so the nearest one is meant
  const off = ([value]) => Math.abs(given / value - 1);
  const trap = traps.filter((x) => off(x) <= 0.012).sort((a, b) => off(a) - off(b))[0];
  if (trap) return { ok: false, say: trap[1] };
  if (close(-given, answer, tol)) return { ok: false, say: field.signHint || "Right size, wrong sign." };
  if (given !== 0) {
    for (const p of [3, 6, 9, 2]) {
      for (const s of [p, -p]) {
        if (close(given * 10 ** s, answer, tol)) return { ok: false, say: `The digits are right, but you are off by $10^{${Math.abs(s)}}$. Check the prefixes on what you put in, and the unit you picked.` };
      }
    }
  }
  return { ok: false, say: hint || "Not yet. Write the formula first, then put the values in SI units." };
};
