// The swimming dragon in the /me/ banner. The page shows assets/art/dragon.svg as a plain image;
// this script reads the same file and redraws it on a canvas, moving every point of the outline
// along a wave that travels from head to tail. Without JavaScript, or when the visitor prefers
// reduced motion, the still image stays. It only runs while the banner is on screen.
(async () => {
  const cover = document.querySelector(".me-cover");
  const img = cover?.querySelector(".me-dragon");
  if (!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let svg;
  try {
    const res = await fetch(img.src);
    if (!res.ok) return;
    svg = await res.text();
  } catch (_) {
    return;
  }

  const WIDTH = 932; // viewBox width of dragon.svg
  const ops = [];
  const points = [];
  for (const [, op, args] of (/ d="([^"]+)"/.exec(svg)?.[1] || "").matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = args.match(/-?[\d.]+/g)?.map(Number) || [];
    // "L" holds the two straight edges of a corner, "C" one curve
    if (op === "L") for (let i = 0; i < n.length; i += 2) ops.push("L");
    else ops.push(op);
    points.push(...n);
  }
  if (!points.length) return;
  const rest = Float32Array.from(points);
  const now = new Float32Array(rest.length);

  const clamp = (v) => Math.min(1, Math.max(0, v));

  // How far each point swings, worked out once: the head stays calm and the tail moves the most.
  const count = rest.length / 2;
  const swing = new Float32Array(count);
  const lag = new Float32Array(count);
  const whiskerUp = new Float32Array(count);
  const whiskerBack = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = rest[i * 2];
    const y = rest[i * 2 + 1];
    const along = x / WIDTH;
    swing[i] = 5 + 17 * along ** 1.4;
    lag[i] = along * 7.2 + y * 0.0012;
    whiskerUp[i] = x < 85 ? clamp((165 - y) / 112) ** 2 : 0;
    whiskerBack[i] = x > 255 && x < 330 && y > 150 && y < 182 ? ((x - 255) / 70) ** 2 : 0;
  }

  const canvas = document.createElement("canvas");
  canvas.className = "me-dragon-canvas";
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let scale = 1, left = 0, top = 0;
  const measure = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(cover.clientWidth * ratio);
    canvas.height = Math.round(cover.clientHeight * ratio);
    scale = (img.offsetWidth / WIDTH) * ratio;
    left = img.offsetLeft * ratio;
    top = img.offsetTop * ratio;
  };

  const ENTER = 2.2; // seconds the dragon takes to swim in
  const draw = (t) => {
    const enter = 1 - (1 - clamp(t / ENTER)) ** 3;
    const energy = 1 + (1 - enter) * 1.2;
    for (let i = 0; i < count; i++) {
      const phase = t * 1.7 - lag[i];
      const a = swing[i] * energy;
      now[i * 2] = rest[i * 2] + Math.cos(phase) * a * 0.3 + Math.sin(t * 2.1) * 9 * whiskerUp[i];
      now[i * 2 + 1] = rest[i * 2 + 1] + Math.sin(phase) * a + Math.sin(t * 2.6) * 9 * whiskerBack[i];
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, left + (1 - enter) * 190 * scale, top);
    ctx.globalAlpha = clamp(enter * 1.3);
    ctx.fillStyle = "#17171b";
    ctx.beginPath();
    let p = 0;
    for (const op of ops) {
      if (op === "M") ctx.moveTo(now[p++], now[p++]);
      else if (op === "L") ctx.lineTo(now[p++], now[p++]);
      else if (op === "C") ctx.bezierCurveTo(now[p++], now[p++], now[p++], now[p++], now[p++], now[p++]);
      else ctx.closePath();
    }
    ctx.fill("evenodd");
  };

  let clock = 0, last = 0, frame = 0;
  const tick = (ms) => {
    clock += last ? Math.min((ms - last) / 1000, 0.05) : 0;
    last = ms;
    draw(clock);
    frame = requestAnimationFrame(tick);
  };
  const play = (on) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (on) frame = requestAnimationFrame(tick);
  };

  measure();
  draw(0);
  cover.append(canvas);
  cover.classList.add("is-live");
  new ResizeObserver(() => { measure(); draw(clock); }).observe(cover);
  new IntersectionObserver(([entry]) => play(entry.isIntersecting)).observe(cover);
})();
