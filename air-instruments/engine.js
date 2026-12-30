// The hand engine. A spotter finds palms anywhere in the picture; then each hand gets its own reader on its own thread.
// A reader looks at a tight cut-out that follows its hand, turns with it and predicts where it is going, so inside the cut-out
// the hand hardly moves: fast sweeps don't lose it, a far-away hand looks big, and one hand never waits for the other.
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const TIPS = [4, 8, 12, 16, 20], PALM = [0, 5, 9, 13, 17];
const middle = (h, ids) => ids.reduce((s, i) => ({ x: s.x + h[i].x / ids.length, y: s.y + h[i].y / ids.length }), { x: 0, y: 0 });
const box = h => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of h) { a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y); } return { x: a, y: b, w: c - a, h: d - b }; };
export const shape = { wide: 1.3 };                // this person's palm: length against width, so a hand turned sideways keeps its size
export const palmSize = h => Math.max(far(h[0], h[9]), far(h[5], h[17]) * shape.wide, 1);

// Where to cut a hand out of the picture: a square, turned so the hand always points up, sized to fit it. { x, y, s, r }
export function cutFor(h) {
  const m = { x: (h[5].x + h[13].x) / 4 + h[9].x / 2, y: (h[5].y + h[13].y) / 4 + h[9].y / 2 }, r = Math.atan2(m.x - h[0].x, h[0].y - m.y), c = Math.cos(r), s = Math.sin(r);
  let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const i of [0, 1, 2, 3, 5, 6, 9, 10, 13, 14, 17, 18]) { const x = h[i].x * c + h[i].y * s, y = -h[i].x * s + h[i].y * c; a = Math.min(a, x); d = Math.max(d, x); b = Math.min(b, y); e = Math.max(e, y); }
  const x = (a + d) / 2, y = (b + e) / 2 - (e - b) * .1, z = Math.max(d - a, e - b) * 2; return { x: x * c - y * s, y: x * s + y * c, s: Math.max(40, z), r };
}
export function cutForPalm(p, win) {                // from a palm the spotter found: its points are 0 wrist, 2 middle knuckle
  const f = q => ({ x: win.x + q.x * win.s, y: win.y + q.y * win.s }), w = f(p.k[0]), m = f(p.k[2]), c = f(p), z = Math.max(p.w, p.h) * win.s, r = Math.atan2(m.x - w.x, w.y - m.y); return { x: c.x + Math.sin(r) * z * .5, y: c.y - Math.cos(r) * z * .5, s: z * 2.6, r };
}
// One hand being followed. All in camera pixels.
export class Seeker {
  constructor(k) { this.k = k; this.free(); }
  free() { this.locked = false; this.cut = null; this.hand = null; this.miss = 0; this.age = 0; this.v = { x: 0, y: 0 }; }
  aim(cut, t) { this.free(); this.cut = cut; this.t = t; }                     // the spotter saw a palm here: look closer
  // the first look goes where the hand should be by now; if it turned round instead, the next looks go where it was, then wider
  plan(t) { if (!this.cut) return null; const c = this.cut, dt = this.locked ? clamp((t - this.t) / 1000, 0, .15) * [1, .55, 1, 0, .5, 0][this.miss] : 0; return { x: c.x + this.v.x * dt, y: c.y + this.v.y * dt, s: c.s * [1, 1.2, 1.35, 1.5, 1.6, 1.7][this.miss], r: c.r }; }
  found(cut, t) { this.cut = cut; if (this.locked) { this.v = { x: 0, y: 0 }; this.near = t; } }      // the spotter saw this hand again
  // res: { p: 21 points 0..1 inside the cut-out, w: metres, sure }. Returns true while this hand is held.
  take(res, cut, t, other) {
    if (!this.cut) return false; const c = Math.cos(cut.r), s = Math.sin(cut.r), ok = res && res.sure > (this.locked ? .1 : .55);
    let h = ok ? res.p.map(q => { const x = (q.x - .5) * cut.s, y = (q.y - .5) * cut.s; return { x: cut.x + x * c - y * s, y: cut.y + x * s + y * c, z: q.z * cut.s }; }) : null; const size = h && palmSize(h);
    if (h && other?.locked && same(h, other.hand) && this.age <= other.age) { this.free(); return false; }     // never two trackers on one hand
    if (h && this.locked && !this.near && far(middle(h, PALM), { x: this.at.x + this.v.x * (t - this.t) / 1000, y: this.at.y + this.v.y * (t - this.t) / 1000 }) > size * (res.sure > .5 ? 2 : .8)) h = null;
    if (h && this.locked && res.sure < .5 && Math.abs(Math.log(size / palmSize(this.hand))) > .35) h = null;                // a blurred guess must still look like the same hand   // hands don't teleport
    if (!h) { if (!this.locked || ++this.miss > 5) this.free(); return this.locked; } this.near = 0;
    const at = middle(h, PALM); if (!this.locked) this.v = { x: 0, y: 0 }; else { const dt = Math.max(.004, (t - this.t) / 1000), k = .75; this.v.x += ((at.x - this.at.x) / dt - this.v.x) * k; this.v.y += ((at.y - this.at.y) / dt - this.v.y) * k; }
    this.locked = true; this.age++; this.miss = 0; this.at = at; this.hand = h; this.cut = cutFor(h); this.world = res.w.map(q => ({ x: q.x * c - q.y * s, y: q.x * s + q.y * c, z: q.z })); this.sure = res.sure; this.t = t; return true;
  }
}
const same = (a, b) => { let s = 0; for (const i of [0, 5, 9, 17, 8, 4]) s += far(a[i], b[i]); return s / 6 < palmSize(b) * .5; };
export const boxOf = box;
// where the spotter looks: the whole picture, then closer at its parts, because a small hand is invisible from far away
export function lookAt(W, H, n) { const m = Math.min(W, H), M = Math.max(W, H), q = (x, y, s) => ({ x: x - s / 2, y: y - s / 2, s }), L = [q(W / 2, H / 2, M), q(W * .28, H * .5, m), q(W * .72, H * .5, m), q(W / 2, H / 2, M), q(W * .5, H * .5, m * .8), q(W * .25, H * .42, m * .62), q(W * .75, H * .42, m * .62)]; return L[n % L.length]; }

