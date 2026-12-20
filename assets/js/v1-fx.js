/* Next Value Digital — effets V1 partagés (pages intérieures)
   Fond de particules 3D (spirale → sphère → nœud → vague selon la section),
   sol quadrillé, onde au clic, titres qui se « décodent », palette Ctrl/⌘+K. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(pointer:coarse)').matches;
  const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const me = document.currentScript && document.currentScript.src;
  const root = me ? me.replace(/assets\/js\/v1-fx\.js.*$/, '') : '/';
  document.documentElement.classList.add('v1');

  /* ---------- Fond ---------- */
  const floor = document.createElement('div'); floor.className = 'v1-floor'; floor.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas'); canvas.id = 'v1-stage'; canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas, floor);

  /* ---------- Section courante → forme ----------
     Les positions des sections sont mesurées une fois (puis au redimensionnement) :
     pendant le défilement, on ne relit plus la mise en page, tout se calcule à partir de scrollY. */
  const secs = [...document.querySelectorAll('main > section, body > section, .page-hero, .hero')].filter((s, i, a) => a.indexOf(s) === i);
  const calm = document.querySelector('.article-body, .legal-text, article') ? .55 : 1;
  let target = 0, fade = .45, lastSY = scrollY, scrollVel = 0, geo = [];
  const measure = () => { const y = scrollY; geo = secs.map(s => { const r = s.getBoundingClientRect(); return [r.top + y, r.height]; }); };
  function onScroll(){
    const y = scrollY, mid = innerHeight / 2;
    scrollVel += y - lastSY; lastSY = y;
    let best = 0, bestD = 1e9;
    for (let i = 0; i < geo.length; i++){ const d = Math.abs(geo[i][0] - y + geo[i][1] / 2 - mid); if (d < bestD){ bestD = d; best = i; } }
    target = best % 4;
    fade = (y < innerHeight * .5 ? .45 : .3) * (innerWidth < 700 ? .6 : 1) * calm;
  }

  /* ---------- Étapes 1 → 4 : une ligne d'énergie se remplit au défilement ---------- */
  const procs = [...document.querySelectorAll('.process')].map(el => {
    const steps = [...el.querySelectorAll('.process-step')], nums = steps.map(s => s.querySelector('.process-num'));
    if (steps.length < 2 || nums.some(n => !n)) return null;
    const track = document.createElement('div'); track.className = 'v1-track'; track.setAttribute('aria-hidden', 'true');
    track.innerHTML = '<i class="v1-fill"></i><i class="v1-comet"></i>'; el.prepend(track);
    el.classList.add('v1-proc');
    return {el, steps, nums, track, cs: [], vert: false, ty: 0, th: 1, p: -1, run: null, on: []};
  }).filter(Boolean);
  function procLayout(){
    const y = scrollY;
    procs.forEach(P => {
      const b = P.el.getBoundingClientRect();
      const c = P.nums.map(n => { const r = n.getBoundingClientRect(); return {x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top}; });
      const first = c[0], last = c[c.length - 1];
      P.vert = Math.abs(last.y - first.y) > Math.abs(last.x - first.x);
      P.track.classList.toggle('vert', P.vert);
      const len = P.vert ? last.y - first.y : last.x - first.x;
      Object.assign(P.track.style, P.vert ? {left: first.x - 1 + 'px', top: first.y + 'px', width: '2px', height: len + 'px'} : {left: first.x + 'px', top: first.y - 1 + 'px', height: '2px', width: len + 'px'});
      P.track.style.setProperty('--len', len + 'px');
      P.cs = c.map(p => len ? ((P.vert ? p.y - first.y : p.x - first.x) / len) : 0);
      P.ty = b.top + y + (P.vert ? first.y : first.y - 1); P.th = P.vert ? Math.max(1, len) : 2;
    });
  }
  function procScroll(){
    const y = scrollY, vh = innerHeight;
    procs.forEach(P => {
      const top = P.ty - y;
      let p = P.vert ? (vh * .62 - top) / P.th : (vh * .78 - top) / (vh * .42);
      p = reduce ? 1 : Math.max(0, Math.min(1, p));
      if (Math.abs(p - P.p) > .0005){ P.p = p; P.el.style.setProperty('--p', p.toFixed(4)); }
      const run = p > 0 && p < 1; if (run !== P.run){ P.run = run; P.track.classList.toggle('run', run); }
      P.steps.forEach((s, i) => { const on = p >= P.cs[i] - .02; if (on !== P.on[i]){ P.on[i] = on; s.classList.toggle('on', on); } });
    });
  }

  // une seule mise à jour par image, groupée avec le rendu
  let tick = false, relayT = 0;
  const frame = () => { tick = false; onScroll(); procScroll(); };
  const relayout = () => { measure(); procLayout(); frame(); };
  addEventListener('scroll', () => { if (!tick){ tick = true; requestAnimationFrame(frame); } }, {passive: true});
  addEventListener('resize', relayout);
  addEventListener('load', relayout);
  if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(relayT); relayT = setTimeout(relayout, 150); }).observe(document.body);
  relayout();

  /* ---------- Animations décoratives mises en pause hors de l'écran ---------- */
  if ('IntersectionObserver' in window){
    const offIO = new IntersectionObserver(es => es.forEach(e => {
      const off = !e.isIntersecting; e.target.classList.toggle('v1-off', off);
      if (!off && e.target.closest('.is-paused')) return; // mis en pause par le visiteur : on ne relance pas
      e.target.querySelectorAll('svg').forEach(svg => { try { off ? svg.pauseAnimations() : svg.unpauseAnimations(); } catch (_) {} });
    }), {rootMargin: '150px 0px'});
    document.querySelectorAll('[data-animate], .adv-panel, .laptop-mockup, .twin-orb, .case-visual, .logo-track, .logos-track, .phone-frame').forEach(el => offIO.observe(el));
  }

  /* ---------- Titres qui se décodent ---------- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$<>/';
  function decode(el){
    if (reduce || el.dataset.decoded) return; el.dataset.decoded = 1;
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const nodes = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.textContent.trim()) nodes.push({n: w.currentNode, t: w.currentNode.textContent});
    const total = nodes.reduce((a, x) => a + x.t.length, 0) || 1, t0 = performance.now(), dur = 850;
    el.style.height = el.offsetHeight + 'px'; el.style.contain = 'layout';
    (function f(now){
      const k = Math.min(1, (now - t0) / dur); let idx = 0;
      nodes.forEach(x => { x.n.textContent = [...x.t].map(c => { const r = (idx++) / total; return (c === ' ' || c === '\n' || r < k) ? c : glyphs[(Math.random() * glyphs.length) | 0]; }).join(''); });
      if (k < 1) requestAnimationFrame(f); else { nodes.forEach(x => x.n.textContent = x.t); el.style.height = ''; el.style.contain = ''; }
    })(t0);
  }
  if ('IntersectionObserver' in window){
    const dio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ decode(e.target); dio.unobserve(e.target); } }), {threshold: .5});
    document.querySelectorAll('.section-head h2, .page-hero h1').forEach(h => dio.observe(h));
  }

  /* ---------- Palette de commandes ---------- */
  const P = EN ? 'en/' : '';
  const cmds = EN ? [
    {t: 'Get a free audit', k: 'contact', go: P + 'contact.html'},
    {t: 'Our services', k: 'services', go: P + 'services.html'},
    {t: 'Pricing', k: 'from €300', go: P + 'pricing.html'},
    {t: 'Partners & projects', k: 'portfolio', go: P + 'portfolio.html'},
    {t: 'About the agency', k: 'team', go: P + 'about.html'},
    {t: 'Read the blog', k: 'tips', go: P + 'blog.html'},
    {t: 'Google Ads agency', k: 'advertising', go: P + 'google-ads-agency.html'},
    {t: 'Social media agency', k: 'social ads', go: P + 'social-media-agency.html'},
    {t: 'SEO agency', k: 'search', go: P + 'seo-agency.html'},
    {t: 'Website design', k: 'from €500', go: P + 'web-design-agency.html'},
    {t: 'Content & branding', k: 'copywriting', go: P + 'content-branding.html'},
    {t: 'Marketing automation & email', k: 'email', go: P + 'marketing-automation-email.html'},
    {t: 'Analytics & reporting', k: 'data', go: P + 'analytics-reporting.html'},
    {t: 'Local marketing', k: 'google maps', go: P + 'local-marketing.html'},
    {t: 'Google Ads training', k: 'coaching', go: P + 'google-ads-training.html'},
    {t: 'Call: +33 6 51 07 62 71', k: 'phone', go: 'tel:+33651076271'},
    {t: 'Email: nextvalue.digital@gmail.com', k: 'email', go: 'mailto:nextvalue.digital@gmail.com'},
    {t: 'Home', k: 'home', go: P + 'index.html'},
    {t: 'Version française', k: 'FR', go: 'index.html'}
  ] : [
    {t: 'Obtenir un audit gratuit', k: 'contact', go: 'contact.html'},
    {t: 'Nos services', k: 'leviers', go: 'services.html'},
    {t: 'Tarifs détaillés', k: 'dès 300 €', go: 'tarifs.html'},
    {t: 'Partenaires & réalisations', k: 'portfolio', go: 'portfolio.html'},
    {t: "L'agence", k: 'à propos', go: 'a-propos.html'},
    {t: 'Lire le blog', k: 'conseils', go: 'blog.html'},
    {t: 'Agence Google Ads', k: 'publicité', go: 'agence-google-ads.html'},
    {t: 'Agence réseaux sociaux', k: 'social ads', go: 'agence-reseaux-sociaux.html'},
    {t: 'Agence SEO', k: 'référencement', go: 'agence-seo.html'},
    {t: 'Création de site web', k: 'dès 500 €', go: 'creation-site-web.html'},
    {t: 'Contenu & branding', k: 'rédaction', go: 'contenu-branding.html'},
    {t: 'Marketing automation & email', k: 'emailing', go: 'marketing-automation-email.html'},
    {t: 'Analytics & reporting', k: 'data', go: 'analytics-reporting.html'},
    {t: 'Marketing local', k: 'google maps', go: 'marketing-local.html'},
    {t: 'Formation Google Ads', k: 'coaching', go: 'formation-google-ads.html'},
    {t: 'Appeler : +33 6 51 07 62 71', k: 'téléphone', go: 'tel:+33651076271'},
    {t: 'Écrire : nextvalue.digital@gmail.com', k: 'email', go: 'mailto:nextvalue.digital@gmail.com'},
    {t: 'Accueil', k: 'accueil', go: 'index.html'},
    {t: 'English version', k: 'EN', go: 'en/index.html'}
  ];
  const pal = document.createElement('div'); pal.className = 'v1-palette'; pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-modal', 'true'); pal.setAttribute('aria-label', EN ? 'Quick search' : 'Recherche rapide');
  pal.innerHTML = `<div class="v1-pal"><input type="text" placeholder="${EN ? 'Where do you want to go?' : 'Où voulez-vous aller ?'}" aria-label="${EN ? 'Search' : 'Rechercher'}"><ul role="listbox"></ul><div class="foot-k"><span>↑↓ ${EN ? 'navigate' : 'naviguer'}</span><span>↵ ${EN ? 'open' : 'ouvrir'}</span><span>esc ${EN ? 'close' : 'fermer'}</span></div></div>`;
  document.body.append(pal);
  const pin = pal.querySelector('input'), plist = pal.querySelector('ul');
  let sel = 0, items = cmds, last = null;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function render(){
    const q = norm(pin.value); items = cmds.filter(c => norm(c.t + ' ' + c.k).includes(q)); sel = Math.min(sel, Math.max(0, items.length - 1));
    plist.innerHTML = items.length ? items.map((c, i) => `<li role="option" aria-selected="${i === sel}" class="${i === sel ? 'sel' : ''}" data-i="${i}"><span>${c.t}</span><small>${c.k}</small></li>`).join('') : `<li>${EN ? 'No result' : 'Aucun résultat'}</li>`;
  }
  const open = () => { last = document.activeElement; pal.classList.add('open'); pin.value = ''; sel = 0; render(); pin.focus(); };
  const close = () => { pal.classList.remove('open'); if (last && last.focus) last.focus(); };
  const run = c => {
    if (!c) return; close();
    if (/^(tel|mailto):/.test(c.go)) { location.href = c.go; return; }
    // same particle transition as a clicked link (transition.js)
    if (window.nvLeave) window.nvLeave(root + c.go); else location.href = root + c.go;
  };
  addEventListener('keydown', e => {
    const isOpen = pal.classList.contains('open');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); isOpen ? close() : open(); }
    else if (e.key === '/' && !isOpen && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable){ e.preventDefault(); open(); }
    else if (isOpen){
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowDown'){ e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); render(); }
      else if (e.key === 'ArrowUp'){ e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); render(); }
      else if (e.key === 'Enter'){ e.preventDefault(); run(items[sel]); }
    }
  });
  pin.addEventListener('input', () => { sel = 0; render(); });
  plist.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) run(items[+li.dataset.i]); });
  pal.addEventListener('click', e => { if (e.target === pal) close(); });
  const navRight = document.querySelector('.nav-right');
  if (navRight){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'v1-kbd';
    b.textContent = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘ K' : 'CTRL K';
    b.setAttribute('aria-label', EN ? 'Quick search (Ctrl + K)' : 'Recherche rapide (Ctrl + K)');
    b.addEventListener('click', open); navRight.prepend(b);
  }

  /* ---------- WebGL : particules ---------- */
  const gl = canvas.getContext('webgl', {antialias: false, alpha: true, premultipliedAlpha: false});
  if (!gl) return;
  const N = isTouch ? 5000 : 9000;
  const S = [new Float32Array(N * 3), new Float32Array(N * 3), new Float32Array(N * 3), new Float32Array(N * 3)];
  const RC = new Float32Array(N * 2);
  const TAU = Math.PI * 2, golden = Math.PI * (3 - Math.sqrt(5));
  // Nébuleuses : nuages de gaz faits d'amas gaussiens déformés en filaments
  const gs = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2*Math.log(u)) * Math.cos(TAU*Math.random()); };
  const CL = [[-1.05,.38,.40,1.2],[-.45,.08,.50,1.7],[.18,-.18,.38,1.3],[.72,.16,.44,1.1],[1.15,-.34,.30,.7],[-.2,.62,.30,.6],[.42,-.62,.26,.5]];
  const CLW = CL.reduce((a,c) => a + c[3], 0);
  function nebA(o, i){                       // nébuleuse diffuse : un grand nuage en écharpe
    let x, y, z;
    if (Math.random() < .2){ x = gs()*1.25; y = gs()*.62; z = gs()*.35; }
    else { let r = Math.random()*CLW, c = CL[0]; for (const k of CL){ r -= k[3]; if (r <= 0){ c = k; break; } }
      x = c[0] + gs()*c[2]; y = c[1] + gs()*c[2]*.72; z = gs()*c[2]*.55; }
    x += Math.sin(y*4.2 + x*1.3)*.17 + Math.sin(x*6.1)*.06; y += Math.cos(x*3.4)*.13;
    o[i*3] = x*1.35; o[i*3+1] = y*1.35; o[i*3+2] = z*1.35;
  }
  function nebB(o, i){                       // nébuleuse planétaire : anneau de gaz, cœur lumineux, deux lobes
    let x, y, z; const r = Math.random();
    if (r < .52){ const a = Math.random()*TAU, rad = .95 + gs()*.13 + .09*Math.sin(a*5) + .05*Math.sin(a*11);
      x = Math.cos(a)*rad; y = Math.sin(a)*rad*.8; z = gs()*.16; }
    else if (r < .74){ const a = Math.random()*TAU, rad = Math.abs(gs())*.42; x = Math.cos(a)*rad; y = Math.sin(a)*rad*.8; z = gs()*.12; }
    else { const s = Math.random() < .5 ? -1 : 1, t = Math.pow(Math.random(), .7);
      x = s*(.7 + t*.75) + gs()*.18*(1+t); y = gs()*(.22 + t*.32) + s*t*.18; z = gs()*.2; }
    const c = Math.cos(.42), sn = Math.sin(.42), k = 1.2; o[i*3] = (x*c - y*sn)*k; o[i*3+1] = (x*sn + y*c)*k; o[i*3+2] = z*k;
  }
  for (let i = 0; i < N; i++){
    const arm = i % 3, t = Math.pow(Math.random(), .8), ang = arm * TAU / 3 + t * 4.6, rad = .12 + t * 1.45, th = (1 - t) * .18 + .05;
    S[0][i*3] = Math.cos(ang) * rad + (Math.random() - .5) * th; S[0][i*3+1] = Math.sin(ang) * rad + (Math.random() - .5) * th; S[0][i*3+2] = (Math.random() - .5) * th * 1.6 + Math.sin(t * 6) * .12;
    RC[i*2] = Math.random(); RC[i*2+1] = (arm / 3 + t * .55) % 1;
    nebA(S[1], i);
    const u = (i / N) * TAU, tr = .55 * (2 + Math.cos(3 * u)), jit = .07;
    S[2][i*3] = tr * Math.cos(2 * u) * .62 + (Math.random() - .5) * jit * 2; S[2][i*3+1] = tr * Math.sin(2 * u) * .62 + (Math.random() - .5) * jit * 2; S[2][i*3+2] = -.55 * Math.sin(3 * u) + (Math.random() - .5) * jit * 2;
    nebB(S[3], i);
  }
  const vs = `
  attribute vec3 a0,a1,a2,a3; attribute vec2 aRC;
  uniform float uT,uNow,uM,uPix,uFade,uAsp,uVel,uGlow; uniform vec2 uMouse,uRot; uniform vec3 uWave;
  varying float vC; varying float vA;
  vec3 shapeAt(float k){ if(k<.5) return a0; if(k<1.5) return a1; if(k<2.5) return a2; return a3; }
  void main(){
    float aR = aRC.x;
    float m = clamp(uM,0.,3.); float i = floor(m); float f = fract(m);
    f = clamp(f*1.7 - aR*.7, 0., 1.); f = f*f*(3.-2.*f);
    vec3 p = mix(shapeAt(i), shapeAt(min(i+1.,3.)), f);
    float nw = max(1.-clamp(abs(m-1.),0.,1.), clamp(m-2.,0.,1.));
    vec3 p0 = p;
    float sw = nw*uT*.05*(1.-length(p.xy)*.25); float cs = cos(sw), ss = sin(sw); p.xy = mat2(cs,-ss,ss,cs)*p.xy;
    p += .045*vec3(sin(uT*.7+p.y*3.+aR*6.28), cos(uT*.6+p.z*3.+aR*3.), sin(uT*.5+p.x*3.));
    p.z += uVel*(aR-.5)*1.4; p.y -= uVel*aR*.35;
    float w0 = 1.-clamp(m,0.,1.); vec2 rot = mix(uRot, vec2(.3*sin(uNow*.35), .1*sin(uNow*.27)), w0);
    float cy = cos(rot.x), sy = sin(rot.x); p = vec3(cy*p.x+sy*p.z, p.y, -sy*p.x+cy*p.z);
    float cx = cos(rot.y), sx = sin(rot.y); p = vec3(p.x, cx*p.y-sx*p.z, sx*p.y+cx*p.z);
    p.x += mix(.95, 1.5, w0) * step(0., uAsp-1.1);
    vec3 cam = p - vec3(0.,0.,4.2);
    vec4 pos = vec4(cam.x*1.6/uAsp, cam.y*1.6, 0., max(.3,-cam.z));
    vec2 ndc = pos.xy/pos.w; vec2 d = (ndc-uMouse)*vec2(uAsp,1.); float dl = length(d);
    float push = 0.;
    vec2 wd = (ndc-uWave.xy)*vec2(uAsp,1.); float age = uNow-uWave.z; float wl = length(wd);
    float ring = exp(-pow((wl-age*1.3)*7.,2.)) * exp(-age*1.2) * step(0.,age);
    ndc += normalize(wd+1e-4)*ring*.09/vec2(uAsp,1.);
    pos.xy = ndc*pos.w; pos.z = (pos.w-4.2)/10.*pos.w;
    gl_Position = pos;
    gl_PointSize = min(uPix*(1.2+aR*2.2)*(4.2/pos.w)*mix(1.,3.4,uGlow)*mix(1.,1.35,nw), uPix*7.);
    vC = mix(mix(aRC.y, clamp(.5 + .3*p0.x + .18*p0.y + (aR-.5)*.25, 0., 1.), nw*.85), clamp(a0.x/2.7 + .5, 0., 1.), w0);
    vA = (.35+.65*aR)*uFade*(1.+push*4.+ring*3.)*mix(1.,.07,uGlow)*mix(1.,1.8,nw);
  }`;
  const fs = `precision mediump float; varying float vC; varying float vA;
  void main(){ vec2 c = gl_PointCoord-.5; float d = length(c); float a = smoothstep(.5,.0,d);
    vec3 v = vec3(.424,.298,.961), m = vec3(.725,.325,.604), o = vec3(.941,.678,.549);
    vec3 col = vC<.5 ? mix(v,m,vC*2.) : mix(m,o,(vC-.5)*2.);
    gl_FragColor = vec4(col*a*vA, a*vA); }`;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const bufs = {};
  const attr = (name, data, size) => { const b = gl.createBuffer(); bufs[name] = b; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
  S.forEach((s, i) => attr('a' + i, s, 3)); attr('aRC', RC, 2);
  // Haut de page : le logo de l'entreprise en particules (échantillonné depuis NextValue.png)
  const logo = new Image();
  logo.onload = () => {
    try {
      const w = 240, h = Math.round(w * logo.height / logo.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const c2 = cv.getContext('2d'); c2.drawImage(logo, 0, 0, w, h);
      const px = c2.getImageData(0, 0, w, h).data, pts = [];
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++){ if (px[(yy * w + xx) * 4 + 3] > 150) pts.push(xx, yy); }
      if (pts.length < 200) return;
      const sc = 2.6 / w;
      for (let i = 0; i < N; i++){
        const q = ((Math.random() * pts.length / 2) | 0) * 2;
        S[0][i*3] = (pts[q] + Math.random() - w / 2) * sc; S[0][i*3+1] = -(pts[q+1] + Math.random() - h / 2) * sc; S[0][i*3+2] = (Math.random() - .5) * .18;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.a0); gl.bufferData(gl.ARRAY_BUFFER, S[0], gl.STATIC_DRAW);
    } catch (e) { /* image illisible : la spirale reste */ }
  };
  logo.src = root + 'assets/img/NextValue.png';
  const U = n => gl.getUniformLocation(pr, n);
  const uT = U('uT'), uNow = U('uNow'), uM = U('uM'), uPix = U('uPix'), uFade = U('uFade'), uAsp = U('uAsp'), uMouse = U('uMouse'), uRot = U('uRot'), uVel = U('uVel'), uGlow = U('uGlow'), uWave = U('uWave');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
  let dpr = 1, dprCap = 1.25, drawN = N, perfN = 0, perfT = 0, perfLast = 0;
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, dprCap); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
  addEventListener('resize', resize); resize();
  const mouse = {x: 0, y: 0}, sm = {x: 0, y: 0};
  addEventListener('pointermove', e => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = -((e.clientY / innerHeight) * 2 - 1); }, {passive: true});
  const t0 = performance.now(); let wave = {x: 0, y: 0, t: -100};
  addEventListener('click', e => {
    if (e.target.closest('a,button,input,select,textarea,label,summary,.card,form')) return;
    wave = {x: (e.clientX / innerWidth) * 2 - 1, y: -((e.clientY / innerHeight) * 2 - 1), t: (performance.now() - t0) / 1000};
  });
  let morph = 0, fd = 0, vel = 0, running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(loop); });
  function loop(now){
    if (!running) return;
    const t = (now - t0) / 1000;
    morph += (target - morph) * .035; fd += (fade - fd) * .04;
    sm.x += (mouse.x - sm.x) * .08; sm.y += (mouse.y - sm.y) * .08;
    vel += (Math.max(-1, Math.min(1, scrollVel / 60)) - vel) * .12; scrollVel *= .8;
    const rx = reduce ? 0 : t * .12, ry = Math.sin(t * .2) * .08, asp = innerWidth / innerHeight;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uT, reduce ? 0 : t); gl.uniform1f(uNow, t); gl.uniform1f(uM, morph); gl.uniform1f(uPix, 1.3 * dpr); gl.uniform1f(uFade, fd);
    gl.uniform1f(uAsp, asp); gl.uniform2f(uMouse, sm.x, sm.y); gl.uniform2f(uRot, rx, ry);
    gl.uniform1f(uVel, reduce ? 0 : vel); gl.uniform3f(uWave, wave.x, wave.y, wave.t);
    gl.uniform1f(uGlow, 0); gl.drawArrays(gl.POINTS, 0, drawN);

    // qualité adaptative : si l'appareil peine (images trop lentes), on allège le rendu
    perfN++; perfT += Math.min(100, now - (perfLast || now)); perfLast = now;
    if (perfN === 90){ const avg = perfT / perfN; perfN = 0; perfT = 0;
      if (avg > 24 && drawN > N*.45){ drawN = Math.round(drawN*.7); if (dpr > 1){ dprCap = 1; resize(); } } }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
