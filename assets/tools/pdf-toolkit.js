import { $, download, dropzone, el } from "./lib.js";

const VENDOR = "/assets/vendor/";
let libs;
const loadLibs = () => (libs ??= (async () => {
  const pdfjs = await import(`${VENDOR}pdfjs-6.5.438.min.mjs`);
  pdfjs.GlobalWorkerOptions.workerSrc = `${VENDOR}pdfjs-worker-6.5.438.min.mjs`;
  if (!window.PDFLib) {
    await new Promise((done, stop) => document.head.append(el("script", { src: `${VENDOR}pdf-lib-1.17.1.min.js`, onload: done, onerror: stop })));
  }
  return { pdfjs, PDFLib: window.PDFLib };
})().catch((err) => { libs = null; throw err; }));

let pages = [];
let nextId = 1;
let dragged = null;
let busy = false;

const problem = (text) => { $("#error").textContent = text; };

const addPdf = async (file) => {
  const { pdfjs, PDFLib } = await loadLibs();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await PDFLib.PDFDocument.load(bytes);
  const view = await pdfjs.getDocument({ data: bytes.slice() }).promise;
  for (let i = 0; i < view.numPages; i += 1) {
    const page = await view.getPage(i + 1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(300 / base.width, 380 / base.height) });
    const canvas = el("canvas", { width: Math.ceil(viewport.width), height: Math.ceil(viewport.height) });
    await page.render({ canvas, viewport }).promise.catch(() => {});
    pages.push({ id: nextId++, doc, index: i, turn: 0, on: false, canvas });
    if (i % 8 === 7) draw();
  }
  view.loadingTask?.destroy?.();
};

const addImage = async (file) => {
  const { PDFLib } = await loadLibs();
  const bitmap = await createImageBitmap(file);
  const canvas = el("canvas", { width: bitmap.width, height: bitmap.height });
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  const blob = await new Promise((done) => canvas.toBlob(done, type, 0.92));
  if (!blob) throw new Error("too large");
  const doc = await PDFLib.PDFDocument.create();
  const image = await doc[type === "image/png" ? "embedPng" : "embedJpg"](await blob.arrayBuffer());
  // A4, turned to suit the picture, with a small margin
  const [w, h] = bitmap.width > bitmap.height ? [841.89, 595.28] : [595.28, 841.89];
  const scale = Math.min((w - 48) / image.width, (h - 48) / image.height, 1);
  const page = doc.addPage([w, h]);
  page.drawImage(image, { x: (w - image.width * scale) / 2, y: (h - image.height * scale) / 2, width: image.width * scale, height: image.height * scale });
  await doc.flush();
  const thumb = el("canvas", { width: Math.round(w / 2.4), height: Math.round(h / 2.4) });
  const g = thumb.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, thumb.width, thumb.height);
  const [tw, th] = [(image.width * scale) / 2.4, (image.height * scale) / 2.4];
  g.drawImage(canvas, (thumb.width - tw) / 2, (thumb.height - th) / 2, tw, th);
  bitmap.close();
  pages.push({ id: nextId++, doc, index: 0, turn: 0, on: false, canvas: thumb });
};

const add = async (files) => {
  if (!files.length || busy) return;
  busy = true;
  problem("");
  $("#drop b").textContent = "Opening…";
  const failed = [];
  for (const file of files) {
    try {
      if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) await addPdf(file);
      else if (/^image\/(png|jpeg|webp)$/.test(file.type)) await addImage(file);
      else failed.push(`${file.name} is not a PDF, PNG, JPG or WebP.`);
    } catch (err) {
      failed.push(/encrypt|password/i.test(`${err?.name} ${err?.message}`)
        ? `${file.name} is locked with a password. Unlock it first.`
        : `${file.name} could not be opened. It may be damaged.`);
    }
  }
  busy = false;
  problem(failed.join(" "));
  draw();
};

const move = (from, to) => {
  if (to < 0 || to >= pages.length || from === to) return;
  pages.splice(to, 0, pages.splice(from, 1)[0]);
};

