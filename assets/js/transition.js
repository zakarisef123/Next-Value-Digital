/* Next Value Digital — transition de page en particules, la même sur tout le site.
   Départ : l'écran s'assombrit et des particules aux couleurs du logo jaillissent du lien
   touché (et de tout autour, en spirale, comme le fond du site) pour se rassembler en logo.
   Arrivée : ce logo se défait en particules qui filent vers l'écran, et la page s'ouvre
   dans l'onde qu'elles soulèvent.
   Le <head> de chaque page pose html.nv-arrive quand on vient d'une autre page du site :
   le logo est alors affiché dès la première image (style.css, ou le style de l'accueil),
   puis ce script prend le relais sur un canvas. S'il ne tourne pas, ce cache disparaît seul.
   Animations réduites : aucune transition, les liens s'ouvrent directement. */
(() => {
  const doc = document, html = doc.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const me = doc.currentScript && doc.currentScript.src;
  const root = me ? me.replace(/assets\/js\/transition\.js.*$/, '') : location.origin + '/';
  const go = href => { location.href = href; };

  if (reduce){
    html.classList.remove('nv-arrive');
    window.nvLeave = href => go(new URL(href, location.href).href);
    return;
  }

  const TAU = Math.PI * 2;
  const D = 900;                                    // distance de la caméra (px) : la profondeur des particules
  const RATIO = 160 / 215;                          // proportions de NextValue.png
  const logoW = () => Math.max(124, Math.min(164, innerWidth * .36));   // = clamp(124px, 36vw, 164px) du cache CSS
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const smooth = v => (v = clamp01(v), v * v * (3 - 2 * v));
  const outQuad = v => (v = clamp01(v), 1 - (1 - v) * (1 - v));
  const outCubic = v => (v = clamp01(v), 1 - (1 - v) * (1 - v) * (1 - v));
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  /* ---------- Le logo, et les particules tirées de ses pixels ---------- */
  let img = null, ready = null;
  const loadLogo = () => ready || (ready = new Promise((res, rej) => {
    img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = root + 'assets/img/NextValue.png';
  }));
  const usable = () => img && img.complete && img.naturalWidth > 0;

  // un point lumineux doux, comme ceux du fond (smoothstep du centre vers le bord)
  function sprite(r, g, b){
    const s = 32, c = doc.createElement('canvas'); c.width = c.height = s;
    const x = c.getContext('2d'), gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    const col = a => `rgba(${r},${g},${b},${a})`;
    gr.addColorStop(0, col(1)); gr.addColorStop(.25, col(.84)); gr.addColorStop(.5, col(.5));
    gr.addColorStop(.75, col(.16)); gr.addColorStop(1, col(0));
    x.fillStyle = gr; x.fillRect(0, 0, s, s);
    return c;
  }

  const NB = 12;                                    // teintes, de la gauche (violet) à la droite (orange)
  let P = null;
  function build(L){
    const H = L * RATIO, k = 2, w = Math.round(L * k), h = Math.round(H * k);
    const c = doc.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, on = [];
    for (let i = 3; i < d.length; i += 4) if (d[i] > 150) on.push(i - 3);
    if (on.length < 300) return null;
    const n = coarse ? 1100 : 2200, F = () => new Float32Array(n), sum = new Float32Array(NB * 4);
    const big = Math.min(1.3, Math.max(1, innerWidth / 1100));     // grand écran : des points un peu plus gros
    const p = {L, n, tx: F(), ty: F(), size: F(), alpha: F(), sx: F(), sy: F(), sz: F(), qx: F(), qy: F(),
      delay: F(), dur: F(), hue: new Uint8Array(n), curve: new Uint8Array(n), spr: []};
    for (let j = 0; j < n; j++){
      const q = on[(Math.random() * on.length) | 0], px = (q >> 2) % w, py = ((q >> 2) / w) | 0;
      const x = (px + Math.random()) / k, y = (py + Math.random()) / k, b = Math.min(NB - 1, (x / L * NB) | 0);
      p.tx[j] = x - L / 2; p.ty[j] = y - H / 2; p.hue[j] = b;
      sum[b * 4] += d[q]; sum[b * 4 + 1] += d[q + 1]; sum[b * 4 + 2] += d[q + 2]; sum[b * 4 + 3]++;
      p.size[j] = (2 + Math.random() * 2.6) * big;
      p.alpha[j] = .45 + Math.random() * .55;
    }
    for (let b = 0; b < NB; b++){                   // la couleur moyenne du logo à cet endroit, un peu éclaircie
      const m = sum[b * 4 + 3] || 1, lift = v => Math.round(v / m * .8 + 51);
      p.spr.push(sprite(lift(sum[b * 4]), lift(sum[b * 4 + 1]), lift(sum[b * 4 + 2])));
    }
    return p;
  }
  const particles = () => {
    if (!usable()) return null;
    const L = logoW();
    if (!P || P.L !== L){ try { P = build(L); } catch (e) { P = null; } }
    return P;
  };

  /* ---------- La scène : un canvas plein écran au-dessus de tout ---------- */
  let cv = null, ctx = null, W = 0, H = 0, cx = 0, cy = 0, glow = null, raf = 0;
  function stage(){
    if (!cv){
      const c = doc.createElement('canvas'), x = c.getContext('2d');
      if (!x) return false;
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:10003;pointer-events:none';
      doc.body.appendChild(c);
      cv = c; ctx = x;
    }
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height; cx = W / 2; cy = H / 2;
    const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(4.2e6 / Math.max(1, W * H)));
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, 'rgba(108,76,245,.22)'); glow.addColorStop(.7, 'rgba(108,76,245,0)');
    return true;
  }
  function unstage(){ cancelAnimationFrame(raf); raf = 0; if (cv) cv.remove(); cv = ctx = null; }

  // fait tourner une animation ; si une image tarde (page encore en chargement), l'horloge
  // n'avance que d'une image : l'animation ralentit un instant au lieu de sauter
  function play(draw){
    cancelAnimationFrame(raf);
    let last = 0, t = 0;
    const f = now => {
      if (!cv) return;
      t += last ? Math.min(34, now - last) : 0; last = now;
      if (draw(t) !== false) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  }

  // le fond du cache : le même que celui du CSS (nuit violette, halo au centre)
  function backdrop(a){
    if (a <= 0) return;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = '#0B0A14'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(600, 400); ctx.fillStyle = glow;
    ctx.fillRect(-cx / 600, -cy / 400, W / 600, H / 400); ctx.restore();
  }
  function drawLogo(a){
    if (a <= 0 || !usable()) return;
    const w = P ? P.L : logoW(), h = w * RATIO;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  }
  // une particule : position 3D (px ; z vers l'écran), projetée en perspective
  function dot(j, x, y, z, a, grow){
    const k = D / Math.max(90, D - z), X = cx + x * k, Y = cy + y * k;
    let s = P.size[j] * k * grow;
    if (k > 1.6) a *= Math.pow(1.6 / k, .7);        // tout près de l'écran : un halo léger, pas une tache
    if (s > 30) s = 30;
    if (a < .01 || X < -s || X > W + s || Y < -s || Y > H + s) return;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.drawImage(P.spr[P.hue[j]], X - s / 2, Y - s / 2, s, s);
  }

  /* ---------- Départ : les particules se rassemblent en logo ---------- */
  function seedLeave(from){
    const R = Math.hypot(cx, cy);
    for (let j = 0; j < P.n; j++){
      const tx = P.tx[j], ty = P.ty[j];
      if (from && Math.random() < .3){              // parties du doigt, en arc
        const sx = from.x - cx + gauss() * 14, sy = from.y - cy + gauss() * 14;
        const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1, bend = (.18 + Math.random() * .3) * len;
        P.curve[j] = 1; P.sx[j] = sx; P.sy[j] = sy; P.sz[j] = 0;
        P.qx[j] = (sx + tx) / 2 - dy / len * bend; P.qy[j] = (sy + ty) / 2 + dx / len * bend;
        P.delay[j] = Math.random() * 190; P.dur[j] = 330 + Math.random() * 80;
      } else {                                      // venues de tout autour, depuis la profondeur, en spirale
        const z = 120 + Math.random() * 660, f = (D - z) / D, ds = (.7 + Math.random() * .9) * R;
        P.curve[j] = 0; P.sx[j] = ds * f; P.sz[j] = z;
        P.sy[j] = Math.atan2(ty, tx) + .9 + Math.random() * 1.1;     // angle de départ, en avance sur celui d'arrivée
        P.qx[j] = Math.hypot(tx, ty); P.qy[j] = Math.atan2(ty, tx);
        P.delay[j] = Math.random() * 170; P.dur[j] = 360 + Math.random() * 70;
      }
    }
  }
  function drawLeave(t, fade){
    if (fade <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    for (let j = 0; j < P.n; j++){
      const p = clamp01((t - P.delay[j]) / P.dur[j]);
      if (p <= 0) continue;
      if (P.curve[j]){                              // jaillit vite du doigt, se pose en douceur
        const e = outCubic(p), u = 1 - e;
        dot(j, u * u * P.sx[j] + 2 * u * e * P.qx[j] + e * e * P.tx[j],
               u * u * P.sy[j] + 2 * u * e * P.qy[j] + e * e * P.ty[j], 0, P.alpha[j] * Math.min(1, p * 5) * fade, 1);
      } else {
        const e = outCubic(p), r = P.sx[j] + (P.qx[j] - P.sx[j]) * e, a = P.sy[j] + (P.qy[j] - P.sy[j]) * e;
        dot(j, Math.cos(a) * r, Math.sin(a) * r, P.sz[j] * (1 - e), P.alpha[j] * Math.min(1, p * 3) * fade, 1);
      }
    }
  }
  function ripple(o, t){                            // l'onde sous le doigt, comme au clic sur le fond
    const p = clamp01(t / 460);
    if (p >= 1) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (1 - p) * .85; ctx.lineWidth = 1.6; ctx.strokeStyle = '#A996FF';
    ctx.beginPath(); ctx.arc(o.x, o.y, 6 + outCubic(p) * 70, 0, TAU); ctx.stroke();
    const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, 26);
    g.addColorStop(0, 'rgba(240,173,140,.9)'); g.addColorStop(1, 'rgba(240,173,140,0)');
    ctx.globalAlpha = (1 - p) * .5; ctx.fillStyle = g; ctx.fillRect(o.x - 26, o.y - 26, 52, 52);
  }

  let leaving = false, safety = 0;
  function leave(href, from){
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem('nvBoot', '1'); sessionStorage.setItem('nvT', String(Date.now())); } catch (e) {}
    if (!stage()){ go(href); return; }
    html.classList.remove('nv-arrive', 'nv-in');
    let gone = false, start = -1, seeded = false, failed = false;
    const nav = () => { if (!gone){ gone = true; go(href); } };
    setTimeout(nav, 1200);                          // onglet en arrière-plan : on part quand même
    clearTimeout(safety);
    safety = setTimeout(() => { if (leaving) reopen(); }, 9000);   // navigation annulée : on rouvre la page
    loadLogo().then(() => { if (leaving && particles()){ seedLeave(from); seeded = true; } else failed = true; }, () => { failed = true; });
    play(t => {
      backdrop(outQuad(t / 280));
      if (from) ripple(from, t);
      if (start < 0 && seeded) start = t;
      if (start >= 0){
        const tp = t - start, logoA = smooth((tp - 430) / 170);
        drawLeave(tp, 1 - logoA);
        drawLogo(logoA);
        if (tp >= 600) nav();
        if (tp >= 660) return false;                // dernière image gardée : le logo sur la nuit
      } else if (failed && t >= 320){ nav(); return false; }
    });
  }

  /* ---------- Arrivée : le logo éclate et ouvre la page ---------- */
  function seedBurst(){
    const R = Math.hypot(cx, cy);
    for (let j = 0; j < P.n; j++){
      const tx = P.tx[j], ty = P.ty[j];
      const a = (tx * tx + ty * ty < 36 ? Math.random() * TAU : Math.atan2(ty, tx)) + gauss() * .5;
      const z = -260 + Math.random() * 980, f = (D - Math.min(z, D - 90)) / D, ds = (.3 + Math.random() * 1.1) * R;
      P.curve[j] = 0; P.sx[j] = Math.cos(a) * ds * f; P.sy[j] = Math.sin(a) * ds * f; P.sz[j] = z;
      P.delay[j] = Math.random() * 80; P.dur[j] = 540 + Math.random() * 180;
    }
  }
  function drawBurst(t){
    ctx.globalCompositeOperation = 'lighter';
    const inA = smooth(t / 140), pull = 1 - .035 * smooth(t / 160);   // le logo se fond en particules et se ramasse
    for (let j = 0; j < P.n; j++){
      const p = clamp01((t - 160 - P.delay[j]) / P.dur[j]), e = outCubic(p);
      const x0 = P.tx[j] * pull, y0 = P.ty[j] * pull;
      dot(j, x0 + (P.sx[j] - x0) * e, y0 + (P.sy[j] - y0) * e, P.sz[j] * e,
          P.alpha[j] * inA * (1 - p) * (1 - p), 1 + .5 * p);
    }
  }
  function hole(r, F){                              // la page apparaît dans un cercle qui s'ouvre, bord doux
    const o = r + F;
    ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, o);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(r / o, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - o, cy - o, o * 2, o * 2);
  }
  function wave(r, F, p){                           // le front de l'onde, une lueur violette à rose
    if (p <= 0 || p >= 1) return;
    const m = r + F * .35, w = 20 + F * .28, o = m + w;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - p) * .45;
    const g = ctx.createRadialGradient(cx, cy, Math.max(0, m - w), cx, cy, o);
    g.addColorStop(0, 'rgba(108,76,245,0)'); g.addColorStop(.45, 'rgba(108,76,245,.55)');
    g.addColorStop(.6, 'rgba(185,83,154,.45)'); g.addColorStop(1, 'rgba(240,173,140,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - o, cy - o, o * 2, o * 2);
  }
  function endArrive(){ unstage(); html.classList.remove('nv-arrive', 'nv-in'); }
  function arrive(){
    if (!stage()){ html.classList.remove('nv-arrive', 'nv-in'); return; }
    html.classList.add('nv-in');
    if (particles()) seedBurst();
    const R = Math.hypot(cx, cy) + 60;
    play(t => {
      const p = clamp01((t - 150) / 720), r = R * 1.12 * outCubic(p), F = 50 + r * .5;
      backdrop(1 - smooth((t - 760) / 220));
      if (r > 0) hole(r, F);
      if (P) drawBurst(t);
      drawLogo(1 - smooth((t - 10) / 150));
      wave(r, F, p);
      if (t === 0) html.classList.remove('nv-arrive');   // cette image remplace le cache CSS, à l'identique
      if (t >= 1000){ endArrive(); return false; }
    });
  }
  function reopen(){ leaving = false; clearTimeout(safety); arrive(); }

  // âge du cache CSS : passé 1,3 s il commence à s'effacer seul, trop tard pour prendre le relais
  const coverAge = () => {
    try {
      const a = doc.getAnimations && doc.getAnimations().find(x => x.animationName === 'nv-cover-out');
      return a && a.currentTime != null ? a.currentTime : 0;
    } catch (e) { return 0; }
  };
  if (html.classList.contains('nv-arrive')){
    html.classList.add('nv-in');
    const start = () => {
      if (leaving) return;                          // un lien déjà suivi entre-temps
      if (coverAge() > 1300 || performance.now() > 6000){ setTimeout(() => html.classList.remove('nv-arrive', 'nv-in'), 700); return; }
      arrive();
    };
    loadLogo().then(start, start);
  } else {
    // prépare les particules quand la page est calme, pour partir sans attendre au premier lien
    const prep = () => loadLogo().then(particles, () => {});
    if (doc.readyState === 'complete') setTimeout(prep, 300); else addEventListener('load', () => setTimeout(prep, 300), {once: true});
  }

  // retour par le bouton Précédent (page gardée en mémoire avec son logo) : il éclate et rouvre la page
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { sessionStorage.removeItem('nvT'); } catch (err) {}
    if (leaving || cv) reopen();
  });

  /* ---------- Les liens du site ---------- */
  const bare = path => path.replace(/index\.html?$/, '');
  doc.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    let url;
    try { url = new URL(typeof a.href === 'string' ? a.href : a.getAttribute('href'), location.href); } catch (err) { return; }
    if (url.origin !== location.origin || !/\.html?$|\/$/.test(url.pathname)) return;
    if (bare(url.pathname) === bare(location.pathname) && url.hash) return;   // ancre de la même page
    e.preventDefault();
    let from = null;
    if (e.detail > 0 && (e.clientX || e.clientY)) from = {x: e.clientX, y: e.clientY};
    else {                                          // au clavier : depuis le milieu du lien
      const r = a.getBoundingClientRect();
      if (r.width) from = {x: Math.min(innerWidth, Math.max(0, r.left + r.width / 2)), y: Math.min(innerHeight, Math.max(0, r.top + r.height / 2))};
    }
    leave(url.href, from);
  });
  // pour les liens suivis par script (palette de commandes)
  window.nvLeave = href => {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) return go(url.href);
    leave(url.href, null);
  };
})();
