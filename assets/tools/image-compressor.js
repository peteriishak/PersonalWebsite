import { $, download, dropzone, el, segmented, size } from "./lib.js";

let items = [];
let current = null;
let type = "image/webp";
let run = 0;
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

const convert = async (item) => {
  const max = Number($("#width").value);
  const scale = max ? Math.min(1, max / Math.max(item.bitmap.width, item.bitmap.height)) : 1;
  const canvas = el("canvas", { width: Math.max(1, Math.round(item.bitmap.width * scale)), height: Math.max(1, Math.round(item.bitmap.height * scale)) });
  const g = canvas.getContext("2d");
  if (type === "image/jpeg") { g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); }
  g.imageSmoothingQuality = "high";
  g.drawImage(item.bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((done) => canvas.toBlob(done, type, Number($("#quality").value) / 100));
  if (!blob) throw new Error("too large");
  return { blob, w: canvas.width, h: canvas.height };
};

const fileName = (item) => `${item.file.name.replace(/\.[^.]+$/, "")}.${EXT[item.out.blob.type]}`;

const show = () => {
  const { file, bitmap, out } = current;
  if (!out) return;
  if (current.outUrl) URL.revokeObjectURL(current.outUrl);
  current.outUrl = URL.createObjectURL(out.blob);
  $("#before").src = current.url;
  $("#after").src = current.outUrl;
  $("#tag-before").textContent = `Before: ${size(file.size)}, ${bitmap.width} by ${bitmap.height}`;
  $("#tag-after").textContent = `After: ${size(out.blob.size)}, ${out.w} by ${out.h}`;
  const change = 1 - out.blob.size / file.size;
  $("#saved").textContent = change > 0.005 ? `${Math.round(change * 100)}% smaller` : change < -0.005 ? `${Math.round(-change * 100)}% bigger` : "Same size";
  $("#note").textContent = out.blob.type !== type
    ? "This browser can't save WebP, so it made a PNG instead."
    : change < 0 ? "The original was already well packed. Try a lower quality, a smaller size or WebP." : "Drag the line on the picture to compare. Left is before, right is after.";
};

const drawList = () => {
  $("#list").replaceChildren(...items.map((item) => {
    const name = el("button", { type: "button", className: "ic-name", textContent: item.file.name });
    name.addEventListener("click", () => { current = item; drawList(); show(); });
    const save = el("button", { type: "button", className: "ic-save", textContent: "Save", disabled: !item.out });
    save.setAttribute("aria-label", `Save ${item.file.name}`);
    save.addEventListener("click", () => download(item.out.blob, fileName(item)));
    return el("li", { className: item === current ? "is-on" : "" }, name, el("span", { textContent: item.out ? `${size(item.file.size)} to ${size(item.out.blob.size)}` : "Working…" }), save);
  }));
  $("#save-all").hidden = items.length < 2;
};

const update = async () => {
  const mine = (run += 1);
  $("#quality-field").hidden = type === "image/png";
  $("#quality-out").textContent = $("#quality").value;
  for (const item of [current, ...items.filter((i) => i !== current)]) {
    if (!item) return;
    try {
      const out = await convert(item);
      if (mine !== run) return;
      item.out = out;
    } catch (_) {
      $("#error").textContent = `${item.file.name} is too large for this browser to convert. Try a smaller size.`;
    }
    if (item === current) show();
    drawList();
  }
};
let timer;
const later = () => { clearTimeout(timer); $("#quality-out").textContent = $("#quality").value; timer = setTimeout(update, 120); };

dropzone($("#drop"), async (files) => {
  const failed = [];
  for (const file of files) {
    try {
      const bitmap = await createImageBitmap(file);
      items.push({ file, bitmap, url: URL.createObjectURL(file), out: null });
    } catch (_) {
      failed.push(file.name);
    }
  }
  $("#error").textContent = failed.length ? `Could not open ${failed.join(", ")}. This browser may not support that format.` : "";
  if (!items.length) return;
  current ||= items[0];
  $("#work").hidden = false;
  $("#drop").classList.add("is-small");
  $("#drop b").textContent = "Add more images";
  drawList();
  update();
});

const setType = segmented($("#type"), (value) => { type = value; update(); });
setType(type);
$("#quality").addEventListener("input", later);
$("#width").addEventListener("change", update);
$("#compare input").addEventListener("input", (e) => {
  $("#compare").style.setProperty("--x", `${e.target.value}%`);
});
$("#save-all").addEventListener("click", async () => {
  for (const item of items) if (item.out) { download(item.out.blob, fileName(item)); await new Promise((r) => setTimeout(r, 250)); }
});
$("#clear").addEventListener("click", () => {
  run += 1;
  items.forEach((i) => { i.bitmap.close(); URL.revokeObjectURL(i.url); if (i.outUrl) URL.revokeObjectURL(i.outUrl); });
  items = [];
  current = null;
  $("#work").hidden = true;
  $("#drop").classList.remove("is-small");
  $("#drop b").textContent = "Drop images here";
});
