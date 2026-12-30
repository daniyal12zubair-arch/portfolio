// The piano keyboard and the drum kit: things you tap, rather than strings you cross.
const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);
// Any finger taps by bending, wherever the hand is and however it moves: nothing to aim at. A finger bends when its tip comes towards the
// wrist and drops. Neighbours always come along a little (the ring finger most of all), so a finger only counts when it leads.
export const WHO = ['thumb', 'index', 'middle', 'ring', 'pinky'], TIP5 = [4, 8, 12, 16, 20];
export const plain = () => ({ depth: [.4, 1, 1.1, 1.1, .8], pull: [[0, .1, .05, .05, .05], [.3, 0, .3, .15, .1], [.2, .3, 0, .45, .2], [.05, .15, .45, 0, .45], [.05, .1, .25, .55, 0]], known: false });   // pull[a][b]: when a taps, how far b is dragged along
export class Taps {
  constructor(me) { this.me = me || plain(); this.f = TIP5.map(() => ({ down: false, at: -1e9, peak: 0 })); this.light = 1; }
  static bend(h) { const c = [0, 5, 9, 13, 17].reduce((s, i) => s + h.raw[i].y / 5, 0); return TIP5.map(i => (-Math.hypot(h.raw[i].x - h.raw[0].x, h.raw[i].y - h.raw[0].y) + .5 * (h.raw[i].y - c)) / h.size); }
  // light: under 1 is a lighter touch. skip: fingers busy pinching. Returns [{ i, down, force }]
  feel(h, skip = [], lead = 30) {
    const t = h.t, s = Taps.bend(h), dt = Math.max(.008, Math.min(.12, (t - (this.t ?? t - 33)) / 1000)), out = [], F = this.f, { depth, pull } = this.me; if (t - (this.t ?? t) > 250) F.forEach(f => f.x = undefined); this.t = t;
    F.forEach((f, i) => { if (f.x === undefined) { f.x = f.rest = s[i]; f.v = 0; f.d = 0; f.new = t; } const v = (s[i] - f.x) / dt; f.v += (v - f.v) * .8; f.x = s[i]; f.see = s[i] + f.v * lead / 1000; });
    const all = F.map(f => f.see - f.rest).sort((a, b) => a - b)[1];                       // the whole hand tilting is not a tap
    F.forEach((f, i) => { f.d = f.see - f.rest - Math.max(0, Math.min(.5, all)); f.n = f.d / depth[i]; });
    const most = Math.max(...F.map((f, i) => skip.includes(i) ? 0 : f.n)), rush = Math.max(...F.map((f, i) => skip.includes(i) ? 0 : f.v / depth[i]));
    F.forEach((f, i) => {
      const need = Math.max(i ? .1 : .13, Math.min(.27, depth[i] * .24)) * this.light;
      if (f.down) { f.peak = Math.max(f.peak, f.d); if (f.d < f.peak * .55 || f.d < need * .4) { f.down = false; f.up = t;  out.push({ i, down: false }); } return; }
      if (!skip.includes(i) && t - f.new > 200 && f.d > need && f.v > .9 && f.n > most * .72 && f.v / depth[i] > rush * .6) {
        const dragged = F.some((g, j) => j !== i && (g.down || t - (g.up ?? -1e9) < 100) && f.d < Math.max(g.d, g.peak) * pull[j][i] / depth[j] * depth[i] * 1.35 + need * .5), late = F.some((g, j) => j !== i && t - g.at < 90 && f.n < (g.peak / depth[j]) * .8);
        const doubt = f.v / depth[i] > 15 || F.some((g, j) => j !== i && (g.down || t - (g.up ?? -1e9) < 60) && f.d / depth[i] < Math.max(.25, g.peak / depth[j] * pull[j][i]));            // odd timing or an impossible speed: wait one more picture to be sure
        if (!dragged && !late && t - f.at > 70 && (!doubt || t - (f.maybe ?? -1e9) < 90 || !(f.maybe = t))) { f.down = true; f.at = t; f.peak = f.d; out.push({ i, down: true, force: Math.min(1, .28 + .72 * Math.min(1, f.v / (depth[i] * 13)) ** .8) }); return; }
      }
      f.rest += (f.x < f.rest ? .85 : Math.abs(f.v) < .8 ? 1 - Math.exp(-dt * 5) : 1 - Math.exp(-dt * .8)) * (f.x - f.rest);        // where this finger rests now
    }); return out;
  }
  quiet() { const o = this.f.map((f, i) => f.down ? i : -1).filter(i => i >= 0); this.f.forEach(f => { f.down = false; f.x = undefined; }); return o; }
}
export class Keys {
  constructor() { this.list = []; this.down = new Map(); this.base = 60; }
  layout(x, y, w, h, n) {                          // real proportions: seven white keys to an octave, black keys narrower and shorter
    const kw = w / n; this.box = { x, y, w, h }; this.list = []; this.n = n; let i = 0;
    for (let m = this.base; i < n; m++) if (WHITE.has(m % 12)) { this.list.push({ m, x: x + i * kw, y, w: kw, h }); i++; }
      else { const lean = { 1: -.12, 3: .12, 6: -.16, 8: 0, 10: .16 }[m % 12], bw = kw * .6; this.list.push({ m, black: true, x: x + i * kw - bw / 2 + lean * bw, y, w: bw, h: h * .62 }); }
    this.top = this.list.at(-1).m;
  }
  at(p, grow = 0) { const hit = k => p.x >= k.x - grow && p.x < k.x + k.w + grow && p.y >= k.y - grow && p.y < k.y + k.h + grow; return this.list.find(k => k.black && hit(k)) || this.list.find(k => !k.black && hit(k)); }
}
// a right-handed five-piece kit seen from the stool: name, x, y, size, written name, General MIDI number
export const KIT = [
  ['crash', .2, .13, .15, 'Crash', 49], ['ride', .8, .15, .165, 'Ride', 51], ['tom1', .385, .34, .118, 'High tom', 48], ['tom2', .635, .345, .124, 'Mid tom', 45], ['open', .1, .335, .1, 'Open hat', 46],
  ['hat', .135, .545, .125, 'Hi-hat', 42], ['snare', .39, .605, .14, 'Snare', 38], ['floor', .8, .59, .16, 'Floor tom', 41], ['kick', .56, .87, .15, 'Kick', 36],
];
export function kit(R) {
  const w = Math.min(R.w, R.h * 1.35), h = Math.min(R.h, R.w * 1.35), x0 = R.x + (R.w - w) / 2, y0 = R.y + (R.h - h) / 2, s = Math.min(w, h * 1.02);
  return KIT.map(([name, x, y, r, label, gm]) => ({ name, x: x0 + x * w, y: y0 + y * h, r: r * s, label, gm, metal: ['crash', 'ride', 'hat', 'open'].includes(name), hit: -1e9, force: 0 }));
}
export const drumAt = (list, p, grow = 0) => list.map(d => [Math.hypot(p.x - d.x, p.y - d.y) / (d.r + grow), d]).filter(q => q[0] <= 1).sort((a, b) => a[0] - b[0])[0];
export const nearestDrum = (list, p) => list.reduce((b, d) => { const q = Math.hypot(p.x - d.x, p.y - d.y) - d.r; return !b || q < b[0] ? [q, d] : b; }, null)?.[1];       // in the air you can't miss: the closest drum answers
// A drum stroke: the whole hand falls, then stops short. It sounds as the fall runs out, like a stick meeting a skin.
export class Stroke {
  constructor() { this.y0 = null; this.top = 0; }
  // y in pixels, v = downward speed in hand sizes a second. Returns how hard, once per stroke
  feel(y, v, size, t) {
    if (this.y0 === null || v < .4) { if (v < .4) this.hot = false; this.y0 = this.y0 === null || v < 0 ? y : Math.max(this.y0, y - size * .04); this.top = 0; return 0; }
    this.top = Math.max(this.top, v); const fell = (y - this.y0) / size;
    if (!this.hot && this.top > 2 && fell > .14 && (v < this.top * .8 || fell > 1.1)) { this.hot = true; this.last = t; return Math.min(1, .25 + .75 * Math.min(1, (this.top - 1.6) / 10) ** .7); }
    return 0;
  }
}
// Five fingers on five keys next to each other, the way pianists rest a hand. The hand's place chooses the five; each finger then owns its key.
export class Five {
  // returns five indexes into the white keys, thumb to pinky
  place(h, box, n) {
    const r = h.raw, kw = box.w / n, k = [5, 9, 13, 17], mx = k.reduce((s, i) => s + r[i].x, 0) / 4, tx = [8, 12, 16, 20].reduce((s, i) => s + r[i].x, 0) / 4, lean = r[17].x - r[5].x; if (Math.abs(lean) > h.size * .2 || !this.dir) this.dir = Math.sign(lean) || 1;
    const c = ((mx * .5 + (this.tx = this.tx === undefined ? tx : this.tx + (tx - this.tx) * .25) * .5) - box.x) / kw - .5, want = c - this.dir * .5;       // the middle finger's slot
    if (this.mid === undefined || Math.abs(want - this.mid) > .68) this.mid = Math.round(want); const m = Math.max(Math.min(2, n >> 1), Math.min(Math.max(n - 3, n >> 1), this.mid));
    return [-2, -1, 0, 1, 2].map(o => Math.max(0, Math.min(n - 1, m + o * this.dir)));
  }
}
