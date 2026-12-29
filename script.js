(() => {
  const header = document.getElementById("site-header");
  const menuBtn = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const heroStage = document.getElementById("hero-stage");
  const densityTrigger = document.getElementById("density-trigger");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile navigation drawer
  if (menuBtn && mobileNav) {
    const closeMenu = () => {
      menuBtn.setAttribute("aria-expanded", "false");
      mobileNav.hidden = true;
      header.classList.remove("menu-open");
    };

    menuBtn.addEventListener("click", () => {
      const open = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!open));
      mobileNav.hidden = open;
      header.classList.toggle("menu-open", !open);
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
  }

  // Hero symbol density control (default: high/most detailed -> medium -> low -> high)
  if (heroStage && densityTrigger) {
    const order = [2, 1, 0];
    let step = 0;
    const layers = [...heroStage.querySelectorAll(".math-layer")];
    const dots = [...densityTrigger.querySelectorAll(".density-dots i")];
    const glyphs = ["Δ", "∑", "∫"];

    const applyDensity = (level) => {
      heroStage.dataset.level = String(level);
      layers.forEach((img) => {
        img.classList.toggle("is-active", Number(img.dataset.level) === level);
      });
      dots.forEach((dot, idx) => {
        dot.classList.toggle("is-on", idx === level);
      });
      const glyphEl = densityTrigger.querySelector(".density-glyph");
      if (glyphEl) glyphEl.textContent = glyphs[level] || "∑";
    };

    densityTrigger.addEventListener("click", () => {
      step = (step + 1) % order.length;
      applyDensity(order[step]);
    });
  }

  // Smooth cursor-hover photo reveal across the mathematical symbol portrait (non-touch pointers)
  if (heroStage && !reduce) {
    let targetX = 50;
    let targetY = 46;
    let curX = 50;
    let curY = 46;
    let hovering = false;
    let rafId = 0;

    const tick = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      heroStage.style.setProperty("--mx", `${curX.toFixed(2)}%`);
      heroStage.style.setProperty("--my", `${curY.toFixed(2)}%`);

      if (hovering || Math.abs(targetX - curX) > 0.15 || Math.abs(targetY - curY) > 0.15) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const setPointer = (e) => {
      if (e.pointerType === "touch") return;
      const r = heroStage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      targetX = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
      targetY = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
      if (!hovering) {
        hovering = true;
        heroStage.classList.add("is-hovering");
      }
      startLoop();
    };

    heroStage.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      hovering = true;
      const r = heroStage.getBoundingClientRect();
      if (r.width && r.height) {
        curX = targetX = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
        curY = targetY = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
        heroStage.style.setProperty("--mx", `${curX.toFixed(2)}%`);
        heroStage.style.setProperty("--my", `${curY.toFixed(2)}%`);
      }
      heroStage.classList.add("is-hovering");
      startLoop();
    });

    heroStage.addEventListener("pointermove", setPointer, { passive: true });

    heroStage.addEventListener("pointerleave", () => {
      hovering = false;
      heroStage.classList.remove("is-hovering");
    });
  }

  // Scroll reveals with viewport fallback for anchor jumps
  const reveals = [...document.querySelectorAll(".reveal")];
  const revealVisible = () => {
    const vh = window.innerHeight;
    reveals.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.top <= vh * 0.98 && r.bottom >= -40) {
        el.classList.add("in");
      }
    });
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -3% 0px", threshold: 0.01 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // Active nav indicator
  const navLinks = [...document.querySelectorAll(".nav a[data-nav]")];
  const sections = navLinks
    .map((a) => document.getElementById(a.dataset.nav))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    const navIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((a) => {
              a.classList.toggle("is-active", a.dataset.nav === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );
    sections.forEach((s) => navIo.observe(s));
  }

  // Share link copy helper (used by per-pick share links and the Picks toolbar)
  const shareLive = document.getElementById("share-live");
  const copyTimers = new WeakMap();

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (_) {}
    ta.remove();
    return ok;
  };

  const flashCopied = (el, announcement, labelEl, idleText) => {
    el.classList.add("is-copied");
    if (labelEl) labelEl.textContent = "Copied";
    if (shareLive && announcement) {
      shareLive.textContent = "";
      requestAnimationFrame(() => { shareLive.textContent = announcement; });
    }
    clearTimeout(copyTimers.get(el));
    copyTimers.set(el, setTimeout(() => {
      el.classList.remove("is-copied");
      if (labelEl && idleText) labelEl.textContent = idleText;
    }, 1800));
  };

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".pick-share[data-share-pick]");
    if (!btn) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const url = btn.href;
    const title = btn.closest(".pick-card")?.querySelector("h3")?.textContent.trim() || "pick";
    const copied = await copyText(url);
    if (copied) {
      flashCopied(btn, `Copied share link for ${title}`);
    } else if (navigator.share) {
      try { await navigator.share({ title: `${title}, one of Peter Ishak's picks`, url }); } catch (_) {}
    } else {
      location.href = url;
    }
  });

  // Blog: copy buttons on code blocks, a copy-link share button, and the article contents highlight
  document.querySelectorAll(".prose pre").forEach((pre) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "code-copy";
    btn.textContent = "Copy";
    btn.setAttribute("aria-label", "Copy code");
    btn.addEventListener("click", async () => {
      const code = pre.querySelector("code");
      const ok = await copyText((code || pre).innerText.replace(/\n$/, ""));
      if (ok) flashCopied(btn, "Copied code", btn, "Copy");
    });
    pre.appendChild(btn);
  });

  document.querySelectorAll("[data-copy-link]").forEach((btn) => {
    const label = btn.querySelector("span");
    const idle = label ? label.textContent : "";
    btn.addEventListener("click", async () => {
      const url = btn.dataset.copyLink || location.href;
      const ok = await copyText(url);
      if (ok) {
        flashCopied(btn, "Copied link to this post", label, idle);
      } else if (navigator.share) {
        try { await navigator.share({ title: document.title, url }); } catch (_) {}
      }
    });
  });

  const tocLinks = [...document.querySelectorAll(".post-toc a[href^='#']")];
  if (tocLinks.length && "IntersectionObserver" in window) {
    const heads = tocLinks
      .map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
      .filter(Boolean);
    const setActive = (id) => {
      tocLinks.forEach((a) => a.classList.toggle("is-active", a.hash.slice(1) === id));
    };
    const tocIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
    );
    heads.forEach((h) => tocIo.observe(h));
  }

  // Landing page: three picks for today (1 software, 1 hardware, 1 book) from /picks/
  const dailyGrid = document.getElementById("daily-picks-grid");
  if (dailyGrid) {
    const dateEl = document.getElementById("daily-picks-date");
    const allLink = document.getElementById("daily-picks-all");
    const now = new Date();
    const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);

    if (dateEl) {
      const label = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(now);
      dateEl.textContent = `Here are the three for ${label}: one app, one piece of hardware and one book.`;
    }

    const seededOrder = (items, seed) => {
      const arr = [...items];
      let s = seed >>> 0;
      const next = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };

    const pickDailyThree = (cards) => {
      const byCategory = new Map();
      cards.forEach((c) => {
        const cat = c.dataset.category || "other";
        if (!byCategory.has(cat)) byCategory.set(cat, []);
        byCategory.get(cat).push(c);
      });

      const preferred = ["software", "hardware", "books"];
      const seeds = { software: 101, hardware: 202, books: 303 };
      const chosen = [];
      const seen = new Set();

      preferred.forEach((cat) => {
        const list = byCategory.get(cat);
        if (!list || !list.length) return;
        const ordered = seededOrder(list, seeds[cat] || 404);
        const pick = ordered[((day % ordered.length) + ordered.length) % ordered.length];
        chosen.push(pick);
        seen.add(pick);
      });

      if (chosen.length < 3) {
        const rest = seededOrder(cards.filter((c) => !seen.has(c)), 505);
        for (let i = 0; chosen.length < 3 && i < rest.length; i += 1) {
          chosen.push(rest[(day + i) % rest.length]);
        }
      }
      return chosen;
    };

    const catLabels = { software: "Software", hardware: "Hardware", books: "Book" };

    const buildDailyCard = (srcCard) => {
      const cat = srcCard.dataset.category || "";
      const li = document.createElement("li");
      li.className = "pick-card";
      if (cat) li.dataset.category = cat;

      const article = document.createElement("article");
      article.className = "pick-link dp-card";

      const stage = document.createElement("div");
      stage.setAttribute("aria-hidden", "true");
      const catTag = document.createElement("span");
      catTag.className = "mono dp-cat";
      catTag.textContent = catLabels[cat] || cat;
      stage.appendChild(catTag);

      if (cat === "software") {
        stage.className = "dp-stage dp-stage--soft";
        const badge = srcCard.querySelector(".pc-badge");
        if (badge) stage.appendChild(document.importNode(badge, true));
        const tile = srcCard.querySelector(".logo-tile");
        if (tile) stage.appendChild(document.importNode(tile, true));
      } else if (cat === "hardware") {
        stage.className = "dp-stage dp-stage--visual pc-visual";
        // A drawing or a picture, whichever the pick has
        const art = srcCard.querySelector(".pc-visual svg, .pc-visual img");
        if (art) stage.appendChild(document.importNode(art, true));
        if (art?.localName === "img") stage.classList.add("has-photo");
      } else {
        stage.className = "dp-stage dp-stage--book";
        const cover = srcCard.querySelector(".book-cover");
        if (cover) stage.appendChild(document.importNode(cover, true));
      }

      const body = document.createElement("div");
      body.className = "pc-body";

      const metaSrc = srcCard.querySelector(".pc-meta");
      const authorSrc = srcCard.querySelector(".book-author");
      const meta = document.createElement("span");
      meta.className = "mono pc-meta";
      const metaText = metaSrc ? metaSrc.textContent.trim() : "";
      const authorText = authorSrc ? authorSrc.textContent.trim() : "";
      meta.textContent = authorText && metaText ? `${authorText} · ${metaText}` : (authorText || metaText);
      body.appendChild(meta);

      const h3Src = srcCard.querySelector("h3");
      if (h3Src) body.appendChild(document.importNode(h3Src, true));

      const descSrc = srcCard.querySelector("p");
      if (descSrc) body.appendChild(document.importNode(descSrc, true));

      const footSrc = srcCard.querySelector(".pc-foot");
      if (footSrc) body.appendChild(document.importNode(footSrc, true));

      article.append(stage, body);
      li.appendChild(article);
      return li;
    };

    const syncSymbols = (doc, cards) => {
      const defs = document.querySelector(".svg-defs");
      if (!defs) return;
      cards.forEach((card) => {
        card.querySelectorAll("use").forEach((u) => {
          const ref = u.getAttribute("href") || u.getAttribute("xlink:href") || "";
          if (!ref.startsWith("#")) return;
          const id = ref.slice(1);
          if (document.getElementById(id)) return;
          const sym = doc.getElementById(id);
          if (sym) defs.appendChild(document.importNode(sym, true));
        });
      });
    };

    (async () => {
      try {
        const res = await fetch(new URL("picks/", location.href).href);
        if (!res.ok) return;
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        const allCards = [...doc.querySelectorAll("#picks .pick-card")];
        if (!allCards.length) return;

        if (allLink) {
          const span = allLink.querySelector("span");
          if (span) span.textContent = `All ${allCards.length} picks`;
        }

        const chosen = pickDailyThree(allCards);
        syncSymbols(doc, chosen);
        dailyGrid.replaceChildren(...chosen.map(buildDailyCard));
      } catch (_) {
        // Keep the 3 static fallback cards if /picks/ cannot be fetched
      }
    })();
  }

  // Picks page: category chips + search + share links, all client-side over static cards
  const picksRoot = document.getElementById("picks");
  const picksInput = document.getElementById("picks-search");
  if (picksRoot && picksInput) {
    const chips = [...document.querySelectorAll(".chip[data-filter]")];
    const cards = [...picksRoot.querySelectorAll(".pick-card")];
    const groups = [...picksRoot.querySelectorAll(".pick-group")];
    const clearBtn = document.getElementById("search-clear");
    const resetBtn = document.getElementById("picks-reset");
    const shareListBtn = document.getElementById("picks-share");
    const shareListLabel = shareListBtn?.querySelector(".picks-share-label");
    const status = document.getElementById("picks-status");
    const empty = document.getElementById("picks-empty");
    const emptyTerm = document.getElementById("picks-empty-term");
    const filters = new Set(chips.map((c) => c.dataset.filter));
    const cardById = new Map(cards.filter((c) => c.id).map((c) => [c.id, c]));
    const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const haystack = new Map(cards.map((c) => [c, norm(`${c.textContent} ${c.dataset.keywords || ""}`)]));
    let filter = "all";
    let sharedCard = null;

    chips.forEach((chip) => {
      const n = chip.dataset.filter === "all"
        ? cards.length
        : cards.filter((c) => c.dataset.category === chip.dataset.filter).length;
      const count = chip.querySelector(".chip-count");
      if (count) count.textContent = String(n);
    });

    const clearShared = () => {
      if (sharedCard) {
        sharedCard.classList.remove("is-shared");
        sharedCard = null;
      }
    };

    const currentListUrl = () => {
      const u = new URL(location.pathname, location.origin);
      const q = picksInput.value.trim();
      if (q) u.searchParams.set("q", q);
      if (filter !== "all") u.hash = filter;
      return u.href;
    };

    // A category with no search shares its own page (/picks/software/), which carries that
    // category's link-preview card; anything else shares the list URL with the Picks card.
    const shareListUrl = () => (filter !== "all" && !picksInput.value.trim()
      ? new URL(`/picks/${filter}/`, location.origin).href
      : currentListUrl());

    const apply = () => {
      const raw = picksInput.value.trim();
      const terms = norm(raw).split(/\s+/).filter(Boolean);
      let shown = 0;
      cards.forEach((card) => {
        const ok = (filter === "all" || card.dataset.category === filter)
          && terms.every((t) => haystack.get(card).includes(t));
        card.hidden = !ok;
        if (ok) shown += 1;
      });
      if (sharedCard && sharedCard.hidden) clearShared();
      groups.forEach((g) => { g.hidden = !g.querySelector(".pick-card:not([hidden])"); });
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.filter === filter)));
      if (clearBtn) clearBtn.hidden = !picksInput.value;
      if (empty) empty.hidden = shown > 0;
      if (emptyTerm) emptyTerm.textContent = raw || filter;
      if (status) {
        status.textContent = shown === cards.length
          ? `${shown} picks`
          : `Showing ${shown} of ${cards.length} picks`;
      }
    };

    const setFilter = (next) => {
      clearShared();
      filter = filters.has(next) ? next : "all";
      history.replaceState(null, "", currentListUrl());
      apply();
    };

    const highlightPick = (slug, scroll) => {
      clearShared();
      const card = cardById.get(slug);
      if (!card) return;
      if (card.hidden) {
        filter = "all";
        picksInput.value = "";
        apply();
      }
      card.classList.add("is-shared");
      sharedCard = card;
      if (scroll) {
        requestAnimationFrame(() => {
          card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        });
      }
    };

    chips.forEach((chip) => chip.addEventListener("click", () => setFilter(chip.dataset.filter)));
    picksInput.addEventListener("input", apply);
    picksInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && picksInput.value) {
        picksInput.value = "";
        apply();
      }
    });
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        picksInput.value = "";
        history.replaceState(null, "", currentListUrl());
        apply();
        picksInput.focus();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        picksInput.value = "";
        setFilter("all");
      });
    }
    if (shareListBtn) {
      shareListBtn.addEventListener("click", async () => {
        const url = shareListUrl();
        const copied = await copyText(url);
        if (copied) {
          flashCopied(shareListBtn, "Copied link to picks", shareListLabel, "Share");
        } else if (navigator.share) {
          try { await navigator.share({ title: document.title, url }); } catch (_) {}
        }
      });
    }

    const readHash = () => {
      const raw = location.hash.slice(1);
      try { return decodeURIComponent(raw); } catch (_) { return raw; }
    };

    const params = new URLSearchParams(location.search);
    const initQuery = params.get("q");
    const initPick = params.get("pick");
    const fromHash = readHash();

    if (initQuery) picksInput.value = initQuery;
    if (filters.has(fromHash)) filter = fromHash;
    apply();

    const sharedSlug = cardById.has(fromHash)
      ? fromHash
      : (initPick && cardById.has(initPick) ? initPick : "");
    if (sharedSlug) {
      highlightPick(sharedSlug, true);
    }

    window.addEventListener("hashchange", () => {
      const h = readHash();
      if (cardById.has(h)) {
        highlightPick(h, true);
      } else if (filters.has(h)) {
        clearShared();
        filter = h;
        apply();
      } else if (!h) {
        clearShared();
        filter = "all";
        apply();
      }
    });
  }

  // Header scroll state + gentle plate parallax
  const plates = [...document.querySelectorAll(".plate")];
  let ticking = false;

  const update = () => {
    ticking = false;
    header.classList.toggle("is-scrolled", window.scrollY > 16);
    revealVisible();
    if (reduce) return;

    const vh = window.innerHeight;
    plates.forEach((plate) => {
      const r = plate.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      plate.style.setProperty("--p", (-p).toFixed(3));
    });
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();

  // Newsletter form
  document.querySelectorAll("form[data-newsletter]").forEach((form) => {
    const status = form.querySelector(".nl-status");
    const input = form.elements.email;
    const button = form.querySelector("button");
    const say = (text, bad) => {
      status.textContent = text;
      status.classList.toggle("is-bad", Boolean(bad));
      input.setAttribute("aria-invalid", String(Boolean(bad)));
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!input.value.trim() || !input.checkValidity()) {
        say("That email doesn't look right. Check it and try again.", true);
        input.focus();
        return;
      }
      button.disabled = true;
      say("Signing you up…");
      try {
        const res = await fetch("/api/newsletter", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: input.value, website: form.elements.website.value, source: form.dataset.newsletter }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "That didn't work. Try again in a minute.");
        form.classList.add("is-done");
        say("You're on the list. The next issue comes straight to your inbox.");
      } catch (err) {
        say(err instanceof TypeError ? "No connection. Check your internet and try again." : err.message, true);
      } finally {
        button.disabled = false;
      }
    });
  });

  // The changelog used to be a section of the homepage
  if (["#journey", "#build-log"].includes(location.hash)) location.replace("/changelog/");
})();
