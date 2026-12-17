/* Visual Production — the interface: ident, profiles, billboard, shelves, title pages,
 * reader, studio pages, project builder, bag, search and the quiz.
 * What it shows comes from js/catalog.js. Finished films play as files through js/video.js;
 * trailers are drawn by js/film.js and js/trailer.js. */
(function () {
  'use strict';

  const { STORE, PROFILES, TITLES, SERVICES, INCLUDED, GOODS, QUIZ, VOCAB, FEELINGS, I18N } = window.VP;
  const F = window.YusufFilm, T = window.VPTrailer, V = window.VPVideo, REELS = window.VP_REELS || [];

  /* ── helpers ───────────────────────────────────────────── */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const icon = (id, size) => '<svg width="' + size + '" height="' + size + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  const money = (n) => STORE.currency + ' ' + n.toFixed(2);
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lang = store.get('vp.lang', 'en') === 'ms' ? 'ms' : 'en';
  const L = (pair) => pair[lang === 'ms' ? 1 : 0];
  const tr = (key, vars) => { let s = I18N[lang][key] || I18N.en[key] || key; if (vars) Object.keys(vars).forEach((k) => { s = s.replace('{' + k + '}', vars[k]); }); return s; };
  const titleOf = (id) => TITLES.find((t) => t.id === id);
  const serviceOf = (id) => SERVICES.find((s) => s.id === id);
  const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

  let profile = PROFILES.find((p) => p.id === store.get('vp.profile', '')) || null;
  const activeProfile = () => profile || PROFILES[0];

  /* ── drawn trailers: one interface over the two engines ── */
  const filmLoad = (id) => (id === 'yusuf' ? F.load('assets/') : T.load(id, 'assets/'));
  const filmFonts = () => Promise.all([F.loadFonts(), T.loadFonts()]);
  function makePlayer(canvas, id, opts) {
    if (id === 'yusuf') { const p = new F.Player(canvas, opts); p.DUR = F.DUR; return p; }
    return new T.Player(canvas, id, opts);
  }
  let soundOn = false, soundChosen = false;                            // soundChosen: the visitor has used a sound button
  const wantSound = () => { if (!soundChosen) { soundOn = true; paintHeroControls(); } };   // pressing play on a film asks for its sound

  /* ── dialogs ───────────────────────────────────────────── */
  const dlg = { gate: $('#gate'), title: $('#title'), reader: $('#reader'), service: $('#service'), builder: $('#builder'), bag: $('#bag'), search: $('#search'), quiz: $('#quiz'), reels: $('#reels') };
  const dialogs = Object.values(dlg);
  const hero = { slide: 0, order: [], players: {}, userPaused: reduceMotion || !!(navigator.connection && navigator.connection.saveData), onScreen: true, modal: false };
  function show(dialog) {
    dialogs.forEach((d) => { if (d !== dialog && d.open && d !== dlg.reels) d.close(); });   // the reels feed stays underneath, paused
    hero.modal = true; syncHero();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0; const inner = $('.modal__inner, .drawer__inner, .search__inner', dialog); if (inner) inner.scrollTop = 0;
    syncReels();
  }
  const topDialog = () => { const open = dialogs.filter((d) => d.open); return open.find((d) => d !== dlg.reels) || open[0] || null; };
  dialogs.forEach((d) => d.addEventListener('close', () => {
    if (d === dlg.title) stopTheater();
    if (d === dlg.gate && !profile) setProfile(PROFILES[0].id);
    hero.modal = dialogs.some((x) => x.open); syncHero();
    if (d === dlg.reels) leaveReels(); else syncReels();
  }));

  /* ── billboard ─────────────────────────────────────────── */
  const bb = { screens: $('#bbScreens'), pips: $('#bbPips'), sound: $('#bbSound'), pause: $('#bbPause') };
  function buildHero() {
    const first = activeProfile().hero;
    hero.order = [first].concat(TITLES.map((t) => t.id).filter((id) => id !== first));
    Object.values(hero.players).forEach((p) => { p.pause(); if (p.destroy) p.destroy(); });
    hero.players = {}; hero.slide = 0;
    bb.screens.innerHTML = hero.order.map((id, i) => {
      const t = titleOf(id);
      return '<div class="bb__screen' + (i === 0 ? ' is-on' : '') + (t.ink ? ' bb__screen--ink' : '') + '" data-screen="' + id + '"><img src="' + t.key + '" alt="" width="1920" height="1080">' + (t.video ? '<video muted playsinline preload="none" tabindex="-1"></video>' : '') + (t.film ? '<canvas width="1280" height="720"></canvas>' : '') + '</div>';
    }).join('');
    bb.pips.innerHTML = hero.order.map((id, i) => '<button type="button" role="tab" class="pip" data-pip="' + i + '" aria-selected="' + (i === 0) + '"><i></i><span>' + esc(titleOf(id).short) + '</span></button>').join('');
    paintHero();
    hero.order.forEach((id) => { if (titleOf(id).video) filmHero(id); else drawnHero(id); });
  }
  function joinHero(id, p) {
    p.ontime = (t) => { const pip = $('[data-pip="' + hero.order.indexOf(id) + '"] i', bb.pips); if (pip) pip.style.transform = 'scaleX(' + Math.min(1, t / p.DUR).toFixed(4) + ')'; };
    p.onend = () => { if (hero.order[hero.slide] === id) goSlide(hero.slide + 1); };
    hero.players[id] = p;
  }
  function filmHero(id) {                                              // an excerpt from the film; nothing downloads until its slide plays
    const screen = $('[data-screen="' + id + '"]', bb.screens), film = titleOf(id).video;
    const p = new V.Player($('video', screen), film.preview, { dur: film.previewDur, lang: lang });
    joinHero(id, p);
    p.onready = () => screen.classList.add('is-film');
    p.onblocked = (hadSound) => { if (hadSound) soundOn = false; else hero.userPaused = true; paintHeroControls(); };
    p.onfail = () => { delete hero.players[id]; screen.classList.remove('is-film'); if (titleOf(id).film) drawnHero(id); };
    syncHero();
  }
  function drawnHero(id) {
    const screen = $('[data-screen="' + id + '"]', bb.screens);
    filmLoad(id).then(() => {
      if (!screen.isConnected) return;                                 // the billboard was rebuilt for another profile
      const p = makePlayer($('canvas', screen), id, { loop: false, clean: true, lang: lang });
      joinHero(id, p);
      p.t = reduceMotion ? p.DUR * 0.45 : 0; p.draw();
      screen.classList.add('is-ready');
      syncHero();
    }).catch(() => { /* the still key art stays in place */ });
  }
  function paintHero() {
    const t = titleOf(hero.order[hero.slide]);
    $('#bbKind').textContent = L(t.kind); $('#bb .tag__vp').hidden = !!t.guest;
    $('#bbPlay span').textContent = tr(t.video ? 'bb.watch' : 'bb.play');
    $('#bbTitle').innerHTML = '<img src="' + t.logo + '" alt="' + esc(t.name) + '" style="--w:' + t.logoW + 'px">';
    $('#bbMeta').innerHTML = t.meta.map((m) => '<span>' + esc(L(m)) + '</span>').join('') + t.badges.map((b) => '<span class="badge">' + esc(b) + '</span>').join('');
    $('#bbSyn').textContent = L(t.syn);
    $('#bbAge').textContent = L(t.age);
    $('#bbOffer').innerHTML = icon(t.offer.type === 'buy' ? 'book' : 'brief', 20) + '<span>' + esc(L(t.offer.label)) + '</span>' + (t.offer.price ? '<span class="btn__price">' + money(t.offer.price) + '</span>' : '');
    $('#bb').style.setProperty('--accent', t.accent);
    $$('.bb__screen', bb.screens).forEach((s, i) => s.classList.toggle('is-on', i === hero.slide));
    $$('.pip', bb.pips).forEach((p, i) => { p.setAttribute('aria-selected', String(i === hero.slide)); p.setAttribute('aria-label', tr('bb.show', { name: titleOf(hero.order[i]).short })); if (i !== hero.slide) $('i', p).style.transform = 'scaleX(0)'; });
    paintHeroControls();
  }
  function paintHeroControls() {
    bb.pause.innerHTML = icon(hero.userPaused ? 'play' : 'pause', 20); bb.pause.setAttribute('aria-label', tr(hero.userPaused ? 'bb.resume' : 'bb.pause'));
    [bb.sound, $('#thSound'), $('#reelsSound')].forEach((b) => { b.innerHTML = icon(soundOn ? 'sound-on' : 'sound-off', 20); b.setAttribute('aria-label', tr(soundOn ? 'bb.soundOff' : 'bb.soundOn')); b.setAttribute('aria-pressed', String(soundOn)); });
  }
  function goSlide(i) {
    const prev = hero.players[hero.order[hero.slide]]; if (prev) prev.pause();
    hero.slide = (i + hero.order.length) % hero.order.length;
    const next = hero.players[hero.order[hero.slide]]; if (next) { next.t = 0; next.draw(); }
    const info = $('#bbInfo'); info.classList.remove('is-in'); void info.offsetWidth; info.classList.add('is-in');
    paintHero(); syncHero();
  }
  function syncHero() {
    const id = hero.order[hero.slide], p = hero.players[id];
    Object.keys(hero.players).forEach((k) => { if (k !== id) hero.players[k].pause(); });
    if (!p) return;
    if (!hero.userPaused && hero.onScreen && !hero.modal && !document.hidden) { p.setMuted(!soundOn).catch(() => {}); p.play(); } else p.pause();
  }
  function setSound(on) {                                              // always called from a click, as browsers require
    soundOn = on; paintHeroControls();
    const p = hero.players[hero.order[hero.slide]];
    const reel = dlg.reels.open ? rl.players[rl.active] : null;
    const jobs = [p && !hero.modal ? p.setMuted(!on) : null, theater ? theater.setMuted(!on) : null, reel ? reel.setMuted(!on) : null].filter(Boolean);
    Promise.all(jobs).catch(() => { soundOn = false; paintHeroControls(); });
  }
  const toggleSound = () => { soundChosen = true; setSound(!soundOn); };
  bb.pips.addEventListener('click', (e) => { const pip = e.target.closest('[data-pip]'); if (pip) goSlide(Number(pip.dataset.pip)); });
  bb.pause.addEventListener('click', () => { hero.userPaused = !hero.userPaused; paintHeroControls(); syncHero(); });
  bb.sound.addEventListener('click', toggleSound);
  $('#bbPlay').addEventListener('click', () => { soundOn = true; openTitle(hero.order[hero.slide], true); });
  $('#bbMore').addEventListener('click', () => openTitle(hero.order[hero.slide], false));
  $('#bbOffer').addEventListener('click', () => takeOffer(hero.order[hero.slide]));
  document.addEventListener('visibilitychange', syncHero);
  if ('IntersectionObserver' in window) new IntersectionObserver((en) => { hero.onScreen = en[0].isIntersecting; syncHero(); }, { threshold: 0.08 }).observe($('#bb'));

  /* ── shelves ───────────────────────────────────────────── */
  const ART = {
    print: '<rect x="48" y="20" width="64" height="46" rx="3" transform="rotate(-9 80 43)"/><rect x="48" y="24" width="64" height="46" rx="3" transform="rotate(5 80 47)"/><path d="M60 40h40M60 50h28"/><g stroke="none"><circle cx="59" cy="88" r="5" fill="#00b7eb"/><circle cx="73" cy="88" r="5" fill="#ff2e93"/><circle cx="87" cy="88" r="5" fill="#ffe100"/><circle cx="101" cy="88" r="5" fill="#f5f3ef"/></g>',
    design: '<path d="M30 78C50 8 110 8 130 78"/><path d="M30 78 52 30M130 78 108 30" stroke-dasharray="3 5"/><rect x="25" y="73" width="10" height="10" fill="currentColor"/><rect x="125" y="73" width="10" height="10" fill="currentColor"/><circle cx="52" cy="30" r="5"/><circle cx="108" cy="30" r="5"/>',
    large: '<path d="M32 10v82M128 10v82"/><path d="M32 20h96v46H32z"/><path d="M46 36h68M46 48h44"/><path d="M22 92h20M118 92h20"/>',
    merch: '<path d="M58 16 40 25 26 44l15 11 9-9v42h60V46l9 9 15-11-14-19-18-9c-5 11-39 11-44 0Z"/><circle cx="80" cy="56" r="9"/>',
    pack: '<path d="M80 12l48 20v38L80 92 32 70V32z"/><path d="M32 32l48 22 48-22M80 54v38M56 22l48 22"/>',
    video: '<rect x="32" y="42" width="96" height="46" rx="4"/><path d="M32 42l6-20 92 10-4 10z"/><path d="M56 24l-6 18M78 26l-6 16M100 29l-6 13"/><path d="M72 55l20 10-20 10z" fill="currentColor"/>',
    event: '<path d="M40 12 18 90h52zM120 12 90 90h52z"/><circle cx="40" cy="12" r="6" fill="currentColor"/><circle cx="120" cy="12" r="6" fill="currentColor"/><path d="M8 90h144"/>'
  };
  const serviceArt = (s) => '<span class="art" style="--hue:' + s.hue + '">' + (s.glyph ? '<span class="art__glyph" lang="ms-Arab" aria-hidden="true">' + s.glyph + '</span>' : '<svg viewBox="0 0 160 100" aria-hidden="true">' + ART[s.id] + '</svg>') + '</span>';
  const price = (g) => (g.price ? '<b class="good__price">' + money(g.price) + '</b>' : '<span class="good__quote">' + esc(tr('card.quote')) + '</span>');
  function goodCard(g, small) {
    return '<article class="good' + (small ? ' good--mini' : '') + '" role="listitem"><div class="good__img' + (g.contain ? ' is-contain' : '') + (g.ink ? ' is-ink' : '') + '"><img src="' + g.img + '" alt="" loading="lazy">' + (g.concept ? '<span class="chip chip--tag">' + esc(tr('card.concept')) + '</span>' : '') + '</div>' +
      '<div class="good__txt"><h3>' + esc(L(g.name)) + '</h3><p>' + esc(L(g.sub)) + '</p>' + price(g) + '</div>' +
      '<button type="button" class="btn btn--small ' + (g.price ? 'btn--primary' : 'btn--ghost') + '" data-good="' + g.id + '">' + icon('plus', 16) + '<span>' + esc(tr(g.price ? 'cta.add' : 'cta.enquire')) + '</span></button></article>';
  }
  function epCard(t, i) {
    const ep = t.episodes[i];
    return '<button type="button" class="epc' + (ep.ink ? ' epc--ink' : '') + (ep.locked ? ' is-locked' : '') + '" role="listitem" data-ep="' + t.id + ':' + i + '" aria-label="' + esc(L(t.epLabel) + ' ' + (i + 1) + ': ' + L(ep.title)) + '">' +
      '<span class="epc__img"><img src="' + ep.img + '" alt="" loading="lazy">' + (ep.locked ? '<span class="epc__lock">' + icon('lock', 16) + esc(tr('card.locked')) + '</span>' : '<span class="epc__go">' + icon('play', 18) + '</span>') + '</span>' +
      '<span class="epc__label"><b>' + (i + 1) + '</b><span>' + esc(L(ep.title)) + '</span></span></button>';
  }
  const ROWS = {
    originals() {
      const cards = TITLES.filter((t) => !t.guest).map((t) => '<button type="button" class="poster' + (t.ink ? ' poster--ink' : '') + '" role="listitem" data-title="' + t.id + '" aria-label="' + esc(t.name) + '" style="--accent:' + t.accent + '">' +
        '<img class="poster__art" src="' + t.poster + '" alt="" loading="lazy"><span class="poster__tag"><span class="tag__vp">VP</span>' + esc(tr(t.id === 'budakbola' ? 'card.soon' : t.id === 'sahabat' ? 'card.new' : 'nav.originals')) + '</span>' +
        '<span class="poster__foot"><img src="' + t.logo + '" alt=""><span>' + esc(L(t.kind)) + '</span></span></button>').join('');
      const commission = '<button type="button" class="poster poster--blank" role="listitem" data-builder="video"><span class="poster__plus">' + icon('plus', 34) + '</span><b>' + esc(tr('commission.title')) + '</b><span>' + esc(tr('commission.text')) + '</span><span class="poster__cta">' + esc(tr('commission.cta')) + icon('right', 14) + '</span></button>';
      return { title: tr('row.originals'), hint: tr('row.originalsHint'), html: cards + commission };
    },
    films() {
      const cards = TITLES.filter((t) => t.video).map((t) => '<button type="button" class="film" role="listitem" data-watch="' + t.id + '" style="--accent:' + t.accent + '" aria-label="' + esc(tr('film.watch', { name: t.name, d: clock(t.video.dur) })) + '">' +
        '<img class="film__art" src="' + t.key + '" alt="" loading="lazy"><span class="film__len">' + clock(t.video.dur) + '</span>' +
        '<span class="film__foot"><span class="film__go">' + icon('play', 22) + '</span><span class="film__txt"><img src="' + t.logo + '" alt="" style="--w:' + t.logoW + 'px"><span>' + esc(L(t.kind)) + '</span></span></span></button>').join('');
      const yours = '<button type="button" class="film film--blank" role="listitem" data-builder="video"><span class="poster__plus">' + icon('plus', 30) + '</span><b>' + esc(tr('yourfilm.title')) + '</b><span>' + esc(tr('yourfilm.text')) + '</span><span class="poster__cta">' + esc(tr('cta.start')) + icon('right', 14) + '</span></button>';
      return { title: tr('row.films'), hint: tr('row.filmsHint'), html: cards + yours };
    },
    studio() {
      const cards = SERVICES.map((s, i) => '<div class="svc" role="listitem"><span class="svc__num" aria-hidden="true">' + (i + 1) + '</span><button type="button" class="svc__card" data-service="' + s.id + '">' + serviceArt(s) +
        '<span class="svc__txt"><b>' + esc(L(s.name)) + '</b><span>' + esc(L(s.line)) + '</span></span></button></div>').join('');
      return { title: tr('row.studio'), hint: tr('row.studioHint'), html: cards, after: '<p class="row__after"><span>' + esc(tr('included')) + '</span>' + INCLUDED.map((x) => '<span class="chip">' + icon('check', 14) + esc(L(x)) + '</span>').join('') + '</p>' };
    },
    scenes() { const t = titleOf('sahabat'); return { title: L(t.epHead), hint: L(t.epHint), html: t.episodes.map((e, i) => epCard(t, i)).join('') }; },
    chapters() { const t = titleOf('yusuf'); return { title: L(t.epHead), hint: L(t.epHint), html: t.episodes.map((e, i) => epCard(t, i)).join('') }; },
    squad() {
      const t = titleOf('budakbola');
      return { title: tr('row.squad'), hint: tr('row.squadHint'), html: t.cast.map((c) => '<button type="button" class="face" role="listitem" data-title="budakbola"><img src="' + c.img + '" alt="" loading="lazy"><b>' + esc(c.name) + '</b><span>' + esc(L(c.role)) + '</span></button>').join('') +
        t.episodes.map((e, i) => epCard(t, i)).join('') };
    },
    play() {
      const quiz = '<button type="button" class="quizcard" role="listitem" data-quiz><img src="assets/sahabat/cast/siti-full.webp" alt="" loading="lazy"><span class="quizcard__txt"><span class="eyebrow">' + esc(tr('play.quiz')) + '</span><b>' + esc(tr('quiz.title')) + '</b><span>' + esc(tr('play.quizSub')) + '</span><span class="quizcard__cta">' + icon('play', 16) + esc(tr('play.start')) + '</span></span></button>';
      const words = VOCAB.map((w) => '<button type="button" class="flip" role="listitem" aria-pressed="false" data-flip><span class="flip__in"><span class="flip__a"><small>' + esc(tr('play.word')) + '</small><b lang="ms">' + esc(w[0]) + '</b><i>' + icon('flip', 16) + esc(tr('play.flip')) + '</i></span><span class="flip__b"><small>English</small><b lang="en">' + esc(w[1]) + '</b></span></span></button>').join('');
      const feels = FEELINGS.map((f) => '<button type="button" class="flip flip--feel" role="listitem" aria-pressed="false" data-flip><span class="flip__in"><span class="flip__a"><small>' + esc(tr('play.feel')) + '</small><img src="assets/feel/' + f[0] + '.webp" alt="" loading="lazy"><b>' + esc(lang === 'ms' ? f[2] : f[1]) + '</b></span><span class="flip__b"><img src="assets/feel/' + f[0] + '.webp" alt="" loading="lazy"><b>' + esc(lang === 'ms' ? f[1] : f[2]) + '</b><small>' + (lang === 'ms' ? 'English' : 'Bahasa Melayu') + '</small></span></span></button>').join('');
      return { title: tr('row.play'), hint: tr('row.playHint'), html: quiz + words + feels };
    },
    reels() {
      return { title: tr('row.reels'), hint: tr('row.reelsHint'), html: REELS.map((r) => '<button type="button" class="rcard' + (r.ink ? ' rcard--ink' : '') + '" role="listitem" data-reel-open="' + r.id + '" aria-label="' + esc(tr('reels.watch', { name: L(r.name) })) + '">' +
        '<img src="' + r.thumb.img + '" alt="" loading="lazy" style="object-position:' + r.thumb.pos + '"><span class="rcard__play">' + icon('play', 16) + '</span><span class="rcard__len">' + clock(r.dur) + '</span>' +
        '<span class="rcard__txt"><b>' + esc(L(r.name)) + '</b><small>' + esc(reelFrom(r)) + '</small></span></button>').join('') };
    },
    goods() { return { title: tr('row.goods'), hint: tr('row.goodsHint'), html: GOODS.map((g) => goodCard(g)).join('') }; }
  };
  function renderRows() {
    const wrap = $('#rows');
    wrap.innerHTML = activeProfile().rows.filter((id) => ROWS[id] && (id !== 'reels' || REELS.length)).map((id) => {
      const r = ROWS[id]();
      return '<section class="row" id="row-' + id + '" aria-labelledby="h-' + id + '"><div class="row__head"><h2 id="h-' + id + '">' + esc(r.title) + '</h2><p>' + esc(r.hint) + '</p></div>' +
        '<div class="row__view"><button type="button" class="row__arrow row__arrow--prev" aria-label="' + esc(tr('row.prev')) + '">' + icon('left', 28) + '</button>' +
        '<div class="row__track" role="list" tabindex="0" aria-labelledby="h-' + id + '">' + r.html + '</div>' +
        '<button type="button" class="row__arrow row__arrow--next" aria-label="' + esc(tr('row.next')) + '">' + icon('right', 28) + '</button></div>' + (r.after || '') + '</section>';
    }).join('');
    $$('.row__view', wrap).forEach((view) => {
      const track = $('.row__track', view), prev = $('.row__arrow--prev', view), next = $('.row__arrow--next', view);
      const page = (dir) => track.scrollBy({ left: dir * track.clientWidth * 0.82, behavior: reduceMotion ? 'auto' : 'smooth' });
      const update = () => { prev.disabled = track.scrollLeft < 4; next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4; };
      prev.addEventListener('click', () => page(-1)); next.addEventListener('click', () => page(1));
      track.addEventListener('scroll', update, { passive: true });
      track.addEventListener('keydown', (e) => { if (e.target !== track) return; if (e.key === 'ArrowRight') { page(1); e.preventDefault(); } if (e.key === 'ArrowLeft') { page(-1); e.preventDefault(); } });
      view._update = update; update();
    });
  }
  window.addEventListener('resize', () => $$('.row__view').forEach((v) => v._update && v._update()));

  /* ── title page and its theatre ────────────────────────── */
  let theater = null, current = null;
  const stage = $('#stage'), filmEl = $('#theaterFilm'), drawEl = $('#theater'), thFull = $('#thFull');
  const isFilm = () => !!(theater && theater.v);
  const thPlay = $('#thPlay'), thSeek = $('#thSeek'), thTime = $('#thTime');
  function paintTheater() {
    stage.classList.toggle('is-film', isFilm());
    stage.classList.toggle('is-playing', !!(theater && theater.playing));
    stage.classList.toggle('is-waiting', isFilm() && theater.waiting);
    $('#thBig').hidden = !isFilm() || theater.started || theater.failed;
    $('#thFail').hidden = !(isFilm() && theater.failed);
    if (!theater) return;
    const ended = theater.t >= theater.DUR - 0.05;
    thPlay.innerHTML = icon(theater.playing ? 'pause' : ended ? 'replay' : 'play', 20);
    thPlay.setAttribute('aria-label', tr(theater.playing ? 'film.pause' : ended ? 'film.replay' : 'film.play'));
  }
  function stopTheater() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (!theater) return;
    theater.pause(); theater.ontime = theater.onstate = theater.onend = null;
    if (theater.destroy) theater.destroy();
    theater = null; paintTheater();
  }
  function paintTitle() {
    const t = titleOf(current); if (!t) return;
    $('#titleKind').textContent = L(t.kind); $('#title .tag__vp').hidden = !!t.guest;
    $('#titleName').textContent = t.name;
    $('#titleMeta').innerHTML = t.meta.map((m) => '<span>' + esc(L(m)) + '</span>').join('') + t.badges.map((b) => '<span class="badge">' + esc(b) + '</span>').join('') + '<span>' + esc(L(t.age)) + '</span>';
    $('#titleLong').textContent = L(t.long);
    const reads = t.episodes[0].at == null;                             // episodes are pages to read, or chapters of the film
    $('#titleCta').innerHTML = offerButton(t) + (reads ? '<button type="button" class="btn btn--ghost" data-ep="' + t.id + ':0">' + icon('book', 20) + '<span>' + esc(tr('title.read')) + '</span></button>' : '');
    $('#titleFacts').innerHTML = t.facts.map((f) => '<div><dt>' + esc(L(f[0])) + '</dt><dd>' + esc(L(f[1])) + '</dd></div>').join('');
    $('#titleEpHead').textContent = L(t.epHead);
    $('#titleEps').innerHTML = t.episodes.map((ep, i) => '<li><button type="button" class="ep' + (ep.locked ? ' is-locked' : '') + (ep.ink ? ' ep--ink' : '') + '" data-ep="' + t.id + ':' + i + '"><span class="ep__n">' + (i + 1) + '</span><img src="' + ep.img + '" alt="" loading="lazy">' +
      '<span class="ep__txt"><b>' + esc(L(ep.title)) + (ep.locked ? icon('lock', 14) : '') + (ep.at == null ? '' : '<i class="ep__at">' + clock(ep.at) + '</i>') + '</b><small>' + esc(L(ep.text)) + '</small></span></button></li>').join('');
    $('#titleCast').innerHTML = t.cast.map((c) => '<li><img src="' + c.img + '" alt="" loading="lazy"><b>' + esc(c.name) + '</b><span>' + esc(L(c.role)) + '</span></li>').join('');
    $('#titleCrewHead').hidden = $('#titleCrew').hidden = !t.crew;
    $('#titleCrew').innerHTML = (t.crew || []).map((c) => '<div><dt>' + esc(L(c[0])) + '</dt><dd>' + esc(c[1]) + '</dd></div>').join('');
    const goods = GOODS.filter((g) => g.title === t.id);
    $('#titleGoodsHead').hidden = $('#titleGoods').hidden = !goods.length;
    $('#titleGoods').innerHTML = goods.map((g) => goodCard(g, true)).join('');
    $('#titleCredit').textContent = L(t.credit);
    $('#title').style.setProperty('--accent', t.accent);
    (t.video ? filmEl : drawEl).setAttribute('aria-label', t.name + ', ' + L(t.meta[t.video ? 0 : 1]));
  }
  function offerButton(t) {
    return '<button type="button" class="btn btn--primary" data-offer="' + t.id + '">' + icon(t.offer.type === 'buy' ? 'book' : 'brief', 20) + '<span>' + esc(L(t.offer.label)) + '</span>' + (t.offer.price ? '<span class="btn__price">' + money(t.offer.price) + '</span>' : '') + '</button>';
  }
  function openTitle(id, autoplay, at) {
    stopTheater(); current = id; paintTitle(); show(dlg.title);
    const t = titleOf(id), dur = t.video ? t.video.dur : t.dur;
    thSeek.max = String(dur); thSeek.value = '0'; thTime.textContent = '0:00 / ' + clock(dur);
    filmEl.hidden = !t.video; drawEl.hidden = !!t.video;
    paintHeroControls(); paintFull(); wake();
    if (t.video) { openFilm(t, autoplay, at || 0); return; }
    filmLoad(id).then(() => {
      if (!dlg.title.open || current !== id) return;
      const p = makePlayer($('#theater'), id, { titles: true, bars: true, loop: false, lang: lang });
      theater = p;
      p.ontime = (x) => { thSeek.value = x.toFixed(2); thTime.textContent = clock(x + 0.02) + ' / ' + clock(p.DUR); };
      p.onstate = paintTheater; p.onend = paintTheater;
      p.seek(reduceMotion ? p.DUR * 0.5 : 0);
      filmFonts().then(() => {
        if (theater !== p) return;
        p.setMuted(!soundOn).catch(() => { soundOn = false; paintHeroControls(); });
        if (!reduceMotion && autoplay !== null) p.play(); else p.draw();
        paintTheater();
      });
    }).catch(() => { /* no trailer: the page still reads */ });
  }
  function openFilm(t, autoplay, at) {                                 // the whole film, from its file
    filmEl.poster = t.video.still;
    const p = theater = new V.Player(filmEl, t.video.src, { dur: t.video.dur, lang: lang });
    p.ontime = (x) => { thSeek.value = x.toFixed(2); thTime.textContent = clock(x + 0.02) + ' / ' + clock(p.DUR); };
    p.onstate = () => { paintTheater(); wake(); };
    p.onblocked = (hadSound) => { if (hadSound) { soundOn = false; paintHeroControls(); } };
    p.setMuted(!soundOn);
    if (at) p.seek(at);
    if (autoplay) p.play();
    paintTheater();
  }
  function watch(id, at) {                                             // from a shelf or a chapter: play the film, with sound
    wantSound();
    if (dlg.title.open && current === id && isFilm() && !theater.failed) {
      theater.setMuted(!soundOn); theater.seek(at || 0); theater.play();
      $('.modal__inner', dlg.title).scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else openTitle(id, true, at);
  }
  function togglePlay() {
    if (!theater) return;
    if (theater.playing) { theater.pause(); return; }
    if (isFilm() && !theater.started) { wantSound(); theater.setMuted(!soundOn); }
    theater.play();
  }
  /* over a playing film the controls step aside until the pointer or a key moves */
  let idle = 0;
  function wake() {
    stage.classList.remove('is-idle'); clearTimeout(idle);
    idle = setTimeout(() => { if (isFilm() && theater.playing) stage.classList.add('is-idle'); }, 2600);
  }
  ['pointermove', 'pointerdown', 'focusin', 'keydown'].forEach((n) => stage.addEventListener(n, wake));
  const canFull = !!(stage.requestFullscreen && document.fullscreenEnabled);
  function paintFull() {
    const on = document.fullscreenElement === stage;
    thFull.hidden = !canFull && !(filmEl.webkitEnterFullscreen && !filmEl.hidden);   // iPhones only offer full screen on a real video
    thFull.innerHTML = icon(on ? 'full-exit' : 'full', 20); thFull.setAttribute('aria-label', tr(on ? 'film.exitFull' : 'film.full'));
  }
  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (canFull) stage.requestFullscreen().catch(() => {});
    else if (filmEl.webkitEnterFullscreen && isFilm()) { try { filmEl.webkitEnterFullscreen(); } catch (e) { /* the film has not loaded yet */ } }
  }
  thFull.addEventListener('click', toggleFull);
  document.addEventListener('fullscreenchange', () => { paintFull(); wake(); });
  filmEl.addEventListener('click', togglePlay);
  filmEl.addEventListener('dblclick', toggleFull);
  $('#thBig').addEventListener('click', () => { togglePlay(); thPlay.focus({ preventScroll: true }); });
  $('#thRetry').addEventListener('click', () => openTitle(current, true));
  dlg.title.addEventListener('keydown', (e) => {
    if (!isFilm() || theater.failed || e.ctrlKey || e.metaKey || e.altKey) return;
    const onControl = e.target instanceof Element && e.target.closest('button, a');
    const skip = e.key === 'ArrowRight' ? 10 : e.key === 'ArrowLeft' ? -10 : 0, key = e.key.toLowerCase();
    if (skip) theater.seek(Math.max(0, theater.t + skip));
    else if ((key === ' ' && !onControl) || key === 'k') togglePlay();
    else if (key === 'f') toggleFull();
    else if (key === 'm') toggleSound();
    else return;
    e.preventDefault(); wake();
  });
  thPlay.addEventListener('click', togglePlay);
  thSeek.addEventListener('input', () => { if (theater) { theater.seek(Number(thSeek.value)); paintTheater(); } });
  $('#thSound').addEventListener('click', toggleSound);
  const saySeek = () => thSeek.setAttribute('aria-valuetext', tr('film.at', { t: clock(Number(thSeek.value)), d: clock(Number(thSeek.max)) }));
  ['input', 'focus'].forEach((n) => thSeek.addEventListener(n, saySeek));

  /* ── reader ────────────────────────────────────────────── */
  const rd = { title: null, i: 0 };
  function paintReader() {
    const t = rd.title; if (!t) return;
    const ep = t.episodes[rd.i], img = $('#readerImg');
    img.src = ep.img; img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    $('.reader__img', dlg.reader).classList.toggle('is-ink', !!ep.ink);
    $('#readerLock').hidden = !ep.locked;
    $('#readerCount').textContent = tr('reader.count', { label: L(t.epLabel), n: rd.i + 1, t: t.episodes.length }) + ' · ' + t.short;
    $('#readerTitle').textContent = L(ep.title);
    $('#readerText').textContent = L(ep.text);
    $('#readerAlt').textContent = ep.locked ? '' : ep.text[lang === 'ms' ? 0 : 1];
    $('#readerAlt').lang = lang === 'ms' ? 'en' : 'ms';
    $('#readerPrev').disabled = rd.i === 0; $('#readerNext').disabled = rd.i === t.episodes.length - 1;
    $('#readerDots').innerHTML = t.episodes.map((e, i) => '<i class="' + (i <= rd.i ? 'is-on' : '') + (e.locked ? ' is-locked' : '') + '"></i>').join('');
    $('#readerCta').innerHTML = offerButton(t) + '<button type="button" class="btn btn--ghost" ' + (t.video ? 'data-watch' : 'data-title') + '="' + t.id + '">' + icon('play', 18) + '<span>' + esc(tr(t.video ? 'bb.watch' : 'bb.play')) + '</span></button>';
  }
  function openReader(id, i) { rd.title = titleOf(id); rd.i = i; paintReader(); show(dlg.reader); }
  function turn(by) { const to = Math.min(rd.title.episodes.length - 1, Math.max(0, rd.i + by)); if (to !== rd.i) { rd.i = to; paintReader(); } }
  $('#readerPrev').addEventListener('click', () => turn(-1));
  $('#readerNext').addEventListener('click', () => turn(1));
  dlg.reader.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { turn(1); e.preventDefault(); } if (e.key === 'ArrowLeft') { turn(-1); e.preventDefault(); } });

  /* ── studio service page ───────────────────────────────── */
  let svc = null;
  function paintService() {
    if (!svc) return;
    const n = SERVICES.indexOf(svc) + 1;
    $('#serviceArt').innerHTML = serviceArt(svc) + '<span class="service__num" aria-hidden="true">' + n + '</span>';
    $('#serviceKicker').textContent = tr('service.kicker', { n: n, t: SERVICES.length });
    $('#serviceName').textContent = L(svc.name);
    $('#serviceText').textContent = L(svc.text);
    $('#serviceItems').innerHTML = svc.items.map((x) => '<li class="chip">' + esc(L(x)) + '</li>').join('');
    $('#serviceExtra').innerHTML = svc.reel ? '<h3 class="modal__sub">' + esc(tr('service.reel')) + '</h3><ul class="chips">' + svc.reel.map((r) => '<li class="chip chip--reel">' + icon('play', 12) + esc(r) + '</li>').join('') + '</ul><p class="fine">' + esc(tr('service.reelNote')) + ' · <a href="' + STORE.site + 'video" target="_blank" rel="noopener">' + esc(tr('service.watch')) + '</a></p>' : '';
  }
  function openService(id) { svc = serviceOf(id); paintService(); show(dlg.service); }
  $('#serviceStart').addEventListener('click', () => openBuilder(svc ? svc.id : null));

  /* ── project builder ───────────────────────────────────── */
  const job = { service: 'print', items: [], qty: 500, date: '', note: '' };
  const PRESETS = [100, 500, 1000, 5000];
  const COUNTED = { print: 1, large: 1, merch: 1, pack: 1 };            // services ordered by the piece; the rest have no quantity
  function paintBuilder() {
    const s = serviceOf(job.service);
    $('#bService').innerHTML = SERVICES.map((x) => '<button type="button" class="chip" aria-pressed="' + (x.id === job.service) + '" data-bservice="' + x.id + '">' + esc(L(x.name)) + '</button>').join('');
    $('#bItems').innerHTML = s.items.map((x, i) => '<button type="button" class="chip" aria-pressed="' + (job.items.indexOf(i) >= 0) + '" data-bitem="' + i + '">' + esc(L(x)) + '</button>').join('');
    $('#bPresets').innerHTML = PRESETS.map((q) => '<button type="button" class="chip" aria-pressed="' + (q === job.qty) + '" data-bqty="' + q + '">' + q.toLocaleString('en-MY') + '</button>').join('');
    $('#bQtyField').hidden = $('#bPresets').hidden = !COUNTED[job.service];
    paintDocket();
  }
  function jobLines(pairIndex) {                                       // the docket in one language: 0 English, 1 Malay
    const s = serviceOf(job.service), P = (pair) => pair[pairIndex], K = (k) => (pairIndex ? I18N.ms : I18N.en)[k];
    return [
      [K('builder.dService'), P(s.name)],
      [K('builder.dItems'), job.items.length ? job.items.map((i) => P(s.items[i])).join(', ') : K('builder.none')],
      COUNTED[job.service] ? [K('builder.dQty'), Number(job.qty || 0).toLocaleString('en-MY')] : null,
      [K('builder.dDate'), job.date || K('builder.open')]
    ].filter(Boolean).concat(job.note ? [[K('builder.dNote'), job.note]] : []);
  }
  function paintDocket() { $('#bDocket').innerHTML = jobLines(lang === 'ms' ? 1 : 0).map((r) => '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join(''); }
  function openBuilder(serviceId, items) {
    if (serviceId && serviceOf(serviceId)) { job.service = serviceId; job.items = (items || []).slice(); }
    $('#bQty').value = job.qty; $('#bDate').value = job.date; $('#bNote').value = job.note;
    const d = new Date(); d.setDate(d.getDate() + 1); $('#bDate').min = d.toISOString().slice(0, 10);
    paintBuilder(); show(dlg.builder);
  }
  $('#builderForm').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.bservice) { job.service = b.dataset.bservice; job.items = []; paintBuilder(); }
    else if (b.dataset.bitem) { const i = Number(b.dataset.bitem), at = job.items.indexOf(i); if (at >= 0) job.items.splice(at, 1); else job.items.push(i); job.items.sort((a, c) => a - c); paintBuilder(); }
    else if (b.dataset.bqty) { job.qty = Number(b.dataset.bqty); $('#bQty').value = job.qty; paintBuilder(); }
  });
  $('#bQty').addEventListener('input', () => { job.qty = Math.max(1, Math.min(1000000, Math.round(Number($('#bQty').value) || 1))); paintBuilder(); });
  $('#bDate').addEventListener('input', () => { job.date = $('#bDate').value; paintDocket(); });
  $('#bNote').addEventListener('input', () => { job.note = $('#bNote').value.trim().slice(0, 400); paintDocket(); });
  $('#builderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!job.items.length) { toast(tr('builder.pick')); $('#bItems button').focus(); return; }
    const s = serviceOf(job.service), sub = (p) => jobLines(p).slice(1).map((r) => r[0] + ': ' + r[1]).join(' · ');
    addToBag({ key: 'job-' + Date.now(), kind: 'brief', name: s.name, sub: [sub(0), sub(1)], svc: s.id });
    job.items = []; job.note = ''; job.date = '';
    openBag();
  });

  /* ── bag and checkout ──────────────────────────────────── */
  let bag = store.get('vp.bag', []);
  if (!Array.isArray(bag)) bag = [];
  bag = bag.filter((x) => x && typeof x.key === 'string' && Array.isArray(x.name) && Array.isArray(x.sub));
  const saveBag = () => { store.set('vp.bag', bag); paintBag(); if (rl.built) paintReels(); };
  function addToBag(item) {
    const had = bag.find((x) => x.key === item.key);
    if (had) { if (had.kind === 'buy') had.qty = Math.min(STORE.maxCopies, had.qty + 1); } else bag.push(Object.assign({ qty: 1 }, item));
    saveBag(); toast(tr('bag.added'));
  }
  function takeOffer(id, stay) {
    const t = titleOf(id), o = t.offer;
    if (o.type === 'project') { openBuilder(o.service, o.items); return; }
    addToBag(o.type === 'buy' ? { key: id + '-ebook', kind: 'buy', price: o.price, name: o.item, sub: o.sub, img: t.poster } : { key: id + '-offer', kind: 'brief', name: o.item, sub: o.sub, img: o.img });
    if (!stay) openBag();
  }
  function takeGood(id) {
    const g = GOODS.find((x) => x.id === id);
    addToBag(g.price ? { key: g.title + '-ebook', kind: 'buy', price: g.price, name: g.name, sub: g.sub, img: g.img } : { key: 'good-' + g.id, kind: 'brief', name: g.name, sub: g.sub, img: g.img, svc: g.service });
  }
  const bagTotal = () => bag.reduce((n, x) => n + (x.kind === 'buy' ? x.price * x.qty : 0), 0);
  function paintBag() {
    const count = bag.reduce((n, x) => n + (x.kind === 'buy' ? x.qty : 1), 0), briefs = bag.filter((x) => x.kind === 'brief').length, buys = bag.some((x) => x.kind === 'buy');
    const badge = $('#bagCount'); badge.hidden = !count; badge.textContent = count;
    $('#bagList').innerHTML = bag.map((x) => {
      const s = x.svc ? serviceOf(x.svc) : null;
      const thumb = x.img ? '<img src="' + x.img + '" alt="" loading="lazy">' : s ? serviceArt(s) : '<span class="art" style="--hue:352"></span>';
      const right = x.kind === 'buy'
        ? '<div class="qty" role="group" aria-label="' + esc(tr('bag.copies')) + '"><button type="button" data-qty="-1" data-key="' + esc(x.key) + '" aria-label="' + esc(tr('bag.fewer')) + '"' + (x.qty <= 1 ? ' disabled' : '') + '>' + icon('minus', 16) + '</button><output>' + x.qty + '</output><button type="button" data-qty="1" data-key="' + esc(x.key) + '" aria-label="' + esc(tr('bag.more')) + '"' + (x.qty >= STORE.maxCopies ? ' disabled' : '') + '>' + icon('plus', 16) + '</button></div><b class="bag__price">' + money(x.price * x.qty) + '</b>'
        : '<span class="good__quote">' + esc(tr('card.quote')) + '</span>';
      return '<li class="bag__item"><span class="bag__thumb">' + thumb + '</span><div class="bag__txt"><b>' + esc(L(x.name)) + '</b><small>' + esc(L(x.sub)) + '</small><div class="bag__row">' + right + '</div></div>' +
        '<button type="button" class="bag__x" data-remove="' + esc(x.key) + '" aria-label="' + esc(tr('bag.remove', { name: L(x.name) })) + '">' + icon('close', 16) + '</button></li>';
    }).join('');
    $('#bagEmpty').hidden = bag.length > 0; $('#bagPay').hidden = bag.length === 0;
    $('#bagTotal').textContent = money(bagTotal());
    $('.total', dlg.bag).hidden = !buys; $('label[for="bagEmail"]', dlg.bag).hidden = !buys;
    $('#bagQuoted').textContent = briefs ? tr(briefs === 1 ? 'bag.quoted1' : 'bag.quoted', { n: briefs }) : ''; $('#bagQuoted').hidden = !briefs;
  }
  function openBag() { $('#bagForm').hidden = false; $('#bagDone').hidden = true; $('#bagEmailErr').textContent = ''; paintBag(); show(dlg.bag); }
  $('#bagOpen').addEventListener('click', openBag);
  $('#bagList').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.remove) { bag = bag.filter((x) => x.key !== b.dataset.remove); saveBag(); }
    if (b.dataset.qty) { const it = bag.find((x) => x.key === b.dataset.key); if (it) { it.qty = Math.max(1, Math.min(STORE.maxCopies, it.qty + Number(b.dataset.qty))); saveBag(); } }
  });
  const bagEmail = $('#bagEmail');
  bagEmail.addEventListener('input', () => { $('#bagEmailErr').textContent = ''; bagEmail.removeAttribute('aria-invalid'); });
  $('#bagForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!bag.length) return;
    const buys = bag.filter((x) => x.kind === 'buy'), briefs = bag.filter((x) => x.kind === 'brief'), live = !!STORE.paymentUrl;
    if (buys.length && !live && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(bagEmail.value.trim())) { $('#bagEmailErr').textContent = tr('bag.emailErr'); bagEmail.setAttribute('aria-invalid', 'true'); bagEmail.focus(); return; }
    const parts = [];
    if (buys.length) parts.push(tr(live ? 'bag.doneLive' : 'bag.doneBuy', { total: money(bagTotal()) }));
    if (briefs.length) parts.push(tr('bag.doneBrief'));
    $('#bagDoneTitle').textContent = tr('bag.doneTitle'); $('#bagDoneBody').textContent = parts.join(' ');
    const mail = $('#bagMail'); mail.hidden = !briefs.length;
    if (briefs.length) {                                               // the visitor's own email app sends it; nothing leaves this page
      const body = briefs.map((x, i) => (i + 1) + '. ' + x.name[0] + '\n   ' + x.sub[0]).join('\n\n');
      mail.href = 'mailto:' + STORE.briefEmail + '?subject=' + encodeURIComponent(I18N.en['bag.briefSubject']) + '&body=' + encodeURIComponent(body + '\n\n');
    }
    const pay = $('#bagPayLink'); pay.hidden = !(live && buys.length); if (live) pay.href = STORE.paymentUrl;
    $('#bagForm').hidden = true; $('#bagDone').hidden = false; $('#bagDoneTitle').focus();
  });

  /* ── search ────────────────────────────────────────────── */
  function searchIndex() {
    const out = [];
    TITLES.forEach((t) => {
      out.push({ kind: 'title', label: t.name, sub: L(t.kind), img: t.key, ink: t.ink, text: [t.name, t.syn.join(' '), t.kind.join(' '), (t.crew || []).map((c) => c[1]).join(' '), t.facts.map((f) => f[1][0]).join(' '), t.video ? 'full film filem penuh short film filem pendek watch tonton' : 'trailer treler', 'film filem story kisah'].join(' '), act: 'data-title="' + t.id + '"' });
      t.cast.forEach((c) => out.push({ kind: 'cast', label: c.name, sub: t.short, img: c.img, text: c.name + ' ' + c.role.join(' ') + ' ' + t.name, act: 'data-title="' + t.id + '"' }));
    });
    SERVICES.forEach((s) => out.push({ kind: 'service', label: L(s.name), sub: L(s.line), art: s, text: s.name.join(' ') + ' ' + s.line.join(' ') + ' ' + s.items.map((x) => x.join(' ')).join(' ') + ' ' + (s.reel || []).join(' '), act: 'data-service="' + s.id + '"' }));
    GOODS.forEach((g) => out.push({ kind: 'good', label: L(g.name), sub: L(g.sub), img: g.img, ink: g.ink, text: g.name.join(' ') + ' ' + g.sub.join(' '), act: 'data-title="' + g.title + '"' }));
    REELS.forEach((r) => out.push({ kind: 'reel', label: L(r.name), sub: reelFrom(r), img: r.thumb.img, ink: r.ink, text: r.name.join(' ') + ' ' + r.text.join(' ') + ' reel reels short video klip pendek', act: 'data-reel-open="' + r.id + '"' }));
    return out;
  }
  function paintSearch() {
    const q = $('#searchInput').value.trim().toLowerCase();
    const hits = q ? searchIndex().filter((x) => x.text.toLowerCase().indexOf(q) >= 0).slice(0, 18) : [];
    $('#searchHint').textContent = !q ? tr('search.hint') : hits.length ? '' : tr('search.none', { q: $('#searchInput').value.trim() });
    $('#searchGrid').innerHTML = hits.map((x) => '<button type="button" class="hit" ' + x.act + '><span class="hit__img' + (x.ink ? ' is-ink' : '') + '">' + (x.art ? serviceArt(x.art) : '<img src="' + x.img + '" alt="" loading="lazy">') + '</span><span class="hit__txt"><small>' + esc(tr('search.' + x.kind)) + '</small><b>' + esc(x.label) + '</b><span>' + esc(x.sub) + '</span></span></button>').join('');
  }
  $('#searchOpen').addEventListener('click', () => { show(dlg.search); $('#searchInput').value = ''; paintSearch(); $('#searchInput').focus(); });
  $('#searchInput').addEventListener('input', paintSearch);
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !dialogs.some((d) => d.open) && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); $('#searchOpen').click(); }
  });

  /* ── quiz ──────────────────────────────────────────────── */
  const qz = { i: 0, score: 0, picked: null };
  function paintQuiz() {
    const body = $('#quizBody');
    if (qz.i >= QUIZ.length) {
      const all = qz.score === QUIZ.length;
      body.innerHTML = '<div class="quiz__end"><img src="assets/sahabat/cast/' + (all ? 'siti' : 'tuah') + '.webp" alt=""><p class="quiz__score">' + esc(tr('quiz.score', { n: qz.score, t: QUIZ.length })) + '</p><p>' + esc(tr(all ? 'quiz.great' : 'quiz.ok')) + '</p>' +
        '<div class="modal__cta"><button type="button" class="btn btn--primary" data-ep="sahabat:0">' + icon('book', 20) + '<span>' + esc(tr('quiz.read')) + '</span></button><button type="button" class="btn btn--ghost" data-quiz-again>' + icon('replay', 20) + '<span>' + esc(tr('quiz.again')) + '</span></button>' + offerButton(titleOf('sahabat')).replace('btn--primary', 'btn--line') + '</div></div>';
      return;
    }
    const q = QUIZ[qz.i], done = qz.picked != null;
    body.innerHTML = '<div class="quiz__q"><img src="' + q.img + '" alt=""><div><p class="eyebrow">' + esc(tr('quiz.count', { n: qz.i + 1, t: QUIZ.length })) + '</p><h3>' + esc(L(q.q)) + '</h3>' +
      '<div class="quiz__a">' + q.a.map((a, i) => '<button type="button" class="quiz__opt' + (done && i === q.ok ? ' is-right' : done && i === qz.picked ? ' is-wrong' : '') + '" data-answer="' + i + '"' + (done ? ' disabled' : '') + '>' + esc(L(a)) + '</button>').join('') + '</div>' +
      '<p class="quiz__say" role="status">' + (done ? esc(qz.picked === q.ok ? tr('quiz.right') : tr('quiz.wrong', { a: L(q.a[q.ok]) })) : '') + '</p>' +
      (done ? '<button type="button" class="btn btn--primary" data-quiz-next>' + esc(tr(qz.i === QUIZ.length - 1 ? 'quiz.finish' : 'quiz.next')) + icon('right', 18) + '</button>' : '') + '</div></div>';
    if (done) { const n = $('[data-quiz-next]', body); if (n) n.focus(); }
  }
  function openQuiz() { qz.i = 0; qz.score = 0; qz.picked = null; paintQuiz(); show(dlg.quiz); }
  $('#quizBody').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.answer != null && qz.picked == null) { qz.picked = Number(b.dataset.answer); if (qz.picked === QUIZ[qz.i].ok) qz.score++; paintQuiz(); }
    else if (b.hasAttribute('data-quiz-next')) { qz.i++; qz.picked = null; paintQuiz(); }
    else if (b.hasAttribute('data-quiz-again')) { qz.i = 0; qz.score = 0; qz.picked = null; paintQuiz(); }
  });

  /* ── reels: a vertical feed of short clips, each with one thing to do next ── */
  const rl = { feed: $('#reelsFeed'), players: {}, loading: {}, active: null, last: null, userPaused: false, built: false, tick: 0 };
  let likes = store.get('vp.likes', []); if (!Array.isArray(likes)) likes = [];
  const reelOf = (id) => REELS.find((r) => r.id === id);
  const reelFrom = (r) => (r.from === 'studio' ? tr('reels.studio') : titleOf(r.from).name);
  const reelAt = () => Math.max(0, REELS.findIndex((r) => r.id === rl.active));
  function reelInBag(r) {
    const n = r.next;
    if (n.type === 'offer') return bag.some((x) => x.key === n.id + '-ebook' || x.key === n.id + '-offer');
    if (n.type === 'good') { const g = GOODS.find((x) => x.id === n.id); return !!g && bag.some((x) => x.key === (g.price ? g.title + '-ebook' : 'good-' + g.id)); }
    return false;
  }
  function reelCta(r) {
    const n = r.next, open = '<button type="button" class="btn btn--small btn--primary reel__cta" data-reel-do="' + r.id + '">';
    if (reelInBag(r)) return '<button type="button" class="btn btn--small btn--ghost reel__cta" data-reel-bag>' + icon('check', 16) + '<span>' + esc(tr('reels.inBag')) + ' · ' + esc(tr('reels.viewBag')) + '</span></button>';
    if (n.type === 'offer') { const o = titleOf(n.id).offer; return open + icon(o.type === 'buy' ? 'book' : 'brief', 16) + '<span>' + esc(L(o.label)) + '</span>' + (o.price ? '<span class="btn__price">' + money(o.price) + '</span>' : '') + '</button>'; }
    if (n.type === 'good') { const g = GOODS.find((x) => x.id === n.id); return open + icon('plus', 16) + '<span>' + esc(tr(g.price ? 'cta.add' : 'cta.enquire') + ': ' + L(g.name)) + '</span></button>'; }
    if (n.type === 'read') return open + icon('book', 16) + '<span>' + esc(tr('reels.read')) + '</span></button>';
    return open + icon('brief', 16) + '<span>' + esc(tr('reels.start')) + '</span></button>';
  }
  function buildReels() {
    rl.feed.innerHTML = REELS.map((r) => '<article class="reel' + (r.ink ? ' reel--ink' : '') + '" data-reel="' + r.id + '">' +
      '<div class="reel__stage"><img class="reel__poster" src="' + r.thumb.img + '" alt="" style="object-position:' + r.thumb.pos + '"><canvas width="720" height="1280" aria-hidden="true"></canvas>' +
      '<button type="button" class="reel__tap" data-reel-tap></button><span class="reel__big" aria-hidden="true">' + icon('play', 40) + '</span>' +
      '<div class="reel__info"></div><div class="reel__bar" aria-hidden="true"><i></i></div></div><div class="reel__rail"></div></article>').join('');
    rl.built = true;
  }
  function paintReels() {                                              // the words and buttons; the pictures are left alone
    const at = document.activeElement, home = at && at.closest ? at.closest('.reel') : null;
    const keep = !home ? null : at.matches('.reel__cta') ? '.reel__cta' : at.matches('[data-reel-like]') ? '[data-reel-like]' : null;
    $$('.reel', rl.feed).forEach((el) => {
      const r = reelOf(el.dataset.reel), liked = likes.indexOf(r.id) >= 0;
      el.setAttribute('aria-label', L(r.name));
      $('.reel__info', el).innerHTML = '<p class="reel__from"><span class="tag__vp">VP</span>' + esc(reelFrom(r)) + '</p><h3>' + esc(L(r.name)) + '</h3><p class="reel__text">' + esc(L(r.text)) + '</p>' + reelCta(r);
      $('.reel__rail', el).innerHTML = '<button type="button" class="rail" data-reel-like="' + r.id + '" aria-pressed="' + liked + '"><i>' + icon('heart', 22) + '</i><span>' + esc(tr(liked ? 'reels.liked' : 'reels.like')) + '</span></button>' +
        '<button type="button" class="rail" data-reel-share="' + r.id + '"><i>' + icon('share', 22) + '</i><span>' + esc(tr('reels.share')) + '</span></button>' +
        '<button type="button" class="rail" data-reel-more="' + r.id + '"><i>' + icon('info', 22) + '</i><span>' + esc(tr('reels.more')) + '</span></button>';
    });
    if (keep) { const again = $(keep, home); if (again) again.focus({ preventScroll: true }); }
    paintReelState();
  }
  function paintReelState() {
    const at = reelAt();
    $$('.reel', rl.feed).forEach((el) => {
      const on = el.dataset.reel === rl.active, p = rl.players[el.dataset.reel];
      el.classList.toggle('is-paused', on && rl.userPaused);
      $('.reel__tap', el).setAttribute('aria-label', tr(p && p.playing ? 'reels.pause' : 'reels.play'));
    });
    $('#reelsPrev').disabled = at === 0; $('#reelsNext').disabled = at === REELS.length - 1;
  }
  function ensureReel(id) {
    if (rl.loading[id]) return rl.loading[id];
    const r = reelOf(id);
    return (rl.loading[id] = Promise.all([T.load(r.film, 'assets/'), T.loadFonts()]).then(() => {
      const el = $('[data-reel="' + id + '"]', rl.feed), bar = $('.reel__bar i', el);
      const p = new T.Player($('canvas', el), r.film, { loop: true, lang: lang });
      p.ontime = (t) => { bar.style.transform = 'scaleX(' + (t / p.DUR).toFixed(4) + ')'; };
      p.t = reduceMotion ? r.poster : 0; p.draw();
      el.classList.add('is-ready'); rl.players[id] = p;
    }).catch(() => { delete rl.loading[id]; }));                        // the still stays up; the next visit tries again
  }
  function syncReels() {
    const live = dlg.reels.open && topDialog() === dlg.reels && !document.hidden;
    Object.keys(rl.players).forEach((id) => {
      const p = rl.players[id];
      if (live && id === rl.active && !rl.userPaused) { p.setMuted(!soundOn).catch(() => {}); p.play(); } else p.pause();
    });
    if (rl.built) paintReelState();
  }
  function activateReel(id) {
    if (rl.active === id) return;
    const was = rl.players[rl.active]; if (was) { was.pause(); was.t = 0; was.draw(); }
    rl.active = rl.last = id; rl.userPaused = reduceMotion;
    try { history.replaceState(null, '', '#reel-' + id); } catch (e) { /* file: pages */ }
    syncReels();
    ensureReel(id).then(syncReels);
    const next = REELS[reelAt() + 1]; if (next) T.load(next.film, 'assets/').catch(() => {});
  }
  function openReels(id) {
    if (!REELS.length) return;
    if (!rl.built) buildReels();
    paintReels(); paintHeroControls();
    show(dlg.reels);
    const i = Math.max(0, REELS.findIndex((r) => r.id === (id || rl.last)));
    rl.feed.scrollTop = i * rl.feed.clientHeight;
    rl.active = null; activateReel(REELS[i].id);
    rl.feed.focus({ preventScroll: true });
  }
  function leaveReels() {
    Object.keys(rl.players).forEach((id) => rl.players[id].pause());
    rl.active = null;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file: pages */ }
    if (!profile && !dialogs.some((d) => d.open)) { paintGate(); show(dlg.gate); }
  }
  const goReel = (by) => { const i = Math.min(REELS.length - 1, Math.max(0, reelAt() + by)); rl.feed.scrollTo({ top: i * rl.feed.clientHeight, behavior: reduceMotion ? 'auto' : 'smooth' }); };
  function reelDo(id) {
    const n = reelOf(id).next;
    if (n.type === 'offer') takeOffer(n.id, true);
    else if (n.type === 'good') takeGood(n.id);
    else if (n.type === 'read') openReader(n.title, n.ep);
    else openBuilder(n.service);
  }
  function shareReel(id) {
    const r = reelOf(id), url = location.origin + location.pathname + '#reel-' + id, said = () => toast(tr('reels.copied'));
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { navigator.share({ title: tr('reels.shareText', { name: L(r.name) }), url: url }).catch(() => {}); return; }
    const byHand = () => { const ta = document.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; dlg.reels.appendChild(ta); ta.select(); try { if (document.execCommand('copy')) said(); } catch (e) { /* nothing to copy with */ } ta.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(said, byHand); else byHand();
  }
  rl.feed.addEventListener('scroll', () => {
    cancelAnimationFrame(rl.tick);
    rl.tick = requestAnimationFrame(() => { if (!dlg.reels.open) return; const r = REELS[Math.round(rl.feed.scrollTop / rl.feed.clientHeight)]; if (r) activateReel(r.id); });
  }, { passive: true });
  window.addEventListener('resize', () => { if (dlg.reels.open) rl.feed.scrollTop = reelAt() * rl.feed.clientHeight; });
  document.addEventListener('visibilitychange', syncReels);
  $('#reelsPrev').addEventListener('click', () => goReel(-1));
  $('#reelsNext').addEventListener('click', () => goReel(1));
  $('#reelsSound').addEventListener('click', toggleSound);
  dlg.reels.addEventListener('keydown', (e) => {
    const onControl = e.target instanceof Element && e.target.closest('button, a');
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { goReel(1); e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { goReel(-1); e.preventDefault(); }
    else if (e.key === ' ' && !onControl) { rl.userPaused = !rl.userPaused; syncReels(); e.preventDefault(); }
    else if (e.key === 'm' || e.key === 'M') toggleSound();
  });
  const hashReel = () => { const m = /^#reel-([\w-]+)$/.exec(location.hash); return m && reelOf(m[1]) ? m[1] : location.hash === '#reels' && REELS.length ? REELS[0].id : null; };
  window.addEventListener('hashchange', () => { const id = hashReel(); if (id && !(dlg.reels.open && rl.active === id)) openReels(id); });

  /* ── profiles and the ident ────────────────────────────── */
  function paintGate() {
    $('#gateGrid').innerHTML = PROFILES.map((p) => '<button type="button" class="who' + (profile && profile.id === p.id ? ' is-on' : '') + '" data-profile="' + p.id + '"><img src="' + p.img + '" alt="" width="160" height="160"><b>' + esc(L(p.name)) + '</b><span>' + esc(L(p.hint)) + '</span></button>').join('');
  }
  function setProfile(id) {
    profile = PROFILES.find((p) => p.id === id) || PROFILES[0];
    store.set('vp.profile', profile.id);
    $('#profileImg').src = profile.img;
    renderRows(); buildHero();
  }
  $('#gateGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-profile]'); if (b) { setProfile(b.dataset.profile); dlg.gate.close(); window.scrollTo({ top: 0 }); } });
  $('#profileOpen').addEventListener('click', () => { paintGate(); show(dlg.gate); });
  function boot() {
    const ident = $('#ident');
    const deep = hashReel();                                           // a shared reel opens straight away
    let seen = false; try { seen = sessionStorage.getItem('vp.ident') === '1'; sessionStorage.setItem('vp.ident', '1'); } catch (e) { /* storage unavailable */ }
    const finish = () => {
      if (ident.dataset.done) return; ident.dataset.done = '1';
      document.body.classList.remove('is-booting'); ident.classList.add('is-out');
      setTimeout(() => ident.remove(), 700);
      if (deep) openReels(deep); else if (!profile) { paintGate(); show(dlg.gate); }
    };
    if (seen || reduceMotion || deep) { finish(); return; }
    ident.classList.add('is-run');
    ident.addEventListener('click', finish);
    setTimeout(finish, 2600);
  }

  /* ── one click handler for everything that opens something ── */
  let toastTimer = 0;
  function toast(text) {
    const el = $('#toast'), host = topDialog() || document.body;       // a dialog sits above the page, so the toast goes inside it
    if (el.parentNode !== host) host.appendChild(el);
    el.textContent = text; el.classList.add('is-on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('is-on'), 2200);
  }
  document.addEventListener('click', (e) => {
    const t = e.target; if (!(t instanceof Element)) return;
    const hit = (sel) => t.closest(sel);
    let el;
    if ((el = hit('[data-reels]'))) { e.preventDefault(); openReels(); return; }
    if ((el = hit('[data-reel-open]'))) { openReels(el.dataset.reelOpen); return; }
    if (hit('[data-reel-tap]')) { rl.userPaused = !rl.userPaused; syncReels(); return; }
    if ((el = hit('[data-reel-do]'))) { reelDo(el.dataset.reelDo); return; }
    if (hit('[data-reel-bag]')) { openBag(); return; }
    if ((el = hit('[data-reel-like]'))) { const id = el.dataset.reelLike, i = likes.indexOf(id); if (i >= 0) likes.splice(i, 1); else likes.push(id); store.set('vp.likes', likes); paintReels(); return; }
    if ((el = hit('[data-reel-share]'))) { shareReel(el.dataset.reelShare); return; }
    if ((el = hit('[data-reel-more]'))) { const r = reelOf(el.dataset.reelMore); if (r.from === 'studio') openService('video'); else openTitle(r.from, false); return; }
    if ((el = hit('[data-flip]'))) { el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true')); return; }
    if ((el = hit('[data-good]'))) { takeGood(el.dataset.good); return; }
    if ((el = hit('[data-offer]'))) { takeOffer(el.dataset.offer); return; }
    if ((el = hit('[data-ep]'))) { const p = el.dataset.ep.split(':'), ep = titleOf(p[0]).episodes[Number(p[1])]; if (ep.at == null) openReader(p[0], Number(p[1])); else watch(p[0], ep.at); return; }
    if ((el = hit('[data-watch]'))) { watch(el.dataset.watch); return; }
    if ((el = hit('[data-title]'))) { openTitle(el.dataset.title, false); return; }
    if ((el = hit('[data-service]'))) { openService(el.dataset.service); return; }
    if ((el = hit('[data-builder]'))) { openBuilder(el.dataset.builder || null); return; }
    if (hit('[data-quiz]')) { openQuiz(); return; }
    if ((el = hit('[data-close]'))) { el.closest('dialog').close(); return; }
    if (t instanceof HTMLDialogElement && t !== dlg.gate && t !== dlg.reels) {            // a click on the backdrop
      const r = (t.firstElementChild || t).getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) t.close();
    }
  });

  /* ── language ──────────────────────────────────────────── */
  function applyLang() {
    document.documentElement.lang = lang === 'ms' ? 'ms' : 'en';
    $$('[data-i18n]').forEach((el) => { el.textContent = tr(el.dataset.i18n); });
    $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', tr(el.dataset.i18nAria)));
    $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    renderRows(); paintHero(); paintBag(); paintGate();
    if (dlg.title.open) paintTitle();
    if (dlg.reader.open) paintReader();
    if (dlg.service.open) paintService();
    if (dlg.builder.open) paintBuilder();
    if (dlg.quiz.open) paintQuiz();
    if (dlg.search.open) paintSearch();
    if (rl.built) { paintReels(); Object.keys(rl.players).forEach((id) => { const p = rl.players[id]; p.o.lang = lang; if (!p.playing) p.draw(); }); }
    Object.values(hero.players).forEach((p) => { p.o.lang = lang; if (!p.playing) p.draw(); });
    if (theater) { theater.o.lang = lang; if (!theater.playing) theater.draw(); paintTheater(); }
    paintFull();
  }
  $$('.lang button').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.lang === 'ms' ? 'ms' : 'en'; store.set('vp.lang', lang); applyLang(); }));

  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (profile) $('#profileImg').src = profile.img;
  buildHero();
  applyLang();
  $('#bbInfo').classList.add('is-in');
  boot();
})();
