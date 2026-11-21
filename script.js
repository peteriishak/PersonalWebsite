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
})();
