// Always guessing. Every camera picture gets an answer: which sign the hand is making, how sure the engine is, and what else it could be.
import { Signs, SHAPES } from './signs.js'; import { shape, KNOWS } from './shape.js';
export const SIGN = { fist: 'Fist', open: 'Open hand', point: 'Pointing', two: 'Peace', three: 'Three fingers', four: 'Four fingers', thumb: 'Thumbs up', down: 'Thumbs down', pinky: 'Little finger', call: 'Call me', rock: 'Rock on', love: 'Love you', ok: 'OK', ell: 'L shape', pinch: 'Pinch', zoom: 'Zoom', vulcan: 'Vulcan salute', cross: 'Fingers crossed', heart: 'Finger heart', grip: 'Grip', gather: 'Fingertips together', hook: 'Hook', pair: 'Two together' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HOLD = { two: 650, thumb: 400, down: 500 }, COMBO = Array.from({ length: 32 }, (_, n) => [0, 1, 2, 3, 4].map(i => n >> i & 1));
export class Guess {
  constructor(on = {}) { this.on = on; this.s = new Signs({ swipe: (w, t) => { if (['point', 'two', 'fist', 'pinch', 'ok', 'zoom', 'heart', 'grip', 'gather', 'hook'].includes(this.held)) return; this.swiped = { w, t }; on.swipe?.(w, t); } }); this.p = {}; this.list = []; this.t = -1e9; }
  step(h, t) {
    const s = this.s; if (t - this.t > 600) this.p = {}; const dt = clamp(t - this.t, 1, 200); this.t = t; this.miss = 0; s.step(h, t); if (!s.f) return;
    const [a, b, c, d, th] = s.f, F = [th, a, b, c, d], q = {}; for (const C of COMBO) { const n = SHAPES[C.join('')]; if (n) q[n] = (q[n] || 0) + C.reduce((m, v, i) => m * (v ? F[i] : 1 - F[i]), 1); }      // each finger is judged on its own, so every shape gets a real share
    const m = s.m, flat = m.flat; let own = s.pose; if (own && !SIGN[own]) own = null; if (own === 'pinch' || own === 'zoom') { const v = clamp(1.25 - flat * 1.2, .5, .97); for (const k in q) q[k] *= 1 - v; q[own] = (q[own] || 0) + v; } else if (own === 'thumb' || own === 'down') { const v = clamp(.45 + Math.abs(m.rise) * .6, .5, .98) * (1 - a) * (1 - b) * (1 - c) * (1 - d); for (const k in q) q[k] *= 1 - v; q[own] = (q[own] || 0) + v; } else if (own === 'fist') { q.fist = (q.fist || 0) + (q.thumb || 0); q.thumb = 0; } else if (own === 'open') { q.open = (q.open || 0) + (q.four || 0); q.four = 0; }
    const N = shape(h.raw); for (const n in q) q[n] *= .35; KNOWS.forEach((n, i) => { if (n === 'other') return; if (n === 'pinch') n = own === 'zoom' ? 'zoom' : b > .5 && c > .5 && d > .5 ? 'ok' : 'pinch'; q[n] = (q[n] || 0) + N[i] * .65; });      // the AI has most of the say, the finger reader the rest
    const k = 1 - Math.exp(-dt / 48); let sum = 0; for (const n in SIGN) { const v = this.p[n] = (this.p[n] || 0) + ((q[n] || 0) - (this.p[n] || 0)) * k; sum += v; } const top = this.list[0]?.n, rank = ([n, v]) => v + (n === top ? .1 : 0); this.list = Object.entries(this.p).sort((x, y) => rank(y) - rank(x)).slice(0, 3).map(([n, v]) => ({ n, name: SIGN[n], v: v / Math.max(1, sum) }));
    const a1 = this.list[0], n = a1 && a1.v > .55 ? a1.n : null; if (n !== this.held) { this.held = n; this.from = t; this.told = false; } else if (n && !this.told && t - this.from > (HOLD[n] || 300)) { this.told = true; this.on.sign?.(n, t); }
  }
  idle(t) { this.s.idle(t); }
  gone(t) { this.s.gone(t); this.list = []; this.p = {}; this.held = null; }
  clear() { this.s.reset(); this.s.ghost = null; this.list = []; this.p = {}; }
}
