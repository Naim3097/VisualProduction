/* Visual Production — trailer engine.
 *
 * Plays a short film cut from still artwork: camera moves, light, texture, captions and a
 * synthesised score. Like js/film.js it is deterministic: renderFrame(film, ctx, t) paints the
 * frame at t seconds, so the billboard, the theatre player and an export all show the same cut.
 *
 * Two looks:
 *   paint  storybook paintings: slow camera, drifting light, fireflies at dusk
 *   ink    manga line art: hard cuts, speed lines, halftone, impact flashes
 *
 * The films themselves are defined at the bottom of this file. A film is 1280 x 720 unless it
 * sets its own w and h: the vertical reels in js/reels.js are 720 x 1280 and use this same engine.
 */
(function (global) {
  'use strict';

  let W = 1280, H = 720;                                                 // the frame of the film being painted
  const BAR = 62, LAYERS = {};
  const frame = (film) => { W = film.w || 1280; H = film.h || 720; };
  const layer = () => { const k = W + 'x' + H; return LAYERS[k] || (LAYERS[k] = makeCanvas(W, H)); };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const EASE = {
    linear: (x) => x,
    inout: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    out: (x) => 1 - Math.pow(1 - x, 3),
    in: (x) => x * x * x,
    smooth: (x) => x * x * (3 - 2 * x),
    back: (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2)
  };
  const hash = (n, s) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const noise = (x, s) => { const i = Math.floor(x), f = x - i; return lerp(hash(i, s), hash(i + 1, s), f * f * (3 - 2 * f)); };

  const FILMS = {};
  let GRAIN = null, DOT = null;

  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Could not load ' + src)); im.src = src; }); }
  function shared() {
    if (GRAIN) return;
    GRAIN = [0, 1, 2, 3].map((k) => {
      const c = makeCanvas(256, 256), x = c.getContext('2d'), d = x.createImageData(256, 256);
      for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (hash(i / 4, k + 1) - 0.5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0); return c;
    });
    DOT = makeCanvas(64, 64);
    const g = DOT.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }

  function define(id, def) {
    def.id = id;
    def.shots.forEach((s, i) => {
      const next = def.shots[i + 1];
      s.t0 = s.a - (s.xin || 0) / 2;
      s.t1 = next ? next.a + (next.xin || 0) / 2 : def.dur;
    });
    def.img = {}; def.ready = null; def.audio = null;
    FILMS[id] = def;
    return def;
  }
  function load(id, base) {
    const film = FILMS[id];
    if (film.ready) return film.ready;
    base = base || 'assets/';
    const files = {};
    film.shots.forEach((s) => { files[s.img] = true; });
    Object.values(film.extras || {}).forEach((f) => { files[f] = true; });
    (film.stickers || []).forEach((st) => { files[st.img] = true; });
    film.ready = Promise.all(Object.keys(files).map((f) => loadImage(base + f).then((im) => { film.img[f] = im; }))).then(() => { shared(); return film; });
    return film.ready;
  }
  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const wait = Promise.all([document.fonts.load('italic 400 46px Fraunces'), document.fonts.load('800 50px Archivo'), document.fonts.load('600 17px Figtree')]).catch(() => {});
    return Promise.race([wait, new Promise((r) => setTimeout(r, 2500))]);
  }

  /* ── camera ────────────────────────────────────────────── */
  function camAt(s, t) {
    const k = EASE[s.ease || 'inout'](seg(t, s.t0, s.t1));
    const cam = [lerp(s.from[0], s.to[0], k), lerp(s.from[1], s.to[1], k), lerp(s.from[2], s.to[2], k)];
    if (s.punch) cam[2] *= 1 + s.punch * (1 - EASE.out(seg(t, s.a, s.a + 0.35)));         // a zoom that lands on the cut
    return cam;
  }
  function drawCam(c, img, cam, dx, dy) {
    const iw = img.width, ih = img.height, sc = Math.max(W / iw, H / ih) * cam[2];
    const hw = W / (2 * sc), hh = H / (2 * sc);
    const cx = clamp(cam[0] * iw, Math.min(hw, iw / 2), Math.max(iw - hw, iw / 2)), cy = clamp(cam[1] * ih, Math.min(hh, ih / 2), Math.max(ih - hh, ih / 2));
    c.save(); c.translate(W / 2 + (dx || 0), H / 2 + (dy || 0)); c.scale(sc, sc); c.drawImage(img, -cx, -cy); c.restore();
    return { sc, cx, cy };
  }

  /* ── light and texture ─────────────────────────────────── */
  function wash(c, color, alpha, op) {
    if (alpha <= 0) return;
    c.save(); if (op) c.globalCompositeOperation = op; c.globalAlpha = clamp(alpha); c.fillStyle = color; c.fillRect(0, 0, W, H); c.restore();
  }
  function vignette(c, strength, inner) {
    const g = c.createRadialGradient(W / 2, H / 2, H * (inner || 0.42), W / 2, H / 2, H * 0.98);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + strength + ')');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function glow(c, x, y, r, rgb, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }
  function motes(c, t, count, seed, tint, size, speed) {                 // pollen by day, fireflies by dusk
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const life = (t * speed * (0.5 + hash(i, seed)) + hash(i, seed + 1)) % 1;
      const x = (hash(i, seed + 2) * W + Math.sin(t * 0.7 + i) * 40 + life * 60) % W;
      const y = H * (0.25 + hash(i, seed + 3) * 0.75) - life * 150;
      const a = Math.sin(life * Math.PI) * (0.35 + 0.65 * noise(t * 2.2 + i * 3.1, seed + 4));
      const s = size * (0.5 + hash(i, seed + 5));
      c.globalAlpha = clamp(a * 0.9);
      if (tint) { c.filter = 'none'; }
      c.drawImage(DOT, x - s, y - s, s * 2, s * 2);
    }
    c.restore();
    if (tint) wash(c, tint, 0, 'color');
  }
  function shafts(c, t, x, alpha) {                                      // soft sun shafts through the canopy
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(t * 0.35 + i * 1.7) * 28, w = 60 + i * 34, x0 = x + i * 120 - 240 + sway;
      const g = c.createLinearGradient(x0, 0, x0 + 220, H);
      g.addColorStop(0, 'rgba(255,244,200,' + (alpha * (0.5 + 0.5 * noise(t * 0.5 + i, 9))) + ')'); g.addColorStop(1, 'rgba(255,244,200,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x0, -10); c.lineTo(x0 + w, -10); c.lineTo(x0 + w + 300, H); c.lineTo(x0 + 190, H); c.closePath(); c.fill();
    }
    c.restore();
  }
  function speedLines(c, t, cx, cy, alpha, color) {                      // manga focus lines
    c.save(); c.translate(cx, cy); c.fillStyle = color || '#000'; c.globalAlpha = alpha;
    const f = Math.floor(t * 12);
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2 + hash(i, f) * 0.08, r0 = 250 + hash(i, f + 1) * 220, wdt = 0.006 + hash(i, f + 2) * 0.02;
      c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a - wdt) * 1600, Math.sin(a - wdt) * 1600); c.lineTo(Math.cos(a + wdt) * 1600, Math.sin(a + wdt) * 1600); c.closePath(); c.fill();
    }
    c.restore();
  }
  function streaks(c, t, alpha, color) {                                 // horizontal motion streaks
    c.save(); c.fillStyle = color || '#000'; const f = Math.floor(t * 14);
    for (let i = 0; i < 26; i++) {
      const y = hash(i, f) * H, len = 200 + hash(i, f + 1) * 700, x = hash(i, f + 2) * (W + len) - len;
      c.globalAlpha = alpha * (0.3 + 0.7 * hash(i, f + 3)); c.fillRect(x, y, len, 1.5 + hash(i, f + 4) * 3.5);
    }
    c.restore();
  }
  function halftone(c, alpha, color) {
    c.save(); c.fillStyle = color || '#000'; c.globalAlpha = alpha;
    for (let y = 0; y < H; y += 9) for (let x = (y / 9) % 2 ? 4.5 : 0; x < W; x += 9) {
      const k = clamp((x / W - 0.55) * 2.2) * clamp(1 - y / H * 0.4), r = 3.4 * k;
      if (r > 0.4) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
    }
    c.restore();
  }

  /* ── shots ─────────────────────────────────────────────── */
  function paintShot(c, film, s, t) {
    const img = film.img[s.img], u = seg(t, s.t0, s.t1), fx = s.fx || '';
    let dx = 0, dy = 0;
    if (s.shake) { const k = s.shake * (1 - EASE.out(seg(t, s.a, s.a + (s.shakeFor || 1.2)))); dx = (noise(t * 31, 5) - 0.5) * 60 * k; dy = (noise(t * 27, 6) - 0.5) * 44 * k; }
    c.fillStyle = film.look === 'ink' ? '#fff' : '#000'; c.fillRect(0, 0, W, H);
    drawCam(c, img, camAt(s, t), dx, dy);

    if (film.look === 'paint') {
      if (fx === 'day') { shafts(c, t, W * 0.42, 0.16); motes(c, t, 26, 11, null, 7, 0.05); glow(c, W * 0.5, -40, 620, '255,246,205', 0.22); }
      if (fx === 'dusk') { glow(c, W * (s.sun || 0.55), H * 0.34, 520, '255,170,80', 0.26); motes(c, t, 34, 21, null, 6, 0.04); wash(c, '#2a0f00', 0.1, 'multiply'); }
      if (fx === 'night') { wash(c, '#16234f', 0.5, 'multiply'); wash(c, '#0b1030', 0.18); motes(c, t, 46, 31, null, 6, 0.035); glow(c, W * 0.62, H * 0.2, 420, '160,190,255', 0.2); }
      if (fx === 'dawn') { shafts(c, t, W * 0.3, 0.22); glow(c, W * 0.25, H * 0.1, 640, '255,236,190', 0.3 * (0.6 + 0.4 * u)); motes(c, t, 20, 41, null, 6, 0.05); }
      if (fx === 'sly') { wash(c, '#23301a', 0.22 * u, 'multiply'); vignette(c, 0.35 + 0.3 * u, 0.3); }
      if (fx === 'alarm') { const hit = 1 - EASE.out(seg(t, s.a, s.a + 0.5)); wash(c, '#fff', hit * 0.75); streaks(c, t, 0.16 * (1 - u), '#fff'); }
      if (fx === 'calm') { glow(c, W * 0.5, H * 0.3, 700, '255,240,200', 0.2); motes(c, t, 22, 51, null, 7, 0.045); }
      if (fx === 'title') { wash(c, '#05080c', 0.46 * EASE.smooth(seg(t, s.a, s.a + 1.2))); motes(c, t, 30, 61, null, 7, 0.05); }
      vignette(c, 0.42);
    } else {
      wash(c, '#f4efe4', 1, 'multiply');                                 // paper
      if (fx === 'push') speedLines(c, t, W * 0.42, H * 0.46, 0.1 * u);
      if (fx === 'impact') { speedLines(c, t, W * 0.5, H * 0.56, 0.5); const hit = 1 - EASE.out(seg(t, s.a, s.a + 0.3)); wash(c, '#fff', hit); }
      if (fx === 'run') streaks(c, t, 0.5);
      if (fx === 'eyes') { vignette(c, 0.55 * u, 0.25); }
      if (fx === 'memory') { wash(c, '#f0d9a8', 0.5, 'multiply'); vignette(c, 0.5, 0.3); }
      halftone(c, 0.1);
      if (s.accent) {                                                    // one red stroke across the cut
        const k = EASE.out(seg(t, s.a, s.a + 0.45)), out = 1 - seg(t, s.a + 0.45, s.a + 0.9);
        c.save(); c.globalAlpha = out; c.fillStyle = '#d7202f'; c.translate(W / 2, H / 2); c.rotate(-0.12); c.fillRect(-W, -H * 0.62, 2 * W * k, 26); c.fillRect(W - 2 * W * k, H * 0.56, 2 * W, 14); c.restore();
      }
      vignette(c, 0.3);
    }
  }

  /* ── type ──────────────────────────────────────────────── */
  function caption(c, film, t, cap, text) {
    const loud = !!cap.loud, head = cap.kind === 'head', ink = film.look === 'ink', tall = H > W;
    const words = text.split(' '), out = seg(t, cap.b - 0.35, cap.b), y = (cap.y || (tall ? 0.66 : 0.86)) * H;
    const px = loud ? (tall ? 88 : 78) : head ? 70 : ink ? (tall ? 50 : 44) : (tall ? 52 : 46);
    c.save();
    c.font = loud || head ? '900 ' + px + 'px Archivo, "Arial Black", sans-serif' : ink ? 'italic 800 ' + px + 'px Archivo, "Arial Black", sans-serif' : 'italic ' + (tall ? 600 : 400) + ' ' + px + 'px Fraunces, Georgia, serif';
    c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const gap = c.measureText(' ').width * 1.05, widths = words.map((w) => c.measureText(w).width), max = W * (tall ? 0.74 : 0.94);
    const lines = [[]]; let run = 0;
    words.forEach((w, i) => { const add = (run ? gap : 0) + widths[i]; if (run && run + add > max) { lines.push([i]); run = widths[i]; } else { lines[lines.length - 1].push(i); run += add; } });
    lines.forEach((line, li) => {
      let x = (W - line.reduce((a, i) => a + widths[i], 0) - gap * (line.length - 1)) / 2;
      const ly = y - (lines.length - 1 - li) * px * 1.16;
      line.forEach((i) => {
        const p = EASE.out(clamp((t - cap.a - i * (loud ? 0.05 : 0.11)) / 0.5)), alpha = p * (1 - out);
        let dy = (1 - p) * 16, dx = 0;
        if (loud) { dx = (noise(t * 26 + i * 7.1, 11) - 0.5) * 12; dy += (noise(t * 22 + i * 3.7, 12) - 0.5) * 12; }
        if (alpha > 0) {
          c.globalAlpha = alpha;
          if (ink || loud || head) { c.strokeStyle = '#0a0a0c'; c.lineWidth = loud ? 14 : head ? 12 : 9; c.strokeText(words[i], x + dx, ly + dy); }
          else {
            c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 22; c.shadowOffsetY = 2;
            if (tall) { c.strokeStyle = 'rgba(10,10,12,0.66)'; c.lineWidth = 8; c.strokeText(words[i], x + dx, ly + dy); }   // a phone screen is read at arm's length
          }
          c.fillStyle = loud ? '#ffe45c' : '#ffffff'; c.fillText(words[i], x + dx, ly + dy);
        }
        x += widths[i] + gap;
      });
    });
    c.restore();
  }
  function wordCard(c, t, cap, lang) {                                   // a word that lands, then what it means
    const k = EASE.back(seg(t, cap.a, cap.a + 0.4)), out = 1 - seg(t, cap.b - 0.3, cap.b), y = (cap.y || 0.62) * H;
    let px = 118;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    c.font = '900 ' + px + 'px Archivo, "Arial Black", sans-serif';
    const wide = c.measureText(cap.word).width; if (wide > W * 0.74) { px = Math.floor(px * W * 0.74 / wide); c.font = '900 ' + px + 'px Archivo, "Arial Black", sans-serif'; }
    c.translate(W / 2, y); c.save(); c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); c.globalAlpha = clamp(k * 1.5) * out;
    c.strokeStyle = '#0a0a0c'; c.lineWidth = 16; c.strokeText(cap.word, 0, 0); c.fillStyle = '#ffe45c'; c.fillText(cap.word, 0, 0); c.restore();
    const a = EASE.out(seg(t, cap.a + 0.5, cap.a + 1.0)), means = cap.means[lang === 'ms' ? 1 : 0];
    c.globalAlpha = a * out; c.font = 'italic 600 56px Fraunces, Georgia, serif'; c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 22; c.shadowOffsetY = 2;
    c.strokeStyle = 'rgba(10,10,12,0.66)'; c.lineWidth = 8; c.strokeText(means, 0, 82 + (1 - a) * 12);
    c.fillStyle = '#fff'; c.fillText(means, 0, 82 + (1 - a) * 12);
    c.restore();
  }
  function endCard(c, film, t, lang) {
    const e = film.end; if (!e || t < e.a) return;
    const k = EASE.out(seg(t, e.a, e.a + 0.9)), logo = film.img[film.extras.logo];
    if (film.look === 'ink') { wash(c, '#0a0a0c', EASE.smooth(seg(t, e.a, e.a + 0.25))); halftone(c, 0.5 * k, '#d7202f'); }
    const lw = Math.min(W * (e.width || 0.6), logo.width), lh = lw * logo.height / logo.width, s = film.look === 'ink' ? EASE.back(clamp(k)) : 0.94 + 0.06 * k;
    c.save(); c.globalAlpha = clamp(k * 1.4); c.translate(W / 2, H * (e.y || 0.46)); c.scale(s, s);
    if (film.look === 'paint') { c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 30; c.shadowOffsetY = 4; }
    c.drawImage(logo, -lw / 2, -lh / 2, lw, lh); c.restore();
    if (film.look === 'ink') { const r = EASE.out(seg(t, e.a + 0.35, e.a + 0.9)); c.fillStyle = '#d7202f'; c.fillRect(W / 2 - 230 * r, H * (e.y || 0.46) + lh / 2 + 18, 460 * r, 8); }
    const line = e[lang] || e.en, a = EASE.out(seg(t, e.a + 0.7, e.a + 1.5));
    c.save(); c.globalAlpha = a; c.font = '700 ' + (H > W ? 27 : 21) + 'px Figtree, system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff';
    try { c.letterSpacing = (H > W ? 4 : 5) + 'px'; } catch (err) { /* older browsers */ }
    const fit = W * (H > W ? 0.74 : 0.9) / c.measureText(line.toUpperCase()).width; if (fit < 1) c.font = '700 ' + Math.floor((H > W ? 27 : 21) * fit) + 'px Figtree, system-ui, sans-serif';
    c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 14;
    c.fillText(line.toUpperCase(), W / 2, H * (e.y || 0.46) + lh / 2 + (H > W ? 92 : 76)); c.restore();
  }
  function stickers(c, film, t) {
    (film.stickers || []).forEach((st) => {
      if (t < st.a || t > st.b) return;
      const img = film.img[st.img], k = EASE.back(seg(t, st.a, st.a + 0.22)), out = 1 - seg(t, st.b - 0.2, st.b);
      const w = st.w * W, h = w * img.height / img.width;
      c.save(); c.globalAlpha = out; c.translate(st.x * W, st.y * H + (st.soft ? Math.sin(t * 2.2) * 10 : 0)); c.rotate((st.rot || 0) + (st.soft ? Math.sin(t * 1.3) * 0.03 : (noise(t * 20, 3) - 0.5) * 0.05)); c.scale(k, k);
      if (st.soft) { c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 36; c.shadowOffsetY = 16; }                // a cut-out floating over a painting
      else { c.shadowColor = '#0a0a0c'; c.shadowBlur = 0; c.shadowOffsetX = 5; c.shadowOffsetY = 5; }
      c.drawImage(img, -w / 2, -h / 2, w, h); c.restore();
    });
  }

  function renderFrame(film, c, t, o) {
    o = o || {};
    t = clamp(t, 0, film.dur - 0.0001);
    frame(film);
    c.setTransform(1, 0, 0, 1, 0, 0);
    let older = null, newer = null;
    for (const s of film.shots) if (t >= s.t0 && t < s.t1) { if (!older) older = s; else newer = s; }
    paintShot(c, film, older, t);
    if (newer) {
      const lx = layer().getContext('2d');
      paintShot(lx, film, newer, t);
      c.save(); c.globalAlpha = EASE.smooth(seg(t, newer.t0, newer.t0 + newer.xin)); c.drawImage(layer(), 0, 0); c.restore();
    }
    stickers(c, film, t);
    const lang = o.lang === 'ms' ? 'ms' : 'en';
    if (!o.clean) {                                                    // the billboard shows the picture only; the page sets the type
      for (const cap of film.captions) if (t >= cap.a && t < cap.b) { if (cap.word) wordCard(c, t, cap, lang); else caption(c, film, t, cap, cap[lang]); }
      endCard(c, film, t, lang);
    }
    const f = Math.floor(t * 24);
    c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = film.look === 'ink' ? 0.16 : 0.1;
    c.translate(-Math.floor(hash(f, 3) * 256), -Math.floor(hash(f, 4) * 256)); c.fillStyle = c.createPattern(GRAIN[f % GRAIN.length], 'repeat'); c.fillRect(0, 0, W + 256, H + 256);
    c.restore();
    wash(c, '#000', 1 - EASE.smooth(seg(t, 0, film.fadeIn || 0.7)));
    wash(c, '#000', EASE.smooth(seg(t, film.dur - (o.loop ? 0.35 : 0.6), film.dur)));
    if (o.bars) { c.fillStyle = '#000'; c.fillRect(0, 0, W, BAR); c.fillRect(0, H - BAR, W, BAR); }
  }

  /* ── the score: small synth voices rendered once per film ── */
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function voices(ctx, out) {
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return {
      pluck(t, note, gain, dur, type) {                                  // kalimba / music-box
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine'; o.frequency.value = midi(note); o2.type = 'sine'; o2.frequency.value = midi(note) * 3.01;
        const g2 = ctx.createGain(); g2.gain.value = 0.18;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 1.4));
        o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + (dur || 1.4) + 0.05); o2.stop(t + 0.3);
      },
      pad(t0, t1, notes, gain, type, cutoff) {
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff || 900; f.connect(out);
        notes.forEach((n, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'triangle'; o.frequency.value = midi(n); o.detune.value = (i % 2 ? 6 : -6);
          g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + Math.min(1.2, (t1 - t0) / 3)); g.gain.setValueAtTime(gain, t1 - Math.min(1, (t1 - t0) / 3)); g.gain.linearRampToValueAtTime(0.0001, t1);
          o.connect(g); g.connect(f); o.start(t0); o.stop(t1 + 0.05);
        });
      },
      kick(t, gain) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
        g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
      },
      hiss(t, dur, gain, freq, q, sweepTo) {                             // filtered noise: wind, crowd, snare
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 0.8;
        if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.5, dur * 0.4)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
      },
      tick(t, gain, freq) {
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = freq || 2500;
        g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.12);
      }
    };
  }
  function buildScore(film, sampleRate) {
    const OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    if (!OAC) return Promise.reject(new Error('No offline audio'));
    const sr = sampleRate || 44100, ctx = new OAC(2, Math.ceil(sr * film.dur), sr);
    const master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    // a light room: three feedback-free echoes
    [0.11, 0.23, 0.37].forEach((dl, i) => { const d = ctx.createDelay(1), g = ctx.createGain(); d.delayTime.value = dl; g.gain.value = 0.22 / (i + 1); master.connect(d); d.connect(g); g.connect(comp); });
    master.gain.setValueAtTime(0.0001, 0); master.gain.linearRampToValueAtTime(0.8, 0.5);
    master.gain.setValueAtTime(0.8, film.dur - 0.7); master.gain.linearRampToValueAtTime(0.0001, film.dur);
    film.score(voices(ctx, master), film);
    return ctx.startRendering();
  }

  /* ── playback ──────────────────────────────────────────── */
  let AC = null;
  function audioCtx() {
    const Ctor = global.AudioContext || global.webkitAudioContext;
    if (!Ctor) return null;
    if (!AC) AC = new Ctor();
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    return AC;
  }
  function ensureAudio(film) {                                         // call from a click or key handler
    if (!audioCtx()) return Promise.reject(new Error('This browser has no audio support.'));
    if (!film.audio) film.audio = buildScore(film, 44100).then((b) => { film.buffer = b; return b; });
    return film.audio;
  }

  class Player {
    constructor(canvas, id, opts) {
      this.film = FILMS[id]; this.DUR = this.film.dur;
      frame(this.film); this.canvas = canvas; canvas.width = W; canvas.height = H;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.o = Object.assign({ bars: false, loop: true, clean: false, lang: 'en' }, opts);
      this.t = 0; this.playing = false; this.muted = true;
      this.ontime = null; this.onend = null; this.onstate = null;
      this._raf = 0; this._last = 0; this._voice = null;
      this._tick = this._tick.bind(this);
    }
    draw() { renderFrame(this.film, this.ctx, this.t, this.o); if (this.ontime) this.ontime(this.t); }
    play() {
      if (this.playing) return;
      if (this.t >= this.DUR - 0.05) this.t = 0;
      this.playing = true; this._last = performance.now(); this._voiceOn();
      this._raf = requestAnimationFrame(this._tick);
      if (this.onstate) this.onstate();
    }
    pause() {
      if (!this.playing) return;
      this.playing = false; cancelAnimationFrame(this._raf); this._voiceOff();
      if (this.onstate) this.onstate();
    }
    seek(t) { this.t = clamp(t, 0, this.DUR - 0.001); if (this.playing) { this._last = performance.now(); this._voiceOn(); } this.draw(); }
    setMuted(muted) {
      this.muted = muted;
      if (muted) { this._voiceOff(); return Promise.resolve(); }
      return ensureAudio(this.film).then(() => { if (!this.muted && this.playing) this._voiceOn(); });
    }
    _voiceOn() {
      this._voiceOff();
      if (this.muted || !this.film.buffer || !AC) return;
      const src = AC.createBufferSource(), g = AC.createGain();
      src.buffer = this.film.buffer; src.loop = !!this.o.loop;
      g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.linearRampToValueAtTime(1, AC.currentTime + 0.06);
      src.connect(g); g.connect(AC.destination); src.start(0, this.t % this.DUR);
      this._voice = { src, g, t0: AC.currentTime - this.t };
    }
    _voiceOff() {
      const v = this._voice; if (!v) return; this._voice = null;
      try { v.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.02); v.src.stop(AC.currentTime + 0.12); } catch (e) { /* already stopped */ }
    }
    _tick(now) {
      if (!this.playing) return;
      if (this._voice && AC.state === 'running') this.t = AC.currentTime - this._voice.t0;                 // picture follows sound
      else this.t += Math.min(0.25, (now - this._last) / 1000);
      this._last = now;
      if (this.t >= this.DUR) {
        if (this.o.loop) { this.t = this.t % this.DUR; if (this._voice) this._voice.t0 += this.DUR; }
        else { this.t = this.DUR - 0.001; this.draw(); this.pause(); if (this.onend) this.onend(); return; }
      }
      this.draw();
      this._raf = requestAnimationFrame(this._tick);
    }
  }

  global.VPTrailer = { W: 1280, H: 720, FILMS, define, load, loadFonts, renderFrame, buildScore, ensureAudio, Player };

  /* ══ SAHABAT YANG SETIA — 30 seconds ═══════════════════════
   * cam = [focusX, focusY, zoom] in the picture; xin = cross-dissolve length. */
  define('sahabat', {
    dur: 30, look: 'paint',
    extras: { logo: 'sahabat/title-white.png' },
    shots: [
      { img: 'sahabat/wide-1.jpg', a: 0.0, fx: 'day', from: [0.30, 0.52, 1.50], to: [0.64, 0.56, 1.14], ease: 'inout' },
      { img: 'sahabat/wide-2.jpg', a: 3.7, fx: 'dusk', sun: 0.55, from: [0.28, 0.56, 1.42], to: [0.52, 0.46, 1.08], ease: 'out', xin: 0.8 },
      { img: 'sahabat/wide-3.jpg', a: 7.0, fx: 'dusk', sun: 0.9, from: [0.30, 0.68, 1.62], to: [0.56, 0.34, 1.24], ease: 'inout', xin: 0.7 },
      { img: 'sahabat/wide-4.jpg', a: 10.3, fx: 'night', from: [0.62, 0.30, 1.50], to: [0.36, 0.60, 1.52], ease: 'inout', xin: 0.9 },
      { img: 'sahabat/wide-5.jpg', a: 13.3, fx: 'dawn', from: [0.30, 0.28, 1.46], to: [0.82, 0.72, 1.78], ease: 'inout', xin: 0.9 },
      { img: 'sahabat/wide-6.jpg', a: 16.6, fx: 'sly', from: [0.32, 0.36, 1.22], to: [0.26, 0.58, 1.92], ease: 'inout', xin: 0.5 },
      { img: 'sahabat/wide-7.jpg', a: 20.1, fx: 'alarm', shake: 1, shakeFor: 1.5, punch: 0.25, from: [0.30, 0.50, 1.72], to: [0.60, 0.50, 1.14], ease: 'out' },
      { img: 'sahabat/wide-8.jpg', a: 23.6, fx: 'calm', from: [0.50, 0.52, 1.26], to: [0.50, 0.48, 1.06], ease: 'out', xin: 0.8 },
      { img: 'sahabat/wide-cover.jpg', a: 26.6, fx: 'title', from: [0.50, 0.56, 1.14], to: [0.50, 0.50, 1.02], ease: 'out', xin: 0.9 }
    ],
    captions: [
      { a: 0.7, b: 3.5, en: 'A cat. A rooster. Best friends.', ms: 'Seekor kucing. Seekor ayam. Sahabat baik.' },
      { a: 4.2, b: 6.8, en: 'Night is falling in the forest.', ms: 'Malam menjelang di dalam hutan.' },
      { a: 7.5, b: 10.1, en: 'One rests below. One rests above.', ms: 'Seekor di bawah. Seekor di atas.' },
      { a: 10.8, b: 13.1, en: '“We must be careful.”', ms: '“Kita mesti berhati-hati.”' },
      { a: 13.9, b: 16.4, en: 'At dawn, someone is listening.', ms: 'Menjelang pagi, ada yang mendengar.' },
      { a: 17.0, b: 19.9, en: '“Your voice is lovely. Crow again?”', ms: '“Suara kamu merdu. Berkokok lagi?”' },
      { a: 20.3, b: 22.6, en: '“Run, Tuah!”', ms: '“Lari, Tuah!”', loud: true, y: 0.9 },
      { a: 24.1, b: 26.5, en: 'A loyal friend watches over you.', ms: 'Sahabat yang setia sentiasa menjaga.' }
    ],
    end: { a: 27.1, y: 0.44, width: 0.74, en: 'A story about friendship and care', ms: 'Kisah persahabatan dan sikap berhati-hati' },
    score(v) {
      const P = [72, 74, 76, 79, 81, 84];                                // C major pentatonic, kalimba
      v.pad(0, 10.3, [48, 55, 64], 0.05, 'triangle', 700);
      [0.6, 1.0, 1.4, 2.0, 2.4, 2.8, 3.4].forEach((t, i) => v.pluck(t, P[[0, 2, 3, 2, 4, 3, 2][i]], 0.2, 1.6));
      [4.2, 4.9, 5.6, 6.3].forEach((t, i) => v.pluck(t, P[[3, 2, 1, 0][i]] - 12, 0.2, 2.2));
      [7.3, 7.7, 8.1, 8.9, 9.3].forEach((t, i) => v.pluck(t, P[[0, 1, 2, 4, 3][i]], 0.17, 1.8));
      v.pad(10.3, 13.4, [45, 52, 60], 0.06, 'sine', 500);                // night: a held breath
      [10.9, 11.7, 12.5].forEach((t, i) => v.pluck(t, [69, 64, 60][i], 0.14, 2.4));
      v.pad(13.3, 16.6, [48, 55, 64, 67], 0.05, 'triangle', 1100);       // dawn
      [13.5, 13.75, 14.0, 14.6].forEach((t, i) => v.pluck(t, [76, 79, 84, 88][i], 0.18, 1.2));
      v.pad(16.6, 20.1, [44, 51, 59], 0.07, 'sawtooth', 380);            // the civet: low and crooked
      for (let i = 0; i < 7; i++) v.pluck(16.9 + i * 0.44, [56, 59, 56, 62, 56, 59, 63][i], 0.13, 0.5, 'triangle');
      v.hiss(19.2, 0.9, 0.12, 400, 0.6, 3200);                           // the wind-up
      v.kick(20.1, 0.9); v.tick(20.1, 0.4, 1800); v.hiss(20.1, 0.5, 0.2, 1500, 0.4);
      for (let i = 0; i < 12; i++) { v.kick(20.4 + i * 0.25, 0.42); if (i % 2) v.tick(20.4 + i * 0.25 + 0.125, 0.12, 4000); v.pluck(20.4 + i * 0.25, [60, 63, 67, 70][i % 4], 0.1, 0.3, 'triangle'); }
      v.pad(23.6, 30, [48, 55, 60, 64], 0.07, 'triangle', 900);          // home again
      [24.0, 24.4, 24.8, 25.4, 25.8, 26.2].forEach((t, i) => v.pluck(t, P[[0, 2, 3, 4, 3, 2][i]], 0.2, 1.8));
      [27.1, 27.35, 27.6, 27.85, 28.3].forEach((t, i) => v.pluck(t, [72, 76, 79, 84, 88][i], 0.2, 2.6));
    }
  });

  /* ══ BUDAK BOLA — 18 second teaser ══════════════════════════ */
  define('budakbola', {
    dur: 18, look: 'ink',
    extras: { logo: 'budakbola/logo.png', tap: 'budakbola/sfx-tap.png' },
    shots: [
      { img: 'budakbola/wide-stadium.jpg', a: 0.0, fx: 'push', from: [0.50, 0.50, 1.00], to: [0.40, 0.42, 1.55], ease: 'in' },
      { img: 'budakbola/detail-boot.jpg', a: 4.6, fx: 'impact', shake: 1, shakeFor: 0.7, punch: 0.4, accent: true, from: [0.52, 0.56, 1.10], to: [0.56, 0.60, 1.26], ease: 'out' },
      { img: 'budakbola/detail-dribble.jpg', a: 5.9, fx: 'run', from: [0.26, 0.50, 1.30], to: [0.70, 0.46, 1.30], ease: 'inout' },
      { img: 'budakbola/panel-3-eyes.jpg', a: 8.6, fx: 'eyes', punch: 0.12, from: [0.52, 0.26, 1.34], to: [0.56, 0.24, 1.72], ease: 'linear' },
      { img: 'budakbola/detail-kampung.jpg', a: 11.5, fx: 'memory', from: [0.50, 0.50, 1.04], to: [0.42, 0.56, 1.30], ease: 'out', xin: 1.0 },
      { img: 'budakbola/panel-1-stadium.jpg', a: 14.5, fx: 'impact', accent: true, from: [0.42, 0.44, 1.6], to: [0.42, 0.44, 1.7], ease: 'linear' }
    ],
    stickers: [{ img: 'budakbola/sfx-tap.png', a: 4.62, b: 5.85, x: 0.3, y: 0.3, w: 0.3, rot: -0.14 }],
    captions: [
      { a: 1.3, b: 4.4, en: '“This is the future of our nation!”', ms: '“Inilah pemain masa depan negara kita!”' },
      { a: 6.2, b: 8.4, en: 'Mokhtar beats another one!', ms: 'Mokhtar melepasi seorang lagi!', y: 0.9 },
      { a: 9.2, b: 11.4, en: 'Before the roar of the stadium…', ms: 'Sebelum sorakan stadium…', y: 0.9 },
      { a: 12.1, b: 14.3, en: '…there was a boy, and a ball.', ms: '…ada seorang budak, dan sebiji bola.', y: 0.9 }
    ],
    end: { a: 14.6, y: 0.44, width: 0.6, en: 'Manga · In production', ms: 'Manga · Dalam pembikinan' },
    score(v) {
      v.hiss(0, 4.8, 0.2, 900, 0.4, 1500);                               // the crowd, rising
      v.hiss(0.6, 4.2, 0.1, 2400, 0.7);
      for (let i = 0; i < 8; i++) v.kick(0.9 + i * 0.5, 0.35 + i * 0.05); // stamping feet
      v.pad(0.5, 4.6, [38, 45], 0.07, 'sawtooth', 300);
      v.tick(4.6, 0.9, 900); v.kick(4.6, 1.0); v.hiss(4.6, 0.4, 0.3, 2000, 0.3);   // TAP
      for (let i = 0; i < 20; i++) { const t = 5.9 + i * 0.135; if (i % 2 === 0) v.kick(t, 0.5); v.tick(t, i % 4 === 2 ? 0.3 : 0.1, 5000); }
      [5.9, 6.44, 6.98, 7.52, 8.06].forEach((t, i) => v.pluck(t, [50, 50, 53, 55, 57][i], 0.2, 0.5, 'sawtooth'));
      v.hiss(5.9, 2.7, 0.16, 1200, 0.4);
      v.pad(8.6, 11.6, [38, 45, 50], 0.08, 'sine', 400);                 // inside his head: heartbeat
      [8.8, 9.05, 9.9, 10.15, 10.9, 11.1].forEach((t, i) => v.kick(t, i % 2 ? 0.45 : 0.75));
      v.pad(11.5, 14.6, [50, 57, 62, 66], 0.07, 'triangle', 1200);       // the kampung field
      [11.9, 12.3, 12.7, 13.3, 13.7].forEach((t, i) => v.pluck(t, [74, 78, 81, 78, 86][i], 0.16, 1.6));
      v.hiss(13.6, 1.0, 0.16, 500, 0.5, 3500);
      v.kick(14.5, 1.0); v.tick(14.5, 0.6, 1500); v.hiss(14.5, 2.6, 0.24, 1100, 0.3);
      v.pad(14.5, 18, [38, 45, 50, 57], 0.1, 'sawtooth', 700);
      [14.5, 15.0, 15.5].forEach((t) => v.kick(t, 0.8));
    }
  });
})(window);
