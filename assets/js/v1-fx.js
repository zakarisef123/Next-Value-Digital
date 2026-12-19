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

  /* ---------- Section courante → forme ---------- */
  const secs = [...document.querySelectorAll('main > section, body > section, .page-hero, .hero')].filter((s, i, a) => a.indexOf(s) === i);
  const calm = document.querySelector('.article-body, .legal-text, article') ? .55 : 1;
  let target = 0, fade = .45, lastSY = scrollY, scrollVel = 0;
  function onScroll(){
    scrollVel += scrollY - lastSY; lastSY = scrollY;
    let best = 0, bestD = 1e9;
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (d < bestD){ bestD = d; best = i; } });
    target = best % 4;
    fade = (scrollY < innerHeight * .5 ? .45 : .3) * (innerWidth < 700 ? .6 : 1) * calm;
  }
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  /* ---------- Titres qui se décodent ---------- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$<>/';
  function decode(el){
    if (reduce || el.dataset.decoded) return; el.dataset.decoded = 1;
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const nodes = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.textContent.trim()) nodes.push({n: w.currentNode, t: w.currentNode.textContent});
    const total = nodes.reduce((a, x) => a + x.t.length, 0) || 1, t0 = performance.now(), dur = 850;
    (function f(now){
      const k = Math.min(1, (now - t0) / dur); let idx = 0;
      nodes.forEach(x => { x.n.textContent = [...x.t].map(c => { const r = (idx++) / total; return (c === ' ' || c === '\n' || r < k) ? c : glyphs[(Math.random() * glyphs.length) | 0]; }).join(''); });
      if (k < 1) requestAnimationFrame(f); else nodes.forEach(x => x.n.textContent = x.t);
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
  const run = c => { if (!c) return; close(); location.href = /^(tel|mailto):/.test(c.go) ? c.go : root + c.go; };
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
  const N = isTouch ? 6000 : 14000;
  const S = [new Float32Array(N * 3), new Float32Array(N * 3), new Float32Array(N * 3), new Float32Array(N * 3)];
  const RC = new Float32Array(N * 2);
  const TAU = Math.PI * 2, golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++){
    const arm = i % 3, t = Math.pow(Math.random(), .8), ang = arm * TAU / 3 + t * 4.6, rad = .12 + t * 1.45, th = (1 - t) * .18 + .05;
    S[0][i*3] = Math.cos(ang) * rad + (Math.random() - .5) * th; S[0][i*3+1] = Math.sin(ang) * rad + (Math.random() - .5) * th; S[0][i*3+2] = (Math.random() - .5) * th * 1.6 + Math.sin(t * 6) * .12;
    RC[i*2] = Math.random(); RC[i*2+1] = (arm / 3 + t * .55) % 1;
    const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), phi = i * golden, sr = 1.35 + (Math.random() - .5) * .06;
    S[1][i*3] = Math.cos(phi) * rr * sr; S[1][i*3+1] = y * sr; S[1][i*3+2] = Math.sin(phi) * rr * sr;
    const u = (i / N) * TAU, tr = .55 * (2 + Math.cos(3 * u)), jit = .07;
    S[2][i*3] = tr * Math.cos(2 * u) * .62 + (Math.random() - .5) * jit * 2; S[2][i*3+1] = tr * Math.sin(2 * u) * .62 + (Math.random() - .5) * jit * 2; S[2][i*3+2] = -.55 * Math.sin(3 * u) + (Math.random() - .5) * jit * 2;
    const gx = (i % 140) / 139, gz = Math.floor(i / 140) / (N / 140);
    S[3][i*3] = (gx - .5) * 5.2; S[3][i*3+1] = -.6; S[3][i*3+2] = (gz - .5) * 3.4;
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
    float w3 = clamp(m-2.,0.,1.);
    p.y += w3*(sin(p.x*1.8+uT*1.2)*.22 + cos(p.z*2.2+uT*.9)*.16);
    p += .045*vec3(sin(uT*.7+p.y*3.+aR*6.28), cos(uT*.6+p.z*3.+aR*3.), sin(uT*.5+p.x*3.));
    p.z += uVel*(aR-.5)*3.2; p.y -= uVel*aR*.35;
    float cy = cos(uRot.x), sy = sin(uRot.x); p = vec3(cy*p.x+sy*p.z, p.y, -sy*p.x+cy*p.z);
    float cx = cos(uRot.y), sx = sin(uRot.y); p = vec3(p.x, cx*p.y-sx*p.z, sx*p.y+cx*p.z);
    p.x += mix(.95, 0., w3) * step(0., uAsp-1.1);
    vec3 cam = p - vec3(0.,0.,4.2);
    vec4 pos = vec4(cam.x*1.6/uAsp, cam.y*1.6, 0., max(.3,-cam.z));
    vec2 ndc = pos.xy/pos.w; vec2 d = (ndc-uMouse)*vec2(uAsp,1.); float dl = length(d);
    float push = smoothstep(.38,.0,dl)*.16; ndc += normalize(d+1e-4)*push/vec2(uAsp,1.);
    vec2 wd = (ndc-uWave.xy)*vec2(uAsp,1.); float age = uNow-uWave.z; float wl = length(wd);
    float ring = exp(-pow((wl-age*1.3)*7.,2.)) * exp(-age*1.2) * step(0.,age);
    ndc += normalize(wd+1e-4)*ring*.09/vec2(uAsp,1.);
    pos.xy = ndc*pos.w; pos.z = (pos.w-4.2)/10.*pos.w;
    gl_Position = pos;
    gl_PointSize = uPix*(1.2+aR*2.2)*(4.2/pos.w)*(1.+abs(uVel)*.6)*mix(1.,3.4,uGlow);
    vC = aRC.y;
    vA = (.35+.65*aR)*uFade*(1.+push*4.+ring*3.)*mix(1.,.07,uGlow);
  }`;
  const fs = `precision mediump float; varying float vC; varying float vA;
  void main(){ vec2 c = gl_PointCoord-.5; float d = length(c); float a = smoothstep(.5,.0,d);
    vec3 v = vec3(.424,.298,.961), m = vec3(.725,.325,.604), o = vec3(.941,.678,.549);
    vec3 col = vC<.5 ? mix(v,m,vC*2.) : mix(m,o,(vC-.5)*2.);
    gl_FragColor = vec4(col*a*vA, a*vA); }`;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const attr = (name, data, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
  S.forEach((s, i) => attr('a' + i, s, 3)); attr('aRC', RC, 2);
  const U = n => gl.getUniformLocation(pr, n);
  const uT = U('uT'), uNow = U('uNow'), uM = U('uM'), uPix = U('uPix'), uFade = U('uFade'), uAsp = U('uAsp'), uMouse = U('uMouse'), uRot = U('uRot'), uVel = U('uVel'), uGlow = U('uGlow'), uWave = U('uWave');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
  let dpr = 1;
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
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
    const rx = (reduce ? 0 : t * .12) + sm.x * .35, ry = -sm.y * .25 + Math.sin(t * .2) * .08, asp = innerWidth / innerHeight;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uT, reduce ? 0 : t); gl.uniform1f(uNow, t); gl.uniform1f(uM, morph); gl.uniform1f(uPix, 1.3 * dpr); gl.uniform1f(uFade, fd);
    gl.uniform1f(uAsp, asp); gl.uniform2f(uMouse, sm.x, sm.y); gl.uniform2f(uRot, rx, ry);
    gl.uniform1f(uVel, reduce ? 0 : vel); gl.uniform3f(uWave, wave.x, wave.y, wave.t);
    gl.uniform1f(uGlow, 0); gl.drawArrays(gl.POINTS, 0, N);
    if (!isTouch){ gl.uniform1f(uGlow, 1); gl.drawArrays(gl.POINTS, 0, N); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
