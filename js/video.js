/* Visual Production — real film files.
 * Wraps a <video> in the same small interface as the drawn trailers (film.js, trailer.js), so the billboard
 * and the theatre can play either: play, pause, seek, setMuted, draw, plus t, DUR, playing and the callbacks. */
(function (global) {
  'use strict';

  class Player {
    /* opts.dur is the running time from the catalogue, shown before the file has loaded */
    constructor(video, src, opts) {
      this.v = video; this.o = opts || {}; this.DUR = this.o.dur || 0;
      this.started = false; this.waiting = false; this.failed = false; this.raf = 0;
      this.ontime = this.onend = this.onstate = this.onready = this.onfail = this.onblocked = null;
      this.listening = new AbortController();
      const on = (names, fn) => names.split(' ').forEach((n) => video.addEventListener(n, fn, { signal: this.listening.signal }));
      on('loadeddata', () => { if (this.onready) this.onready(); });
      on('play', () => { this.started = true; this.follow(); });
      on('waiting', () => { this.waiting = true; });
      on('playing canplay pause seeked ended', () => { this.waiting = false; });
      on('play playing canplay pause seeked waiting ended', () => { if (this.onstate) this.onstate(); });
      on('seeked', () => this.tell());
      on('ended', () => { this.tell(); if (this.onend) this.onend(); });
      on('error', () => { this.failed = true; this.waiting = false; if (this.onstate) this.onstate(); if (this.onfail) this.onfail(); });
      video.src = src;
    }
    get t() { return this.v.ended ? this.DUR : this.v.currentTime; }   // a file can stop a few frames short of the listed time
    set t(x) { this.v.currentTime = Math.max(0, x); }
    get playing() { return !this.v.paused && !this.v.ended; }
    tell() { if (this.ontime) this.ontime(Math.min(this.t, this.DUR)); }
    follow() {                                                          // report the position while it plays
      cancelAnimationFrame(this.raf);
      const step = () => { if (!this.playing) return; this.tell(); this.raf = requestAnimationFrame(step); };
      step();
    }
    play() {
      const p = this.v.play(); if (!p) return;
      p.catch((e) => {
        if (e.name !== 'NotAllowedError') return;                       // an interrupted play() is not a fault
        const hadSound = !this.v.muted;
        if (hadSound) { this.v.muted = true; this.v.play().catch(() => {}); }
        if (this.onblocked) this.onblocked(hadSound);
      });
    }
    pause() { this.v.pause(); }
    seek(x) { this.t = Math.min(x, this.DUR); this.tell(); }
    setMuted(m) { this.v.muted = !!m; return Promise.resolve(); }
    draw() { /* the browser paints a video by itself */ }
    destroy() {                                                         // also stops the download
      this.listening.abort(); cancelAnimationFrame(this.raf);
      this.v.pause(); this.v.removeAttribute('src'); this.v.load();
    }
  }

  global.VPVideo = { Player };
})(window);
