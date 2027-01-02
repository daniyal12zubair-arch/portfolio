// Turns hand points into moves. It keeps the last second of one hand, asks the AI about it sixteen times a second,
// and acts once the AI has stayed sure for a tenth of a second. The AI was trained on moves that are only part done, and on slow, grainy
// and broken pictures, so it calls a move early instead of waiting for the camera to show the end of it.
import { think } from './learned.js';
export const LEFT = 7, RIGHT = 8, UP = 5, DOWN = 6, IN = 12, OUT = 13, TWICE = 9;
const ALL = [LEFT, RIGHT, UP, DOWN, IN, OUT, TWICE], SWAP = { 7: 8, 8: 7 }, d = (f, a, b) => Math.hypot(f[a * 3] - f[b * 3], f[a * 3 + 1] - f[b * 3 + 1]);
export const folded = f => [8, 12, 16, 20].map(i => d(f, i, 0) < d(f, i - 2, 0) * 1.02);
export class Moves {
  constructor(on) { this.on = on; this.active = new Set(ALL); this.clear(); }
  clear() { this.track = []; this.p = new Float32Array(15); this.closed = this.from = -1e9; this.shuts = 0; this.n = 0; this.last = 0; this.quiet = 0; this.thought = 0; this.points = 0; this.pointing = false; }
  // t: ms. f: 21 points as 63 numbers, camera picture not mirrored, in picture heights. left: a left hand
  feel(t, f, left) {
    const T = this.track, e = T[T.length - 1]; if (e && (t <= e.t)) return; if (e && t - e.t > 700) T.length = 0;
    T.push({ t, f }); while (T[0].t < t - 1400) T.shift();
    const fold = folded(f), shut = fold.filter(Boolean).length >= 3 && fold[0], one = !fold[0] && fold[1] && fold[2] && fold[3];
    if (shut) { if (t - this.closed > 350) this.from = t; this.closed = t; this.shuts++; } else { if (this.shuts < 2 && t - this.closed > 60) this.closed = -1e9; if (t - this.closed > 60) this.shuts = this.closed > 0 ? this.shuts : 0; }
    this.points = one ? Math.min(6, this.points + 1) : Math.max(0, this.points - 1.5); this.pointing = this.pointing ? this.points > 0 : this.points >= 5;
    if (!this.P || t - this.thought < 60) return; this.thought = t; const w = this.lately(t); if (w.filter(Boolean).length < 10) return;
    let p = left ? think(this.P, w.map(q => q && q.map((v, i) => i % 3 ? v : -v))).map((v, i, a) => a[SWAP[i] || i]) : think(this.P, w); this.p = p;      // it learned from right hands, so a left hand is shown in a mirror
    let top = 0; for (const i of ALL) if (p[i] > (p[top] || 0) || !top) top = i; const ready = t > this.quiet && !(shut && t - this.from > 700) && (top === OUT || t - this.closed < 1000 || top <= RIGHT && p[top] > .85);
    const sure = ready && this.active.has(top) && p[top] > (top === OUT || top === IN || top === TWICE ? .8 : .75); if (!sure) this.n = 0; else if (this.last === top && this.n) this.n++; else { this.n = 1; this.since = t; } this.last = top;
    if (this.n >= 3 || this.n === 2 && t - this.since > 110) { this.n = 0; this.closed = -1e9; this.shuts = 0; this.quiet = t + (top === TWICE ? 2000 : 900); this.on(top, p[top]); }
  }
  lately(end) {                                    // the last second in 32 even steps
    const T = this.track, out = []; let i = 0; for (let k = 0; k < 32; k++) { const t = end - (31 - k) * 1000 / 30; while (i < T.length && T[i].t < t) i++; const a = T[i - 1], b = T[i]; if (a && b && b.t - a.t < 170) { const m = (t - a.t) / (b.t - a.t); out.push(a.f.map((v, j) => v + (b.f[j] - v) * m)); } else { const n = [a, b].find(q => q && Math.abs(q.t - t) < 25); out.push(n ? n.f : null); } } return out;
  }
}