// Steady when still, instant when moving. The palm carries the big moves and is hardly touched; the fingers' small shake is calmed around it.
class Track {
  constructor(low, quick) { this.low = low; this.quick = quick; }
  step(x, y, dt, unit) {
    if (!this.on) { this.x = x; this.y = y; this.vx = this.vy = 0; this.on = true; return; }
    const k = c => 1 - Math.exp(-6.2832 * c * dt), kv = k(9), px = this.rx ?? this.x, py = this.ry ?? this.y; this.vx += ((x - px) / dt - this.vx) * kv; this.vy += ((y - py) / dt - this.vy) * kv; this.rx = x; this.ry = y;
    const a = k(this.low + this.quick * Math.hypot(this.vx, this.vy) / unit); this.x += (x - this.x) * a; this.y += (y - this.y) * a;
  }
}
export class Hand {
  constructor(id) { this.id = id; this.palm = new Track(5, 9); this.f = Array.from({ length: 21 }, () => new Track(3.2, 7)); this.pinch = false; this.gap = 1; this.tight = 0; }
  // h: points in stage pixels, w: metres
  step(h, w, t) {
    const dt = clamp((t - (this.t ?? t - 33)) / 1000, .004, .2), size = palmSize(h), c = middle(h, PALM); this.size = this.size ? this.size + (size - this.size) * .3 : size; this.t = t; this.raw = h; this.world = w;
    this.palm.step(c.x, c.y, dt, this.size); h.forEach((p, i) => this.f[i].step(p.x - c.x, p.y - c.y, dt, this.size)); this.pinching(h, w, dt, t);
  }
  // Is the thumb touching the index finger? Measured in 3D and on the picture, in hand sizes, so distance and angle don't matter.
  pinching(h, w, dt, t) {
    const flat = far(h[4], h[8]) / palmSize(h), d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), deep = w ? d3(w[4], w[8]) / Math.max(.05, d3(w[0], w[9])) : flat, g = Math.max(flat, deep - .45), was = this.gap; this.gap = g; this.flat = flat; this.deep = deep;
    const closing = (was - g) / dt;                // shuts per second: a finger snapping shut is trusted sooner than one drifting near
    if (!this.pinch) { this.tight = g < .33 ? this.tight + 1 : 0; if (g < .24 || (g < .33 && (this.tight >= 2 || closing > 2))) { this.pinch = true; this.since = t; this.loose = 0; } }
    else { this.loose = g > .42 ? this.loose + 1 : 0; if (g > .62 || this.loose >= 2) { this.pinch = false; this.open = t; this.tight = 0; } }
  }
  // where a point is at time t, a little after the last picture. A slow hand needs no guessing ahead, and guessing would only shake it
  at(i, t) { const d = clamp((t - this.t) / 1000, -.05, .06), p = this.palm, f = this.f[i], k = .85 * clamp((this.speed(i) - .5) / 1.3, 0, 1); return { x: p.x + f.x + (p.vx + f.vx * .7) * d * k, y: p.y + f.y + (p.vy + f.vy * .7) * d * k }; }
  speed(i) { return Math.hypot(this.palm.vx + this.f[i].vx, this.palm.vy + this.f[i].vy) / this.size; }        // hand sizes per second
  down(i) { return (this.palm.vy + this.f[i].vy) / this.size; }
  mid(t) { const a = this.at(4, t), b = this.at(8, t); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  get folded() { const h = this.raw; return [4, 8, 12, 16, 20].map((i, k) => k > 0 && far(h[i], h[0]) < far(h[i - 2], h[0]) * 1.02); }          // which fingers are folded into the palm
  get fist() { const h = this.raw, s = this.size; return !this.pinch && [8, 12, 16, 20].every(i => far(h[i], h[0]) < far(h[i - 2], h[0]) * 1.02 && far(h[i], h[9]) < s * .8); }
}
