// What one hand is saying. Three layers: how folded each finger is (weights learned on 500 photos of real hands, tests/fit2.py and thumbfit.py),
// what that shape is called (every combination of five fingers has a name), and what the hand does over time: pinch, zoom, swipe.
// It also gets used to its owner: where "folded" ends and "straight" begins is moved to fit the hand it has been watching.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), F = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const sub = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z], len = v => Math.hypot(v[0], v[1], v[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d3 = (p, a, b) => len(sub(p[a], p[b])), d2 = (p, a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y), sig = s => 1 / (1 + Math.exp(-s));
const WT = [[1.447, .563, 1.702, 1.05, .385, 1.45, .628, 1.925, 2.04, 1.388, -7.791], [.963, .128, 1.714, 1.383, .657, 1.517, .572, 1.73, 1.805, 1.412, -7.327], [.403, .024, 1.742, 1.515, 1.644, 1.513, .571, 1.947, 1.972, 1.076, -7.945], [1.565, .522, 2.449, 1.7, .546, 1.258, .461, 2.205, 1.794, .664, -8.084]], WH = [-.634, 1.571, .983, 1.606, 4.148, 11.741, -2.552, .935, 2.424, 1.369, 1.993, 6.765, -27.365];
const face = w => { const a = sub(w[5], w[0]), b = sub(w[17], w[0]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = len(n) || 1; return n.map(v => v / l); };       // which way the palm looks
const sizes = (r, w) => [[w, Math.max(.03, d3(w, 0, 9), 1.3 * d3(w, 5, 17))], [r, Math.max(1, d2(r, 0, 9), 1.3 * d2(r, 5, 17))]];
export function scores(r, w) {                     // below 0 folded, above 0 straight: index, middle, ring, little finger, thumb
  const Z = sizes(r, w), four = F.map(([a, b, c, d], i) => { let s = WT[i][10], k = 0; for (const [p, z] of Z) { const u = sub(p[b], p[a]), v = sub(p[d], p[b]), m = sub(p[a], p[0]); for (const f of [d3(p, a, d) / (d3(p, a, b) + d3(p, b, c) + d3(p, c, d) + 1e-6), dot(u, v) / (len(u) * len(v) + 1e-6), dot(v, m) / (len(m) * z + 1e-6), d3(p, d, 0) / (d3(p, b, 0) + 1e-6), d3(p, d, a) / z]) s += f * WT[i][k++]; } return s; });
  let s = WH[12], k = 0; for (const [p, z] of Z) { const v = sub(p[4], p[2]), m = sub(p[5], p[0]); for (const f of [d3(p, 4, 5) / z, d3(p, 4, 9) / z, d3(p, 4, 17) / z, d3(p, 4, 6) / z, dot(v, m) / (len(v) * len(m) + 1e-6), d3(p, 2, 4) / (d3(p, 2, 3) + d3(p, 3, 4) + 1e-6)]) s += f * WH[k++]; } return [...four, s];
}
export const fingers = (r, w) => scores(r, w).slice(0, 4).map(sig);
// thumb, index, middle, ring, little
export const SHAPES = { '00000': 'fist', '10000': 'thumb', '01000': 'point', '11000': 'ell', '01100': 'two', '11100': 'three', '01110': 'three', '01111': 'four', '11111': 'open', '00001': 'pinky', '10001': 'call', '01001': 'rock', '11001': 'love', '11110': 'four', '10111': 'ok', '00111': 'ok' };
const HOLD = { pinch: 60, fist: 230, point: 190, two: 230, thumb: 330, open: 60, zoom: 0 }, KEEP = { pinch: 110, open: 90 }, hold = p => HOLD[p] ?? 330, keep = p => KEEP[p] ?? 230;
export class Signs {
  constructor(on, alias = {}) { this.on = on; this.alias = alias; this.hi = [5, 5, 5, 5, 4]; this.lo = [-5, -5, -5, -5, -4]; this.own = []; this.ghost = null; this.reset(); }
  reset() { this.pose = this.sign = this.way4 = null; this.seen = 0; this.path = []; this.rest = -1e9; this.f = null; this.t = null; this.sum = {}; this.born = null; this.armed = 0; this.touch = false; this.fill = 0; this.gaps = []; this.zooming = null; this.still = 0; this.near = null; this.shut = 1; this.now = null; this.calm = null; }
  look(h, dt = .05) {                              // the best name for this one picture
    const r = h.raw, w = h.world, was = this.now, raw = this.score = scores(r, w), now = this.now = raw.map((s, i) => sig(s - clamp((this.hi[i] + this.lo[i]) / 2, -1.5, 1.5))), k = this.f ? 1 - Math.exp(-dt / .045) : 1; this.f = this.f ? this.f.map((v, i) => v + (now[i] - v) * k) : now;
    const [a, b, c, d, th] = this.f, sr = Math.max(1, d2(r, 0, 9), 1.3 * d2(r, 5, 17)), sw = Math.max(.05, d3(w, 0, 9)), flat = d2(r, 4, 8) / sr, deep = d3(w, 4, 8) / sw, reach = Math.min(d3(w, 8, 0) / sw, d2(r, 8, 0) / sr), out = (b > .5) + (c > .5) + (d > .5);
    const top = Math.min(...[5, 6, 7, 8, 9, 10, 13, 17].map(i => r[i].y)), low = Math.max(...[5, 6, 7, 8, 9, 10, 13, 17].map(i => r[i].y)), up = (top - r[4].y) / sr, under = (r[4].y - low) / sr, rise = (r[2].y - r[4].y) / sr, thumb = d3(w, 4, 6) / sw; this.m = { flat, deep, reach, out, up, thumb, rise };
    this.shut = was && [1, 2, 3].some(i => now[i] < was[i] - .2) ? 0 : (this.shut ?? 1) + dt;      // a closing fist brushes the thumb past the index finger: wait until the other fingers have stopped folding
    if (flat > .5 || deep > .85) this.armed = Math.min(200, this.armed + dt * 1000); const ring = out >= 2 && a < .6 && a < c && a < d, near = this.touch ? flat < .52 && deep < 1 || ring && flat < .6 : flat < .34 && deep < .62 || ring && flat < .42;
    this.touch = near && (this.touch || (this.armed > 60 || ring) && this.shut > .09) && (out >= 2 || reach > 1.12 || this.touch && reach > 1); if (!near && !this.touch && a < .4 && b < .4 && c < .4) this.armed = Math.max(0, this.armed - dt * 500);
    if (this.touch) return 'pinch'; this.way4 = null;
    if (a < .5 && b < .5 && c < .55 && d < .6) { if (thumb > .32 && up > .2 && rise > .3) return 'thumb'; if (thumb > .32 && under > .2 && rise < -.3) return 'down'; return thumb > .52 && th > .5 && up > -.05 && rise > 0 ? null : 'fist'; }
    if (this.own.length) { const v = this.shape(w, sw), o = this.own.find(o => this.apart(o.v, v) < .16); if (o) return o.name; }
    const unsure = [a, b, c, d].filter(v => v > .2 && v < .8).length; this.odd = unsure > 0 || !SHAPES[[th, a, b, c, d].map(v => +(v > .5)).join('')];
    const four = [a, b, c, d].map(v => +(v > .5)).join(''), name = SHAPES[(th > (four === '1111' ? .3 : .92) ? 1 : 0) + four]; if (name === 'point') { const v = sub(r[8], r[5]), L = Math.hypot(v[0], v[1]) / sr; this.way4 = L < .35 ? 'you' : Math.abs(v[0]) > Math.abs(v[1]) ? v[0] > 0 ? 'right' : 'left' : v[1] < 0 ? 'up' : 'down'; }
    return name in this.alias ? this.alias[name] : name || null;
  }
  // a shape as numbers that don't care where the hand is or how it is turned
  shape(w, s) { return [[4, 8], [4, 12], [4, 16], [4, 20], [8, 12], [12, 16], [16, 20], [8, 0], [12, 0], [16, 0], [20, 0], [4, 17]].map(([a, b]) => d3(w, a, b) / s); }
  apart(a, b) { return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length); }
  step(h, t) {
    if (this.born == null) this.come(h, t); this.born ??= t; const dt = clamp(t - (this.t ?? t - 33), 1, 200); this.t = t; let p = this.look(h, dt / 1000); const S = this.sum; if (this.spread(h, t)) p = 'zoom'; this.pose = p; if (p) S[p] ??= 0;
    for (const k in S) S[k] = clamp(S[k] + (k === p ? dt : -dt * 1.5), 0, hold(k) + 60); if (p === this.sign) this.seen = t;
    const stop = () => { const was = this.sign; this.sign = null; if (was !== 'open') this.rest = t; this.on.end?.(was, t); };
    if (this.sign && p !== this.sign && t - this.seen > keep(this.sign)) stop();
    if (p && p !== this.sign && S[p] >= hold(p) && (!this.sign || this.sign === 'open' || p === 'zoom' || t - this.seen > keep(this.sign) * .6)) { if (this.sign) stop(); this.sign = p; this.seen = t; this.on.start?.(p, t); }
    this.fill = p && p !== this.sign && p !== 'open' ? Math.min(1, S[p] / hold(p)) : 0; if (p !== 'zoom') this.wave(h, t); this.study(h, t, dt);
  }
  // getting used to this hand, and keeping a shape it has no name for when it is held still
  study(h, t, dt) {
    if (this.sign && this.sign !== 'zoom' && this.sign !== 'pinch' && t - this.rest > 300) this.score.forEach((s, i) => { const L = this.f[i] > .8 ? this.hi : this.f[i] < .2 ? this.lo : null; if (L) L[i] += (clamp(s, -9, 9) - L[i]) * Math.min(.05, dt / 1500); });
    const v = this.shape(h.world, Math.max(.05, d3(h.world, 0, 9))), calm = this.near && this.apart(v, this.near.v) < .09 && Math.hypot(h.raw[9].x - this.near.x, h.raw[9].y - this.near.y) < h.size * .2;
    if (!calm) { this.near = { v, x: h.raw[9].x, y: h.raw[9].y, t }; return; } if (this.odd && !this.touch && !this.zooming && !(this.sign in HOLD) && !this.own.some(o => o.name === this.sign) && t - this.near.t > 1700 && this.own.length < 12) { const o = { name: 'own' + (this.own.length + 1), v: this.near.v }; this.own.push(o); this.near = null; this.on.learn?.(o.name, t); }
  }
  // Zoom: only the thumb and index finger move, the palm and the other fingers keep still
  spread(h, t) {
    const q = { t, g: this.m.flat, e: this.m.deep, n: face(h.world), x: h.raw[0].x * .5 + h.raw[17].x * .5, y: h.raw[0].y * .5 + h.raw[17].y * .5, o: this.calm = this.score.slice(1, 4).map((v, i) => { const n = clamp(v, -8, 8) / 10, k = this.calm?.[i] ?? n; return k + (n - k) * .5; }) }, G = this.gaps; G.push(q); while (G[0].t < t - 480) G.shift(); const z = this.zooming, steady = (u, k) => q.o.every((v, i) => Math.abs(v - u.o[i]) < k), moved = u => Math.hypot(q.x - u.x, q.y - u.y) / h.size;
    if (z) {
      const g = z.g + (q.g - z.g) * .55; if (Math.abs(q.g - z.at) > .07) { z.at = q.g; z.t = t; } if (!steady(z, .55) || moved(z) > .9 || t - z.t > 420) { this.zooming = null; this.gaps = [q]; return false; }
      this.on.zoom?.(Math.exp((g - z.g) * .95), t); z.g = g; return true;
    }
    if (G.length < 4 || t - this.born < 250) return false; const u = G.find(u => Math.abs(q.g - u.g) > .3 && t - u.t > 185); if (!u) return false; const run = G.slice(G.indexOf(u)), dir = Math.sign(q.g - u.g), from = run.findLast(v => Math.abs(v.g - u.g) < .08).t, to = run.find(v => Math.abs(v.g - q.g) < .08).t, rate = Math.abs(q.g - u.g) / Math.max(20, to - from) * 1000, peak = Math.max(...run.map((v, i) => i ? (v.g - run[i - 1].g) * dir / Math.max(15, v.t - run[i - 1].t) * 1000 : 0));
    if (moved(u) > .3 || dot(u.n, q.n) < .94 || !G.every(v => steady(v, .22)) || (q.e - u.e) * dir < .2 || run.some((v, i) => i && (v.g - run[i - 1].g) * dir < -.06) || this.f[0] < .5 && !this.touch && q.o.every(v => v < 0) && this.m.reach < 1.08) return false;
    if (q.o.filter(v => v > 0).length >= 2 && (rate > 2.5 || peak > 3.1) || rate > 7) return false;               // an open hand that snaps shut is a grab, not a zoom
    this.zooming = { g: u.g + (q.g - u.g) * .5, at: q.g, t, x: q.x, y: q.y, o: q.o }; return true;
  }
  // Swipe: judged by speed. A quick hand blurs and is often lost halfway, so losing it at speed counts, and so does finding it again on the other side
  wave(h, t) {
    const c = { x: h.raw[9].x * .5 + h.raw[0].x * .5, y: h.raw[9].y * .5 + h.raw[0].y * .5, t, s: h.size }, P = this.path; P.push(c); while (P[0].t < t - 320) P.shift(); this.ghost = { ...c, judged: false }; if (this.busy(t) || P.length < 3) return;
    const v = (a, b) => (b.x - a.x) / h.size / Math.max(.02, (b.t - a.t) / 1000), n = P.length, v1 = v(P[n - 2], c), v2 = v(P[n - 3], P[n - 2]), way = Math.sign(v1); if (Math.sign(v2) !== way || Math.abs(v2) < 2.2) return; let far = null; for (const q of P) if ((c.x - q.x) * way > (far ? (c.x - far.x) * way : 0)) far = q; if (!far) return;
    const dx = Math.abs(c.x - far.x) / h.size, dy = Math.abs(c.y - far.y) / h.size, top = Math.max(Math.abs(v1), Math.abs(v2)); if (dx > dy * 1.4 && (dx > .9 && top > 4.4 || dx > .55 && top > 6.5)) this.swipe(way, t);
  }
  busy(t) { return this.sign && this.sign !== 'open' && t - this.seen < 150 || t - this.rest < 260 || t < (this.quiet || 0) || t - (this.swiped ?? -1e9) < 600; }
  idle(t) {                                        // called for every camera picture, also when no hand was found in it
    const g = this.ghost, P = this.path; if (!g || g.judged || t - g.t < 90) return; g.judged = true; if (this.busy(t) || P.length < 2) return; const a = P[P.length - 2], b = P[P.length - 1], v = (b.x - a.x) / g.s / Math.max(.02, (b.t - a.t) / 1000), dx = Math.abs(b.x - P[0].x) / g.s, dy = Math.abs(b.y - P[0].y) / g.s; g.v = v; if (Math.abs(v) > 4 && dx > .35 && dx > dy * 1.4) this.swipe(Math.sign(v), t);
  }
  come(h, t) { const g = this.ghost; if (!g || t - g.t > 900 || this.busy(t)) return; const x = h.raw[9].x * .5 + h.raw[0].x * .5, y = h.raw[9].y * .5 + h.raw[0].y * .5, dx = (x - g.x) / g.s, dy = (y - g.y) / g.s; if (Math.abs(dx) > 1.7 && Math.abs(dx) > Math.abs(dy) * 1.5) this.swipe(Math.sign(dx), t); }
  swipe(way, t) { this.path = this.path.slice(-1); if (t - (this.swiped ?? -1e9) < 1600 && way === -this.way && !this.back) { this.back = true; this.quiet = t + 700; return; } this.swiped = t; this.way = way; this.back = false; this.on.swipe?.(way, t); }        // the hand coming back is not a second swipe
  gone(t) { if (this.sign) this.on.end?.(this.sign, t); const g = this.ghost; this.reset(); this.ghost = g; }
}
