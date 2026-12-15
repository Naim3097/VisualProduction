/* Visual Production — the reels.
 *
 * Short vertical clips (720 x 1280) cut from the same artwork as the trailers and painted by the
 * engine in js/trailer.js. Each reel carries one thing to do next: buy, brief, read or start a
 * project. To add a reel: define its film below, then list it in REELS.
 *
 * cam = [focusX, focusY, zoom] in the picture. A 16:9 picture shows about a third of its width in a
 * vertical frame, so most shots are a slow move from one character to the next.
 * Text is written as [English, Bahasa Melayu].
 */
(function (global) {
  'use strict';

  const T = global.VPTrailer;
  const tall = (def) => T.define('reel:' + def.id, Object.assign({ w: 720, h: 1280, fadeIn: 0.3, captions: [] }, def));

  /* ── Sahabat Yang Setia ────────────────────────────────── */
  tall({
    id: 'siti-tuah', dur: 12, look: 'paint',
    extras: { logo: 'sahabat/title-white.png' },
    shots: [
      { img: 'sahabat/wide-cover.jpg', a: 0, fx: 'day', from: [0.31, 0.46, 1.14], to: [0.33, 0.49, 1.00], ease: 'out' },
      { img: 'sahabat/wide-cover.jpg', a: 4.2, fx: 'day', from: [0.62, 0.44, 1.22], to: [0.69, 0.50, 1.02], ease: 'out', xin: 0.5 },
      { img: 'sahabat/cover.jpg', a: 8.2, fx: 'title', from: [0.50, 0.74, 1.36], to: [0.50, 0.60, 1.00], ease: 'out', xin: 0.7 }
    ],
    captions: [
      { a: 0.6, b: 3.9, en: 'This is Siti. Watchful, and brave.', ms: 'Inilah Siti. Berwaspada, dan berani.' },
      { a: 4.7, b: 7.9, en: 'This is Tuah. Proud of his voice.', ms: 'Inilah Tuah. Bangga dengan suaranya.' }
    ],
    end: { a: 8.9, y: 0.4, width: 0.74, en: 'Best friends, through the forest', ms: 'Sahabat baik, merentas hutan' },
    score(v) {
      const P = [72, 74, 76, 79, 81, 84];
      v.pad(0, 12, [48, 55, 64], 0.05, 'triangle', 800);
      [0.4, 0.8, 1.2, 1.6, 2.4, 2.8, 3.2, 3.6].forEach((t, i) => v.pluck(t, P[[0, 2, 3, 2, 3, 4, 3, 2][i]], 0.2, 1.4));
      [4.6, 5.0, 5.4, 5.8, 6.6, 7.0, 7.4, 7.8].forEach((t, i) => v.pluck(t, P[[1, 3, 4, 3, 4, 5, 4, 3][i]], 0.2, 1.4));
      [8.6, 8.85, 9.1, 9.35, 9.8, 10.6].forEach((t, i) => v.pluck(t, [72, 76, 79, 84, 88, 84][i], 0.2, 2.2));
    }
  });

  tall({
    id: 'malam', dur: 12.6, look: 'paint',
    shots: [
      { img: 'sahabat/wide-2.jpg', a: 0, fx: 'dusk', sun: 0.8, from: [0.14, 0.50, 1.06], to: [0.36, 0.52, 1.06], ease: 'inout' },
      { img: 'sahabat/wide-3.jpg', a: 4.0, fx: 'dusk', sun: 0.9, from: [0.31, 0.68, 1.56], to: [0.60, 0.30, 1.56], ease: 'inout', xin: 0.7 },
      { img: 'sahabat/wide-4.jpg', a: 8.2, fx: 'night', from: [0.37, 0.62, 1.90], to: [0.37, 0.58, 1.50], ease: 'out', xin: 0.9 }
    ],
    captions: [
      { a: 0.6, b: 3.7, en: 'Night is falling in the forest.', ms: 'Malam menjelang di dalam hutan.' },
      { a: 4.5, b: 7.9, en: 'One rests below. One rests above.', ms: 'Seekor di bawah. Seekor di atas.' },
      { a: 8.8, b: 12.2, en: '“This is the forest. We must be careful.”', ms: '“Ini hutan. Kita mesti berhati-hati.”' }
    ],
    score(v) {
      v.pad(0, 4.2, [48, 55, 62], 0.06, 'triangle', 700);
      [0.6, 1.3, 2.0, 2.7].forEach((t, i) => v.pluck(t, [79, 76, 74, 72][i] - 12, 0.2, 2.2));
      v.pad(4.0, 8.4, [45, 52, 60], 0.06, 'triangle', 600);
      [4.5, 4.9, 5.3, 6.1, 6.5, 7.3].forEach((t, i) => v.pluck(t, [60, 64, 67, 72, 76, 72][i], 0.17, 1.8));
      v.pad(8.2, 12.6, [45, 52, 57], 0.07, 'sine', 480);
      [8.9, 9.8, 10.7, 11.5].forEach((t, i) => v.pluck(t, [69, 64, 60, 57][i], 0.14, 2.6));
      v.hiss(8.4, 4, 0.03, 3200, 2);
    }
  });

  tall({
    id: 'kosa-kata', dur: 11.2, look: 'paint',
    shots: [
      { img: 'sahabat/cover.jpg', a: 0, fx: 'day', from: [0.50, 0.76, 1.42], to: [0.50, 0.72, 1.24], ease: 'out' },
      { img: 'sahabat/wide-3.jpg', a: 3.7, fx: 'dusk', sun: 0.9, from: [0.52, 0.34, 1.50], to: [0.60, 0.30, 1.70], ease: 'out', xin: 0.4 },
      { img: 'sahabat/wide-cover.jpg', a: 7.4, fx: 'dawn', from: [0.64, 0.42, 1.10], to: [0.63, 0.36, 1.34], ease: 'out', xin: 0.4 }
    ],
    captions: [
      { a: 0.5, b: 3.5, word: 'Sahabat', means: ['friend', 'kawan baik'], y: 0.36 },
      { a: 4.1, b: 7.2, word: 'Dahan', means: ['branch', 'cabang pokok'], y: 0.6 },
      { a: 7.8, b: 10.9, word: 'Berkokok', means: ['to crow', 'bunyi ayam jantan'], y: 0.6 }
    ],
    score(v) {
      v.pad(0, 11.2, [48, 55, 64], 0.045, 'triangle', 900);
      [0.5, 4.1, 7.8].forEach((t, i) => {
        v.tick(t, 0.25, 3000); v.kick(t, 0.5);
        [0, 0.14, 0.28].forEach((d, k) => v.pluck(t + d, [72, 76, 79][k] + i * 2, 0.22, 1.6));
        v.pluck(t + 1.0, 84 + i * 2, 0.16, 2.2);
      });
      [1.9, 2.5, 5.5, 6.1, 9.2, 9.8].forEach((t, i) => v.pluck(t, [67, 72, 69, 74, 71, 76][i], 0.12, 1.4));
    }
  });

  /* ── YUSUF ─────────────────────────────────────────────── */
  tall({
    id: 'suara', dur: 17, look: 'paint',
    extras: { logo: 'logo/yusuf-logo.webp' },
    shots: [
      { img: 'story/s04.jpg', a: 0, fx: 'sly', shake: 0.5, shakeFor: 3, from: [0.50, 0.56, 1.06], to: [0.50, 0.62, 1.32], ease: 'inout' },
      { img: 'story/s02.jpg', a: 3.4, fx: 'calm', from: [0.50, 0.40, 1.30], to: [0.53, 0.62, 1.30], ease: 'inout', xin: 0.7 },
      { img: 'story/s13.jpg', a: 6.8, fx: 'day', from: [0.30, 0.50, 1.10], to: [0.69, 0.50, 1.10], ease: 'inout', xin: 0.6 },
      { img: 'story/s14.jpg', a: 10.4, fx: 'calm', from: [0.42, 0.54, 1.12], to: [0.50, 0.52, 1.00], ease: 'out', xin: 0.6 },
      { img: 'story/s15.jpg', a: 13.6, fx: 'title', from: [0.50, 0.64, 1.30], to: [0.50, 0.56, 1.02], ease: 'out', xin: 0.8 }
    ],
    captions: [
      { a: 0.5, b: 3.2, en: 'The world is loud.', ms: 'Dunia ini bising.' },
      { a: 3.9, b: 6.6, en: 'So Yusuf draws.', ms: 'Maka Yusuf melukis.' },
      { a: 7.3, b: 10.2, en: 'One brave step. One drawing.', ms: 'Satu langkah berani. Satu lukisan.' },
      { a: 10.9, b: 13.4, en: 'And the class listens.', ms: 'Dan seisi kelas mendengar.' }
    ],
    end: { a: 14.2, y: 0.36, width: 0.72, en: 'A voice can be drawn', ms: '“Suara” juga boleh dilukis' },
    score(v) {
      v.hiss(0, 3.4, 0.12, 1400, 0.5, 2600); v.pad(0, 3.4, [41, 47], 0.07, 'sawtooth', 320);
      for (let i = 0; i < 6; i++) v.kick(0.3 + i * 0.5, 0.3 + i * 0.05);
      v.pad(3.4, 10.4, [48, 55, 64], 0.05, 'triangle', 850);
      [3.9, 4.4, 4.9, 5.4, 5.9].forEach((t, i) => v.pluck(t, [72, 76, 79, 76, 81][i], 0.18, 1.8));
      [7.1, 7.5, 7.9, 8.3, 8.9, 9.5].forEach((t, i) => v.pluck(t, [74, 77, 81, 84, 81, 86][i], 0.18, 1.8));
      v.pad(10.4, 17, [48, 55, 60, 64], 0.07, 'triangle', 1000);
      for (let i = 0; i < 10; i++) v.tick(10.6 + i * 0.26, 0.08 + (i % 3) * 0.03, 2600);          // the class claps
      [10.8, 11.2, 11.6, 12.4, 12.8].forEach((t, i) => v.pluck(t, [72, 76, 79, 84, 88][i], 0.2, 2));
      [14.0, 14.3, 14.6, 14.9, 15.5].forEach((t, i) => v.pluck(t, [72, 76, 79, 84, 91][i], 0.2, 2.8));
    }
  });

  tall({
    id: 'kilat', dur: 14.6, look: 'paint',
    extras: { plush: 'art/kilat.webp' },
    shots: [
      { img: 'story/s01.jpg', a: 0, fx: 'dawn', from: [0.48, 0.44, 1.18], to: [0.50, 0.62, 1.46], ease: 'inout' },
      { img: 'story/s06.jpg', a: 3.6, fx: 'calm', from: [0.59, 0.40, 1.20], to: [0.57, 0.60, 1.50], ease: 'inout', xin: 0.7 },
      { img: 'story/s07.jpg', a: 7.2, fx: 'calm', from: [0.34, 0.56, 1.14], to: [0.64, 0.46, 1.14], ease: 'inout', xin: 0.7 },
      { img: 'art/sunset.jpg', a: 10.8, fx: 'title', from: [0.45, 0.66, 1.30], to: [0.45, 0.60, 1.04], ease: 'out', xin: 0.8 }
    ],
    stickers: [{ img: 'art/kilat.webp', a: 11.5, b: 14.6, x: 0.5, y: 0.31, w: 0.46, soft: true }],
    captions: [
      { a: 0.5, b: 3.4, en: 'Every morning starts with Kilat.', ms: 'Setiap pagi bermula dengan Kilat.' },
      { a: 4.1, b: 7.0, en: 'When it all gets too much, Kilat is there.', ms: 'Apabila semuanya terlalu berat, Kilat ada di sisi.' },
      { a: 7.7, b: 10.6, en: 'In his imagination, Kilat can fly.', ms: 'Dalam imaginasinya, Kilat boleh terbang.' },
      { a: 11.9, b: 14.3, en: 'A plush cat. A lot of courage.', ms: 'Seekor patung kucing. Keberanian yang besar.', y: 0.62 }
    ],
    score(v) {
      v.pad(0, 7.2, [50, 57, 62], 0.05, 'triangle', 800);
      [0.5, 1.0, 1.5, 2.0, 2.8].forEach((t, i) => v.pluck(t, [74, 78, 81, 78, 86][i], 0.18, 1.8));
      [4.0, 4.6, 5.2, 5.8, 6.4].forEach((t, i) => v.pluck(t, [69, 66, 62, 66, 69][i], 0.16, 2.2));
      v.pad(7.2, 10.8, [50, 57, 62, 66], 0.06, 'triangle', 1400);
      for (let i = 0; i < 12; i++) v.pluck(7.3 + i * 0.27, [74, 78, 81, 86, 90, 86][i % 6], 0.13, 0.9);
      v.hiss(7.2, 3.4, 0.04, 4200, 2, 6000);
      v.pad(10.8, 14.6, [50, 57, 62, 66], 0.07, 'triangle', 900);
      v.tick(11.5, 0.2, 3200); [11.5, 11.7, 11.9, 12.3, 13.1].forEach((t, i) => v.pluck(t, [74, 78, 81, 86, 90][i], 0.2, 2.6));
    }
  });

  /* ── Budak Bola ────────────────────────────────────────── */
  tall({
    id: 'tap', dur: 11, look: 'ink',
    extras: { logo: 'budakbola/logo.png' },
    shots: [
      { img: 'budakbola/detail-hero.jpg', a: 0, fx: 'push', from: [0.50, 0.20, 1.70], to: [0.56, 0.80, 1.70], ease: 'inout' },
      { img: 'budakbola/detail-boot.jpg', a: 3.2, fx: 'impact', shake: 1, shakeFor: 0.7, punch: 0.4, accent: true, from: [0.52, 0.56, 1.08], to: [0.56, 0.60, 1.24], ease: 'out' },
      { img: 'budakbola/detail-dribble.jpg', a: 4.7, fx: 'run', from: [0.30, 0.52, 1.14], to: [0.62, 0.46, 1.14], ease: 'inout' },
      { img: 'budakbola/panel-1-stadium.jpg', a: 7.6, fx: 'impact', accent: true, from: [0.42, 0.44, 1.02], to: [0.42, 0.42, 1.10], ease: 'linear' }
    ],
    captions: [
      { a: 0.5, b: 3.0, en: 'Number 10 has the ball.', ms: 'Nombor 10 menguasai bola.', y: 0.62 },
      { a: 3.3, b: 4.6, en: 'One touch.', ms: 'Satu sentuhan.', loud: true, y: 0.66 },
      { a: 5.1, b: 7.4, en: 'Mokhtar beats another one!', ms: 'Mokhtar melepasi seorang lagi!', y: 0.66 }
    ],
    end: { a: 7.8, y: 0.42, width: 0.72, en: 'Manga · In production', ms: 'Manga · Dalam pembikinan' },
    score(v) {
      v.hiss(0, 3.3, 0.18, 900, 0.4, 1500);
      for (let i = 0; i < 6; i++) v.kick(0.3 + i * 0.5, 0.35 + i * 0.06);
      v.pad(0.2, 3.2, [38, 45], 0.07, 'sawtooth', 300);
      v.tick(3.2, 0.9, 900); v.kick(3.2, 1.0); v.hiss(3.2, 0.4, 0.3, 2000, 0.3);
      for (let i = 0; i < 21; i++) { const t = 4.7 + i * 0.135; if (i % 2 === 0) v.kick(t, 0.5); v.tick(t, i % 4 === 2 ? 0.3 : 0.1, 5000); }
      [4.7, 5.24, 5.78, 6.32, 6.86].forEach((t, i) => v.pluck(t, [50, 50, 53, 55, 57][i], 0.2, 0.5, 'sawtooth'));
      v.hiss(4.7, 2.9, 0.15, 1200, 0.4);
      v.kick(7.6, 1.0); v.tick(7.6, 0.6, 1500); v.hiss(7.6, 2.6, 0.24, 1100, 0.3);
      v.pad(7.6, 11, [38, 45, 50, 57], 0.1, 'sawtooth', 700);
      [7.6, 8.1, 8.6].forEach((t) => v.kick(t, 0.8));
    }
  });

  tall({
    id: 'tiga-belas', dur: 12.4, look: 'ink',
    shots: [
      { img: 'budakbola/panel-3-eyes.jpg', a: 0, fx: 'eyes', punch: 0.12, from: [0.62, 0.36, 1.00], to: [0.63, 0.30, 1.26], ease: 'linear' },
      { img: 'budakbola/detail-kampung.jpg', a: 4.0, fx: 'memory', from: [0.50, 0.50, 1.00], to: [0.56, 0.445, 1.12], ease: 'out', xin: 0.9 },
      { img: 'budakbola/wide-stadium.jpg', a: 8.2, fx: 'impact', accent: true, from: [0.46, 0.50, 1.00], to: [0.44, 0.40, 1.30], ease: 'out' }
    ],
    captions: [
      { a: 0.6, b: 3.8, en: 'Before the roar of the stadium…', ms: 'Sebelum sorakan stadium…', y: 0.66 },
      { a: 4.6, b: 8.0, en: '…a kampung field, two friends, one ball.', ms: '…padang kampung, dua rakan, sebiji bola.', y: 0.66 },
      { a: 8.6, b: 12.1, en: 'At twenty, he wears the 10.', ms: 'Pada usia dua puluh, dialah nombor 10.', y: 0.66 }
    ],
    score(v) {
      v.pad(0, 4.2, [38, 45, 50], 0.08, 'sine', 400);
      [0.4, 0.65, 1.5, 1.75, 2.6, 2.85, 3.6].forEach((t, i) => v.kick(t, i % 2 ? 0.45 : 0.75));
      v.pad(4.0, 8.2, [50, 57, 62, 66], 0.07, 'triangle', 1200);
      [4.5, 4.9, 5.3, 5.9, 6.3, 6.9, 7.3].forEach((t, i) => v.pluck(t, [74, 78, 81, 78, 86, 81, 78][i], 0.16, 1.6));
      v.hiss(7.2, 1.0, 0.16, 500, 0.5, 3500);
      v.kick(8.2, 1.0); v.tick(8.2, 0.6, 1500); v.hiss(8.2, 4, 0.22, 1100, 0.3);
      v.pad(8.2, 12.4, [38, 45, 50, 57], 0.1, 'sawtooth', 700);
      for (let i = 0; i < 7; i++) v.kick(8.2 + i * 0.5, 0.7);
    }
  });

  /* ── the studio ────────────────────────────────────────── */
  tall({
    id: 'studio', dur: 13, look: 'paint',
    extras: { logo: 'vp/mark@3x.png' },
    shots: [
      { img: 'sahabat/cover.jpg', a: 0, fx: 'day', from: [0.50, 0.72, 1.34], to: [0.50, 0.62, 1.10], ease: 'out' },
      { img: 'story/s07.jpg', a: 3.0, fx: 'calm', punch: 0.1, from: [0.40, 0.54, 1.12], to: [0.60, 0.48, 1.12], ease: 'inout' },
      { img: 'story/s12.jpg', a: 6.0, fx: 'calm', punch: 0.1, from: [0.36, 0.52, 1.00], to: [0.38, 0.55, 1.16], ease: 'out' },
      { img: 'sahabat/wide-2.jpg', a: 9.0, fx: 'title', from: [0.70, 0.50, 1.00], to: [0.76, 0.50, 1.12], ease: 'out', xin: 0.5 }
    ],
    captions: [
      { a: 0.4, b: 2.8, kind: 'head', en: 'We print the book.', ms: 'Kami cetak bukunya.', y: 0.34 },
      { a: 3.3, b: 5.8, kind: 'head', en: 'We film the trailer.', ms: 'Kami filemkan trelernya.', y: 0.64 },
      { a: 6.3, b: 8.8, kind: 'head', en: 'We make the merchandise.', ms: 'Kami hasilkan cenderamatanya.', y: 0.3 }
    ],
    end: { a: 9.5, y: 0.4, width: 0.5, en: 'Your story next?', ms: 'Kisah anda pula?' },
    score(v) {
      v.pad(0, 9, [45, 52, 57], 0.06, 'sawtooth', 500);
      [0, 3, 6, 9].forEach((t, k) => {
        v.kick(t + 0.02, 0.9); v.tick(t + 0.02, 0.35, 1800);
        for (let i = 0; i < 10; i++) { const u = t + 0.3 + i * 0.27; if (u < t + 2.95) { if (i % 2) v.tick(u, 0.1, 5200); else v.kick(u, 0.32); } }
        [0.3, 0.84, 1.38, 1.92].forEach((d, i) => v.pluck(t + d, [57, 60, 64, 67][i] + k * 2, 0.17, 0.6, 'triangle'));
      });
      v.pad(9, 13, [47, 54, 59, 66], 0.09, 'triangle', 1000);
      [9.5, 9.75, 10.0, 10.5, 11.3].forEach((t, i) => v.pluck(t, [71, 75, 78, 83, 87][i], 0.2, 2.6));
    }
  });

  /* ── the feed: what each reel says and where it leads ─────
   * next.type: offer (a title's main offer), good (a shop item), read (open the reader), builder (start a brief)
   * thumb.pos is the CSS object-position of the still shown on cards and before the reel loads. */
  const REELS = [
    { id: 'siti-tuah', from: 'sahabat', poster: 2.4, thumb: { img: 'assets/sahabat/wide-cover.jpg', pos: '27% 50%' },
      name: ['Meet Siti and Tuah', 'Kenali Siti dan Tuah'], text: ['A cat, a rooster and a walk into the forest. The picture book for reading aloud.', 'Seekor kucing, seekor ayam dan satu perjalanan ke dalam hutan. Buku bergambar untuk bacaan bersama.'],
      next: { type: 'offer', id: 'sahabat' } },
    { id: 'tap', from: 'budakbola', poster: 3.9, ink: true, thumb: { img: 'assets/budakbola/detail-boot.jpg', pos: '55% 60%' },
      name: ['One touch', 'Satu sentuhan'], text: ['Eleven seconds of Budak Bola, the football manga now in production.', 'Sebelas saat Budak Bola, manga bola sepak yang sedang dalam pembikinan.'],
      next: { type: 'offer', id: 'budakbola' } },
    { id: 'suara', from: 'yusuf', poster: 8.6, thumb: { img: 'assets/story/s13.jpg', pos: '38% 50%' },
      name: ['A voice can be drawn', '“Suara” juga boleh dilukis'], text: ['Yusuf is quiet and the world is loud. The whole story is in the e-book.', 'Yusuf pendiam dan dunia pula bising. Kisah penuhnya ada dalam e-buku.'],
      next: { type: 'offer', id: 'yusuf' } },
    { id: 'kosa-kata', from: 'sahabat', poster: 1.6, thumb: { img: 'assets/sahabat/cover.jpg', pos: '50% 78%' },
      name: ['Three words in eleven seconds', 'Tiga perkataan dalam sebelas saat'], text: ['Kosa kata from the story. The flashcard set is made to order for classrooms.', 'Kosa kata daripada cerita. Set kad imbas ditempah khas untuk bilik darjah.'],
      next: { type: 'good', id: 'flashcards' } },
    { id: 'kilat', from: 'yusuf', poster: 12.6, thumb: { img: 'assets/story/s06.jpg', pos: '62% 50%' },
      name: ['Meet Kilat', 'Kenali Kilat'], text: ['Yusuf’s plush cat, and his courage. Add the plush concept to a brief.', 'Patung kucing kesayangan Yusuf, lambang keberaniannya. Tambah konsep patung ini ke taklimat.'],
      next: { type: 'good', id: 'kilat-plush' } },
    { id: 'malam', from: 'sahabat', poster: 6.4, thumb: { img: 'assets/sahabat/wide-3.jpg', pos: '26% 50%' },
      name: ['Night in the forest', 'Malam di dalam hutan'], text: ['Where do a cat and a rooster sleep? The first four scenes are open to read.', 'Di manakah kucing dan ayam tidur? Empat babak pertama boleh dibaca.'],
      next: { type: 'read', title: 'sahabat', ep: 1 } },
    { id: 'tiga-belas', from: 'budakbola', poster: 6.2, ink: true, thumb: { img: 'assets/budakbola/detail-hero.jpg', pos: '50% 20%' },
      name: ['Before the roar', 'Sebelum sorakan'], text: ['Mokhtar at thirteen and at twenty. The No. 10 jersey is a concept you can brief.', 'Mokhtar pada usia tiga belas dan dua puluh. Jersi No. 10 ialah konsep yang boleh ditempah.'],
      next: { type: 'good', id: 'jersey-10' } },
    { id: 'studio', from: 'studio', poster: 1.8, thumb: { img: 'assets/story/s07.jpg', pos: '58% 50%' },
      name: ['Book, trailer, merchandise', 'Buku, treler, cenderamata'], text: ['One studio takes a story from the press to the screen to the shelf. Yours can be next.', 'Satu studio membawa sebuah kisah dari mesin cetak ke skrin dan ke rak. Kisah anda boleh menyusul.'],
      next: { type: 'builder', service: 'video' } }
  ];
  REELS.forEach((r) => { r.film = 'reel:' + r.id; r.dur = T.FILMS[r.film].dur; });

  global.VP_REELS = REELS;
})(window);
