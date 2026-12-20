// Next Value Digital - shared site behaviour
document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Mobile nav toggle
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      links.classList.toggle("open");
      toggle.setAttribute(
        "aria-expanded",
        links.classList.contains("open") ? "true" : "false"
      );
    });
    links.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => links.classList.remove("open"))
    );
  }

  // Header shrink + scrolled state, and scroll progress bar
  const header = document.querySelector(".site-header");
  const progress = document.querySelector(".scroll-progress");
  // une seule mise à jour par image ; la barre de progression bouge en transform (pas de recalcul de mise en page)
  let maxScroll = 1, scrolled = null, scrollTick = false;
  const measureScroll = () => { const h = document.documentElement; maxScroll = Math.max(1, h.scrollHeight - h.clientHeight); };
  if (progress) Object.assign(progress.style, { width: "100%", transformOrigin: "0 50%", transition: "none", transform: "scaleX(0)" });
  const onScroll = () => {
    scrollTick = false;
    const y = window.scrollY, sc = y > 20;
    if (header && sc !== scrolled) {
      scrolled = sc;
      header.style.padding = sc ? "10px 0" : "18px 0";
      header.classList.toggle("scrolled", sc);
    }
    if (progress) progress.style.transform = "scaleX(" + Math.min(1, y / maxScroll).toFixed(4) + ")";
  };
  window.addEventListener("scroll", () => { if (!scrollTick) { scrollTick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", () => { measureScroll(); onScroll(); });
  window.addEventListener("load", () => { measureScroll(); onScroll(); });
  if ("ResizeObserver" in window) new ResizeObserver(measureScroll).observe(document.body);
  measureScroll();
  onScroll();

  // Reveal-on-scroll with automatic stagger for grouped siblings
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (!reduceMotion && "IntersectionObserver" in window && revealEls.length) {
    // assign a small incremental delay to siblings sharing a parent
    const groups = new Map();
    revealEls.forEach((el) => {
      const parent = el.parentElement;
      const idx = groups.get(parent) || 0;
      if (idx > 0) el.style.transitionDelay = Math.min(idx * 0.09, 0.6) + "s";
      groups.set(parent, idx + 1);
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
            // the stagger delay is for the entrance only: clear it so hover
            // states respond immediately afterwards
            const el = entry.target;
            setTimeout(() => { el.style.transitionDelay = ""; }, 1800);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));

    // Safety net: never leave content hidden. Anything already scrolled
    // into or past the viewport is revealed, even if the observer missed it
    // (fast scrolling, anchor jumps, browser quirks).
    const sweep = () => {
      const limit = window.innerHeight;
      revealEls.forEach((el) => {
        if (el.classList.contains("is-visible")) return;
        if (el.getBoundingClientRect().top < limit) {
          el.classList.add("is-visible");
          io.unobserve(el);
        }
      });
    };
    let sweepTimer = null;
    window.addEventListener("scroll", () => {
      clearTimeout(sweepTimer);
      sweepTimer = setTimeout(sweep, 150);
    }, { passive: true });
    window.addEventListener("load", () => setTimeout(sweep, 400));
    window.addEventListener("hashchange", () => setTimeout(sweep, 100));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  // Count-up animation for elements with data-count
  const counters = document.querySelectorAll("[data-count]");
  if (counters.length) {
    // locale-aware digits: "2,5" on French pages, "2.5" on English ones
    const lang = document.documentElement.lang || "fr";
    const label = (el, v) => {
      const decimals = (el.getAttribute("data-count").split(".")[1] || "").length;
      return (el.getAttribute("data-prefix") || "") + v.toLocaleString(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + (el.getAttribute("data-suffix") || "");
    };
    // Le nombre garde dès le départ la largeur du nombre final : le texte à côté prend tout de suite
    // sa place définitive (une ou deux lignes) et la page ne saute plus pendant le comptage.
    const reserve = (el) => {
      if (el.dataset.counted) return;
      const shown = el.textContent;
      el.style.minWidth = "";
      el.textContent = label(el, parseFloat(el.getAttribute("data-count")));
      el.style.minWidth = el.getBoundingClientRect().width + "px";
      el.textContent = shown;
    };
    const done = (el) => { el.dataset.counted = "1"; el.style.minWidth = ""; };
    const runCount = (el) => {
      const target = parseFloat(el.getAttribute("data-count"));
      if (reduceMotion) {
        el.textContent = label(el, target);
        done(el);
        return;
      }
      reserve(el);
      const duration = 1400;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = label(el, target * eased);
        if (p < 1) requestAnimationFrame(step);
        else done(el);
      };
      requestAnimationFrame(step);
    };
    if (!reduceMotion) {
      const reserveAll = () => counters.forEach(reserve);
      reserveAll();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveAll);
      let reserveTimer = null, lastW = window.innerWidth;
      window.addEventListener("resize", () => {
        if (window.innerWidth === lastW) return; // barre d'adresse du téléphone : seule la hauteur change
        lastW = window.innerWidth;
        clearTimeout(reserveTimer);
        reserveTimer = setTimeout(reserveAll, 150);
      });
    }
    if ("IntersectionObserver" in window) {
      const cio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              runCount(entry.target);
              cio.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.6 }
      );
      counters.forEach((el) => cio.observe(el));
    } else {
      counters.forEach(runCount);
    }
  }

  // FAQ accordion
  document.querySelectorAll(".faq-q").forEach((q) => {
    q.addEventListener("click", () => {
      const item = q.closest(".faq-item");
      const wasOpen = item.classList.contains("open");
      const list = item.closest(".faq-list");
      if (list) {
        list.querySelectorAll(".faq-item.open").forEach((o) => {
          o.classList.remove("open");
          const b = o.querySelector(".faq-q");
          if (b) b.setAttribute("aria-expanded", "false");
        });
      }
      if (!wasOpen) {
        item.classList.add("open");
        q.setAttribute("aria-expanded", "true");
      }
    });
  });

  // Blog category filter + search
  const catPills = document.querySelectorAll(".cat-pill");
  const searchInput = document.querySelector("[data-blog-search]");
  const posts = document.querySelectorAll("[data-post]");
  const applyFilter = () => {
    const active = document.querySelector(".cat-pill.active");
    const cat = active ? active.getAttribute("data-cat") : "all";
    const term = searchInput ? searchInput.value.trim().toLowerCase() : "";
    posts.forEach((post) => {
      const pc = post.getAttribute("data-cat") || "";
      const text = post.textContent.toLowerCase();
      const matchCat = cat === "all" || pc === cat;
      const matchTerm = !term || text.includes(term);
      post.style.display = matchCat && matchTerm ? "" : "none";
    });
  };
  if (catPills.length) {
    catPills.forEach((pill) =>
      pill.addEventListener("click", () => {
        catPills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        applyFilter();
      })
    );
  }
  if (searchInput) searchInput.addEventListener("input", applyFilter);

  // Footer year
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // Envoi d'un formulaire : Netlify Forms (enregistré dans le tableau de bord Netlify)
  // + FormSubmit en parallèle pour l'e-mail. Réussi si l'un des deux confirme vraiment.
  window.nvSend = (form) => {
    const fd = new FormData(form);
    const toNetlify = form.getAttribute("name")
      ? fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams([...fd].filter(([k]) => !k.startsWith("_"))).toString() })
          .then((r) => r.ok).catch(() => false)
      : Promise.resolve(false);
    const action = form.getAttribute("data-mail") || form.getAttribute("action") || "";
    const toMail = /formsubmit\.co/.test(action)
      ? fetch(action, { method: "POST", body: fd, headers: { Accept: "application/json" } })
          .then((r) => r.ok ? r.json() : {}).then((j) => j && (j.success === true || j.success === "true")).catch(() => false)
      : Promise.resolve(false);
    return Promise.all([toNetlify, toMail]).then(([a, b]) => a || b);
  };

  document.querySelectorAll("form[data-fake-submit]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const successId = form.getAttribute("data-fake-submit");
      const success = successId ? document.querySelector(successId) : null;
      const errorEl = form.querySelector("[data-form-error]") || (form.parentElement && form.parentElement.querySelector("[data-form-error]"));
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (errorEl) errorEl.classList.remove("show");
      if (success) success.classList.remove("show");
      window.nvSend(form).then((ok) => {
        if (submitBtn) submitBtn.disabled = false;
        if (ok) {
          if (success) { success.classList.add("show"); success.scrollIntoView({ behavior: "smooth", block: "center" }); }
          form.reset();
        } else if (errorEl) {
          errorEl.classList.add("show");
          errorEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  });
});