const draw = () => {
  $("#work").hidden = !pages.length;
  $("#drop").classList.toggle("is-small", pages.length > 0);
  $("#drop b").textContent = pages.length ? "Add more files" : "Drop PDFs or images here";
  const on = pages.filter((p) => p.on).length;
  $("#count").textContent = `${pages.length} ${pages.length === 1 ? "page" : "pages"}${on ? `, ${on} selected` : ""}`;
  $("#all").textContent = on === pages.length && on ? "Select none" : "Select all";
  for (const id of ["rotate", "remove", "save-some"]) $(`#${id}`).disabled = !on;

  $("#pages").replaceChildren(...pages.map((p, i) => {
    const sideways = p.turn % 180 !== 0;
    p.canvas.style.transform = `rotate(${p.turn}deg) scale(${sideways ? Math.min(1, 118 / 168) : 1})`;
    const pick = el("button", { type: "button", className: "pdf-pick" }, p.canvas);
    pick.setAttribute("aria-pressed", String(p.on));
    pick.setAttribute("aria-label", `Page ${i + 1}`);
    pick.addEventListener("click", () => { p.on = !p.on; draw(); focusPage(p.id, ".pdf-pick"); });
    const arrow = (text, name, step, off) => {
      const b = el("button", { type: "button", textContent: text, disabled: off, className: `go${step}` });
      b.setAttribute("aria-label", `Move page ${i + 1} ${name}`);
      b.addEventListener("click", () => { move(i, i + step); draw(); focusPage(p.id, `.go${step}`); });
      return b;
    };
    const item = el("li", { className: `pdf-page${p.on ? " is-on" : ""}`, draggable: true },
      pick, el("div", { className: "pdf-foot" }, String(i + 1), el("div", {}, arrow("←", "earlier", -1, i === 0), arrow("→", "later", 1, i === pages.length - 1))));
    item.dataset.id = p.id;
    item.addEventListener("dragstart", (e) => { dragged = p.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); item.classList.add("is-drag"); });
    item.addEventListener("dragend", () => { dragged = null; draw(); });
    item.addEventListener("dragover", (e) => { if (dragged) { e.preventDefault(); item.classList.add("is-target"); } });
    item.addEventListener("dragleave", () => item.classList.remove("is-target"));
    item.addEventListener("drop", (e) => {
      if (!dragged) return;
      e.stopPropagation();
      e.preventDefault();
      const from = pages.findIndex((x) => x.id === dragged);
      move(from, from < i ? i - 1 : i);
    });
    return item;
  }));
};
const focusPage = (id, inside) => {
  const item = $(`[data-id="${id}"]`);
  const target = item && $(inside, item);
  (target?.disabled ? $(".pdf-pick", item) : target)?.focus();
};

const save = async (list, name, button) => {
  if (busy) return;
  busy = true;
  button.disabled = true;
  problem("");
  try {
    const { PDFLib } = await loadLibs();
    const out = await PDFLib.PDFDocument.create();
    const copies = new Map();
    // Copy each file's pages in one go, so fonts and images they share are stored once
    for (const doc of new Set(list.map((p) => p.doc))) {
      const mine = list.filter((p) => p.doc === doc);
      (await out.copyPages(doc, mine.map((p) => p.index))).forEach((page, k) => copies.set(mine[k], page));
    }
    for (const p of list) {
      const page = copies.get(p);
      page.setRotation(PDFLib.degrees((page.getRotation().angle + p.turn) % 360));
      out.addPage(page);
    }
    download(new Blob([await out.save()], { type: "application/pdf" }), name);
  } catch (_) {
    problem("The PDF could not be saved. Try again with fewer pages.");
  }
  busy = false;
  button.disabled = false;
};

$("#all").addEventListener("click", () => { const on = !pages.every((p) => p.on); pages.forEach((p) => { p.on = on; }); draw(); });
$("#rotate").addEventListener("click", () => { pages.forEach((p) => { if (p.on) p.turn = (p.turn + 90) % 360; }); draw(); });
$("#remove").addEventListener("click", () => { pages = pages.filter((p) => !p.on); draw(); });
$("#save").addEventListener("click", (e) => save(pages, "combined.pdf", e.target));
$("#save-some").addEventListener("click", (e) => save(pages.filter((p) => p.on), "selected-pages.pdf", e.target));
dropzone($("#drop"), add);
