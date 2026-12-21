// The clock next to the holiday price, the public reviews, and the review form.

/* ----------------------------------------------------------------- clock */

const clocks = [...document.querySelectorAll("[data-until]")];
if (clocks.length) {
  const end = Date.parse(clocks[0].dataset.until);
  const tick = () => {
    const left = Math.max(0, Math.floor((end - Date.now()) / 1000));
    const parts = { d: Math.floor(left / 86400), h: Math.floor(left / 3600) % 24, m: Math.floor(left / 60) % 60, s: left % 60 };
    for (const c of clocks) {
      for (const [k, n] of Object.entries(parts)) c.querySelector(`[data-u="${k}"]`).textContent = k === "d" ? n : String(n).padStart(2, "0");
      c.hidden = left === 0;
    }
    if (left) return;
    clearInterval(timer);
    // Get the page again with the normal price. Once only, in case this device's clock is wrong.
    if (!sessionStorage.getItem("sale-over")) {
      sessionStorage.setItem("sale-over", "1");
      setTimeout(() => location.reload(), 2000);
    }
  };
  const timer = setInterval(tick, 1000);
  tick();
}

/* --------------------------------------------------------------- reviews */

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const stars = (n) => {
  const s = el("span", { className: "rv-rate", textContent: "★".repeat(n) + "☆".repeat(5 - n) });
  s.setAttribute("role", "img");
  s.setAttribute("aria-label", `${n} out of 5 stars`);
  return s;
};

const list = document.getElementById("rv-list");
if (list) {
  fetch("/api/reviews").then((r) => (r.ok ? r.json() : null)).then((got) => {
    if (!got?.count) return;
    document.getElementById("rv-none").hidden = true;
    document.getElementById("rv-sum").textContent = `${got.average} out of 5, from ${got.count} ${got.count === 1 ? "review" : "reviews"}. I check each one for spam before it goes up.`;
    const day = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
    list.replaceChildren(...got.reviews.map((r) => el("li", {}, stars(r.rating), el("p", { textContent: r.body }), el("span", { className: "rv-by", textContent: `${r.name}, ${day.format(new Date(r.created_at))}` }))));
  }).catch(() => {});
}

const form = document.getElementById("rv-form");
if (form) {
  const status = document.getElementById("rv-status");
  const button = form.querySelector("button");
  const fields = { rating: form.querySelector("[name=rating]"), name: form.elements.name, body: form.elements.body };
  const say = (text, field) => {
    status.textContent = text;
    status.classList.toggle("is-bad", Boolean(field));
    fields.name.setAttribute("aria-invalid", String(field === "name"));
    fields.body.setAttribute("aria-invalid", String(field === "body"));
    fields[field]?.focus();
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (!data.rating) return say("Choose how many stars you'd give it.", "rating");
    if (!data.name.trim()) return say("Add a name. A first name is enough.", "name");
    if (data.body.trim().length < 10) return say("Write a sentence or two about the book.", "body");
    button.disabled = true;
    say("Sending…");
    try {
      const res = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return say(body.error || "That didn't work. Try again in a minute.", body.field || "other");
      const done = document.getElementById("rv-done");
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch (_) {
      say("No connection. Check your internet and try again.", "other");
    } finally {
      button.disabled = false;
    }
  });
}
