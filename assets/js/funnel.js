/* Next Value Digital : tunnel de conversion (devis en 5 étapes, FR / EN).
   Une question par écran : projet, objectif, budget, estimation de prix, coordonnées, puis confirmation avec WhatsApp.
   S'ouvre depuis les boutons d'appel à l'action (liens vers la page contact), le bouton flottant,
   les liens #diagnostic de l'accueil, tout élément [data-funnel] et l'ancre #devis (#quote en anglais).
   Envoi : Netlify Forms (formulaire « devis » / « devis-en », déclaré dans __forms.html) + FormSubmit pour l'e-mail. */
(() => {
  'use strict';
  if (window.nvFunnel) return;

  const VER = 'f2';
  const me = document.currentScript;
  const root = me && me.src ? me.src.replace(/assets\/js\/funnel\.js.*$/, '') : '/';
  const EN = /^en/i.test(document.documentElement.lang || '');
  const t = (fr, en) => (EN ? en : fr);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const WA = '33651076271', TEL = '+33651076271', TEL_TXT = '+33 6 51 07 62 71';
  const MAIL = 'https://formsubmit.co/ajax/nextvalue.digital@gmail.com';
  const HASHES = ['#devis', '#quote'];
  const HASH = EN ? '#quote' : '#devis';
  const STORE = 'nvFunnel';
  const KEYS = 'ABCDEFG';

  // feuille de style chargée sans bloquer l'affichage de la page
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = root + 'assets/css/funnel.css?v=' + VER;
  document.head.appendChild(css);

  const nb = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '\u00a0');
  const eur = (n) => (EN ? '€' + nb(n) : nb(n) + '\u00a0€');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FROM = t('dès', 'from');
  const MONTH = t('HT / mois', '/ month');

  /* ---------- Contenu (tarifs repris de la page Tarifs) ---------- */
  const LEV = {
    ga: { p: 300, t: 'Google Ads', d: 'Search, Shopping, Performance Max',
      l: t(['Campagnes Search, Shopping et Performance Max', 'Suivi des conversions et enchères optimisées', 'Rapport de performance mensuel'],
        ['Search, Shopping and Performance Max campaigns', 'Conversion tracking and optimised bidding', 'Monthly performance report']) },
    cm: { p: 600, t: t('Réseaux sociaux', 'Social media'), d: t('Community management et contenus', 'Community management and content'),
      l: t(['Stratégie éditoriale et calendrier', 'Création de contenus (photo, vidéo, motion)', 'Community management'],
        ['Editorial strategy and calendar', 'Content creation (photo, video, motion)', 'Community management']) },
    sa: { p: 300, t: 'Social Ads', d: t('Publicité Meta, TikTok et LinkedIn', 'Meta, TikTok and LinkedIn advertising'),
      l: t(['Campagnes Meta, TikTok et LinkedIn Ads', 'Créations natives (feed, stories, reels)', 'Reciblage et audiences similaires'],
        ['Meta, TikTok and LinkedIn Ads campaigns', 'Native creatives (feed, stories, reels)', 'Retargeting and lookalike audiences']) },
    seo: { p: 450, t: t('SEO · référencement Google', 'SEO · Google rankings'), d: t('Local, national ou expert', 'Local, national or expert'),
      l: t(['Audit technique et SEO on-page', 'Stratégie de mots-clés et contenu', 'SEO local et fiche Google Business'],
        ['Technical audit and on-page SEO', 'Keyword and content strategy', 'Local SEO and Google Business Profile']) },
    web: { p: 500, once: 1, t: t('Site web', 'Website'), d: t('Création ou refonte', 'New build or redesign'),
      l: t(['Site vitrine, sur-mesure ou e-commerce', 'Pensé pour convertir dès la première visite', 'Vitesse et SEO technique optimisés'],
        ['Showcase, custom or e-commerce website', 'Built to convert from the first visit', 'Optimised speed and technical SEO']) },
    txt: { p: 400, t: t('Contenu et rédaction', 'Content writing'), d: t('Articles de blog, newsletters', 'Blog posts, newsletters'),
      l: t(['Articles de blog optimisés SEO', 'Newsletters', 'Contenus prêts à publier'],
        ['SEO-optimised blog posts', 'Newsletters', 'Ready-to-publish content']) },
    idk: { p: 0, t: t('Je ne sais pas encore', 'Not sure yet'), d: t('On vous conseille le bon levier', "We'll suggest the right lever") }
  };
  const LEV_ORDER = ['ga', 'sa', 'txt', 'seo', 'web', 'cm', 'idk']; // du moins cher au plus cher
  const GOALS = [
    { k: 'leads', t: t('Plus de demandes clients', 'More customer enquiries'), d: t('Appels, devis, rendez-vous', 'Calls, quotes, appointments') },
    { k: 'sales', t: t('Plus de ventes en ligne', 'More online sales'), d: t('E-commerce, réservations', 'E-commerce, bookings') },
    { k: 'local', t: t('Être visible localement', 'Local visibility'), d: t('Google Maps, SEO local', 'Google Maps, local SEO') },
    { k: 'brand', t: t('Une marque qui marque', 'A brand that stands out'), d: t('Image, contenu, réseaux', 'Image, content, social') }
  ];
  const BUD = [
    { k: '0', t: t('Moins de 500 €', 'Under €500'), d: t('Démarrer sur un levier', 'Start with one lever'), max: 500, lv: 1 },
    { k: '1', t: t('500 € – 1 500 €', '€500 – €1,500'), d: t('Structurer sa présence', 'Build a steady presence'), max: 1500, lv: 2 },
    { k: '2', t: t('1 500 € – 3 500 €', '€1,500 – €3,500'), d: t('Accélérer sur plusieurs canaux', 'Accelerate across channels'), max: 3500, lv: 3 },
    { k: '3', t: t('Plus de 3 500 €', 'Over €3,500'), d: t('Stratégie complète', 'Complete strategy'), max: Infinity, lv: 4 },
    { k: 'x', t: t('Je ne sais pas encore', 'Not sure yet'), d: t('On en parle ensemble', "Let's talk it through"), max: 0, lv: 0 }
  ];
  const F = {
    start: { t: t('Démarrage 1 levier', 'One-lever start'), p: 300, from: 1,
      l: t(['Le levier le plus rentable pour vous en premier', 'Google Ads, Social Ads ou SEO local', 'Rapport de performance mensuel'],
        ['Your most profitable lever first', 'Google Ads, Social Ads or local SEO', 'Monthly performance report']) },
    ess: { t: t('Formule Essentiel', 'Essential plan'), p: 990,
      l: t(['SEO local ou national de base', 'Gestion de 2 réseaux sociaux (8 à 12 publications / mois)', 'Rapport mensuel de performance'],
        ['Basic local or national SEO', 'Management of 2 social channels (8-12 posts / month)', 'Monthly performance report']) },
    cro: { t: t('Formule Croissance', 'Growth plan'), p: 2100,
      l: t(['SEO complet (technique + contenu)', '1 canal publicitaire géré (Google Ads ou Social Ads)', 'Gestion de 3 à 4 réseaux sociaux + création de contenu', '2 à 4 articles de blog par mois', 'Reporting bimensuel et point stratégique'],
        ['Full SEO (technical + content)', '1 paid channel managed (Google Ads or Social Ads)', 'Management of 3-4 social channels + content creation', '2 to 4 blog articles per month', 'Bi-monthly reporting and strategy call']) },
    full: { t: t('Formule 360°', '360° plan'), p: 3500,
      l: t(['Stratégie pilotée par nos deux fondateurs', 'Google Ads + Social Ads (2 canaux publicitaires)', 'Réseaux sociaux illimités + contenu photo / vidéo', 'SEO avancé + netlinking, 4 à 8 articles / mois', 'Reporting hebdomadaire et accès prioritaire'],
        ['Strategy led by both our founders', 'Google Ads + Social Ads (2 paid channels)', 'Unlimited social media + photo / video content', 'Advanced SEO + link building, 4-8 articles / month', 'Weekly reporting and priority access']) },
    pre: { t: t('Formule Prestige', 'Prestige plan'), p: 4800,
      l: t(['Tout le pack 360°', 'Campagnes publicitaires multi-marchés (FR / CH / EN)', 'Direction artistique et contenu premium (photo / vidéo)', 'Interlocuteur senior dédié'],
        ['Everything in the 360° plan', 'Multi-market ad campaigns (FR / CH / EN)', 'Premium art direction and content (photo / video)', 'Dedicated senior contact']) }
  };
  const STEPS = [
    { kick: t('01 · Votre projet', '01 · Your project'), q: t('Sur quoi voulez-vous accélérer ?', 'What do you want to grow?'),
      sub: t('Plusieurs choix possibles. Les prix affichés sont nos tarifs de départ, hors taxes.', 'Pick as many as you like. Prices shown are our starting rates, excl. VAT.') },
    { kick: t('02 · Votre objectif', '02 · Your goal'), q: t('Quel est votre objectif principal ?', 'What is your main goal?'),
      sub: t('Nous construisons la stratégie à partir de là.', 'We build the strategy from there.') },
    { kick: t('03 · Votre budget', '03 · Your budget'), q: t('Votre budget mensuel d’accompagnement ?', 'Your monthly budget for our services?'),
      sub: t('Hors budget publicitaire, que vous réglez directement aux plateformes, à votre nom.', 'Ad spend not included: you pay it directly to the platforms, in your name.') },
    { kick: t('04 · Votre estimation', '04 · Your estimate'), q: t('Voici ce que nous vous recommandons', 'Here is what we recommend'), sub: '' },
    { kick: t('05 · Vos coordonnées', '05 · Your details'), q: t('Où vous envoyer votre proposition ?', 'Where should we send your proposal?'),
      sub: t('Un expert vous répond sous 24h ouvrées avec un plan d’action chiffré. Gratuit et sans engagement.', 'An expert replies within 24 business hours with a costed action plan. Free, no commitment.') }
  ];
  const NEXT = [t('Continuer', 'Continue'), t('Continuer', 'Continue'), t('Voir mon estimation', 'See my estimate'),
    t('Recevoir ma proposition', 'Get my proposal'), t('Envoyer ma demande', 'Send my request')];

  /* ---------- État (gardé le temps de l'onglet) ---------- */
  const S = { step: 0, levers: [], goal: '', budget: '', fmt: '', fp: null };
  try { Object.assign(S, JSON.parse(sessionStorage.getItem(STORE) || '{}')); } catch (e) {}
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify({ step: S.step, levers: S.levers, goal: S.goal, budget: S.budget })); } catch (e) {} };
  const valid = (i) => (i === 0 ? S.levers.length > 0 : i === 1 ? !!S.goal : i === 2 ? !!S.budget : true);
  const validUpTo = (i) => { for (let j = 0; j < i; j++) if (!valid(j)) return false; return true; };
  const label = (list, k) => (list.find((x) => x.k === k) || {}).t || '';
  // format de site choisi sur la page création de site web (one-page, vitrine…), ajouté au nom du levier
  const levName = (k) => LEV[k].t + (k === 'web' && S.fmt ? ' (' + S.fmt + ')' : '');
  // prix de départ de ce format (data-funnel-price, 0 = sur devis) ; sans format : prix standard d'un site web
  const webPrice = () => (S.fmt && S.fp != null ? S.fp : LEV.web.p);
  const webFrom = () => (webPrice() ? FROM + ' ' + eur(webPrice()) : t('sur devis', 'custom quote'));

  /* ---------- Estimation ---------- */
  function plan() {
    const sel = S.levers.filter((k) => k !== 'idk');
    const monthly = sel.filter((k) => !LEV[k].once);
    const web = sel.includes('web');
    const sum = monthly.reduce((a, k) => a + LEV[k].p, 0);
    const bi = /^[0-3]$/.test(S.budget) ? +S.budget : -1;
    let r;
    if (!monthly.length && web && !S.levers.includes('idk')) {
      const wp = webPrice();
      r = { title: levName('web'), from: wp ? 1 : 0, quote: !wp, price: wp, once: 1, lines: LEV.web.l,
        notes: [t('Pour attirer des visiteurs dès la mise en ligne : Google Ads dès 300 € HT / mois.', 'To bring in visitors from launch day: Google Ads from €300 / month.')] };
    } else if (!monthly.length) {
      let f = [F.start, F.ess, F.cro, F.full][bi < 0 ? 0 : bi];
      if (bi === 3 && S.goal === 'brand') f = F.pre;
      r = { title: f.t, from: f.from, price: f.p, lines: f.l, notes: [] };
    } else if (monthly.length === 1) {
      const L = LEV[monthly[0]];
      r = { title: L.t, from: 1, price: L.p, lines: L.l, notes: [] };
    } else {
      const ads = monthly.filter((k) => k === 'ga' || k === 'sa').length;
      const cover = monthly.every((k) => k === 'seo' || k === 'cm') ? F.ess : ads <= 1 ? F.cro : F.full;
      if (sum >= cover.p) {
        r = { title: cover.t, price: cover.p, lines: cover.l,
          notes: [t('Plus avantageux que les mêmes leviers à la carte (' + eur(sum) + ' HT / mois).', 'Better value than the same levers à la carte (' + eur(sum) + ' / month).')] };
      } else {
        r = { title: t('Votre combinaison sur-mesure', 'Your tailored mix'), from: 1, price: sum,
          lines: monthly.map((k) => LEV[k].t + ' · ' + FROM + ' ' + eur(LEV[k].p) + t(' / mois', ' / month')),
          notes: [t('Tout-en-un : ' + cover.t + ' à ' + eur(cover.p) + ' HT / mois.', 'All-in-one: ' + cover.t + ' at ' + eur(cover.p) + ' / month.')] };
      }
    }
    if (web && !r.once) r.notes.unshift(t('+ ' + levName('web') + ' : ' + webFrom() + (webPrice() ? ' HT' : '') + ', en projet ponctuel.', '+ ' + levName('web') + ': ' + webFrom() + ', one-off project.'));
    if (bi >= 0 && !r.once && r.price > BUD[bi].max) r.tight = 1;
    if (bi === 3 && S.goal === 'brand' && r.title !== F.pre.t) r.notes.push(t('Marque haut de gamme ? La Formule Prestige (4 800 € HT / mois) ajoute les campagnes multi-marchés et le contenu premium.', 'Premium brand? The Prestige plan (€4,800 / month) adds multi-market campaigns and premium content.'));
    r.text = r.title + t(' : ', ': ') + (r.quote ? t('sur devis', 'custom quote') : (r.from ? FROM + ' ' : '') + eur(r.price) + ' ' + (r.once ? t('HT', 'excl. VAT') : MONTH)) +
      (web && !r.once ? t(' + site web ', ' + website ') + (S.fmt ? '(' + S.fmt + ') ' : '') + webFrom() : '');
    return r;
  }

  /* ---------- Gabarits ---------- */
  const CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const WA_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41z"/></svg>';
  const ARROW = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const opt = (k, title, desc, i, extra) =>
    '<button type="button" class="nvf-opt" data-v="' + k + '" aria-pressed="false" style="--i:' + i + '">' +
    '<span class="nvf-key" aria-hidden="true"><b>' + KEYS[i] + '</b>' + CHECK + '</span>' +
    '<span class="nvf-txt"><b>' + esc(title) + '</b><small>' + esc(desc) + '</small></span>' + (extra || '') + '</button>';
  const head = (i) => '<span class="nvf-kick">' + esc(STEPS[i].kick) + '</span>' +
    '<h2 class="nvf-title" id="nvf-t' + i + '" tabindex="-1">' + esc(STEPS[i].q) + '</h2>' +
    (STEPS[i].sub ? '<p class="nvf-sub">' + esc(STEPS[i].sub) + '</p>' : '');
  const leverTag = (k) => '<span class="nvf-tag">' + (k === 'idk' ? t('Audit offert', 'Free audit') : FROM + ' ' + eur(LEV[k].p) + (LEV[k].once ? '' : t('/mois', '/mo'))) + '</span>';
  const meter = (lv) => lv ? '<span class="nvf-meter" data-lv="' + lv + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' : '<span class="nvf-tag nvf-q" aria-hidden="true">?</span>';

  function markup() {
    const form = EN ? 'devis-en' : 'devis';
    return '' +
      '<div class="nvf-bg" aria-hidden="true"><i></i></div>' +
      '<div class="nvf-shell">' +
        '<div class="nvf-top">' +
          '<span class="nvf-brand"><img src="' + root + 'assets/img/NextValue.png" alt="" width="30" height="30"><span>Next Value Digital</span></span>' +
          '<span class="nvf-count" aria-hidden="true"></span>' +
          '<button type="button" class="nvf-x" data-close aria-label="' + t('Fermer le devis', 'Close the quote') + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
        '</div>' +
        '<div class="nvf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="' + t('Progression', 'Progress') + '"><i></i></div>' +
        '<div class="nvf-stage">' +
          '<section class="nvf-step" data-step="0">' + head(0) + '<div class="nvf-opts">' + LEV_ORDER.map((k, i) => opt(k, LEV[k].t, LEV[k].d, i, leverTag(k))).join('') + '</div></section>' +
          '<section class="nvf-step" data-step="1" hidden>' + head(1) + '<div class="nvf-opts">' + GOALS.map((g, i) => opt(g.k, g.t, g.d, i)).join('') + '</div></section>' +
          '<section class="nvf-step" data-step="2" hidden>' + head(2) + '<div class="nvf-opts">' + BUD.map((b, i) => opt(b.k, b.t, b.d, i, meter(b.lv))).join('') + '</div></section>' +
          '<section class="nvf-step" data-step="3" hidden>' + head(3) + '<div class="nvf-recap"></div><div class="nvf-est" aria-live="polite"></div></section>' +
          '<section class="nvf-step" data-step="4" hidden>' + head(4) +
            '<form class="nvf-form" name="' + form + '" method="POST" data-mail="' + MAIL + '" novalidate>' +
              '<input type="hidden" name="form-name" value="' + form + '">' +
              '<input type="hidden" name="_subject" value="">' +
              '<input type="hidden" name="_template" value="table">' +
              '<input type="text" name="_honey" class="nvf-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
              '<input type="hidden" name="projet"><input type="hidden" name="objectif"><input type="hidden" name="budget"><input type="hidden" name="estimation"><input type="hidden" name="page">' +
              '<label class="nvf-f"><span>' + t('Nom complet', 'Full name') + '</span><input name="name" autocomplete="name" required><em>' + t('Indiquez votre nom.', 'Please enter your name.') + '</em></label>' +
              '<label class="nvf-f"><span>' + t('Entreprise', 'Company') + ' <i>' + t('(facultatif)', '(optional)') + '</i></span><input name="company" autocomplete="organization"></label>' +
              '<label class="nvf-f"><span>Email</span><input name="email" type="email" inputmode="email" autocomplete="email" required><em>' + t('Vérifiez votre adresse email.', 'Please check your email address.') + '</em></label>' +
              '<label class="nvf-f"><span>' + t('Téléphone', 'Phone') + ' <i>' + t('(pour un échange plus rapide)', '(for a quicker chat)') + '</i></span><input name="phone" type="tel" inputmode="tel" autocomplete="tel"><em>' + t('Numéro incomplet.', 'This number looks incomplete.') + '</em></label>' +
              '<label class="nvf-f nvf-full"><span>' + t('Un détail à ajouter ?', 'Anything to add?') + ' <i>' + t('(facultatif)', '(optional)') + '</i></span><textarea name="message" rows="3" placeholder="' + t('Votre site, votre secteur, une échéance…', 'Your website, your sector, a deadline…') + '"></textarea></label>' +
              '<p class="nvf-fine nvf-full">' + t('Vos réponses au questionnaire sont jointes automatiquement. Données utilisées uniquement pour vous répondre : ', 'Your answers are attached automatically. Your details are only used to reply to you: ') +
                '<a href="' + root + t('confidentialite.html', 'en/privacy.html') + '">' + t('confidentialité', 'privacy') + '</a>.</p>' +
              '<p class="nvf-err nvf-full" role="alert" hidden></p>' +
            '</form>' +
            '<a class="nvf-walink" data-wa target="_blank" rel="noopener">' + WA_ICON + '<span>' + t('Vous préférez WhatsApp ? Écrivez-nous directement', 'Prefer WhatsApp? Message us directly') + '</span></a>' +
          '</section>' +
          '<section class="nvf-step nvf-done" data-step="5" hidden>' +
            '<svg class="nvf-tick" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="nvfG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6C4CF5"/><stop offset=".55" stop-color="#B9539A"/><stop offset="1" stop-color="#E2825C"/></linearGradient></defs><circle cx="50" cy="50" r="44" pathLength="1"/><path d="M31 51l13 13 26-28" pathLength="1"/></svg>' +
            '<h2 class="nvf-title" id="nvf-t5" tabindex="-1">' + t('Merci', 'Thank you') + '<span data-first></span>' + t(', c’est envoyé !', ', it’s on its way!') + '</h2>' +
            '<p class="nvf-sub">' + t('Nous revenons vers vous sous 24h ouvrées avec votre proposition détaillée. Pour aller encore plus vite, écrivez-nous sur WhatsApp : vos réponses sont déjà dans le message.', 'We will get back to you within 24 business hours with your detailed proposal. Want to go even faster? Message us on WhatsApp: your answers are already in the message.') + '</p>' +
            '<div class="nvf-ok-row">' +
              '<a class="nvf-wa" data-wa target="_blank" rel="noopener">' + WA_ICON + '<span>' + t('Continuer sur WhatsApp', 'Continue on WhatsApp') + '</span></a>' +
              '<a class="nvf-ghost" href="tel:' + TEL + '">' + t('Appeler le ', 'Call ') + TEL_TXT + '</a>' +
            '</div>' +
            '<button type="button" class="nvf-link" data-close>' + t('Retour au site', 'Back to the website') + '</button>' +
          '</section>' +
        '</div>' +
        '<p class="nvf-trust"><span>' + t('Gratuit et sans engagement', 'Free, no commitment') + '</span><span>' + t('Réponse sous 24h ouvrées', 'Reply within 24 business hours') + '</span><span>' + t('Prix HT affichés', 'Transparent pricing') + '</span></p>' +
        '<div class="nvf-nav">' +
          '<button type="button" class="nvf-back">' + t('← Retour', '← Back') + '</button>' +
          '<span class="nvf-hint" aria-hidden="true">' + t('Entrée ↵', 'Enter ↵') + '</span>' +
          '<button type="button" class="nvf-next"><span></span>' + ARROW + '</button>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Construction et navigation ---------- */
  let el, steps, barI, bar, count, back, next, hint, form, err, lastFocus, adv, sending = false, built = false, isOpen = false, pushed = false;

  function build() {
    if (built) return;
    built = true;
    el = document.createElement('div');
    el.className = 'nvf';
    el.id = 'nvf';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'nvf-t0');
    el.innerHTML = markup();
    document.body.appendChild(el);
    steps = [...el.querySelectorAll('.nvf-step')];
    bar = el.querySelector('.nvf-bar');
    barI = bar.querySelector('i');
    count = el.querySelector('.nvf-count');
    back = el.querySelector('.nvf-back');
    next = el.querySelector('.nvf-next');
    hint = el.querySelector('.nvf-hint');
    form = el.querySelector('.nvf-form');
    err = el.querySelector('.nvf-err');

    el.addEventListener('click', (e) => {
      const o = e.target.closest('.nvf-opt');
      if (o) { pick(o); return; }
      if (e.target.closest('[data-close]')) requestClose();
    });
    back.addEventListener('click', () => go(S.step - 1));
    next.addEventListener('click', () => { if (S.step === 4) submit(); else go(S.step + 1); });
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    form.addEventListener('input', (e) => { const f = e.target.closest('.nvf-f'); if (f) f.classList.remove('bad'); });
    el.addEventListener('keydown', keys);
  }

  function pick(o) {
    const v = o.dataset.v, i = S.step;
    if (i === 0) {
      if (v === 'idk') S.levers = S.levers.includes('idk') ? [] : ['idk'];
      else {
        const L = S.levers.filter((k) => k !== 'idk');
        S.levers = L.includes(v) ? L.filter((k) => k !== v) : L.concat(v);
      }
    } else if (i === 1) S.goal = v;
    else if (i === 2) S.budget = v;
    sync();
    save();
    if (i === 1 || i === 2) {
      clearTimeout(adv);
      adv = setTimeout(() => { if (isOpen && S.step === i) go(i + 1); }, reduce ? 80 : 340);
    }
  }

  function sync() {
    const sel = [S.levers, [S.goal], [S.budget]];
    for (let i = 0; i < 3; i++) steps[i].querySelectorAll('.nvf-opt').forEach((o) => o.setAttribute('aria-pressed', sel[i].includes(o.dataset.v) ? 'true' : 'false'));
    const i = S.step, done = i === 5;
    const pct = done ? 100 : Math.round(((i + (valid(i) && i < 3 ? 0.5 : 0)) / 5) * 100 + 4);
    barI.style.width = Math.min(100, pct) + '%';
    bar.setAttribute('aria-valuenow', String(Math.min(100, pct)));
    count.textContent = done ? t('Terminé', 'Done') : t('Étape ', 'Step ') + (i + 1) + t(' sur 5', ' of 5');
    back.hidden = i === 0 || done;
    next.hidden = done;
    hint.hidden = done || i >= 3 || !fine;
    next.querySelector('span').textContent = done ? '' : NEXT[i];
    next.disabled = !done && !valid(i);
    el.classList.toggle('is-done', done);
  }

  function go(i) {
    i = Math.max(0, Math.min(5, i));
    if (i > S.step && i < 5 && !validUpTo(i)) return;
    clearTimeout(adv);
    const dir = i >= S.step ? 1 : -1;
    S.step = i;
    if (i === 3) renderEstimate();
    if (i === 4) fill();
    steps.forEach((s, j) => {
      const on = j === i;
      s.hidden = !on;
      s.classList.toggle('is-on', on);
      s.classList.toggle('is-back', on && dir < 0);
    });
    el.setAttribute('aria-labelledby', 'nvf-t' + i);
    sync();
    if (i < 5) save();
    el.scrollTop = 0;
    const target = i === 4 && fine ? form.elements.name : steps[i].querySelector('.nvf-title');
    if (target) try { target.focus({ preventScroll: true }); } catch (e) {}
  }

  function renderEstimate() {
    const r = plan();
    S.plan = r;
    const chips = S.levers.map(levName).concat(label(GOALS, S.goal), label(BUD, S.budget)).filter(Boolean);
    steps[3].querySelector('.nvf-recap').innerHTML = chips.map((c) => '<span>' + esc(c) + '</span>').join('') +
      '<button type="button" class="nvf-edit">' + t('Modifier', 'Edit') + '</button>';
    steps[3].querySelector('.nvf-edit').onclick = () => go(0);
    const box = steps[3].querySelector('.nvf-est');
    box.innerHTML =
      '<span class="nvf-est-lbl">' + t('Recommandation', 'Recommendation') + '</span>' +
      '<h3>' + esc(r.title) + '</h3>' +
      '<div class="nvf-price">' + (r.from ? '<span class="nvf-pre">' + FROM + '</span>' : '') +
        (r.quote ? '<b class="nvf-num is-quote">' + t('Sur devis', 'Custom quote') + '</b>' : '<b class="nvf-num">' + eur(reduce ? r.price : 0) + '</b>') +
        '<span class="nvf-suf">' + (r.quote ? t('projet ponctuel', 'one-off project') : r.once ? t('HT, projet ponctuel', 'one-off, excl. VAT') : t('HT / mois', '/ month, excl. VAT')) + '</span></div>' +
      '<ul class="nvf-incl">' + r.lines.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      ((r.tight || r.notes.length) ? '<div class="nvf-notes">' +
        (r.tight ? '<p class="nvf-note nvf-warm">' + t('Votre budget est en dessous de cette estimation : nous vous proposerons de démarrer par le levier le plus rentable, puis d’élargir quand les résultats sont là.', 'Your budget is below this estimate: we will suggest starting with your most profitable lever, then expanding once results come in.') + '</p>' : '') +
        r.notes.map((n) => '<p class="nvf-note">' + esc(n) + '</p>').join('') + '</div>' : '') +
      '<p class="nvf-foot">' + t('Prix HT · Budget publicitaire en plus, réglé directement aux plateformes, à votre nom · Sans engagement, préavis d’un mois', 'Excl. VAT · Ad spend paid directly to the platforms, in your name · No lock-in, one month’s notice') + '</p>';
    if (!reduce && !r.quote) {
      const n = box.querySelector('.nvf-num'), to = r.price, t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 950), e = 1 - Math.pow(1 - k, 4);
        n.textContent = eur(k < 1 ? Math.round((to * e) / 10) * 10 : to);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  function waURL(after) {
    const p = S.levers.map(levName).join(', '), g = label(GOALS, S.goal), b = label(BUD, S.budget);
    let m = after ? t('Bonjour Next Value Digital, je viens d’envoyer une demande de devis sur votre site.', 'Hello Next Value Digital, I have just sent a quote request on your website.')
      : t('Bonjour Next Value Digital, je souhaite un devis.', 'Hello Next Value Digital, I would like a quote.');
    if (p) m += t(' Projet : ', ' Project: ') + p + '.';
    if (g) m += t(' Objectif : ', ' Goal: ') + g.toLowerCase() + '.';
    if (b) m += t(' Budget : ', ' Budget: ') + b + '.';
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m);
  }

  function fill() {
    const r = S.plan || (S.plan = plan()), p = S.levers.map(levName).join(', ');
    const set = (n, v) => { const f = form.elements[n]; if (f) f.value = v; };
    set('projet', p);
    set('objectif', label(GOALS, S.goal));
    set('budget', label(BUD, S.budget));
    set('estimation', r.text);
    set('page', location.pathname);
    set('_subject', t('Demande de devis', 'Quote request') + (p ? ' : ' + p : '') + ' - Next Value Digital');
    el.querySelectorAll('.nvf-walink').forEach((a) => (a.href = waURL(false)));
  }

  function check() {
    let first = null;
    const flag = (input, bad) => { input.closest('.nvf-f').classList.toggle('bad', bad); if (bad && !first) first = input; };
    const f = form.elements;
    flag(f.name, f.name.value.trim().length < 2);
    flag(f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()));
    flag(f.phone, f.phone.value.trim() !== '' && f.phone.value.replace(/\D/g, '').length < 6);
    if (first) first.focus();
    return !first;
  }

  // même logique que window.nvSend (main.js), au cas où il ne serait pas chargé
  function send(fm) {
    const fd = new FormData(fm);
    const toNetlify = fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams([...fd].filter(([k]) => !k.startsWith('_'))).toString() }).then((r) => r.ok).catch(() => false);
    const toMail = fetch(fm.getAttribute('data-mail'), { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : {})).then((j) => !!j && (j.success === true || j.success === 'true')).catch(() => false);
    return Promise.all([toNetlify, toMail]).then(([a, b]) => a || b);
  }

  function submit() {
    if (sending || S.step !== 4 || !check()) return;
    fill();
    sending = true;
    err.hidden = true;
    next.disabled = true;
    next.classList.add('is-busy');
    next.querySelector('span').textContent = t('Envoi en cours…', 'Sending…');
    (window.nvSend || send)(form).then((ok) => {
      sending = false;
      next.classList.remove('is-busy');
      if (!ok) throw 0;
      const first = form.elements.name.value.trim().split(/\s+/)[0] || '';
      steps[5].querySelector('[data-first]').textContent = first ? ' ' + first : '';
      steps[5].querySelector('.nvf-wa').href = waURL(true);
      try { (window.dataLayer = window.dataLayer || []).push({ event: 'generate_lead', form_name: form.getAttribute('name'), value: S.plan ? S.plan.price : 0, currency: 'EUR' }); } catch (e) {}
      form.reset();
      go(5);
      try { sessionStorage.removeItem(STORE); } catch (e) {}
    }).catch(() => {
      sending = false;
      next.classList.remove('is-busy');
      sync();
      err.innerHTML = t('Envoi impossible pour le moment. Écrivez-nous sur <a href="' + waURL(false) + '" target="_blank" rel="noopener">WhatsApp</a> ou appelez le <a href="tel:' + TEL + '">' + TEL_TXT + '</a>.',
        'We could not send your request right now. Message us on <a href="' + waURL(false) + '" target="_blank" rel="noopener">WhatsApp</a> or call <a href="tel:' + TEL + '">' + TEL_TXT + '</a>.');
      err.hidden = false;
    });
  }

  function keys(e) {
    if (e.key === 'Escape') { e.preventDefault(); requestClose(); return; }
    if (e.key === 'Tab') { trap(e); return; }
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea';
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      if (tag === 'textarea' || tag === 'a') return;
      if (S.step === 4 && typing) { e.preventDefault(); submit(); return; }
      if (tag !== 'button' && !next.hidden && !next.disabled) { e.preventDefault(); next.click(); }
      return;
    }
    if (!typing && S.step <= 2 && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const o = steps[S.step].querySelectorAll('.nvf-opt')[KEYS.indexOf(e.key.toUpperCase())];
      if (o) { e.preventDefault(); o.focus(); o.click(); }
    }
  }

  function trap(e) {
    const f = [...el.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]):not(.nvf-hp),textarea')]
      .filter((x) => !x.closest('[hidden]') && x.getClientRects().length);
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === a || !el.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }

  /* ---------- Ouverture / fermeture ---------- */
  function openFunnel(pre) {
    build();
    if (isOpen) return;
    // le levier « Site web » affiche le prix du format choisi sur la page création de site web
    const wt = el.querySelector('.nvf-opt[data-v="web"] .nvf-tag');
    if (wt) wt.textContent = webFrom();
    if (S.step >= 5) { S.step = 0; S.levers = []; S.goal = ''; S.budget = ''; }
    const add = (pre || []).filter((k) => !S.levers.includes(k));
    if (add.length) {
      S.levers = [...new Set(S.levers.filter((k) => k !== 'idk').concat(add))];
      S.step = 0;
    }
    if (S.step > 0 && !validUpTo(S.step)) S.step = 0;
    isOpen = true;
    window.__nvfOpen = true;
    lastFocus = document.activeElement;
    document.documentElement.classList.add('nvf-lock');
    el.hidden = false;
    el.classList.remove('is-closing');
    el.classList.add('is-open');
    go(S.step);
    if (!HASHES.includes(location.hash)) {
      try { history.pushState({ nvf: 1 }, '', location.pathname + location.search + HASH); pushed = true; } catch (e) {}
    }
  }

  function closeUI() {
    if (!isOpen) return;
    isOpen = false;
    window.__nvfOpen = false;
    clearTimeout(adv);
    el.classList.add('is-closing');
    setTimeout(() => { if (!isOpen) { el.classList.remove('is-open', 'is-closing'); el.hidden = true; } }, reduce ? 0 : 260);
    document.documentElement.classList.remove('nvf-lock');
    if (lastFocus && document.contains(lastFocus)) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }

  function requestClose() {
    if (!isOpen) return;
    if (pushed) { pushed = false; history.back(); return; } // popstate ferme le tunnel
    closeUI();
    if (HASHES.includes(location.hash)) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
  }

  addEventListener('popstate', () => {
    const here = HASHES.includes(location.hash);
    if (isOpen && !here) { pushed = false; closeUI(); }
    else if (!isOpen && here) openFunnel();
  });

  /* ---------- Déclencheurs ---------- */
  const TRIG = 'a.btn[href$="contact.html"],a.link-cta[href$="contact.html"],a.floating-contact,a[href$="#devis"],a[href$="#quote"],a[href="#diagnostic"],.mobile-cta a,[data-funnel]';
  const GUESS = [[/google ads/i, 'ga'], [/social ads|meta ads|tiktok|linkedin/i, 'sa'], [/réseaux sociaux|social media/i, 'cm'], [/seo|référencement/i, 'seo'], [/site web|website|web design/i, 'web'], [/contenu|content|rédaction|writing/i, 'txt']];
  function preselect(a) {
    const v = a.getAttribute('data-funnel');
    if (v) return v.split(/[\s,]+/).filter((k) => LEV[k]);
    const card = a.closest('.pack-card,.platform-detail');
    if (card) {
      const h = (card.querySelector('h3') || card).textContent + ' ' + ((card.querySelector('.eyebrow') || {}).textContent || '');
      for (const [re, k] of GUESS) if (re.test(h)) return [k];
    }
    const page = document.body.getAttribute('data-funnel-page');
    return page && !S.levers.length ? page.split(/[\s,]+/).filter((k) => LEV[k]) : [];
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest(TRIG);
    if (!a || (el && el.contains(a))) return;
    e.preventDefault();
    S.fmt = a.getAttribute('data-funnel-format') || '';
    S.fp = a.hasAttribute('data-funnel-price') ? +a.getAttribute('data-funnel-price') : null;
    S.plan = null;
    openFunnel(preselect(a));
  }, true);

  const ready = () => {
    // le texte est masqué sur petit écran (icône seule) : l'aria-label garde un nom lisible par les lecteurs d'écran
    document.querySelectorAll('.floating-contact').forEach((a) => a.setAttribute('aria-label', t('Devis en 1 min', 'Quote in 1 min')));
    document.querySelectorAll('.floating-contact span').forEach((s) => (s.textContent = t('Devis en 1 min', 'Quote in 1 min')));
    if (HASHES.includes(location.hash)) openFunnel();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();

  window.nvFunnel = { open: (pre) => openFunnel(pre ? [].concat(pre) : []), close: requestClose };
})();
