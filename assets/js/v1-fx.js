/* Next Value Digital — effets V1 partagés (pages intérieures)
   Fond de particules 3D qui change de forme selon la section (logo → nébuleuse → galaxie →
   nébuleuse planétaire, en tourbillon, reliées par des fils de lumière), sol quadrillé, onde au clic,
   palette Ctrl/⌘+K. */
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
    target = best;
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
  // la barre d'adresse du téléphone qui se replie ne change que la hauteur : rien à remesurer
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW){ lastW = innerWidth; relayout(); } else frame(); });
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

  /* Les titres de section ne se « décodent » plus : remplacer les lettres une à une changeait leur largeur,
     le titre se recoupait et sautait de ligne pendant le défilement. Ils montent désormais mot par mot à
     travers un masque (animations.js), sans rien déplacer autour. */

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

  /* ---------- WebGL : particules ----------
     Une même histoire au fil des sections : le logo (haut de page) se dissout en nébuleuse, qui se condense
     en galaxie, qui s'ouvre en nébuleuse planétaire, puis le cycle reprend.
     Toutes les formes rangent leurs particules dans le même ordre (anneaux du centre vers le bord, puis angle) :
     la particule n°k garde la même place d'une forme à l'autre, donc chaque forme naît de la précédente.
     Le passage se fait en tourbillon (le cœur part le premier, ce qui dessine des bras spiraux) et les
     particules voisines sont reliées par des fils de lumière, qui s'étirent en traînées pendant le mouvement. */
  const gl = canvas.getContext('webgl', {antialias: false, alpha: true, premultipliedAlpha: false});
  if (!gl) return;
  const N = isTouch ? 5000 : 9000, L = 24, RING = 150, TAU = Math.PI * 2;
  const gs = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2*Math.log(u)) * Math.cos(TAU*Math.random()); };
  // Nébuleuses : nuages de gaz faits d'amas gaussiens déformés en filaments
  const CL = [[-1.05,.38,.40,1.2],[-.45,.08,.50,1.7],[.18,-.18,.38,1.3],[.72,.16,.44,1.1],[1.15,-.34,.30,.7],[-.2,.62,.30,.6],[.42,-.62,.26,.5]];
  const CLW = CL.reduce((a,c) => a + c[3], 0);
  function nebA(o, i){                       // nébuleuse diffuse : un grand nuage en écharpe
    let x, y, z;
    if (Math.random() < .14){ x = gs()*1.25; y = gs()*.62; z = gs()*.35; }
    else { let r = Math.random()*CLW, c = CL[0]; for (const k of CL){ r -= k[3]; if (r <= 0){ c = k; break; } }
      x = c[0] + gs()*c[2]; y = c[1] + gs()*c[2]*.72; z = gs()*c[2]*.55; }
    x += Math.sin(y*4.2 + x*1.3)*.17 + Math.sin(x*6.1)*.06; y += Math.cos(x*3.4)*.13;
    o[i*3] = x*1.22; o[i*3+1] = y*1.22; o[i*3+2] = z*1.22;
  }
  function galaxy(o, i){                     // galaxie spirale : bulbe lumineux, deux bras enroulés, disque diffus
    let x, y, z; const r = Math.random();
    if (r < .2){ const a = Math.random()*TAU, d = Math.abs(gs())*.22; x = Math.cos(a)*d; y = Math.sin(a)*d; z = gs()*.09; }
    else if (r < .84){ const t = Math.pow(Math.random(), .8), d = .16 + t*1.36, a = (Math.random() < .5 ? 0 : Math.PI) + t*4.3 + gs()*(.08 + .12*t);
      x = Math.cos(a)*d + gs()*.035; y = Math.sin(a)*d + gs()*.035; z = gs()*.05; }
    else { const a = Math.random()*TAU, d = Math.sqrt(Math.random())*1.6; x = Math.cos(a)*d; y = Math.sin(a)*d; z = gs()*.07; }
    const k = 1.1, ci = Math.cos(.5), si = Math.sin(.5);   // disque légèrement incliné
    o[i*3] = x*k; o[i*3+1] = (y*ci - z*si)*k; o[i*3+2] = (y*si + z*ci)*k;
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
  function spiral(o, i){                     // en attendant le logo : spirale à trois bras
    const arm = i % 3, t = Math.pow(Math.random(), .8), ang = arm*TAU/3 + t*4.6, rad = .12 + t*1.45, th = (1 - t)*.18 + .05;
    o[i*3] = Math.cos(ang)*rad + (Math.random() - .5)*th; o[i*3+1] = Math.sin(ang)*rad + (Math.random() - .5)*th; o[i*3+2] = (Math.random() - .5)*th*1.6 + Math.sin(t*6)*.12;
  }
  // Chaque forme tourne d'un tiers de tour par section, toujours dans le même sens. La nébuleuse diffuse
  // est donc dessinée avec un tiers de tour d'avance, pour qu'elle arrive bien à l'horizontale.
  const SPIN = reduce ? 0 : TAU/3, PREF = [0, SPIN, null, 0];
  const raw = [spiral, nebA, galaxy, nebB].map((f, s) => {
    const o = new Float32Array(N*3);
    for (let i = 0; i < N; i++){
      f(o, i);
      if (s === 1 && SPIN){ const c = Math.cos(-SPIN), sn = Math.sin(-SPIN), x = o[i*3], y = o[i*3+1]; o[i*3] = x*c - y*sn; o[i*3+1] = x*sn + y*c; }
    }
    return o;
  });
  // emplacement de la particule k dans les tampons : un mélange, pour qu'en version allégée on retire
  // des particules partout à la fois (et pas tout le bord d'un coup)
  const slot = new Uint16Array(N), mix32 = a => { for (let i = a.length - 1; i > 0; i--){ const j = (Math.random()*(i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  mix32(Array.from({length: N}, (_, i) => i)).forEach((v, k) => slot[k] = v);
  // Même rangement pour toutes les formes : anneaux de RING particules du centre vers le bord, chacun trié par angle
  function settle(src){
    const idx = new Uint32Array(N), r2 = new Float32Array(N), th = new Float32Array(N), out = new Float32Array(N*4);
    for (let i = 0; i < N; i++){ const x = src[i*3], y = src[i*3+1]; r2[i] = x*x + y*y; th[i] = Math.atan2(y, x); idx[i] = i; }
    idx.sort((a, b) => r2[a] - r2[b]);
    for (let s = 0; s < N; s += RING) idx.subarray(s, Math.min(N, s + RING)).sort((a, b) => th[a] - th[b]);
    for (let k = 0; k < N; k++){ const i = idx[k], o = slot[k]*4; out[o] = src[i*3]; out[o+1] = src[i*3+1]; out[o+2] = src[i*3+2]; out[o+3] = th[i]; }
    return out;
  }
  // Fils : chaque particule est reliée à sa voisine d'anneau (k → k+1, fils de L particules) et, une sur trois,
  // à sa voisine de l'anneau suivant (k → k+RING) : un filet qui épouse la forme. Un maillon ne s'affiche que
  // s'il est court dans la forme affichée : jamais de grand trait entre deux amas éloignés.
  // (RING est un multiple de 3 : la voisine de l'anneau suivant porte elle aussi un rayon.)
  const OK = new Float32Array(N*4);
  const fadeBy = all => { all.sort((a, b) => a - b); const med = all[all.length >> 1] || .03, lo = Math.min(.1, med*2.2), hi = Math.min(.22, med*4.5);
    return d => d < 0 || d <= lo ? 1 : d >= hi ? 0 : 1 - (d - lo)/(hi - lo); };
  const dist = (Q, k1, k2) => { const a = slot[k1]*4, b = slot[k2]*4; return Math.hypot(Q[b] - Q[a], Q[b+1] - Q[a+1], Q[b+2] - Q[a+2]); };
  function links(Q, c){
    const t = new Float32Array(N).fill(-1), r = new Float32Array(N).fill(-1), at = [], ar = [];
    for (let k = 0; k < N - 1; k++) if (k % L !== L - 1 && (k + 1) % RING){ t[k] = dist(Q, k, k + 1); at.push(t[k]); }
    for (let k = 0; k < N - RING; k += 3){ r[k] = dist(Q, k, k + RING); ar.push(r[k]); }
    const ft = fadeBy(at), fr = fadeBy(ar);
    for (let k = 0; k < N; k++){
      const tk = Math.min(k ? ft(t[k-1]) : 1, ft(t[k])), rk = k % 3 ? 0 : Math.min(k >= RING ? fr(r[k-RING]) : 1, fr(r[k]));
      OK[slot[k]*4 + c] = Math.round(tk*255)*256 + Math.round(rk*255);   // deux valeurs rangées dans un seul nombre
    }
  }
  const SH = raw.map(settle);
  SH.forEach(links);
  // départ de chaque particule : le cœur d'abord, puis anneau par anneau vers le bord ; dans un anneau, les
  // particules partent l'une après l'autre dans le sens du tourbillon, si bien que l'anneau se déroule en une
  // longue traînée. Deux voisines (sur l'anneau ou d'un anneau à l'autre) partent presque ensemble : les fils tiennent.
  const RC = new Float32Array(N*4);
  for (let k = 0; k < N; k++){
    const o = slot[k]*4;
    RC[o] = Math.random(); RC[o+1] = Math.random(); RC[o+2] = Math.min(1, .7*k/N + .3*(1 - (k % RING)/(RING - 1))); RC[o+3] = (k % L)/(L - 1);
  }
  // un fil d'anneau sur deux est tracé (des traînées bien distinctes plutôt qu'un voile de hachures), puis les rayons
  const tl = [], rl = [];
  mix32(Array.from({length: Math.ceil(N/L)}, (_, s) => s*L).filter((_, s) => s % 2 === 0)).forEach(s => { for (let k = s; k < Math.min(N - 1, s + L - 1); k++) if ((k + 1) % RING) tl.push(slot[k], slot[k+1]); });
  mix32(Array.from({length: Math.ceil((N - RING)/3)}, (_, i) => i*3)).forEach(k => rl.push(slot[k], slot[k + RING]));
  const IDX = new Uint16Array(tl.concat(rl)), nT = tl.length, nR = rl.length;

  const vs = `
  attribute vec4 a0,a1,a2,a3,aRC,aOK;
  uniform float uT,uNow,uA,uB,uF,uPhi,uSpin,uPull,uPix,uFade,uAsp,uVel,uCalm; uniform mediump float uLine;
  uniform vec2 uRot; uniform vec3 uWave;
  varying float vC; varying float vA;
  vec4 shapeAt(float k){ if(k<.5) return a0; if(k<1.5) return a1; if(k<2.5) return a2; return a3; }
  float pick(vec4 v, float k){ if(k<.5) return v.x; if(k<1.5) return v.y; if(k<2.5) return v.z; return v.w; }
  float okOf(float k){ float v = pick(aOK,k); return uLine > 1.5 ? mod(v,256.)/255. : floor(v/256.)/255.; }
  float tint(float k, vec3 q, float aR){
    if(k<.5) return clamp(q.x/2.7+.5, 0., 1.);                                   // logo : dégradé de gauche à droite
    if(k>1.5 && k<2.5) return clamp(.92-length(q.xy)*.48+(aR-.5)*.25, 0., 1.);  // galaxie : cœur chaud, bras violets
    return clamp(.5+.3*q.x+.18*q.y+(aR-.5)*.25, 0., 1.);                         // nébuleuses
  }
  void main(){
    float aR = aRC.x;
    vec4 A = shapeAt(uA), B = shapeAt(uB);
    float e = clamp(uF*2.-aRC.z, 0., 1.); e = e*e*(3.-2.*e);
    float mot = sin(3.14159*e), vis = 1.;
    // mouvement réduit : pas de trajet ni de tourbillon, chaque particule s'éteint puis se rallume à sa nouvelle place
    if (uCalm > .5){ vis = abs(1.-2.*e); e = step(.5, e); mot = 0.; }
    // tourbillon : rayon et angle interpolés, un tiers de tour de plus, et le nuage se resserre à mi-chemin
    float th = A.w + uPhi + (B.w - A.w + uSpin)*e;
    float r = mix(length(A.xy), length(B.xy), e)*(1.-uPull*mot);
    vec3 p = vec3(cos(th)*r, sin(th)*r, mix(A.z, B.z, e) + uPull*mot*sin(A.w*2.+length(A.xy)*4.));
    const vec4 GAS = vec4(0.,1.,.7,1.), LIN = vec4(.4,.95,1.1,1.);
    float gas = mix(pick(GAS,uA), pick(GAS,uB), e), w0 = mix(step(uA,.5), step(uB,.5), e);
    float sw = gas*uT*.05*(1.-length(p.xy)*.25); float cs = cos(sw), ss = sin(sw); p.xy = mat2(cs,-ss,ss,cs)*p.xy;
    // courants lents : des voisines bougent ensemble, les fils restent entiers
    p += .045*vec3(sin(uT*.7+p.y*3.), cos(uT*.6+p.z*3.+p.x*1.7), sin(uT*.5+p.x*3.));
    p.y -= uVel*.3*(1.+.5*sin(p.x*1.7+p.z*2.)); p.z += uVel*.6*sin(p.y*1.3+p.x*.9+1.);
    vec2 rot = mix(uRot, vec2(.3*sin(uT*.35), .1*sin(uT*.27)), w0);
    float cy = cos(rot.x), sy = sin(rot.x); p = vec3(cy*p.x+sy*p.z, p.y, -sy*p.x+cy*p.z);
    float cx = cos(rot.y), sx = sin(rot.y); p = vec3(p.x, cx*p.y-sx*p.z, sx*p.y+cx*p.z);
    p.x += mix(.95, 1.5, w0) * step(0., uAsp-1.1);
    vec3 cam = p - vec3(0.,0.,4.2);
    vec4 pos = vec4(cam.x*1.6/uAsp, cam.y*1.6, 0., max(.3,-cam.z));
    vec2 ndc = pos.xy/pos.w;
    vec2 wd = (ndc-uWave.xy)*vec2(uAsp,1.); float age = uNow-uWave.z; float wl = length(wd);
    float ring = exp(-pow((wl-age*1.3)*7.,2.)) * exp(-age*1.2) * step(0.,age);
    ndc += normalize(wd+1e-4)*ring*.09/vec2(uAsp,1.);
    pos.xy = ndc*pos.w; pos.z = (pos.w-4.2)/10.*pos.w;
    gl_Position = pos;
    gl_PointSize = min(uPix*(1.2+aR*2.2)*(4.2/pos.w)*mix(1.,1.35,gas), uPix*7.);
    vC = mix(tint(uA, A.xyz, aR), tint(uB, B.xyz, aR), e);
    // fils : discrets au repos, lumineux en vol ; en vol, la tête du fil (qui part la première) brille le plus
    if (uLine > .5){ float g = uLine > 1.5 ? .8 : mix(1., mix(.3,1.,aRC.w), mot);
      vA = mix(okOf(uA), okOf(uB), e)*(mix(pick(LIN,uA), pick(LIN,uB), e) + 1.4*mot)*g*(.55+.45*aR)*uFade*(1.+ring*2.)*vis; }
    else vA = (.35+.65*aR)*uFade*(1.+ring*3.)*mix(1.,1.8,gas)*(1.+.35*mot)*vis;
  }`;
  const fs = `precision mediump float; varying float vC; varying float vA; uniform mediump float uLine;
  void main(){ float a = uLine > .5 ? 1. : smoothstep(.5,.0,length(gl_PointCoord-.5));
    vec3 v = vec3(.424,.298,.961), m = vec3(.725,.325,.604), o = vec3(.941,.678,.549);
    vec3 col = vC<.5 ? mix(v,m,vC*2.) : mix(m,o,(vC-.5)*2.);
    gl_FragColor = vec4(col*a*vA, a*vA); }`;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  const NAMES = ['a0', 'a1', 'a2', 'a3', 'aRC', 'aOK']; NAMES.forEach((n, i) => gl.bindAttribLocation(pr, i, n));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)){ console.warn(gl.getProgramInfoLog(pr)); return; }
  gl.useProgram(pr);
  const bufs = {};
  const attr = (i, data) => { const b = gl.createBuffer(); bufs[NAMES[i]] = b; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); };
  SH.forEach((p, i) => attr(i, p)); attr(4, RC); attr(5, OK);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IDX, gl.STATIC_DRAW);
  // Haut de page : le logo de l'entreprise en particules (échantillonné depuis NextValue.png)
  const logo = new Image();
  logo.onload = () => {
    try {
      const w = 240, h = Math.round(w * logo.height / logo.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const c2 = cv.getContext('2d'); c2.drawImage(logo, 0, 0, w, h);
      const px = c2.getImageData(0, 0, w, h).data, pts = [];
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++){ if (px[(yy * w + xx) * 4 + 3] > 150) pts.push(xx, yy); }
      if (pts.length < 200) return;
      const sc = 2.6 / w, o = new Float32Array(N*3);
      for (let i = 0; i < N; i++){
        const q = ((Math.random() * pts.length / 2) | 0) * 2;
        o[i*3] = (pts[q] + Math.random() - w / 2) * sc; o[i*3+1] = -(pts[q+1] + Math.random() - h / 2) * sc; o[i*3+2] = (Math.random() - .5) * .18;
      }
      SH[0] = settle(o); links(SH[0], 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.a0); gl.bufferData(gl.ARRAY_BUFFER, SH[0], gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.aOK); gl.bufferData(gl.ARRAY_BUFFER, OK, gl.STATIC_DRAW);
    } catch (e) { /* image illisible : la spirale reste */ }
  };
  logo.src = root + 'assets/img/NextValue.png';
  // forme de chaque section (le logo en haut, puis nébuleuse → galaxie → nébuleuse planétaire en boucle)
  // et son orientation : on tourne toujours dans le même sens, et chaque forme retombe dans son bon sens
  const seq = secs.length ? secs.map((_, j) => j ? 1 + (j - 1) % 3 : 0) : [0];
  const phi = [0];
  for (let j = 1; j < seq.length; j++){
    const want = PREF[seq[j]]; let s = SPIN;
    if (SPIN && want !== null){ s = ((want - phi[j-1]) % TAU + TAU) % TAU; if (s < TAU/6) s += TAU; }
    phi.push(phi[j-1] + s);
  }
  const U = n => gl.getUniformLocation(pr, n), u = {};
  ['uT', 'uNow', 'uA', 'uB', 'uF', 'uPhi', 'uSpin', 'uPull', 'uPix', 'uFade', 'uAsp', 'uVel', 'uCalm', 'uLine', 'uRot', 'uWave'].forEach(n => u[n] = U(n));
  gl.uniform1f(u.uPull, reduce ? 0 : .22); gl.uniform1f(u.uCalm, reduce ? 1 : 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
  let dpr = 1, dprCap = 1.25, cw = innerWidth, ch = innerHeight, drawN = N, lineT = nT, lineR = nR, perfN = 0, perfT = 0, perfLast = 0;
  // le canevas suit sa propre taille (100vw × 100lvh), pas la fenêtre visible : sur téléphone, la barre d'adresse
  // qui se replie au défilement ne recrée plus le tampon et n'étire plus les formes d'un coup
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, dprCap);
    cw = canvas.clientWidth || innerWidth; ch = canvas.clientHeight || innerHeight;
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (w !== canvas.width || h !== canvas.height){ canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  addEventListener('resize', resize); resize();
  const t0 = performance.now(); let wave = {x: 0, y: 0, t: -100};
  addEventListener('click', e => {
    if (reduce || e.target.closest('a,button,input,select,textarea,label,summary,.card,form')) return;
    wave = {x: (e.clientX / cw) * 2 - 1, y: -((e.clientY / ch) * 2 - 1), t: (performance.now() - t0) / 1000};
  });
  // la transition suit un ressort amorti : elle démarre et s'arrête en douceur, et se rembobine si l'on remonte
  let morph = Math.min(target, seq.length - 1), mv = 0, fd = 0, vel = 0, lastT = 0, running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running){ lastT = 0; requestAnimationFrame(loop); } });
  function loop(now){
    if (!running) return;
    const t = (now - t0) / 1000, dt = lastT ? Math.min(.05, (now - lastT) / 1000) : 0; lastT = now;
    const goal = Math.min(target, seq.length - 1), k = reduce ? 1.7 : 2.4;
    mv += (k*k*(goal - morph) - 2*k*mv) * dt; mv = Math.max(-1.2, Math.min(1.2, mv)); morph += mv * dt;
    if (morph < 0){ morph = 0; mv = 0; }
    if (Math.abs(goal - morph) < 1e-4 && Math.abs(mv) < 1e-3){ morph = goal; mv = 0; }
    const j = Math.min(Math.floor(morph), seq.length - 1), j2 = Math.min(j + 1, seq.length - 1);
    fd += (fade - fd) * .04;
    vel += (Math.max(-1, Math.min(1, scrollVel / 60)) - vel) * .12; scrollVel *= .8;
    const rx = reduce ? 0 : Math.sin(t * .1) * .55, ry = reduce ? 0 : Math.sin(t * .2) * .08;   // balancement : la forme ne se montre jamais par la tranche
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uT, reduce ? 0 : t); gl.uniform1f(u.uNow, t); gl.uniform1f(u.uPix, 1.3 * dpr); gl.uniform1f(u.uFade, fd);
    gl.uniform1f(u.uA, seq[j]); gl.uniform1f(u.uB, seq[j2]); gl.uniform1f(u.uF, j2 > j ? morph - j : 0);
    gl.uniform1f(u.uPhi, phi[j]); gl.uniform1f(u.uSpin, phi[j2] - phi[j]);
    gl.uniform1f(u.uAsp, cw / ch); gl.uniform2f(u.uRot, rx, ry);
    gl.uniform1f(u.uVel, reduce ? 0 : vel); gl.uniform3f(u.uWave, wave.x, wave.y, wave.t);
    gl.uniform1f(u.uLine, 1); gl.drawElements(gl.LINES, lineT, gl.UNSIGNED_SHORT, 0);
    gl.uniform1f(u.uLine, 2); gl.drawElements(gl.LINES, lineR, gl.UNSIGNED_SHORT, nT*2);
    gl.uniform1f(u.uLine, 0); gl.drawArrays(gl.POINTS, 0, drawN);

    // qualité adaptative : si l'appareil peine (images trop lentes), on allège le rendu
    perfN++; perfT += Math.min(100, now - (perfLast || now)); perfLast = now;
    if (perfN === 90){ const avg = perfT / perfN; perfN = 0; perfT = 0;
      if (avg > 24 && drawN > N*.45){ drawN = Math.round(drawN*.7); lineT = Math.round(lineT*.7/2)*2; lineR = Math.round(lineR*.7/2)*2; if (dpr > 1){ dprCap = 1; resize(); } } }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
