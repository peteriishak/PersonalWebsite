import { $, $$, download, el, segmented } from "./lib.js";

let kind = "link";
let markup = "";

await new Promise((done, stop) => document.head.append(el("script", { src: "/assets/vendor/qrcode-2.0.4.js", onload: done, onerror: stop })));
// Letters outside plain English, such as Arabic or é, need UTF-8 bytes
qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)];

const light = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

const content = () => {
  if (kind === "text") return $("#text").value;
  if (kind === "link") {
    const v = $("#link").value.trim();
    return !v || /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  }
  const safe = (s) => s.replace(/([\\;,:"])/g, "\\$1");
  const ssid = $("#ssid").value;
  const pass = $("#pass").value;
  return ssid ? `WIFI:T:${pass ? "WPA" : "nopass"};S:${safe(ssid)};${pass ? `P:${safe(pass)};` : ""};` : "";
};

const render = (data) => {
  const qr = qrcode(0, $("#level").value);
  qr.addData(data);
  qr.make();
  const n = qr.getModuleCount();
  const edge = 4;
  const round = $("#shape").value === "round";
  const corner = (r, c) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
  let path = "";
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!qr.isDark(r, c)) continue;
      const [x, y] = [c + edge, r + edge];
      // The three big corner squares stay square, because scanners look for them first
      path += round && !corner(r, c) ? `M${x + 0.36} ${y}h.28a.36.36 0 0 1 .36.36v.28a.36.36 0 0 1-.36.36h-.28a.36.36 0 0 1-.36-.36v-.28a.36.36 0 0 1 .36-.36z` : `M${x} ${y}h1v1h-1z`;
    }
  }
  const side = n + edge * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="1024" height="1024" shape-rendering="${round ? "geometricPrecision" : "crispEdges"}"><rect width="${side}" height="${side}" fill="${$("#light").value}"/><path d="${path}" fill="${$("#dark").value}"/></svg>`;
};

const update = () => {
  $$("[data-kind]").forEach((f) => { f.hidden = f.dataset.kind !== kind; });
  const data = content();
  let warn = "";
  try {
    markup = data ? render(data) : "";
  } catch (_) {
    markup = "";
    warn = "That's too much for one QR code. Shorten it, or choose a simpler level above.";
  }
  if (markup) {
    const [d, l] = [light($("#dark").value), light($("#light").value)];
    if (d > l) warn = "Light dots on a dark background confuse some phones. Swap the two colors to be safe.";
    else if ((l + 0.05) / (d + 0.05) < 4) warn = "These colors are too close. Make the dots darker so phones can read the code.";
  }
  $("#view").innerHTML = markup;
  $("#view svg")?.setAttribute("role", "img");
  $("#view svg")?.setAttribute("aria-label", "Your QR code");
  if (!data) $("#view").textContent = kind === "wifi" ? "Type your network name to see the code." : "Type something to see the code.";
  $("#warn").textContent = warn;
  $("#png").disabled = $("#svg").disabled = !markup;
};

segmented($("#kind"), (value) => { kind = value; update(); });
$("#form").addEventListener("input", update);
$("#form").addEventListener("submit", (e) => e.preventDefault());
$("#svg").addEventListener("click", () => download(new Blob([markup], { type: "image/svg+xml" }), "qr-code.svg"));
$("#png").addEventListener("click", () => {
  const img = new Image();
  img.onload = () => {
    // A whole number of pixels per square keeps every edge sharp for scanners
    const side = Number(/viewBox="0 0 (\d+)/.exec(markup)[1]);
    const px = side * Math.ceil(1024 / side);
    const canvas = el("canvas", { width: px, height: px });
    canvas.getContext("2d").drawImage(img, 0, 0, px, px);
    canvas.toBlob((blob) => download(blob, "qr-code.png"), "image/png");
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
});
update();
