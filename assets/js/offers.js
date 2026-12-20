// Next Value Digital — offers / pricing page motion (tarifs.html, en/pricing.html)
// Staggered curtain reveal for [data-offer-reveal] blocks, price count-up on
// .offer-price .num[data-to], and a soft cursor-following light on plan cards.
// Everything is skipped under prefers-reduced-motion: content stays static.
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  // Set before first paint so hidden-start states never flash visible.
  document.documentElement.classList.add("offers-motion");

  const fmt = new Intl.NumberFormat(document.documentElement.lang || "fr");
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  const countUp = (el) => {
    const target = parseFloat(el.getAttribute("data-to"));
    if (!target) return;
    const duration = 1600;
    const start = performance.now();
    // Hold the final number's width while counting: otherwise "excl. VAT / month" jumps
    // between one and two lines as the digits grow, and the whole card changes height.
    el.style.minWidth = el.getBoundingClientRect().width + "px";
    el.style.textAlign = el.nextElementSibling && el.nextElementSibling.classList.contains("cur") ? "right" : "left";
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      // round to tens so digits roll smoothly without jitter at the end
      const v = t < 1 ? Math.round((target * easeOut(t)) / 10) * 10 : target;
      el.textContent = fmt.format(v);
      if (t < 1) requestAnimationFrame(tick);
      else el.style.minWidth = el.style.textAlign = "";
    };
    requestAnimationFrame(tick);
  };

  document.addEventListener("DOMContentLoaded", () => {
    const blocks = document.querySelectorAll("[data-offer-reveal]");

    // Stagger siblings within the same parent; stagger list items per card.
    const groups = new Map();
    blocks.forEach((el) => {
      const i = groups.get(el.parentElement) || 0;
      groups.set(el.parentElement, i + 1);
      el.style.setProperty("--d", i * 0.14 + "s");
      el.querySelectorAll(".offer-list li").forEach((li, n) => li.style.setProperty("--i", n));
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.classList.add("is-in");
          const delay = parseFloat(el.style.getPropertyValue("--d")) * 1000 || 0;
          el.querySelectorAll(".offer-price .num[data-to]").forEach((n) => {
            setTimeout(() => countUp(n), delay + 250);
          });
          setTimeout(() => el.classList.add("is-settled"), delay + 1300);
          io.unobserve(el);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" }
    );
    blocks.forEach((el) => io.observe(el));

    // Safety net: reveal anything already reached, even if the observer
    // missed it, so a plan can never stay invisible.
    const reveal = (el) => {
      if (el.classList.contains("is-in")) return;
      el.classList.add("is-in", "is-settled");
      el.querySelectorAll(".offer-price .num[data-to]").forEach((n) => { n.textContent = fmt.format(parseFloat(n.getAttribute("data-to"))); });
      io.unobserve(el);
    };
    const sweep = () => blocks.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) reveal(el); });
    let t = null;
    window.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(sweep, 200); }, { passive: true });
    window.addEventListener("load", () => setTimeout(sweep, 500));
    window.addEventListener("hashchange", () => setTimeout(sweep, 100));

    // Cursor-following light on plan cards and the Prestige band.
    if (finePointer) {
      document.querySelectorAll(".offer-card, .prestige-band").forEach((card) => {
        card.addEventListener("mousemove", (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
          card.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
        });
      });
    }
  });
})();

// Budget finder tabs: work with or without motion preferences.
document.addEventListener("DOMContentLoaded", () => {
  const finder = document.querySelector(".budget-finder");
  if (!finder) return;
  finder.classList.add("js-on");
  const tabs = Array.from(finder.querySelectorAll(".budget-tab"));
  const panels = Array.from(finder.querySelectorAll(".budget-panel"));
  const fill = finder.querySelector(".ladder-fill");
  const ticks = Array.from(finder.querySelectorAll(".ladder-tick"));

  const select = (i, focus) => {
    tabs.forEach((t, n) => {
      t.classList.toggle("is-active", n === i);
      t.setAttribute("aria-selected", n === i ? "true" : "false");
      t.tabIndex = n === i ? 0 : -1;
    });
    panels.forEach((p, n) => {
      const on = n === i;
      if (on && !p.classList.contains("is-active")) {
        p.classList.add("is-active", "is-entering");
        requestAnimationFrame(() => requestAnimationFrame(() => p.classList.remove("is-entering")));
      } else if (!on) {
        p.classList.remove("is-active");
      }
    });
    const lo = parseFloat(tabs[i].dataset.lo);
    const hi = parseFloat(tabs[i].dataset.hi);
    if (fill) { fill.style.left = lo + "%"; fill.style.width = hi - lo + "%"; }
    ticks.forEach((t) => {
      const x = parseFloat(t.style.left);
      t.classList.toggle("is-in", x >= lo - 0.5 && x <= hi + 0.5);
    });
    if (focus) tabs[i].focus();
  };

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(i));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); select((i + 1) % tabs.length, true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); select((i - 1 + tabs.length) % tabs.length, true); }
    });
  });
  select(0);
});
