// Solves a resistive circuit by modified nodal analysis, so the figures show what the circuit really does.
// parts: [{ id, type: "R" | "V" | "I", from, to, value }]
//   R  current `i` goes from `from` to `to`, v = potential(from) - potential(to)
//   V  `from` is the + terminal. `i` is the current through it from + to -, so a source that supplies has i < 0
//   I  pushes `value` through itself from `from` to `to`
// Returns { node: { name: volts }, part: { id: { v, i, p } } }. p > 0 means the part absorbs power.

export const solve = (parts, ground) => {
  const names = [...new Set(parts.flatMap((p) => [p.from, p.to]))].filter((n) => n !== ground);
  const sources = parts.filter((p) => p.type === "V");
  const size = names.length + sources.length;
  const A = Array.from({ length: size }, () => new Array(size + 1).fill(0));
  const at = (n) => names.indexOf(n);
  const add = (r, c, x) => { if (r >= 0 && c >= 0) A[r][c] += x; };
  for (const p of parts) {
    const [a, b] = [at(p.from), at(p.to)];
    if (p.type === "R") { const g = 1 / p.value; add(a, a, g); add(b, b, g); add(a, b, -g); add(b, a, -g); }
    if (p.type === "I") { add(a, size, -p.value); add(b, size, p.value); }
    if (p.type === "V") { const k = names.length + sources.indexOf(p); add(a, k, 1); add(b, k, -1); add(k, a, 1); add(k, b, -1); A[k][size] = p.value; }
  }
  for (let c = 0; c < size; c += 1) {
    let best = c;
    for (let r = c + 1; r < size; r += 1) if (Math.abs(A[r][c]) > Math.abs(A[best][c])) best = r;
    if (Math.abs(A[best][c]) < 1e-12) throw new Error("This circuit has no single solution");
    [A[c], A[best]] = [A[best], A[c]];
    for (let r = 0; r < size; r += 1) {
      if (r === c) continue;
      const k = A[r][c] / A[c][c];
      for (let j = c; j <= size; j += 1) A[r][j] -= k * A[c][j];
    }
  }
  const x = A.map((row, i) => row[size] / row[i]);
  const node = { [ground]: 0 };
  names.forEach((n, i) => { node[n] = x[i]; });
  const part = {};
  for (const p of parts) {
    const v = node[p.from] - node[p.to];
    const i = p.type === "R" ? v / p.value : p.type === "I" ? p.value : x[names.length + sources.indexOf(p)];
    part[p.id] = { v, i, p: v * i };
  }
  return { node, part };
};
