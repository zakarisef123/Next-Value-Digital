// Next Value Digital — shared motion layer (loaded on every page)
// Generic fade-in/slide-up ([data-reveal]) and count-up ([data-count])
// already run from assets/js/main.js. This file adds everything else:
// the illustrative page visuals ([data-animate]) plus restrained site-wide
// polish: a soft light that follows the cursor on cards, fade transitions
// between pages, a scroll-to-top button and the contact timeline draw-in.
document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  // ---------- Ad panels that tell a short story on a loop (Google Ads, Meta) ----------
  // A round is a chain of steps. A step only counts down while its panel is on screen,
  // not paused by the visitor and the tab is visible, so the pause button freezes the
  // story where it is. With reduced motion no story runs: each panel keeps its final state.
  const isEn = (document.documentElement.lang || "fr").toLowerCase().startsWith("en");
  const halted = (el) => el.classList.contains("is-paused") || el.classList.contains("v1-off") || document.hidden;
  const wait = (el, ms) => new Promise((done) => {
    let left = ms, t = performance.now();
    const tick = () => {
      const now = performance.now();
      if (!halted(el)) left -= now - t;
      t = now;
      if (left <= 0) done(); else setTimeout(tick, Math.min(left, 120));
    };
    setTimeout(tick, Math.min(ms, 120));
  });
  // 0 → 1 over ms, frame by frame; while the panel is halted it only checks back
  // every 120 ms (no frames drawn off screen or in pause)
  const play = (el, ms, step) => new Promise((done) => {
    let p = 0, t = performance.now();
    const frame = () => {
      const now = performance.now(), dt = Math.min(64, now - t);
      t = now;
      if (halted(el)) { setTimeout(frame, 120); return; }
      p = Math.min(1, p + dt / ms);
      step(p);
      if (p < 1) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  });
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const stories = new Map();

  // Google Ads: a search is typed, the results come in with our ad last, it climbs to
  // first place, gets a tap, and the CTR curve rises from 1.0x to 4.2x. Three searches in turn.
  document.querySelectorAll(".sea-panel").forEach((panel) => {
    const typed = panel.querySelector(".sea-typed"), title = panel.querySelector(".sea-ad b");
    const list = panel.querySelector(".sea-results"), curve = panel.querySelector(".sea-curve");
    const clip = panel.querySelector(".sea-clip"), head = panel.querySelector(".sea-head"), glow = panel.querySelector(".sea-glow");
    const plot = panel.querySelector(".sea-plot"), bubble = panel.querySelector(".sea-bubble");
    if (!typed || !title || !list || !curve || !clip || !head || !glow || !plot || !bubble) return;
    const queries = (typed.dataset.queries || typed.textContent).split("|");
    const titles = (title.dataset.titles || title.textContent).split("|");
    const total = curve.getTotalLength();
    let shown = 1;
    // the curve is revealed up to its moving head; the bubble reads the CTR at that height
    const chart = (p) => {
      shown = p;
      const pt = curve.getPointAtLength(p * total);
      clip.setAttribute("width", (pt.x + 8).toFixed(1));
      [head, glow].forEach((c) => { c.setAttribute("cx", pt.x.toFixed(1)); c.setAttribute("cy", pt.y.toFixed(1)); });
      const v = (1 + (3.2 * (88 - pt.y)) / 74).toFixed(1);
      bubble.textContent = (isEn ? v : v.replace(".", ",")) + "x";
      const w = plot.clientWidth, k = w / 320, bw = bubble.offsetWidth, bh = bubble.offsetHeight, x = pt.x * k, y = pt.y * k;
      let bx = x - bw - 12;
      if (bx < 0) bx = x + 12;
      bubble.style.transform = `translate(${Math.max(0, Math.min(bx, w - bw)).toFixed(1)}px, ${Math.max(-6, y - bh / 2 - 12).toFixed(1)}px)`;
    };
    chart(1);
    window.addEventListener("load", () => chart(shown));
    if ("ResizeObserver" in window) new ResizeObserver(() => chart(shown)).observe(plot);
    // our ad moves from last to first place: measure, swap, then glide from the old spot
    const climb = () => {
      const rows = Array.from(list.children), before = rows.map((r) => r.getBoundingClientRect().top);
      panel.classList.remove("sea-low");
      const after = rows.map((r) => r.getBoundingClientRect().top);
      rows.forEach((r, i) => { r.style.transition = "none"; r.style.transform = `translateY(${(before[i] - after[i]).toFixed(1)}px)`; });
      void list.offsetHeight;
      rows.forEach((r) => { r.style.transition = ""; r.style.transform = ""; });
    };
    stories.set(panel, async () => {
      for (let q = 0; ; q = (q + 1) % queries.length) {
        chart(0);
        title.textContent = titles[q % titles.length];
        panel.classList.add("sea-wait", "sea-low");
        panel.classList.remove("sea-out", "sea-click", "sea-done");
        typed.textContent = "";
        await wait(panel, 450);
        for (const ch of queries[q]) { typed.textContent += ch; await wait(panel, 38 + Math.random() * 42); }
        await wait(panel, 320);
        panel.classList.remove("sea-wait");
        await wait(panel, 750);
        climb();
        await wait(panel, 1150);
        panel.classList.add("sea-click");
        await wait(panel, 420);
        await play(panel, 1600, (p) => chart(easeInOut(p)));
        panel.classList.add("sea-done");
        await wait(panel, 3200);
        panel.classList.add("sea-out");
        await wait(panel, 420);
        while (typed.textContent) { typed.textContent = typed.textContent.slice(0, -1); await wait(panel, 18); }
      }
    });
  });

  // Meta: the feed flicks up and the sponsored post stops in the middle of the screen,
  // gets a heart and reactions, while the targeting that reached this person lights up.
  // Three identical stretches of feed: after each flick it jumps back one stretch, unseen.
  document.querySelectorAll(".meta-panel").forEach((panel) => {
    const screen = panel.querySelector(".phone-screen"), feed = panel.querySelector(".phone-feed");
    const ads = Array.from(panel.querySelectorAll(".feed-ad")), tags = Array.from(panel.querySelectorAll(".meta-tag"));
    if (!screen || !feed || ads.length < 2) return;
    const likes = ads[0].querySelector(".post-likes b"), base = likes ? +likes.dataset.base || 0 : 0;
    const count = (n) => n.toLocaleString(isEn ? "en-US" : "fr-FR");
    const rest = () => Math.max(0, ads[0].offsetTop + ads[0].offsetHeight / 2 - screen.clientHeight / 2);
    let moving = false;
    const setY = (y, smooth) => {
      feed.style.transition = smooth ? "" : "none";
      feed.style.transform = `translateY(${(-y).toFixed(1)}px)`;
      if (!smooth) void feed.offsetHeight;
    };
    setY(rest(), false);
    if (reduceMotion) tags.forEach((t) => t.classList.add("is-on"));
    if ("ResizeObserver" in window) new ResizeObserver(() => { if (!moving) setY(rest(), false); }).observe(screen);
    stories.set(panel, async () => {
      for (;;) {
        if (likes) likes.textContent = count(base);
        setY(rest(), false);
        await wait(panel, 700);
        ads[0].classList.add("is-focus");
        if (likes) play(panel, 1500, (p) => { likes.textContent = count(Math.round(base + 48 * easeInOut(p))); });
        for (const t of tags) { await wait(panel, 380); t.classList.add("is-on"); }
        await wait(panel, 2300);
        ads[0].classList.remove("is-focus");
        tags.forEach((t) => t.classList.remove("is-on"));
        await wait(panel, 300);
        moving = true;
        setY(rest() + ads[1].offsetTop - ads[0].offsetTop, true);
        await wait(panel, 1100);
        moving = false;
      }
    });
  });

  // LinkedIn: the radar turns once every 6 s and each profile lights up as the sweep
  // reaches it, so its delay is its angle round the offer (measured: phones change the layout).
  document.querySelectorAll(".li-stage").forEach((stage) => {
    const persons = Array.from(stage.querySelectorAll(".li-person")), lines = Array.from(stage.querySelectorAll(".li-line"));
    const place = () => {
      const cx = stage.clientWidth / 2, cy = stage.clientHeight / 2;
      if (!cx || !cy) return;
      persons.forEach((p, i) => {
        const a = ((Math.atan2(p.offsetLeft - cx, cy - p.offsetTop) * 180) / Math.PI + 360) % 360;
        const d = (a / 60).toFixed(2) + "s";
        p.style.setProperty("--d", d);
        if (lines[i]) lines[i].style.setProperty("--d", d);
      });
    };
    place();
    if ("ResizeObserver" in window) new ResizeObserver(place).observe(stage);
  });

  // ---------- Illustrative visuals: laptop / SEA / Meta / LinkedIn ----------
  // Starts the looping parts of a visual once it is on screen: SMIL motion
  // (pulses, tracers, staggered one per element) and the typed search query.
  const startVisual = (el) => {
    if (el.dataset.started) return;
    el.dataset.started = "1";
    const story = stories.get(el);
    if (story) story();
    const groups = el.querySelectorAll(".acq-pulse, .dash-tracer");
    const base = { acq: 1900, laptop: 2200 }[el.dataset.animate] || 1500;
    groups.forEach((g, i) => {
      setTimeout(() => {
        g.querySelectorAll("animateMotion, animate").forEach((a) => a.beginElement && a.beginElement());
      }, base + i * 420);
    });
    el.querySelectorAll("[data-type]").forEach((t) => {
      const text = t.getAttribute("data-type");
      let n = 0;
      setTimeout(function type() {
        t.textContent = text.slice(0, ++n);
        if (n < text.length) setTimeout(type, 55 + Math.random() * 45);
      }, 500);
    });
  };
  const animEls = Array.from(document.querySelectorAll("[data-animate]"));
  if (animEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      animEls.forEach((el) => {
        el.classList.add("is-active");
        el.querySelectorAll("[data-type]").forEach((t) => { t.textContent = t.getAttribute("data-type"); });
      });
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-active");
              io.unobserve(entry.target);
              // once the wires have drawn in, start the SMIL pulses
              // travelling along them, one after the other
              startVisual(entry.target);
            }
          });
        },
        { threshold: 0.15 }
      );
      animEls.forEach((el) => io.observe(el));
      let animTick = false;
      const sweepVisuals = () => {
        animTick = false;
        const limit = window.innerHeight * 0.85;
        const pending = animEls.filter((el) => !el.classList.contains("is-active"));
        if (!pending.length) { window.removeEventListener("scroll", onVisualScroll); return; }
        pending.filter((el) => el.getBoundingClientRect().top < limit).forEach((el) => { el.classList.add("is-active"); startVisual(el); });
      };
      const onVisualScroll = () => { if (!animTick) { animTick = true; requestAnimationFrame(sweepVisuals); } };
      window.addEventListener("scroll", onVisualScroll, { passive: true });
    }
  }

  // ---------- About: acquisition system — the wires follow the real layout ----------
  // Lever → website → results → Analytics, then a loop back to the levers.
  // Measured with offsets (not getBoundingClientRect) so entrance transforms
  // never skew the ends; redrawn whenever the panel changes size.
  document.querySelectorAll(".acq-stage").forEach((stage) => {
    const svg = stage.querySelector(".acq-wires");
    const grad = svg && svg.querySelector("linearGradient");
    const wires = Array.from(stage.querySelectorAll(".acq-wire"));
    const icons = Array.from(stage.querySelectorAll(".acq-ico"));
    const results = Array.from(stage.querySelectorAll(".acq-res"));
    const site = stage.querySelector(".acq-site");
    const ana = stage.querySelector(".acq-analytics");
    const loop = stage.querySelector(".acq-loop");
    if (!svg || !grad || !site || !ana || !loop || icons.length !== 4 || results.length !== 3 || wires.length !== 10) return;
    const box = (el) => {
      let x = 0, y = 0, n = el;
      while (n && n !== stage) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2, w: el.offsetWidth };
    };
    const f = (v) => Math.round(v * 10) / 10;
    const curve = (x1, y1, x2, y2) => {
      const k = (y2 - y1) * 0.55;
      return `M${f(x1)} ${f(y1)} C${f(x1)} ${f(y1 + k)} ${f(x2)} ${f(y2 - k)} ${f(x2)} ${f(y2)}`;
    };
    const draw = () => {
      const W = stage.clientWidth, H = stage.clientHeight;
      if (!W || !H) return;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      grad.setAttribute("y2", H);
      const s = box(site), a = box(ana);
      // each wire leaves from under its lever's label (SEO, SEA…), never through the words
      icons.forEach((el, i) => {
        const o = box(el), lv = box(el.closest(".acq-lever") || el);
        wires[i].setAttribute("d", curve(o.cx, lv.b + 4, s.l + s.w * (0.2 + i * 0.2), s.t));
      });
      results.forEach((el, i) => {
        const o = box(el);
        wires[4 + i].setAttribute("d", curve(s.l + s.w * (0.3 + i * 0.2), s.b, o.cx, o.t));
        wires[7 + i].setAttribute("d", `M${f(o.cx)} ${f(o.b)} L${f(o.cx)} ${f(a.t)}`);
      });
      // the last leg always runs left, into the levers, even on a narrow phone
      const last = box(icons[3]), gx = W - 7, r = 10, end = Math.min(last.r + 9, gx - r - 5);
      loop.setAttribute("d",
        `M${f(a.r)} ${f(a.cy)} H${f(gx - r)} Q${f(gx)} ${f(a.cy)} ${f(gx)} ${f(a.cy - r)} ` +
        `V${f(last.cy + r)} Q${f(gx)} ${f(last.cy)} ${f(gx - r)} ${f(last.cy)} H${f(end)}`);
    };
    draw();
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(stage);
    window.addEventListener("load", draw);
  });

  // ---------- Pause / play for the visuals that keep moving ----------
  // Their loops run for good, so each panel gets a small button to stop them
  // (WCAG 2.2.2). The label says what a press will do; with reduced motion
  // nothing loops, so no button is shown.
  if (!reduceMotion) {
    const en = (document.documentElement.lang || "fr").toLowerCase().startsWith("en");
    const words = en ? ["Pause animation", "Play animation"] : ["Mettre en pause l'animation", "Relancer l'animation"];
    const icons = '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>' +
      '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
    document.querySelectorAll(".adv-panel[data-animate]").forEach((panel) => {
      const top = panel.querySelector(".adv-top");
      if (!top) return;
      let btn = top.querySelector(".nv-pause");
      if (!btn) {
        // the drawing stays hidden from screen readers; only the button is exposed
        if (panel.getAttribute("aria-hidden") === "true") {
          panel.removeAttribute("aria-hidden");
          Array.from(panel.children).forEach((c) => { if (c !== top) c.setAttribute("aria-hidden", "true"); });
          Array.from(top.children).forEach((c) => c.setAttribute("aria-hidden", "true"));
        }
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nv-pause";
        btn.innerHTML = icons;
        top.appendChild(btn);
      }
      const label = (paused) => btn.getAttribute(paused ? "data-label-play" : "data-label-pause") || words[paused ? 1 : 0];
      btn.setAttribute("aria-label", label(false));
      btn.hidden = false;
      btn.addEventListener("click", () => {
        const paused = panel.classList.toggle("is-paused");
        btn.setAttribute("aria-label", label(paused));
        panel.querySelectorAll("svg").forEach((s) => {
          try { if (paused) s.pauseAnimations(); else s.unpauseAnimations(); } catch (_) { /* not an SVG timeline */ }
        });
      });
    });
  }

  // ---------- Soft light that follows the cursor on cards ----------
  if (!reduceMotion && finePointer) {
    document
      .querySelectorAll(".card, .work-card, .blog-card, .featured-article, .founder-card, .sector-card, .method-item, .case-card")
      .forEach((card) => {
        card.classList.add("light-follow");
        card.addEventListener("mousemove", (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
          card.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
        });
      });
  }

  // ---------- Page transition: the logo curtain, the same on every page ----------
  // The curtain lifting on arrival is pure CSS (body::after in style.css), so
  // pages stay visible if JS fails; here it drops back down before following a
  // same-site link. The home pages carry the same curtain inline. nvBoot tells
  // the home that the visitor comes from inside the site: curtain, not the intro.
  const leave = (href) => {
    const url = new URL(href, location.href);
    if (reduceMotion || url.origin !== location.origin) { location.href = url.href; return; }
    if (document.documentElement.classList.contains("is-leaving")) return;
    try { sessionStorage.setItem("nvBoot", "1"); } catch (e) {}
    document.documentElement.classList.add("is-leaving");
    setTimeout(() => { location.href = url.href; }, 560);
  };
  window.nvLeave = leave; // for links followed from script (command palette)
  if (!reduceMotion) {
    const bare = (path) => path.replace(/index\.html?$/, "");
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html?$|\/$/.test(url.pathname)) return;
      if (bare(url.pathname) === bare(location.pathname) && url.hash) return;
      e.preventDefault();
      leave(url.href);
    });
    // restore when coming back through the back/forward cache
    window.addEventListener("pageshow", () => document.documentElement.classList.remove("is-leaving"));
  }

  // ---------- Scroll-to-top button ----------
  const topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "scroll-top-btn";
  topBtn.setAttribute("aria-label", "Retour en haut de la page");
  topBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>';
  document.body.appendChild(topBtn);
  let topVis = null, topTick = false;
  const toggleTopBtn = () => {
    topTick = false;
    const v = window.scrollY > 480;
    if (v !== topVis) { topVis = v; topBtn.classList.toggle("is-visible", v); }
  };
  window.addEventListener("scroll", () => { if (!topTick) { topTick = true; requestAnimationFrame(toggleTopBtn); } }, { passive: true });
  toggleTopBtn();
  topBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  // ---------- Timeline draw-in (contact "what happens next") ----------
  const timelines = document.querySelectorAll(".steps-vertical");
  if (timelines.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      timelines.forEach((t) => t.classList.add("is-active"));
    } else {
      const tio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-active");
              tio.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.3 }
      );
      timelines.forEach((t) => tio.observe(t));
    }
  }

  // ---------- SVG icon stroke draw-in (services, values, features) ----------
  if (!reduceMotion && "IntersectionObserver" in window) {
    const iconSvgs = document.querySelectorAll(".icon-wrap svg");
    iconSvgs.forEach((svg) => {
      const shapes = svg.querySelectorAll("path, circle, polyline, line, rect, polygon, ellipse");
      shapes.forEach((shape) => {
        if (typeof shape.getTotalLength !== "function") return;
        let len;
        try {
          len = shape.getTotalLength();
        } catch (e) {
          return;
        }
        if (!len) return;
        shape.setAttribute("data-draw", "");
        shape.style.strokeDasharray = len;
        shape.style.strokeDashoffset = len;
      });
    });
    const iconIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const shapes = entry.target.querySelectorAll("[data-draw]");
            shapes.forEach((shape, i) => {
              shape.style.transitionDelay = Math.min(i * 0.12, 0.4) + "s";
              shape.style.strokeDashoffset = "0";
            });
            iconIo.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    iconSvgs.forEach((svg) => iconIo.observe(svg));
  }
});

