/* YUSUF: A Journey of Courage — the 15-second synopsis film.
 *
 * A deterministic canvas film. renderFrame(ctx, t, opts) paints the frame at
 * t seconds, so the same code drives the billboard, the theatre player and the
 * frame-by-frame video export. The score is synthesised with Web Audio.
 *
 * Three acts in fifteen seconds:
 *   I   0.0–3.3   His world       warm light, slow dissolves, a music box
 *   II  3.3–6.6   Too loud        hard cuts, shake, colour tearing, then silence
 *   III 6.6–15.0  Another voice   the imagination opens, the held breath, the release
 */
(function (global) {
  'use strict';

  const W = 1280, H = 720, DUR = 15, BAR = 62;

  /* ── maths ─────────────────────────────────────────────── */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const mod = (v, m) => ((v % m) + m) % m;
  const EASE = {
    linear: (x) => x,
    inout: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    out: (x) => 1 - Math.pow(1 - x, 3),
    in: (x) => x * x * x,
    smooth: (x) => x * x * (3 - 2 * x)
  };
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (n, s) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const noise = (x, s) => { const i = Math.floor(x), f = x - i; return lerp(hash(i, s), hash(i + 1, s), f * f * (3 - 2 * f)); };

  /* ── the cut ───────────────────────────────────────────── */
  // cam = [focusX, focusY, scale, rotation°], focus in image-normalised coordinates.
  // xin = cross-dissolve length centred on the cut; iris = reveal from a point of the previous shot.
  const SHOTS = [
    { id: 's01', a: 0.00, fx: 'morning', light: [0.04, 0.28], from: [0.50, 0.50, 1.03, 0], to: [0.49, 0.54, 1.20, 0], ease: 'out' },
    { id: 's02', a: 1.90, fx: 'morning', light: [0.96, 0.10], from: [0.40, 0.62, 1.26, 0], to: [0.62, 0.42, 1.12, 0], ease: 'inout', xin: 0.5 },
    { id: 's03', a: 3.30, fx: 'day', from: [0.50, 0.46, 1.20, 0], to: [0.50, 0.50, 1.06, 0], ease: 'out' },
    { id: 's04', a: 3.95, fx: 'overload', from: [0.50, 0.50, 1.05, 0], to: [0.50, 0.58, 1.36, 0], ease: 'in' },
    { id: 's06', a: 5.20, fx: 'withdraw', from: [0.56, 0.48, 1.02, 0], to: [0.62, 0.50, 1.16, 0], ease: 'linear' },
    { id: 's07', a: 6.60, fx: 'cosmos', from: [0.54, 0.46, 1.45, -3], to: [0.52, 0.50, 1.08, 1.2], ease: 'out', iris: 0.55 },
    { id: 's08', a: 8.30, fx: 'warm', light: [0.95, 0.12], from: [0.46, 0.48, 1.04, 0], to: [0.58, 0.60, 1.22, 0], ease: 'inout', xin: 0.45 },
    { id: 's10', a: 9.40, fx: 'tension', from: [0.50, 0.50, 1.00, 0], to: [0.50, 0.48, 1.14, 0], ease: 'linear' },
    { id: 's11', a: 9.95, fx: 'tension', from: [0.50, 0.44, 1.10, 0], to: [0.50, 0.40, 1.24, 0], ease: 'linear' },
    { id: 's12', a: 10.50, fx: 'grip', from: [0.40, 0.52, 1.05, 0], to: [0.36, 0.54, 1.22, 0], ease: 'linear' },
    { id: 's13', a: 11.10, fx: 'release', from: [0.36, 0.48, 1.24, 0], to: [0.60, 0.50, 1.08, 0], ease: 'out' },
    { id: 's14', a: 12.20, fx: 'warm', light: [0.60, 0.05], from: [0.52, 0.50, 1.08, 0], to: [0.44, 0.52, 1.18, 0], ease: 'inout', xin: 0.35 },
    { id: 's15', a: 13.00, fx: 'night', from: [0.50, 0.70, 1.32, 0], to: [0.50, 0.46, 1.02, 0], ease: 'out', xin: 0.55 }
  ];
  SHOTS.forEach((s, i) => {
    const next = SHOTS[i + 1];
    s.t0 = s.a - (s.xin || 0) / 2;
    s.t1 = next ? next.a + (next.iris || (next.xin || 0) / 2) : DUR;
  });
  const INSERT = { id: 's05', a: 4.55, b: 4.78 };           // the stare, inside the overload
  const HEARTBEATS = [9.42, 9.62, 9.97, 10.17, 10.52, 10.72];
  const KILAT_IN_S06 = [0.62, 0.60];                        // where the imagination opens from

  const CAPTIONS = [
    { a: 0.55, b: 3.15, en: 'Yusuf has a universe inside him.', ms: 'Dalam diri Yusuf, ada sebuah semesta.' },
    { a: 4.02, b: 5.18, en: 'But the world is too loud.', ms: 'Tetapi dunia terlalu bising.', loud: true },
    { a: 6.95, b: 9.25, en: 'So he found another way to speak.', ms: 'Lalu dia temui cara lain untuk bersuara.' },
    { a: 11.30, b: 12.95, en: 'And the world learned to listen.', ms: 'Dan dunia pun belajar mendengar.' }
  ];
  const SLATE = { en: 'THE ILLUSTRATED E-BOOK', ms: 'E-BUKU BERGAMBAR' };

  /* ── assets ────────────────────────────────────────────── */
  const IMG = {}, GLOW = {};

  // Optional animated footage. setFootage({ s01: { el, in, rate, cam, kilat } }) swaps a shot's still for a
  // video clip (or a sharper still). Nothing is set on the site; tools/export.html sets it for the animated cut.
  const FOOTAGE = {}, LIVEGLOW = {};
  const isVideo = (el) => !!el && typeof el.videoWidth === 'number';
  function setFootage(map) {
    Object.keys(FOOTAGE).forEach((k) => delete FOOTAGE[k]);
    Object.keys(map || {}).forEach((id) => {
      const f = Object.assign({ in: 0, rate: 1 }, map[id]);
      if (isVideo(f.el)) { f.el.width = f.el.videoWidth; f.el.height = f.el.videoHeight; }
      FOOTAGE[id] = f;
    });
  }
  const pic = (id) => (FOOTAGE[id] ? FOOTAGE[id].el : IMG[id]);
  const kilatIn = (id) => (FOOTAGE[id] && FOOTAGE[id].kilat) || KILAT_IN_S06;
  function footageFrame(s, t, fps) {                        // which frame of the clip shows at film time t
    const f = FOOTAGE[s.id], last = Math.max(0, Math.floor(f.el.duration * fps) - 1);
    return clamp(Math.round((f.in + Math.max(0, t - s.t0) * f.rate) * fps), 0, last);
  }
  // Move every clip that is on screen at t to its frame. Await this before renderFrame when footage is set.
  function seekFootage(t, fps) {
    fps = fps || 24;
    t = clamp(t, 0, DUR - 0.0001);
    const jobs = [];
    for (const s of SHOTS) {
      const f = FOOTAGE[s.id];
      if (!f || !isVideo(f.el) || t < s.t0 || t >= s.t1) continue;
      const target = (footageFrame(s, t, fps) + 0.5) / fps;
      if (Math.abs(f.el.currentTime - target) < 1e-4) continue;
      jobs.push(new Promise((res) => { f.el.addEventListener('seeked', () => res(), { once: true }); f.el.currentTime = target; }));
    }
    return Promise.all(jobs);
  }
  function glowSrc(id) {
    const f = FOOTAGE[id];
    if (!f) return GLOW[id];
    if (!isVideo(f.el)) return f.glow || (f.glow = glowOf(f.el));
    const g = LIVEGLOW[id] || (LIVEGLOW[id] = { key: -1, canvas: null });
    if (g.key !== f.el.currentTime) { g.canvas = glowOf(f.el); g.key = f.el.currentTime; }
    return g.canvas;
  }
  let LOGO = null, SPRITE = null, GRAIN = null, LAYER = null, TMP = null, ready = null;

  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function loadImage(src) {
    return new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => rej(new Error('Could not load ' + src)); im.src = src; });
  }
  function softDot(rgb) {
    const c = makeCanvas(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.35, 'rgba(' + rgb + ',0.45)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  }
  function starSprite() {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    x.translate(64, 64);
    const core = x.createRadialGradient(0, 0, 0, 0, 0, 26);
    core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(0.3, 'rgba(255,240,200,0.55)'); core.addColorStop(1, 'rgba(255,220,160,0)');
    x.fillStyle = core; x.fillRect(-64, -64, 128, 128);
    for (let k = 0; k < 2; k++) {
      const g = x.createLinearGradient(-62, 0, 62, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(-62, 0); x.quadraticCurveTo(0, -3.2, 62, 0); x.quadraticCurveTo(0, 3.2, -62, 0); x.fill();
      x.rotate(Math.PI / 2);
    }
    return c;
  }
  function grainTiles() {
    const tiles = [];
    for (let k = 0; k < 4; k++) {
      const c = makeCanvas(256, 256), x = c.getContext('2d'), d = x.createImageData(256, 256), r = rng(900 + k);
      for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0); tiles.push(c);
    }
    return tiles;
  }
  function glowOf(img) {
    // a small, blurred copy; scaled back up it reads as bloom
    const a = makeCanvas(320, 180), ax = a.getContext('2d');
    ax.drawImage(img, 0, 0, 320, 180);
    const b = makeCanvas(320, 180), bx = b.getContext('2d');
    if ('filter' in bx) { bx.filter = 'blur(7px) brightness(1.08)'; bx.drawImage(a, -8, -4.5, 336, 189); bx.filter = 'none'; }
    else { const s = makeCanvas(64, 36); s.getContext('2d').drawImage(a, 0, 0, 64, 36); bx.drawImage(s, 0, 0, 320, 180); }
    return b;
  }

  function load(base) {
    if (ready) return ready;
    base = base || 'assets/';
    const ids = SHOTS.map((s) => s.id).concat(INSERT.id);
    ready = Promise.all(ids.map((id) => loadImage(base + 'story/' + id + '.jpg').then((im) => { IMG[id] = im; GLOW[id] = glowOf(im); }))
      .concat(loadImage(base + 'logo/yusuf-logo.webp').then((im) => { LOGO = im; })))
      .then(() => {
        SPRITE = { warm: softDot('255,214,150'), blue: softDot('150,214,255'), white: softDot('255,255,255'), star: starSprite() };
        GRAIN = grainTiles();
        LAYER = makeCanvas(W, H); TMP = makeCanvas(W, H);
        return true;
      });
    return ready;
  }
  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const wait = Promise.all([
      document.fonts.load('italic 400 46px Fraunces'),
      document.fonts.load('800 50px "Bricolage Grotesque"'),
      document.fonts.load('600 17px Figtree')
    ]).catch(() => {});
    return Promise.race([wait, new Promise((r) => setTimeout(r, 2500))]);
  }

  /* ── camera ────────────────────────────────────────────── */
  function camAt(s, t) {
    const m = (FOOTAGE[s.id] && FOOTAGE[s.id].cam) || s;
    const k = EASE[m.ease || 'inout'](seg(t, s.t0, s.t1));
    return [lerp(m.from[0], m.to[0], k), lerp(m.from[1], m.to[1], k), lerp(m.from[2], m.to[2], k), lerp(m.from[3] || 0, m.to[3] || 0, k)];
  }
  function camXf(img, cam) {
    const iw = img.width, ih = img.height, sc = Math.max(W / iw, H / ih) * cam[2], rad = (cam[3] || 0) * Math.PI / 180;
    const hw = W / (2 * sc), hh = H / (2 * sc), co = Math.abs(Math.cos(rad)), si = Math.abs(Math.sin(rad));
    const ex = Math.min(iw / 2, co * hw + si * hh), ey = Math.min(ih / 2, si * hw + co * hh);
    return { sc, rad, cx: clamp(cam[0] * iw, ex, iw - ex), cy: clamp(cam[1] * ih, ey, ih - ey) };
  }
  function drawCam(c, img, cam, alpha) {
    const xf = camXf(img, cam);
    c.save();
    if (alpha != null) c.globalAlpha = alpha;
    c.translate(W / 2, H / 2); c.rotate(xf.rad); c.scale(xf.sc, xf.sc);
    c.drawImage(img, -xf.cx, -xf.cy);
    c.restore();
    return xf;
  }
  function toScreen(xf, img, nx, ny) {
    const dx = (nx * img.width - xf.cx) * xf.sc, dy = (ny * img.height - xf.cy) * xf.sc, co = Math.cos(xf.rad), si = Math.sin(xf.rad);
    return [W / 2 + dx * co - dy * si, H / 2 + dx * si + dy * co];
  }

  /* ── light and texture ─────────────────────────────────── */
  function bloom(c, id, cam, amount) {
    if (amount <= 0) return;
    c.save(); c.globalCompositeOperation = 'screen'; drawCam(c, glowSrc(id), cam, amount); c.restore();
  }
  function glowAt(c, x, y, r, rgb, alpha, op) {
    if (alpha <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')'); g.addColorStop(0.5, 'rgba(' + rgb + ',' + alpha * 0.35 + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.save(); c.globalCompositeOperation = op || 'screen'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }
  function wash(c, color, alpha, op) {
    if (alpha <= 0) return;
    c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = op || 'source-over'; c.fillStyle = color; c.fillRect(0, 0, W, H); c.restore();
  }
  const desat = (c, amount) => wash(c, '#808080', amount, 'saturation');
  function vignette(c, strength, cx, cy, inner, outer) {
    if (strength <= 0) return;
    cx = cx == null ? W / 2 : cx; cy = cy == null ? H / 2 : cy;
    const g = c.createRadialGradient(cx, cy, inner == null ? 300 : inner, cx, cy, outer == null ? 860 : outer);
    g.addColorStop(0, 'rgba(2,4,14,0)'); g.addColorStop(1, 'rgba(2,4,14,' + strength + ')');
    c.save(); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }

  const DUST = Array.from({ length: 44 }, (_, i) => { const r = rng(1000 + i); return { x: r() * W, y: r() * H, vx: 5 + r() * 16, vy: -(3 + r() * 11), sz: 4 + r() * 12, a: 0.12 + r() * 0.4, f: 0.4 + r() * 1.3, ph: r() * 6.28 }; });
  function dust(c, t, sprite, amount) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const d of DUST) {
      const x = mod(d.x + d.vx * t + Math.sin(t * d.f + d.ph) * 14, W + 40) - 20;
      const y = mod(d.y + d.vy * t + Math.cos(t * d.f * 0.8 + d.ph) * 10, H + 40) - 20;
      c.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(t * d.f * 2.3 + d.ph)) * amount;
      c.drawImage(sprite, x - d.sz / 2, y - d.sz / 2, d.sz, d.sz);
    }
    c.restore();
  }
  const STREAKS = Array.from({ length: 96 }, (_, i) => { const r = rng(5000 + i); return { ang: r() * Math.PI * 2, d0: r() * 780, sp: 200 + r() * 560, len: 0.03 + r() * 0.06, a: 0.25 + r() * 0.6, w: 1 + r() * 2.4, tone: r() }; });
  function streaks(c, time, k) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const cx = W * 0.52, cy = H * 0.5;
    for (const s of STREAKS) {
      const d = mod(s.d0 + s.sp * time * (0.3 + 0.7 * k), 800);
      const fade = clamp(d / 170) * (1 - clamp((d - 640) / 160));
      const l = s.len * s.sp * (0.2 + k);
      c.globalAlpha = s.a * fade * (0.3 + 0.7 * k);
      c.strokeStyle = s.tone < 0.33 ? '#fff3c4' : s.tone < 0.66 ? '#bfe6ff' : '#ffffff';
      c.lineWidth = s.w;
      c.beginPath();
      c.moveTo(cx + Math.cos(s.ang) * (d - l), cy + Math.sin(s.ang) * (d - l) * 0.62);
      c.lineTo(cx + Math.cos(s.ang) * d, cy + Math.sin(s.ang) * d * 0.62);
      c.stroke();
    }
    c.restore();
  }
  function star(c, x, y, size, alpha) {
    if (alpha <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha; c.drawImage(SPRITE.star, x - size / 2, y - size / 2, size, size); c.restore();
  }
  const pulse = (t) => { let v = 0; for (const hb of HEARTBEATS) if (t >= hb) v += Math.exp(-(t - hb) * 15); return Math.min(1, v); };

  /* ── the shots ─────────────────────────────────────────── */
  const PAINT = {
    morning(c, s, t, cam) {
      const img = pic(s.id);
      drawCam(c, img, cam); bloom(c, s.id, cam, 0.24);
      glowAt(c, s.light[0] * W, s.light[1] * H, 820, '255,186,104', 0.2 + 0.06 * Math.sin(t * 1.3));
      dust(c, t, SPRITE.warm, 1);
      return 0.36;
    },
    day(c, s, t, cam) {
      drawCam(c, pic(s.id), cam); bloom(c, s.id, cam, 0.2);
      glowAt(c, W * 0.74, H * 0.06, 640, '214,236,255', 0.16);
      return 0.3;
    },
    warm(c, s, t, cam) {
      drawCam(c, pic(s.id), cam); bloom(c, s.id, cam, 0.24);
      glowAt(c, s.light[0] * W, s.light[1] * H, 760, '255,206,140', 0.18);
      dust(c, t, SPRITE.warm, 0.55);
      return 0.34;
    },
    overload(c, s, t, cam) {
      const k = EASE.in(seg(t, s.a, s.t1)), ins = t >= INSERT.a && t < INSERT.b;
      const img = ins ? IMG[INSERT.id] : pic(s.id);
      const base = ins ? [0.30, 0.46, 1.34 + 0.12 * seg(t, INSERT.a, INSERT.b), 0] : cam.slice();
      const shake = 0.0016 + 0.0105 * k;                       // in image-normalised units
      base[0] += (noise(t * 31, 1) - 0.5) * 2 * shake;
      base[1] += (noise(t * 27, 2) - 0.5) * 2 * shake;
      base[2] *= 1 + 0.035 * k * (0.5 + 0.5 * Math.sin(t * 38));
      const tear = (0.0012 + 0.012 * k) * (ins ? 1.5 : 1);     // colour channels pull apart
      const tx = TMP.getContext('2d');
      c.save(); c.globalCompositeOperation = 'lighter';
      [['#ff0000', -tear], ['#00ff00', 0], ['#0000ff', tear]].forEach(([col, off]) => {
        tx.globalCompositeOperation = 'source-over'; tx.globalAlpha = 1;
        drawCam(tx, img, [base[0] + off, base[1], base[2] + Math.abs(off) * 2, 0]);
        tx.globalCompositeOperation = 'multiply'; tx.fillStyle = col; tx.fillRect(0, 0, W, H);
        c.drawImage(TMP, 0, 0);
      });
      c.restore();
      wash(c, '#ffffff', 0.05 + 0.2 * k + 0.05 * k * noise(t * 17, 5), 'overlay');
      // the room pressing in: rings of sound from both sides
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffffff';
      for (let side = 0; side < 2; side++) {
        const ox = side ? W + 60 : -60, oy = H * (side ? 0.54 : 0.44);
        for (let i = 0; i < 6; i++) {
          const r = mod((t - s.a) * 460 + i * 105, 630);
          c.globalAlpha = k * 0.42 * (1 - r / 630); c.lineWidth = 2 + 5 * (1 - r / 630);
          c.beginPath(); c.arc(ox, oy, r + 40, 0, Math.PI * 2); c.stroke();
        }
      }
      c.restore();
      return 0.3 + 0.4 * k;
    },
    withdraw(c, s, t, cam) {
      const img = pic(s.id), p = seg(t, s.a, s.a + 1.4), xf = drawCam(c, img, cam), at = kilatIn(s.id);
      const own = FOOTAGE[s.id] ? 0.4 : 1;                      // animated footage already lights Kilat itself
      desat(c, 0.34); wash(c, '#05081c', 0.34);
      const k = toScreen(xf, img, at[0], at[1]);
      vignette(c, 0.93, k[0], k[1] - 50, lerp(420, 150, EASE.inout(p)), lerp(980, 560, EASE.inout(p)));
      const wake = EASE.in(seg(t, s.a + 0.8, s.a + 1.4));       // Kilat begins to glow
      glowAt(c, k[0], k[1], lerp(50, 230, wake), '110,200,255', 0.62 * wake * own);
      star(c, k[0], k[1], 40 + 170 * wake, wake * (own < 1 ? 0.7 : 1));
      return 0;
    },
    cosmos(c, s, t, cam) {
      const settle = EASE.out(seg(t, s.a, s.a + 1.2));
      drawCam(c, pic(s.id), cam); bloom(c, s.id, cam, 0.36 - 0.12 * settle);
      streaks(c, t - s.a, (1 - 0.72 * settle) * (FOOTAGE[s.id] ? 0.7 : 1));
      dust(c, t * 1.6, SPRITE.blue, 0.7);
      return 0.22;
    },
    tension(c, s, t, cam) {
      const b = pulse(t), cm = cam.slice();
      cm[0] += (noise(t * 9, 21) - 0.5) * 0.004; cm[1] += (noise(t * 8, 22) - 0.5) * 0.004; cm[2] *= 1 + 0.02 * b;
      drawCam(c, pic(s.id), cm); bloom(c, s.id, cm, 0.12);
      desat(c, 0.22); wash(c, '#0c1440', 0.22, 'multiply');
      return 0.58 + 0.14 * b;
    },
    grip(c, s, t, cam) {
      const b = pulse(t), cm = cam.slice(); cm[2] *= 1 + 0.028 * b;
      drawCam(c, pic(s.id), cm); bloom(c, s.id, cm, 0.14);
      desat(c, 0.16); wash(c, '#0c1440', 0.18, 'multiply');
      wash(c, '#000000', 0.5 * EASE.in(seg(t, s.t1 - 0.2, s.t1)));   // the breath before
      return 0.62 + 0.16 * b;
    },
    release(c, s, t, cam) {
      const img = pic(s.id), flash = 1 - EASE.out(seg(t, s.a, s.a + 0.7)), xf = drawCam(c, img, cam);
      bloom(c, s.id, cam, 0.26 + 0.45 * flash);
      const p = toScreen(xf, img, 0.72, 0.48);
      glowAt(c, p[0], p[1], 520, '255,214,140', 0.26 + 0.3 * flash);
      [[0.63, 0.33, 0], [0.80, 0.30, 1.7], [0.84, 0.62, 3.1], [0.60, 0.66, 4.4]].forEach(([nx, ny, ph]) => {
        const q = toScreen(xf, img, nx, ny); star(c, q[0], q[1], 70, 0.25 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 7 + ph), 2));
      });
      dust(c, t, SPRITE.warm, 0.8);
      wash(c, '#fff0d2', 0.82 * flash, 'screen');
      return 0.3;
    },
    night(c, s, t, cam) {
      const img = pic(s.id), xf = drawCam(c, img, cam); bloom(c, s.id, cam, 0.22);
      [[0.09, 0.09, 0.3], [0.145, 0.28, 1.4], [0.265, 0.17, 2.6], [0.525, 0.07, 3.3], [0.715, 0.175, 4.1], [0.9, 0.06, 5.2], [0.89, 0.37, 0.9], [0.355, 0.075, 2.1]].forEach(([nx, ny, ph]) => {
        const q = toScreen(xf, img, nx, ny); star(c, q[0], q[1], 84, 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * 5.2 + ph * 2), 2));
      });
      const m = seg(t, 13.55, 14.2);                            // a wish crosses the sky
      if (m > 0 && m < 1) {
        const e = EASE.out(m), x = lerp(W * 0.16, W * 0.5, e), y = lerp(H * 0.14, H * 0.3, e), a = Math.sin(m * Math.PI);
        const g = c.createLinearGradient(x - 190, y - 86, x, y);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,246,214,' + 0.9 * a + ')');
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = g; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - 190, y - 86); c.lineTo(x, y); c.stroke(); c.restore();
        star(c, x, y, 64, a);
      }
      return 0.4;
    }
  };

  function paintShot(c, s, t) {
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const v = PAINT[s.fx](c, s, t, camAt(s, t));
    vignette(c, v);
  }

  /* ── words ─────────────────────────────────────────────── */
  function caption(c, t, cap, text, y) {
    const words = text.split(' '), out = seg(t, cap.b - 0.4, cap.b);
    c.save();
    c.font = cap.loud ? '800 52px "Bricolage Grotesque", "Arial Black", sans-serif' : 'italic 400 47px Fraunces, Georgia, serif';
    c.textBaseline = 'alphabetic';
    const gap = c.measureText(' ').width * (cap.loud ? 1.25 : 1.05), widths = words.map((w) => c.measureText(w).width);
    let x = (W - widths.reduce((a, b) => a + b, 0) - gap * (words.length - 1)) / 2;
    for (let i = 0; i < words.length; i++) {
      const p = EASE.out(clamp((t - cap.a - i * (cap.loud ? 0.07 : 0.12)) / 0.55)), alpha = p * (1 - out);
      let dx = 0, dy = (1 - p) * 16;
      if (cap.loud) { dx = (noise(t * 24 + i * 7.1, 11) - 0.5) * 10; dy += (noise(t * 21 + i * 3.7, 12) - 0.5) * 10; }
      if (alpha > 0) {
        if (cap.loud) {
          c.shadowColor = 'transparent'; c.globalAlpha = alpha * 0.75;
          c.fillStyle = '#ff3d6e'; c.fillText(words[i], x + dx - 5, y + dy);
          c.fillStyle = '#35d6ff'; c.fillText(words[i], x + dx + 5, y + dy);
        }
        c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 24; c.shadowOffsetY = 2;
        c.globalAlpha = alpha; c.fillStyle = '#ffffff'; c.fillText(words[i], x + dx, y + dy);
      }
      x += widths[i] + gap;
    }
    c.restore();
  }
  function titles(c, t, lang, o) {
    const scrim = c.createLinearGradient(0, H * 0.56, 0, H);
    scrim.addColorStop(0, 'rgba(0,0,0,0)'); scrim.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = scrim; c.fillRect(0, H * 0.56, W, H * 0.44);
    for (const cap of CAPTIONS) if (t >= cap.a && t < cap.b) caption(c, t, cap, cap[lang] || cap.en, H - BAR - 46);
    const p = seg(t, 13.7, 14.55);
    if (p > 0 && LOGO) {
      const e = EASE.out(p), w = 430 * (1.08 - 0.08 * e), h = w * LOGO.height / LOGO.width;
      glowAt(c, W / 2, 168, 400, '70,160,255', 0.34 * e);
      if (o.bars) { c.fillStyle = '#000'; c.fillRect(0, 0, W, BAR); }   // keep the glow off the letterbox bar
      c.save(); c.globalAlpha = e; c.shadowColor = 'rgba(0,10,40,0.7)'; c.shadowBlur = 30;
      c.drawImage(LOGO, (W - w) / 2, 168 - h / 2, w, h); c.restore();
      const q = EASE.out(seg(t, 14.2, 14.8));
      if (q > 0) {
        c.save(); c.globalAlpha = q; c.font = '600 17px Figtree, "Segoe UI", sans-serif'; c.textAlign = 'center';
        if ('letterSpacing' in c) c.letterSpacing = '6px';
        c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 14; c.fillStyle = '#ffd766';
        c.fillText(SLATE[lang] || SLATE.en, W / 2 + 3, o.bars ? H - BAR / 2 + 6 : H - 34); c.restore();
      }
    }
  }

  /* ── one frame ─────────────────────────────────────────── */
  function renderFrame(c, t, o) {
    o = o || {};
    t = clamp(t, 0, DUR - 0.0001);
    c.setTransform(1, 0, 0, 1, 0, 0);
    let older = null, newer = null;
    for (const s of SHOTS) if (t >= s.t0 && t < s.t1) { if (!older) older = s; else newer = s; }
    paintShot(c, older, t);
    if (newer) {
      const lx = LAYER.getContext('2d');
      paintShot(lx, newer, t);
      if (newer.iris) {
        const k = seg(t, newer.a, newer.a + newer.iris), e = EASE.in(k) * 0.35 + EASE.out(k) * 0.65;
        const from = pic(older.id), at = kilatIn(older.id);
        const p = toScreen(camXf(from, camAt(older, t)), from, at[0], at[1]);
        const r = 6 + e * 1150;
        c.save(); c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.clip(); c.drawImage(LAYER, 0, 0); c.restore();
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k;
        c.strokeStyle = '#d9f1ff'; c.lineWidth = 26 * (1 - k) + 3; c.shadowColor = '#5cc4ff'; c.shadowBlur = 50;
        c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.stroke(); c.restore();
        wash(c, '#cfeaff', 0.5 * (1 - k) * (1 - k), 'screen');
      } else {
        c.save(); c.globalAlpha = EASE.smooth(seg(t, newer.t0, newer.t0 + newer.xin)); c.drawImage(LAYER, 0, 0); c.restore();
      }
    }
    // film grain, stepped at 24 fps
    const f = Math.floor(t * 24);
    c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.11;
    const tile = GRAIN[f % GRAIN.length], gx = Math.floor(hash(f, 3) * 256), gy = Math.floor(hash(f, 4) * 256);
    c.translate(-gx, -gy); c.fillStyle = c.createPattern(tile, 'repeat'); c.fillRect(0, 0, W + 256, H + 256);
    c.restore();
    wash(c, '#000', 1 - EASE.smooth(seg(t, 0, 0.75)));                                // fade up
    if (o.loop) wash(c, '#000', EASE.smooth(seg(t, DUR - 0.3, DUR)));                 // close the loop
    if (o.bars) { c.fillStyle = '#000'; c.fillRect(0, 0, W, BAR); c.fillRect(0, H - BAR, W, BAR); }
    if (o.titles) titles(c, t, o.lang === 'ms' ? 'ms' : 'en', o);
  }

  /* ── the score ─────────────────────────────────────────── */
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function buildScore(sampleRate) {
    const OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    if (!OAC) return Promise.reject(new Error('This browser cannot synthesise the score.'));
    const sr = sampleRate || 44100, ctx = new OAC(2, Math.ceil(sr * DUR), sr);

    const master = ctx.createGain(), comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.22;
    master.gain.setValueAtTime(0.0001, 0); master.gain.linearRampToValueAtTime(0.85, 0.08);
    master.gain.setValueAtTime(0.85, 14.45); master.gain.linearRampToValueAtTime(0.0001, 14.98);
    master.connect(comp); comp.connect(ctx.destination);

    const reverb = ctx.createConvolver(), wet = ctx.createGain();
    (function () {
      const n = Math.floor(sr * 3.1), buf = ctx.createBuffer(2, n, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch), r = rng(77 + ch); let lp = 0;
        for (let i = 0; i < n; i++) { lp += ((r() * 2 - 1) * Math.pow(1 - i / n, 2.6) - lp) * 0.32; d[i] = lp; }
      }
      reverb.buffer = buf;
    })();
    wet.gain.value = 0.9; reverb.connect(wet); wet.connect(master);
    const bus = (send) => { const g = ctx.createGain(), s = ctx.createGain(); s.gain.value = send; g.connect(master); g.connect(s); s.connect(reverb); return g; };
    const BELLS = bus(0.55), PADS = bus(0.4), HITS = bus(0.06), AIR = bus(0.22);

    const env = (param, points) => { param.setValueAtTime(points[0][1], points[0][0]); for (let i = 1; i < points.length; i++) param.linearRampToValueAtTime(points[i][1], points[i][0]); };

    function bell(t, m, gain, decay) {
      gain = gain == null ? 0.13 : gain; decay = decay || 1.7;
      [[1, 1], [2, 0.4], [3.01, 0.17], [4.1, 0.07], [5.43, 0.04]].forEach(([mul, amp]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), d = decay / Math.sqrt(mul);
        o.frequency.value = midi(m) * mul;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * amp, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(BELLS); o.start(t); o.stop(t + d + 0.05);
      });
    }
    function pad(t0, t1, notes, o) {
      o = Object.assign({ gain: 0.1, attack: 0.8, release: 0.7, cutoff: 1300, type: 'sawtooth' }, o);
      const f = ctx.createBiquadFilter(), g = ctx.createGain(), norm = 2.2 / (notes.length * 2);
      f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.setValueAtTime(o.cutoff, t0);
      if (o.cutoffTo) f.frequency.exponentialRampToValueAtTime(o.cutoffTo, t1);
      const hold = Math.max(t0 + o.attack, t1 - o.release);
      env(g.gain, [[t0, 0.0001], [t0 + o.attack, o.gain], [hold, o.gain], [Math.max(hold + 0.01, t1), 0.0001]]);
      f.connect(g); g.connect(PADS);
      notes.forEach((m, i) => [-7, 6].forEach((cents, j) => {
        const osc = ctx.createOscillator(), v = ctx.createGain(), pan = ctx.createStereoPanner();
        osc.type = o.type; osc.frequency.value = midi(m); osc.detune.value = cents + (i % 2 ? 2 : -2);
        v.gain.value = norm; pan.pan.value = (j ? 0.55 : -0.55) * (i % 2 ? 1 : 0.6);
        osc.connect(v); v.connect(pan); pan.connect(f); osc.start(t0); osc.stop(t1 + 0.05);
      }));
    }
    function thump(t, gain) {
      [[1, 1], [2, 0.5], [3, 0.16]].forEach(([mul, amp]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(96 * mul, t); o.frequency.exponentialRampToValueAtTime(40 * mul, t + 0.16);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * amp, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
        o.connect(g); g.connect(HITS); o.start(t); o.stop(t + 0.3);
      });
    }
    const white = (function () { const b = ctx.createBuffer(1, sr * 2, sr), d = b.getChannelData(0), r = rng(31); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; })();
    function air(t0, t1, o) {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = white; src.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.7;
      f.frequency.setValueAtTime(o.freq, t0); if (o.freqTo) f.frequency.exponentialRampToValueAtTime(o.freqTo, t1);
      env(g.gain, o.env); src.connect(f); f.connect(g);
      if (o.chatter) {                                           // restless voices: irregular tremolo
        const trem = ctx.createGain(); trem.gain.value = 0.62;
        [5.3, 7.9, 11.3].forEach((hz) => { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = hz; lg.gain.value = 0.13; l.connect(lg); lg.connect(trem.gain); l.start(t0); l.stop(t1 + 0.05); });
        g.connect(trem); trem.connect(AIR);
      } else g.connect(AIR);
      src.start(t0); src.stop(t1 + 0.05);
    }
    function tone(t0, t1, f0, f1, points, type) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t1);
      env(g.gain, points); o.connect(g); g.connect(PADS); o.start(t0); o.stop(t1 + 0.05);
    }

    /* I — his world: D major, a music box */
    pad(0, 3.5, [50, 57, 62, 66, 69], { gain: 0.085, attack: 1.1, release: 0.5, cutoff: 1150 });
    [[0.35, 78], [0.75, 81], [1.15, 86], [1.55, 81], [1.95, 83], [2.35, 81], [2.75, 78], [3.05, 76]].forEach(([t, m]) => bell(t, m, 0.12));

    /* II — too loud: the room closes in, then cuts to nothing */
    [1, 1.5, 2.02, 2.76].forEach((mul, i) => {                  // a school bell, far off
      const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.frequency.value = 1245 * mul; l.frequency.value = 23; lg.gain.value = 0.012 / (i + 1);
      env(g.gain, [[3.3, 0.0001], [3.32, 0.018 / (i + 1)], [3.9, 0.012 / (i + 1)], [4.5, 0.0001]]);
      l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(AIR); o.start(3.3); l.start(3.3); o.stop(4.55); l.stop(4.55);
    });
    air(3.3, 5.2, { freq: 700, freqTo: 1500, q: 0.5, chatter: true, env: [[3.3, 0.0001], [3.95, 0.07], [5.16, 0.34], [5.2, 0.0001]] });
    air(3.9, 5.2, { type: 'highpass', freq: 2600, q: 0.3, env: [[3.9, 0.0001], [5.16, 0.075], [5.2, 0.0001]] });
    pad(3.5, 5.2, [50, 51, 56, 63], { gain: 0.11, attack: 1.55, release: 0.03, cutoff: 380, cutoffTo: 2900 });
    tone(3.95, 5.2, 1500, 3300, [[3.95, 0.0001], [5.16, 0.02], [5.2, 0.0001]]);
    [3.95, 4.33, 4.66, 4.92, 5.1].forEach((t, i) => thump(t, 0.28 + i * 0.05));
    [5.56, 5.76, 6.22, 6.42].forEach((t, i) => thump(t, i % 2 ? 0.2 : 0.3));       // only his own heartbeat left
    tone(5.25, 6.65, 73.4, 0, [[5.25, 0.0001], [5.9, 0.05], [6.5, 0.05], [6.65, 0.0001]]);

    /* III — another voice */
    air(6.15, 6.62, { freq: 900, freqTo: 7200, q: 1.2, env: [[6.15, 0.0001], [6.58, 0.13], [6.62, 0.0001]] });
    tone(6.2, 6.62, 587.3, 1174.7, [[6.2, 0.0001], [6.58, 0.03], [6.62, 0.0001]]);
    pad(6.6, 8.5, [43, 55, 62, 67, 71, 74], { gain: 0.11, attack: 0.1, release: 0.7, cutoff: 2500 });           // G: the lift
    [67, 71, 74, 79, 81, 83, 86, 91].forEach((m, i) => bell(6.6 + i * 0.085, m, 0.1, 2.1));
    [[7.5, 93], [7.78, 90], [8.04, 95]].forEach(([t, m]) => bell(t, m, 0.045, 1.4));
    pad(8.3, 9.55, [47, 59, 62, 66, 69], { gain: 0.085, attack: 0.4, release: 0.5, cutoff: 1350 });             // Bm: someone listens
    [[8.45, 78], [8.85, 74], [9.15, 76]].forEach(([t, m]) => bell(t, m, 0.09));
    pad(9.4, 11.04, [45, 57, 62, 64], { gain: 0.07, attack: 0.25, release: 0.22, cutoff: 760, cutoffTo: 460 }); // Asus4: held
    tone(9.4, 11.02, 880, 0, [[9.4, 0.0001], [10.2, 0.012], [10.9, 0.016], [11.02, 0.0001]]);
    HEARTBEATS.forEach((t, i) => thump(t, i % 2 ? 0.34 : 0.5));
    pad(11.1, 12.35, [38, 50, 57, 62, 66, 69, 74], { gain: 0.13, attack: 0.07, release: 0.5, cutoff: 2700 });   // D: the release
    tone(11.1, 12.3, 73.4, 0, [[11.1, 0.0001], [11.16, 0.16], [12.0, 0.1], [12.3, 0.0001]]);
    [[11.1, 78], [11.1, 86], [11.45, 81], [11.8, 86], [11.8, 90]].forEach(([t, m]) => bell(t, m, 0.12, 2.0));
    pad(12.2, 13.15, [43, 55, 62, 67, 71], { gain: 0.1, attack: 0.3, release: 0.5, cutoff: 2100 });             // G: they hear him
    [[12.2, 83], [12.55, 79], [12.85, 81]].forEach(([t, m]) => bell(t, m, 0.1));
    pad(13.0, 15, [38, 50, 57, 62, 64, 66, 69], { gain: 0.1, attack: 0.5, release: 1.2, cutoff: 1700 });        // home
    [[13.0, 78], [13.35, 81], [13.7, 86], [14.15, 88]].forEach(([t, m]) => bell(t, m, 0.11, 2.3));
    air(13.5, 14.3, { type: 'highpass', freq: 5200, q: 0.3, env: [[13.5, 0.0001], [13.9, 0.022], [14.3, 0.0001]] });

    return ctx.startRendering();
  }

  /* ── playback ──────────────────────────────────────────── */
  const AUDIO = { ctx: null, buffer: null, promise: null };
  function ensureAudio() {                                     // call from a click or key handler
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return Promise.reject(new Error('This browser has no audio support.'));
    if (!AUDIO.ctx) AUDIO.ctx = new AC();
    if (AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume().catch(() => {});
    if (!AUDIO.promise) AUDIO.promise = buildScore(44100).then((b) => { AUDIO.buffer = b; return b; });
    return AUDIO.promise;
  }

  class Player {
    constructor(canvas, opts) {
      this.canvas = canvas; canvas.width = W; canvas.height = H;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.o = Object.assign({ titles: false, bars: false, loop: true, lang: 'en' }, opts);
      this.t = 0; this.playing = false; this.muted = true;
      this.ontime = null; this.onend = null; this.onstate = null;
      this._raf = 0; this._last = 0; this._voice = null;
      this._tick = this._tick.bind(this);
    }
    draw() { renderFrame(this.ctx, this.t, this.o); if (this.ontime) this.ontime(this.t); }
    play() {
      if (this.playing) return;
      if (this.t >= DUR - 0.05) this.t = 0;
      this.playing = true; this._last = performance.now(); this._voiceOn();
      this._raf = requestAnimationFrame(this._tick);
      if (this.onstate) this.onstate();
    }
    pause() {
      if (!this.playing) return;
      this.playing = false; cancelAnimationFrame(this._raf); this._voiceOff();
      if (this.onstate) this.onstate();
    }
    seek(t) { this.t = clamp(t, 0, DUR - 0.001); if (this.playing) { this._last = performance.now(); this._voiceOn(); } this.draw(); }
    setLang(lang) { this.o.lang = lang; if (!this.playing) this.draw(); }
    setMuted(muted) {
      this.muted = muted;
      if (muted) { this._voiceOff(); return Promise.resolve(); }
      return ensureAudio().then(() => { if (!this.muted && this.playing) this._voiceOn(); });
    }
    _voiceOn() {
      this._voiceOff();
      if (this.muted || !AUDIO.buffer || !AUDIO.ctx) return;
      const ac = AUDIO.ctx, src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = AUDIO.buffer; src.loop = !!this.o.loop;
      g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.linearRampToValueAtTime(1, ac.currentTime + 0.06);
      src.connect(g); g.connect(ac.destination); src.start(0, this.t % DUR);
      this._voice = { src, g, t0: ac.currentTime - this.t };
    }
    _voiceOff() {
      const v = this._voice; if (!v) return; this._voice = null;
      try { v.g.gain.setTargetAtTime(0.0001, AUDIO.ctx.currentTime, 0.02); v.src.stop(AUDIO.ctx.currentTime + 0.12); } catch (e) { /* already stopped */ }
    }
    _tick(now) {
      if (!this.playing) return;
      if (this._voice && AUDIO.ctx.state === 'running') this.t = AUDIO.ctx.currentTime - this._voice.t0;   // picture follows sound
      else this.t += Math.min(0.25, (now - this._last) / 1000);
      this._last = now;
      if (this.t >= DUR) {
        if (this.o.loop) { this.t = this.t % DUR; if (this._voice) this._voice.t0 += DUR; }
        else { this.t = DUR - 0.001; this.draw(); this.pause(); if (this.onend) this.onend(); return; }
      }
      this.draw();
      this._raf = requestAnimationFrame(this._tick);
    }
  }

  global.YusufFilm = { W, H, DUR, SHOTS, CAPTIONS, load, loadFonts, renderFrame, buildScore, ensureAudio, Player, setFootage, seekFootage };
})(window);
