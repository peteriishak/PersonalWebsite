// Every number on /students/ comes from here, worked out from what the exam sheet gives. Plain SI units
// inside (V, A, s, H, F, W), degrees for angles. test/students.test.mjs checks the results another way.

const { PI, abs, atan2, cos, hypot, sin, sqrt } = Math;
const DEG = 180 / PI;

/* ------------------------------------------------------------- choppers */

/** Integral cycle control: on for n cycles, off for m. As a share of Vs. */
export const onOff = (n, m) => { const k = n / (n + m); return { k, vo: sqrt(k), pf: sqrt(k) }; };
/** Phase control of a resistive load at delay angle a, in degrees. As a share of the rms Vs. */
export const phase = (deg, half = false) => {
  const a = deg / DEG;
  const on = PI - a + sin(2 * a) / 2;
  const vo = half ? sqrt((PI + on) / (2 * PI)) : sqrt(on / PI);
  return { vo, pf: vo, dc: half ? (sqrt(2) / (2 * PI)) * (cos(a) - 1) : 0 };
};

/* ------------------------------------------------------------ regulators */

export const BUCK = { Vs: 12, Va: 5, R: 500, dVc: 20e-3, f: 25e3, dI: 0.8 };
export const buck = ({ Vs, Va, R, dVc, f, dI }) => {
  const k = Va / Vs;
  const L = (Va * (Vs - Va)) / (dI * f * Vs);
  const C = dI / (8 * f * dVc);
  return { k, L, C, Lc: ((1 - k) * R) / (2 * f), Cc: (1 - k) / (16 * L * f * f), Ia: Va / R };
};

export const BOOST = { Vs: 12, k: 0.25, f: 25e3, L: 150e-6, C: 220e-6, Ia: 1.25 };
export const buckBoost = ({ Vs, k, f, L, C, Ia }) => {
  const Va = (-Vs * k) / (1 - k);
  const R = -Va / Ia;
  const dI = (Vs * k) / (f * L);
  const Is = (Ia * k) / (1 - k);
  return {
    Va, R, dI, Is, dVc: (Ia * k) / (f * C), IL: Is / k, Ip: Is / k + dI / 2,
    Lc: ((1 - k) * R) / (2 * f), // the course formula, which takes IL = Ia
    LcExact: ((1 - k) ** 2 * R) / (2 * f), // with the real average, IL = Ia / (1 - k)
    Cc: k / (2 * f * R),
  };
};

/* -------------------------------------------------------------- inverter */

export const INVERTER = { L: 31.5e-3, C: 112e-6, f: 60, Vs: 220 };
export const HARMONICS = [1, 3, 5, 7, 9];
/** Full bridge with a series RLC load, harmonics up to the 9th as in the textbook */
export const inverter = (R, { L, C, f, Vs } = INVERTER, orders = HARMONICS) => {
  const w = 2 * PI * f;
  const XL = w * L;
  const XC = 1 / (w * C);
  const V1 = (4 * Vs) / PI;
  // i_n = I sin(n w t - angle). The angle is that of the impedance, so it is negative when the current leads.
  const n = orders.map((h) => {
    const X = h * XL - XC / h;
    const Z = hypot(R, X);
    return { h, V: V1 / h, X, Z, angle: atan2(X, R) * DEG, I: V1 / h / Z };
  });
  const I1 = n[0].I;
  const lead = -n[0].angle;
  const Im = sqrt(n.reduce((s, x) => s + x.I ** 2, 0));
  const Ih = sqrt(n.slice(1).reduce((s, x) => s + x.I ** 2, 0));
  const Io = Im / sqrt(2);
  const Po = Io * Io * R;
  const T = 1 / f;
  const at = (deg) => n.reduce((s, x) => s + x.I * sin((x.h * deg - x.angle) / DEG), 0);
  let truePeak = 0;
  for (let d = 0; d < 180; d += 0.05) truePeak = Math.max(truePeak, abs(at(d)));
  return {
    R, w, XL, XC, V1, n, I1, lead, theta: n[0].angle, Im, Ih, Io, I01: I1 / sqrt(2), HF: Ih / I1, HF3: n[1].I / I1, Po,
    Po1: (I1 * I1 * R) / 2, Is: Po / Vs, Ip: Im, IQ: Im / 2, truePeak, at,
    onDeg: 180 - lead, tQ: ((180 - lead) / 360) * T, tD: (lead / 360) * T, half: T / 2,
  };
};