// ==========================================================================
// Signature motion layer — cinematic but controlled.
// Page curtain, masked headline reveals, scroll-lit statements, parallax,
// 3D card entrances (CSS), cursor ring, magnetic CTAs, rolling button
// labels and a header that steps aside while reading. All of it is skipped
// under prefers-reduced-motion; the page is fully readable without JS.
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (reduceMotion) return;
  const root = document.documentElement;
  root.classList.add("motion-on");

  // ---------- Masked word reveal for headlines ----------
  const isClipText = (el) => {
    const cs = window.getComputedStyle(el);
    return (cs.webkitBackgroundClip || cs.backgroundClip || "").indexOf("text") !== -1;
  };
  const mask = (inner) => {
    const outer = document.createElement("span");
    outer.className = "w";
    outer.appendChild(inner);
    return outer;
  };
  const splitWords = (el) => {
    if (el.dataset.split) return;
    el.dataset.split = "1";
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          if (!child.textContent.trim()) return;
          const frag = document.createDocumentFragment();
          child.textContent.split(/([^\S\u00a0\u202f]+)/).forEach((part) => {
            if (!part) return;
            if (/^[^\S\u00a0\u202f]+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const wi = document.createElement("span");
            wi.className = "wi";
            wi.textContent = part;
            frag.appendChild(mask(wi));
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
          // gradient-clipped text must stay one run: animate it as one word
          if (isClipText(child)) {
            const wi = document.createElement("span");
            wi.className = "wi";
            child.replaceWith(mask(wi));
            wi.appendChild(child);
          } else {
            walk(child);
          }
        }
      });
    };
    walk(el);
    el.querySelectorAll(".wi").forEach((w, i) => w.style.setProperty("--wd", Math.min(i * 0.055, 0.9) + "s"));
    el.classList.add("split-ready");
  };

  const heroTitles = document.querySelectorAll(".hero h1, .page-hero h1");
  heroTitles.forEach(splitWords);
  // let the page curtain lift first, then bring the title up
  setTimeout(() => heroTitles.forEach((h) => h.classList.add("split-in")), 420);

  const sectionTitles = Array.from(document.querySelectorAll(
    ".section-head h2, .cta-band h2, .grid-2 h2, .feature-row h2, .legal-text h2"
  ));
  sectionTitles.forEach(splitWords);
  const titleIo = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("split-in"); titleIo.unobserve(e.target); }
    }),
    { threshold: 0, rootMargin: "0px 0px -6% 0px" }
  );
  sectionTitles.forEach((t) => titleIo.observe(t));

  // ---------- Statements that light up word by word as you scroll ----------
  const litEls = Array.from(document.querySelectorAll("[data-scroll-text]"));
  litEls.forEach((el) => {
    const words = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          if (!child.textContent.trim()) return;
          const frag = document.createDocumentFragment();
          child.textContent.split(/([^\S\u00a0\u202f]+)/).forEach((part) => {
            if (!part) return;
            if (/^[^\S\u00a0\u202f]+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement("span");
            s.className = "lit";
            s.textContent = part;
            words.push(s);
            frag.appendChild(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    walk(el);
    el._words = words;
  });

  // ---------- Parallax (uses the independent `translate` property so it
  // never fights hover/entrance transforms) ----------
  const parallax = [];
  const addParallax = (sel, speed) =>
    document.querySelectorAll(sel).forEach((el) => parallax.push({ el, speed }));
  addParallax(".laptop-mockup", 0.1);
  addParallax(".twin-orb", 0.12);
  addParallax(".case-visual", 0.05);
  const heroCopy = document.querySelector(".hero .hero-grid > div:first-child");

  // ---------- Header steps aside while reading, returns on scroll up ----------
  const header = document.querySelector(".site-header");
  const navLinks = document.querySelector(".nav-links");
  let lastY = window.scrollY;

  let ticking = false;
  const onFrame = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY;

    // 1) lectures de mise en page groupées (une seule passe de calcul par image)…
    const titlesIn = sectionTitles.filter((t) => !t.classList.contains("split-in") && t.getBoundingClientRect().top < vh);
    const moves = [];
    parallax.forEach(({ el, speed }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      moves.push([el, (r.top + r.height / 2 - vh / 2) * -speed]);
    });
    const lit = [];
    litEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      // 0 when the block enters at 88% of the viewport, 1 when it reaches 38%
      const start = vh * 0.88;
      const end = vh * 0.38 - r.height * 0.4;
      const p = Math.min(Math.max((start - r.top) / (start - end), 0), 1);
      lit.push([el, Math.round(p * el._words.length)]);
    });

    // 2) …puis les écritures
    if (header) {
      const menuOpen = navLinks && navLinks.classList.contains("open");
      if (y > 320 && y > lastY + 4 && !menuOpen) header.classList.add("is-tucked");
      else if (y < lastY - 4 || y < 320) header.classList.remove("is-tucked");
    }
    lastY = y;
    titlesIn.forEach((t) => t.classList.add("split-in"));
    moves.forEach(([el, offset]) => { el.style.translate = `0 ${offset.toFixed(1)}px`; });
    if (heroCopy) {
      const p = Math.min(Math.max(y / (vh * 0.9), 0), 1);
      heroCopy.style.translate = `0 ${(y * 0.18).toFixed(1)}px`;
      heroCopy.style.opacity = (1 - p * 0.85).toFixed(3);
    }
    lit.forEach(([el, n]) => {
      if (el._lit === n) return;
      el._lit = n;
      el._words.forEach((w, i) => w.classList.toggle("on", i < n));
    });
  };
  const requestFrame = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
  };
  window.addEventListener("scroll", requestFrame, { passive: true });
  window.addEventListener("resize", requestFrame);
  onFrame();

  // ---------- Rolling labels on buttons (text-only buttons) ----------
  document.querySelectorAll(".btn, .link-cta").forEach((btn) => {
    if (btn.children.length || !btn.textContent.trim()) return;
    const label = btn.textContent.trim();
    btn.setAttribute("aria-label", label);
    btn.innerHTML = "";
    const roll = document.createElement("span");
    roll.className = "roll";
    roll.setAttribute("aria-hidden", "true");
    roll.dataset.text = label;
    const inner = document.createElement("span");
    inner.textContent = label;
    roll.appendChild(inner);
    btn.appendChild(roll);
  });

  if (!finePointer) return;

  // ---------- Magnetic primary calls to action ----------
  document.querySelectorAll(".btn-primary, .btn-light, .btn-champagne").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) * 0.22;
      const dy = (e.clientY - r.top - r.height / 2) * 0.32;
      btn.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    });
    btn.addEventListener("mouseleave", () => { btn.style.translate = ""; });
  });

  // ---------- Cursor ring that eases after the pointer ----------
  const ring = document.createElement("div");
  ring.className = "cursor-ring";
  ring.setAttribute("aria-hidden", "true");
  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.append(ring, dot);
  let mx = -100, my = -100, rx = -100, ry = -100;
  window.addEventListener("mousemove", (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    root.classList.add("cursor-visible");
  }, { passive: true });
  document.addEventListener("mouseleave", () => root.classList.remove("cursor-visible"));
  const interactive = "a, button, summary, input, textarea, select, label, .card, .sector-card, .work-card, .blog-card, .offer-card, .pack-card";
  document.addEventListener("mouseover", (e) => {
    ring.classList.toggle("is-hover", !!e.target.closest(interactive));
  });
  window.addEventListener("mousedown", () => ring.classList.add("is-press"));
  window.addEventListener("mouseup", () => ring.classList.remove("is-press"));
  const follow = () => {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    ring.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
});
