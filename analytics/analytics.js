(() => {
  const $ = (id) => document.getElementById(id);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const num = new Intl.NumberFormat("en-US");
  const TOP = 12;

  let data = null;
  let days = 30;
  let allLinks = false;
  let request = 0;

  // All values from the server are set as text, never as HTML.
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  const people = (rows) => new Set(rows.map((r) => r.person)).size;
  const groupBy = (rows, key) => {
    const groups = new Map();
    for (const r of rows) {
      const k = key(r);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(r);
    }
    return [...groups].sort((a, b) => b[1].length - a[1].length);
  };

  const title = (slug) => {
    const s = (slug || "").replace(/-/g, " ");
    return s ? s[0].toUpperCase() + s.slice(1) : "Not recorded";
  };
  const regions = new Intl.DisplayNames(["en"], { type: "region" });
  const country = (code) => {
    if (!code) return "Unknown";
    try { return regions.of(code); } catch (_) { return code; }
  };

  const utcDay = (day) => new Date(`${day}T00:00:00Z`);
  const shortDay = (day) =>
    new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(utcDay(day));
  const when = (at) => {
    const [day, time] = at.split(" ");
    return `${day === data.today ? "Today" : shortDay(day)}, ${time}`;
  };

  /* ---------------------------------------------------------------- chart */

  const buckets = (clicks) => {
    if (data.days === 1) {
      return Array.from({ length: 24 }, (_, h) => {
        const hour = String(h).padStart(2, "0");
        return { label: `${hour}:00`, rows: clicks.filter((c) => c.at.slice(0, 10) === data.today && c.at.slice(11, 13) === hour) };
      });
    }
    const byDay = new Map(groupBy(clicks, (c) => c.at.slice(0, 10)));
    return Array.from({ length: data.days }, (_, i) => {
      const d = utcDay(data.today);
      d.setUTCDate(d.getUTCDate() - (data.days - 1 - i));
      const day = d.toISOString().slice(0, 10);
      return { label: shortDay(day), rows: byDay.get(day) || [] };
    });
  };

  // Axis tops that split into two whole numbers: 2, 4, 10, 20, 40, 100...
  const niceTop = (max) => {
    for (let unit = 1; ; unit *= 10) {
      for (const m of [2, 4, 10]) if (m * unit >= max) return m * unit;
    }
  };

  const tip = $("tip");
  const hideTip = () => { tip.hidden = true; };
  const showTip = (col, bucket) => {
    const bar = col.firstElementChild.getBoundingClientRect();
    const n = bucket.rows.length;
    tip.replaceChildren(
      el("b", { textContent: `${num.format(n)} ${n === 1 ? "click" : "clicks"}` }),
      `${bucket.label}, ${num.format(people(bucket.rows))} ${people(bucket.rows) === 1 ? "person" : "people"}`
    );
    tip.hidden = false;
    const half = tip.offsetWidth / 2 + 8;
    tip.style.left = `${Math.min(innerWidth - half, Math.max(half, bar.left + bar.width / 2))}px`;
    tip.style.top = `${bar.top}px`;
  };

  const drawChart = (clicks) => {
    $("t-time").textContent = data.days === 1 ? "Clicks per hour" : "Clicks per day";
    const list = buckets(clicks);
    const top = niceTop(Math.max(...list.map((b) => b.rows.length), 1));
    const plot = el("div", { className: "an-plot" });
    for (const v of [0, top / 2, top]) {
      const line = el("div", { className: "an-gridline" }, el("span", { textContent: num.format(v) }));
      line.style.bottom = `${(v / top) * 100}%`;
      plot.append(line);
    }
    const last = list.length - 1;
    const step = Math.ceil(list.length / (innerWidth < 720 ? 3 : 6));
    const cols = el("div", { className: "an-cols" });
    list.forEach((b, i) => {
      const bar = el("i");
      bar.style.height = `${(b.rows.length / top) * 100}%`;
      const col = el("div", { className: "an-col" }, bar);
      if (i === last || (i % step === 0 && last - i >= step * 0.7)) col.append(el("span", { textContent: b.label }));
      col.addEventListener("pointerenter", () => showTip(col, b));
      col.addEventListener("pointerleave", hideTip);
      cols.append(col);
    });
    plot.append(cols);
    $("chart").replaceChildren(plot);

    $("chart-table").replaceChildren(
      el("table", { className: "an-table" },
        el("thead", {}, el("tr", {},
          el("th", { textContent: data.days === 1 ? "Hour" : "Day" }),
          el("th", { className: "num", textContent: "Clicks" }),
          el("th", { className: "num", textContent: "People" }))),
        el("tbody", {}, ...[...list].reverse().map((b) => el("tr", {},
          el("td", { textContent: b.label }),
          el("td", { className: "num", textContent: num.format(b.rows.length) }),
          el("td", { className: "num", textContent: num.format(people(b.rows)) })))))
    );
  };

  /* --------------------------------------------------------------- tables */

  const copyLink = async (btn, slug) => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/go/${slug}`);
      btn.textContent = "Copied";
      $("live").textContent = "Copied tracked link";
    } catch (_) {
      btn.textContent = "Couldn't copy";
    }
    setTimeout(() => { btn.textContent = "Copy tracked link"; }, 1600);
  };

  const drawLinks = (clicks, kind, page) => {
    const tracked = new Set(data.links.map((l) => l.link));
    const rows = groupBy(clicks, (c) => c.link).map(([link, list]) => ({ link, name: list[0].name, destination: list[0].destination, list }));
    if (!page && (!kind || kind === "outbound")) {
      const seen = new Set(rows.map((r) => r.link));
      for (const l of data.links) if (!seen.has(l.link)) rows.push({ ...l, list: [] });
    }
    const max = Math.max(...rows.map((r) => r.list.length), 1);
    const shown = allLinks ? rows : rows.slice(0, TOP);

    $("links").tBodies[0].replaceChildren(...shown.map((r) => {
      const n = r.list.length;
      const name = el("td", { className: "an-link" }, el("b", { textContent: r.name }));
      if (r.destination && r.destination !== r.name) name.append(el("span", { textContent: r.destination }));
      if (n) {
        const bar = el("i", { className: "an-bar" });
        bar.style.width = `${(n / max) * 100}%`;
        name.append(bar);
      }
      const action = el("td");
      if (tracked.has(r.link)) {
        const btn = el("button", { type: "button", className: "an-copy", textContent: "Copy tracked link" });
        btn.addEventListener("click", () => copyLink(btn, r.link));
        action.append(btn);
      }
      return el("tr", { className: n ? "" : "an-zero" }, name,
        el("td", { className: "num", textContent: num.format(n) }),
        el("td", { className: "num", textContent: num.format(people(r.list)) }),
        el("td", { textContent: n ? when(r.list[0].at) : "No clicks yet" }),
        action);
    }));
    $("links-more").hidden = rows.length <= TOP;
    $("links-more").textContent = allLinks ? "Show fewer links" : `Show all ${rows.length} links`;
  };

  const drawList = (id, clicks, key, name = (k) => k) => {
    const groups = groupBy(clicks, key).slice(0, 8);
    const max = groups[0]?.[1].length || 1;
    $(id).replaceChildren(...(groups.length
      ? groups.map(([k, list]) => {
          const bar = el("i");
          bar.style.width = `${(list.length / max) * 100}%`;
          const label = name(k);
          return el("li", {}, el("span", { textContent: label, title: label }), el("b", { textContent: num.format(list.length) }), bar);
        })
      : [el("li", { className: "an-empty", textContent: "No clicks in this period" })]));
  };

  const drawRecent = (clicks) => {
    const cells = (c) => [when(c.at), c.name, title(c.page), title(c.placement), c.source, country(c.country), c.device];
    $("recent").tBodies[0].replaceChildren(...(clicks.length
      ? clicks.slice(0, 25).map((c) => el("tr", {}, ...cells(c).map((t) => el("td", { textContent: t }))))
      : [el("tr", {}, el("td", { className: "an-empty", colSpan: 7, textContent: "No clicks in this period" }))]));
  };

  /* --------------------------------------------------------------- report */

  const fillPages = () => {
    const select = $("f-page");
    const current = select.value;
    const pages = [...new Set([...data.views, ...data.clicks].map((r) => r.page))].sort();
    select.replaceChildren(
      el("option", { value: "", textContent: "All pages" }),
      ...pages.map((p) => el("option", { value: p, textContent: title(p) }))
    );
    select.value = pages.includes(current) ? current : "";
  };

  const draw = () => {
    const page = $("f-page").value;
    const kind = $("f-kind").value;
    const onPage = (r) => !page || r.page === page;
    const clicks = data.clicks.filter((c) => onPage(c) && (!kind || c.kind === kind));
    const visitors = new Set(data.views.filter(onPage).map((v) => v.person));
    const clickers = new Set(clicks.map((c) => c.person));
    const both = [...clickers].filter((p) => visitors.has(p)).length;

    $("s-clicks").textContent = num.format(clicks.length);
    $("s-people").textContent = num.format(clickers.size);
    $("s-visitors").textContent = num.format(visitors.size);
    $("s-rate").textContent = visitors.size ? `${Math.round((both / visitors.size) * 100)}%` : "–";

    drawChart(clicks);
    drawLinks(clicks, kind, page);
    drawList("l-pages", clicks, (c) => c.page, title);
    drawList("l-place", clicks, (c) => c.placement, title);
    drawList("l-source", clicks, (c) => c.source);
    drawList("l-country", clicks, (c) => c.country, country);
    drawList("l-device", clicks, (c) => c.device || "Unknown");
    drawRecent(clicks);

    $("note").textContent =
      `Times are in ${tz.replace(/_/g, " ")}. New clicks can take a minute or two to appear. Bots are not counted.` +
      (data.truncated ? " This period has more activity than the page can load, so the oldest part is missing." : "");
  };

  const show = (view) => {
    $("login").hidden = view !== "login";
    $("dash").hidden = view !== "dash";
    if (view === "login") $("password").focus();
  };

  const load = async () => {
    const mine = (request += 1);
    document.querySelectorAll("[data-days]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.days) === days)));
    $("dash-error").textContent = "";
    $("report").classList.add("is-loading");
    $("refresh").disabled = true;
    try {
      const res = await fetch(`/api/analytics?days=${days}&tz=${encodeURIComponent(tz)}`);
      const body = await res.json().catch(() => ({}));
      if (mine !== request) return;
      if (res.status === 401) return show("login");
      show("dash");
      if (!res.ok) throw new Error(body.error || "The numbers could not be loaded. Try again.");
      data = body;
      fillPages();
      draw();
    } catch (err) {
      if (mine !== request) return;
      show("dash");
      $("dash-error").textContent = err instanceof TypeError ? "No connection. Check your internet, then refresh." : err.message;
    } finally {
      if (mine === request) {
        $("report").classList.remove("is-loading");
        $("refresh").disabled = false;
      }
    }
  };

  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = e.target.querySelector("button");
    $("login-error").textContent = "";
    button.disabled = true;
    try {
      const res = await fetch("/api/analytics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password: $("password").value }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Sign-in did not work. Try again.");
      $("password").value = "";
      await load();
    } catch (err) {
      $("login-error").textContent = err instanceof TypeError ? "No connection. Check your internet, then try again." : err.message;
      $("password").select();
    } finally {
      button.disabled = false;
    }
  });

  $("sign-out").addEventListener("click", async () => {
    await fetch("/api/analytics", { method: "DELETE" }).catch(() => {});
    location.reload();
  });
  document.querySelectorAll("[data-days]").forEach((b) => b.addEventListener("click", () => { days = Number(b.dataset.days); load(); }));
  $("f-page").addEventListener("change", draw);
  $("f-kind").addEventListener("change", draw);
  $("refresh").addEventListener("click", load);
  $("links-more").addEventListener("click", () => { allLinks = !allLinks; draw(); });
  addEventListener("scroll", hideTip, { passive: true });

  load();
})();
