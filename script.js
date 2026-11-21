(() => {
  const root = document.documentElement;
  const header = document.getElementById("site-header");
  const menuBtn = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const themeButtons = [...document.querySelectorAll("#theme-toggle, #theme-toggle-mobile")];
  const darkSections = [...document.querySelectorAll(".surface-charcoal")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Theme switch: Balanced (default) <-> Dark
  const syncThemeUI = () => {
    const isDark = root.dataset.theme === "dark";
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isDark));
      const label = btn.querySelector(".theme-label");
      if (label) label.textContent = isDark ? "LIGHT" : "DARK";
    });
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", isDark ? "#111114" : "#F4EFE6");
  };

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "balanced" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("pi-theme", next);
      } catch {}
      syncThemeUI();
      update();
    });
  });

  syncThemeUI();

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

  // Adaptive header contrast (matches charcoal vs cream/white underneath) + gentle plate parallax
  const plates = [...document.querySelectorAll(".plate")];
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 16);

    const headerH = header.offsetHeight || 72;
    const isDarkTheme = root.dataset.theme === "dark";
    const overDarkSection =
      isDarkTheme ||
      darkSections.some((sec) => {
        const rect = sec.getBoundingClientRect();
        return rect.top <= headerH + 2 && rect.bottom > headerH;
      });
    header.classList.toggle("on-dark", overDarkSection);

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
