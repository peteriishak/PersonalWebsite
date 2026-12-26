// The sales page (page previews, the price, the checkout), the thank you page, and the review form.

const $ = (id) => document.getElementById(id);

/* --------------------------------------------------------- page previews */

const look = $("pb-look");
if (look?.showModal) {
  const big = look.querySelector("img");
  document.querySelectorAll("[data-look]").forEach((a) => a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    big.src = a.href;
    big.alt = `Page from the book: ${a.dataset.look}`;
    look.showModal();
    look.scrollTop = 0;
  }));
  look.addEventListener("click", (e) => { if (e.target === look) look.close(); });
}

/* -------------------------------------------------------- price, checkout */

const priceForm = $("pb-form");
if (priceForm) {
  const amount = $("pb-amount");
  const choices = [...priceForm.querySelectorAll("[data-amount]")];
  const submit = priceForm.querySelector("[type=submit]");
  const pay = $("pb-pay");
  const status = $("pb-status");
  const gift = $("pb-gift");
  const asks = { email: $("pb-email"), note: $("pb-words") };
  let open = null;

  const read = () => {
    const s = amount.value.trim().replace(/^\$\s*/, "").replace(/^(\d+),(\d{1,2})$/, "$1.$2");
    return /^\d{1,6}(\.\d{1,2})?$/.test(s) ? Number(s) : null;
  };
  const show = (n) => (n % 1 ? `$${n.toFixed(2)}` : `$${n}`);
  const refresh = () => {
    const n = read();
    choices.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.amount) === n)));
    $("pb-for").textContent = n === null ? "" : ` for ${show(n)}`;
    // $0 costs a note instead of money
    gift.hidden = n !== 0;
    $("pb-seller").hidden = n === 0;
    for (const el of Object.values(asks)) { el.required = n === 0; el.removeAttribute("aria-invalid"); }
    status.textContent = "";
    amount.removeAttribute("aria-invalid");
  };
  choices.forEach((b) => b.addEventListener("click", () => { amount.value = b.dataset.amount; refresh(); }));
  amount.addEventListener("input", refresh);
  for (const el of Object.values(asks)) el.addEventListener("input", () => { el.removeAttribute("aria-invalid"); status.textContent = ""; });
  refresh();

  const loadWhop = () => new Promise((done, stop) => {
    if (window.WhopElements) return done(window.WhopElements);
    const s = document.createElement("script");
    s.src = "https://cdn.whop.com/elements/amber/elements.js";
    s.dataset.whopElements = "";
    s.onload = () => (window.WhopElements ? done(window.WhopElements) : stop(new Error("Whop is not ready")));
    s.onerror = () => stop(new Error("Whop could not be loaded"));
    document.head.append(s);
  });

  const back = () => {
    open?.destroy();
    open = null;
    pay.hidden = true;
    priceForm.hidden = false;
  };
  $("pb-change").addEventListener("click", () => { back(); amount.focus(); });

  priceForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = "";
    let made;
    try {
      const res = await fetch(priceForm.action, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...(read() === 0 ? Object.fromEntries(new FormData(priceForm)) : {}), amount: amount.value, placement: "price" }) });
      made = await res.json().catch(() => ({}));
      if (!res.ok) {
        status.textContent = made.error || "The checkout didn't open. Try again in a minute.";
        if (res.status === 400) { const wrong = asks[made.field] || amount; wrong.setAttribute("aria-invalid", "true"); wrong.focus(); }
        return;
      }
      if (made.free) return location.assign("/playbook/thanks/");
    } catch (_) {
      status.textContent = "No connection. Check your internet and try again.";
      return;
    } finally {
      submit.disabled = false;
    }

    $("pb-price").textContent = made.price;
    $("pb-hosted").href = made.url;
    const box = document.createElement("div");
    const wait = document.createElement("p");
    wait.className = "pb-small";
    wait.textContent = "Opening the checkout…";
    $("pb-checkout").replaceChildren(wait, box);
    priceForm.hidden = true;
    pay.hidden = false;
    pay.focus({ preventScroll: true });
    pay.scrollIntoView({ block: "start" });

    // If the checkout can't be shown here, Whop's own page always works
    const elsewhere = () => { if (!pay.hidden && wait.isConnected) location.assign(made.url); };
    const timer = setTimeout(elsewhere, 15000);
    try {
      const whop = await loadWhop();
      if (pay.hidden) return clearTimeout(timer);
      open = whop().checkout.create({
        checkoutConfiguration: made.id,
        returnUrl: `${location.origin}/playbook/thanks/`,
        appearance: { theme: { appearance: "light", accentColor: "brown", grayColor: "sand" }, variables: { "--radius": "12px" } },
        onComplete: (got) => {
          if (got.result === "payment") location.assign("/playbook/thanks/?status=succeeded");
        },
      });
      open.create("checkout", {
        onReady: () => { clearTimeout(timer); wait.remove(); },
        onError: () => { clearTimeout(timer); elsewhere(); },
      }).mount(box);
    } catch (err) {
      console.error(err);
      clearTimeout(timer);
      elsewhere();
    }
  });

  // On a phone the button stays in reach, except where the price form or the top button is already on screen
  const bar = $("pb-bar");
  const near = new Set();
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((e) => near[e.isIntersecting ? "add" : "delete"](e.target));
    bar.hidden = near.size > 0;
  });
  [document.querySelector(".pb-actions"), $("get"), document.querySelector(".site-footer")].forEach((el) => el && watch.observe(el));
}

/* ------------------------------------------------------------- thank you */

if ($("pt-failed") && /^(failed|canceled)$/.test(new URLSearchParams(location.search).get("status") || "")) {
  $("pt-paid").hidden = true;
  $("pt-failed").hidden = false;
}

/* ----------------------------------------------------------- review form */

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
