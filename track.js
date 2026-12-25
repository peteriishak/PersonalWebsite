// Click tracking, on every page. A link marked data-go="<slug>" keeps its real address in the
// page, so search engines and people hovering see where it goes, and switches to /go/<slug> at
// the moment it is clicked. /go/ counts the click, adds the UTM tags and redirects. Everything
// else (email, Amazon, share buttons, pages on this site) is counted with a small background
// request and opens as normal.
(() => {
  const slugify = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

  const areas = [
    [".site-header", "header"],
    [".site-footer, .me-foot", "footer"],
    [".me-social", "social"],
    [".me-coffee", "banner"],
    [".me-feature", "featured"],
    [".share-row, .share-btn", "share"],
  ];
  const placement = (el) => {
    for (const [selector, name] of areas) if (el.closest(selector)) return name;
    const section = el.closest("section");
    const id = section && (section.id || section.getAttribute("aria-labelledby") || section.className.split(" ")[0]);
    return id ? slugify(id.replace(/-title$/, "")) : "article";
  };

  const label = (el) =>
    (el.getAttribute("aria-label") || el.querySelector("h2, h3")?.textContent || el.textContent || "")
      .replace(/\s+/g, " ").trim().slice(0, 80);

  const count = (click) => {
    const body = new Blob([JSON.stringify(click)], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/click", body)) {
      fetch("/api/click", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  };

  const describe = (el) => {
    if (el.matches("[data-share-pick]")) {
      return { link: `share-${el.dataset.sharePick}`, name: label(el), kind: "share", destination: "Copied link" };
    }
    if (!el.href) return { link: "copy-link", name: "Copy link", kind: "share", destination: "Copied link" };
    const url = new URL(el.href, location.href);
    if (url.protocol === "mailto:") return { link: "email", name: "Email", kind: "email", destination: "Email" };
    if (!/^https?:$/.test(url.protocol)) return null;
    if (url.origin === location.origin) {
      if (url.pathname.startsWith("/api/")) return null; // the server counts these
      if (url.pathname === location.pathname) return null;
      const path = url.pathname;
      return { link: `page-${slugify(path) || "home"}`, name: path === "/" ? "Home page" : path, kind: "internal", destination: path };
    }
    const host = url.hostname.replace(/^www\./, "");
    if (el.matches(".share-btn")) {
      return { link: `share-${slugify(host)}`, name: `Share on ${label(el).replace(/^Post on /, "")}`, kind: "share", destination: host };
    }
    const pick = el.getAttribute("data-ph-capture-attribute-pick");
    return { link: pick || slugify(label(el)) || slugify(host), name: label(el) || host, kind: "outbound", destination: host };
  };

  const onClick = (e) => {
    if (e.type === "auxclick" && e.button !== 1) return;
    const el = e.target.closest?.("a[href], button[data-copy-link], button[data-count]");
    if (!el) return;
    const at = placement(el);

    if (el.dataset.count) {
      count({ link: el.dataset.count, name: el.dataset.countName || label(el), kind: "internal", destination: "On this page", placement: at });
      return;
    }

    if (el.dataset.go) {
      const real = el.getAttribute("href");
      el.setAttribute("href", `/go/${el.dataset.go}?at=${at}`);
      setTimeout(() => el.setAttribute("href", real), 0);
      return;
    }
    const click = describe(el);
    if (click) count({ ...click, placement: at });
  };

  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);
})();
