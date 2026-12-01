// Next Value Digital — luxe layer: custom cursor and magnetic buttons.
// Desktop (fine pointer) only, and nothing at all with reduced motion.
(() => {
  const fine = window.matchMedia("(pointer: fine)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;

  document.addEventListener("DOMContentLoaded", () => {
    // ---------- Cursor: a champagne dot that eases after the pointer ----------
    const dot = document.createElement("div");
    dot.className = "lx-cursor";
    dot.setAttribute("aria-hidden", "true");
    document.body.appendChild(dot);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, running = false;
    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1) requestAnimationFrame(loop);
      else running = false;
    };
    document.addEventListener("pointermove", (e) => {
      x = e.clientX; y = e.clientY;
      dot.classList.add("is-on");
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => dot.classList.remove("is-on"));
    const hoverSel = "a, button, [role='button'], input, textarea, select, label";
    document.addEventListener("pointerover", (e) => { if (e.target.closest(hoverSel)) dot.classList.add("is-hover"); });
    document.addEventListener("pointerout", (e) => { if (e.target.closest(hoverSel)) dot.classList.remove("is-hover"); });

    // ---------- Magnetic primary buttons ----------
    document.querySelectorAll(".btn-primary, .nav-cta, .lx-arrow").forEach((el) => {
      const target = el;
      const host = el.classList.contains("lx-arrow") ? el.closest("a") : el;
      if (!host) return;
      target.style.transition += ", transform .6s cubic-bezier(0.16,1,0.3,1)";
      host.addEventListener("pointermove", (e) => {
        const r = target.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        target.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      host.addEventListener("pointerleave", () => { target.style.transform = ""; });
    });
  });
})();
