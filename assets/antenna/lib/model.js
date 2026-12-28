// The physics behind every figure on /antenna/, with no drawing in it, so the tests can check it against the lectures.
// Angles are in radians unless a name says deg. theta is measured from the direction of the main lobe or from the wire's axis.

export const C = 3e8; // the value the lectures use
export const { PI } = Math;
export const rad = (deg) => (deg * PI) / 180;
export const deg = (r) => (r * 180) / PI;
export const dB = (ratio) => 10 * Math.log10(ratio);
export const wavelength = (f) => C / f;

/* ---------- Feeding and matching ---------- */

/** The three feed lines of the lecture, by frequency in Hz */
export const feedFor = (f) => (f <= 30e6 ? "line" : f <= 1e9 ? "coax" : "horn");
/** Share of the power that bounces back where a line of z0 ohms meets a load of zl ohms */
export const reflected = (z0, zl) => ((zl - z0) / (zl + z0)) ** 2;

/* ---------- Power around an antenna ---------- */

export const isotropic = (W, r) => W / (4 * PI * r * r);
export const regions = (D, lam) => ({ r1: 0.62 * Math.sqrt(D ** 3 / lam), r2: (2 * D * D) / lam });
/** Solid angle of a cone with this half-angle, in steradians */
export const cone = (half) => 2 * PI * (1 - Math.cos(half));
export const coneFor = (omega) => Math.acos(1 - omega / (2 * PI));

/* ---------- Patterns: power against theta, 1 at the maximum ---------- */

const sinc = (x) => (Math.abs(x) < 1e-9 ? 1 : Math.sin(PI * x) / (PI * x));
/** A directive antenna `a` wavelengths wide, with side lobes and a small back lobe. `side` scales everything outside the main lobe. */
export const beam = (a, side = 1) => {
  const first = a > 1 ? Math.asin(1 / a) : PI / 2;
  return (t) => {
    const p = (sinc(a * Math.sin(t)) * (1 + 0.75 * Math.cos(t)) / 1.75) ** 2;
    const from = Math.abs(((t + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI);
    return from > first ? p * side : p;
  };
};
export const firstNull = (a) => Math.asin(1 / a);
/** cos^n over the front half, nothing behind */
export const cosine = (n) => (t) => (Math.cos(t) > 0 ? Math.cos(t) ** n : 0);
/** A thin dipole `l` wavelengths long. theta is from the wire. */
export const dipole = (l) => {
  const k = PI * l;
  const raw = (t) => { const s = Math.sin(t); return Math.abs(s) < 1e-6 ? 0 : ((Math.cos(k * Math.cos(t)) - Math.cos(k)) / s) ** 2; };
  let top = 0;
  for (let i = 1; i < 720; i += 1) top = Math.max(top, raw((i * PI) / 720));
  return (t) => raw(t) / top;
};
export const short = (t) => Math.sin(t) ** 2;

/** Integral of a pattern over directions from theta a to b, all the way round the axis */
export const solidAngle = (fn, a = 0, b = PI, n = 4000) => {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i += 1) { const t = a + (i + 0.5) * h; s += fn(t) * Math.sin(t); }
  return 2 * PI * s * h;
};
export const directivity = (fn) => (4 * PI) / solidAngle(fn);
/** Where a pattern falls to half, walking away from its maximum at `from` */
export const halfPower = (fn, from = 0, dir = 1) => {
  let t = from;
  while (fn(t) > 0.5 && Math.abs(t - from) < PI) t += dir * 1e-3;
  let [a, b] = [t - dir * 1e-3, t];
  for (let i = 0; i < 40; i += 1) { const m = (a + b) / 2; if (fn(m) > 0.5) a = m; else b = m; }
  return (a + b) / 2;
};
/** The lecture's quick estimate, with both half-power widths in degrees */
export const quickD = (thetaDeg, phiDeg) => 40000 / (thetaDeg * phiDeg);

/* ---------- Resistance, aperture, bandwidth ---------- */

export const shortRr = (lOverLam) => 80 * PI ** 2 * lOverLam ** 2;
export const efficiency = (rr, rd) => rr / (rr + rd);
export const apertureOf = (D, lam) => (D * lam * lam) / (4 * PI);
export const directivityOf = (Ae, lam) => (4 * PI * Ae) / (lam * lam);
export const bandwidth = (f0, Q) => f0 / Q;
/** Power accepted near resonance, 1 at f0 and one half at the edges of the band */
export const response = (f, f0, Q) => 1 / (1 + (Q * (f / f0 - f0 / f)) ** 2);

/* ---------- Types ---------- */

export const loopArea = (D) => (PI * D * D) / 4;
export const loopRr = (A, lam, N = 1) => N * N * 31200 * (A / (lam * lam)) ** 2;

const bessel = (n, x) => { let [s, term] = [0, 1]; for (let k = 1; k <= n; k += 1) term *= x / 2 / k; for (let k = 0; k < 30; k += 1) { s += term; term *= -((x / 2) ** 2) / ((k + 1) * (k + 1 + n)); } return s; };
/** A small loop: the same doughnut as a short dipole, round the loop's axis */
export const smallLoop = (t) => Math.sin(t) ** 2;
/** A loop one wavelength round, whose current follows cos(phi). Strongest along the axis. */
export const largeLoop = (t, phi) => {
  const z = Math.sin(t);
  const [j0, j2] = [bessel(0, z), bessel(2, z)];
  return (Math.cos(t) * (j0 + j2) * Math.sin(phi)) ** 2 + ((j0 - j2) * Math.cos(phi)) ** 2;
};

export const helixGain = ({ C: c, S, N, lam }) => (15 * N * c * c * S) / lam ** 3;
export const helixWidth = ({ C: c, S, N, lam }) => (52 * lam ** 1.5) / (c * Math.sqrt(N * S));
/** normal, axial, or neither, from the circumference in wavelengths */
export const helixMode = (c) => (c < 0.4 ? "normal" : c >= 0.75 && c <= 4 / 3 ? "axial" : "between");
/** Axial mode: N turns, S wavelengths apart, fed so that they add up forwards */
export const helixBeam = (N, S) => {
  const f = (t) => { const psi = 2 * PI * (S * (1 - Math.cos(t)) + 1 / (2 * N)); return Math.sin(PI / (2 * N)) * Math.cos(t) * (Math.sin((N * psi) / 2) / Math.sin(psi / 2)); };
  return (t) => (Math.abs(Math.sin(PI * (S * (1 - Math.cos(t)) + 1 / (2 * N)))) < 1e-9 ? Math.cos(t) ** 2 : f(t) ** 2);
};

export const hornGain = (A, lam) => (10 * A) / (lam * lam);
export const hornD = (A, lam) => (7.5 * A) / (lam * lam);
export const hornWidth = (dE, dH, lam) => ({ E: (56 * lam) / dE, H: (67 * lam) / dH });
