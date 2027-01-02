// The hand engine. A spotter finds palms anywhere in the picture; then each hand gets its own reader on its own thread.
// A reader looks at a tight cut-out that follows its hand, turns with it and predicts where it is going, so inside the cut-out
// the hand hardly moves: fast sweeps don't lose it, a far-away hand looks big, and one hand never waits for the other.
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const TIPS = [4, 8, 12, 16, 20], PALM = [0, 5, 9, 13, 17];
const middle = (h, ids) => ids.reduce((s, i) => ({ x: s.x + h[i].x / ids.length, y: s.y + h[i].y / ids.length }), { x: 0, y: 0 });
const box = h => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of h) { a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y); } return { x: a, y: b, w: c - a, h: d - b }; };
export const shape = { wide: 1.3, rest: true }; // wide: this person's palm, length against width, so a hand turned sideways keeps its size. rest: let the cut-out rest on a still hand; off for tapping, where every small bend counts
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
// The reader answers a little differently for every slightly different cut-out, and every answer places the next cut-out: a still hand would
// shake itself. So the cut-out rests while the hand rests, and only follows a real move.
function calm(o, n) {
  let a = n.r - o.r; a = Math.atan2(Math.sin(a), Math.cos(a)); const off = Math.max(Math.hypot(n.x - o.x, n.y - o.y) / o.s / .025, Math.abs(a) / .06, Math.abs(Math.log(n.s / o.s)) / .06), k = .06 + .94 * clamp((off - .8) / 1.2, 0, 1);
  return { x: o.x + (n.x - o.x) * k, y: o.y + (n.y - o.y) * k, s: o.s + (n.s - o.s) * k, r: o.r + a * k };
}
// One hand being followed. All in camera pixels.
export class Seeker {
  constructor(k) { this.k = k; this.free(); }
  free() { this.locked = false; this.cut = null; this.hand = null; this.miss = 0; this.age = 0; this.v = { x: 0, y: 0 }; }
  aim(cut, t) { this.free(); this.cut = cut; this.t = t; }                     // the spotter saw a palm here: look closer
  // the first look goes where the hand should be by now; if it turned round instead, the next looks go where it was, then wider
  plan(t) { if (!this.cut) return null; const c = this.cut, dt = this.locked ? clamp((t - this.t) / 1000, 0, .15) * [1, .55, 1, 0, .5, 0][this.miss] : 0; const go = dt * clamp((Math.hypot(this.v.x, this.v.y) / c.s - .12) / .25, 0, 1); return { x: c.x + this.v.x * go, y: c.y + this.v.y * go, s: c.s * [1, 1.2, 1.35, 1.5, 1.6, 1.7][this.miss], r: c.r }; }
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
    const fresh = !this.locked; this.locked = true; this.age++; this.miss = 0; this.at = at; this.hand = h; this.cut = fresh || !shape.rest ? cutFor(h) : calm(this.cut, cutFor(h)); this.world = res.w.map(q => ({ x: q.x * c - q.y * s, y: q.x * s + q.y * c, z: q.z })); untangle(h, this.world); this.sure = res.sure; this.side = fresh || this.side === undefined ? res.side : this.side + ((res.side ?? this.side) - this.side) * .15; this.t = t; return true;
  }
}
// Two fingers can't be in the same place. When they touch, the network often puts both on one finger; push them back to a finger's width apart,
// sideways across the hand, in depth and in the picture. A finger crossed clearly over its neighbour is left alone.
export function untangle(h, w) {
  const ax = [w[5].x - w[17].x, w[5].y - w[17].y, w[5].z - w[17].z], L = Math.hypot(...ax) || 1, u = ax.map(v => v / L), bx = h[5].x - h[17].x, by = h[5].y - h[17].y;
  for (const [a, b] of [[5, 9], [9, 13], [13, 17]]) for (const [k, need] of [[1, .24], [2, .22], [3, .2]]) { const p = w[a + k], q = w[b + k], side = ((p.x - q.x) * u[0] + (p.y - q.y) * u[1] + (p.z - q.z) * u[2]) / L, off = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) / L; if (off > need || side < -.12) continue; const m = (need - Math.max(side, 0)) / 2; p.x += u[0] * m * L; p.y += u[1] * m * L; p.z += u[2] * m * L; q.x -= u[0] * m * L; q.y -= u[1] * m * L; q.z -= u[2] * m * L; h[a + k].x += bx * m; h[a + k].y += by * m; h[b + k].x -= bx * m; h[b + k].y -= by * m; }
}
const same = (a, b) => { let s = 0; for (const i of [0, 5, 9, 17, 8, 4]) s += far(a[i], b[i]); return s / 6 < palmSize(b) * .5; };
export const boxOf = box;
// where the spotter looks: the whole picture, then closer at its parts, because a small hand is invisible from far away
export function lookAt(W, H, n) { const m = Math.min(W, H), M = Math.max(W, H), q = (x, y, s) => ({ x: x - s / 2, y: y - s / 2, s }), L = [q(W / 2, H / 2, M), q(W * .28, H * .5, m), q(W * .72, H * .5, m), q(W / 2, H / 2, M), q(W * .5, H * .5, m * .8), q(W * .25, H * .42, m * .62), q(W * .75, H * .42, m * .62)]; return L[n % L.length]; }

// Steady when still, instant when moving. The palm carries the big moves; the fingers' small shake is calmed around it. Between pictures the
// hand is carried on along its curve (speed and bend of the last three readings), so what you see sits on the hand and not behind it.
// Every reading has grain, like a photo taken at night. Steady learns how big that grain is for each part of this hand on this camera, and tells real
// movement from it: grain jumps back and forth, a move keeps going the same way. Answers 0 (only grain, hold still) to 1 (moving, follow at once).
class Steady {
  constructor(groups, usual) { this.g = groups; this.usual = usual; this.clear(); }
  clear() { this.e = []; this.a = this.b = null; this.n = this.g.map(() => this.usual); }
  step(now, shown, dt) {                           // both: lists of [x, y, z?] in hand sizes
    const k = 1 - Math.exp(-dt / .065), { a, b } = this, sq = v => v.reduce((s, q) => s + q * q, 0), out = this.g.map((ids, j) => {
      let sum = 0, jump = 0; for (const i of ids) { const d = now[i].map((q, m) => q - shown[i][m]), e = this.e[i] ||= d.map(() => 0); d.forEach((q, m) => e[m] += (q - e[m]) * k); sum += sq(e); if (b) jump += sq(now[i].map((q, m) => q - 2 * a[i][m] + b[i][m])) / 6; }
      const go = clamp((Math.sqrt(sum / ids.length) / this.n[j] - .9) / 1.3, 0, 1); if (b) { const z = Math.min(Math.sqrt(jump / ids.length), this.usual * 4); this.n[j] = Math.max(this.usual * .3, this.n[j] + (z - this.n[j]) * (z > this.n[j] ? .06 : .12)); } return go * go * (3 - 2 * go); });
    this.b = this.a; this.a = now; return out;
  }
}
const PARTS = [[0, 5, 9, 13, 17], [2, 3, 4], [6, 7, 8], [10, 11, 12], [14, 15, 16], [18, 19, 20]], PART = Array.from({ length: 21 }, (_, i) => i === 1 ? 0 : Math.max(0, PARTS.findIndex(p => p.includes(i))));
const ease = (low, quick, speed, dt) => 1 - Math.exp(-6.2832 * (low + quick * speed) * dt);
export class Hand {
  constructor(id) { this.id = id; this.past = []; this.palm = { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 }; this.f = null; this.pinch = false; this.gap = 1; this.tight = 0; this.sp = new Steady([[0]], .015); this.sf = new Steady(PARTS, .02); this.sw = new Steady(PARTS, .03); this.sz = new Steady(PARTS, .04); this.go = [1, 1, 1, 1, 1, 1]; this.goP = 1; }
  // h: points in stage pixels, w: metres
  step(h, w, t) {
    const dt = clamp((t - (this.t ?? t - 33)) / 1000, .004, .2), size = palmSize(h), c = middle(h, PALM), first = !this.f || dt >= .2, P = this.past, p = this.palm; this.size = this.size ? this.size + (size - this.size) * .3 : size; this.t = t; this.raw = h; this.world = w;
    if (first) { P.length = 0; for (const q of [this.sp, this.sf, this.sw, this.sz]) q.clear(); } P.push({ t, c, f: h.map(q => ({ x: q.x - c.x, y: q.y - c.y })) }); if (P.length > 3) P.shift();
    const n = P.length, a = P[n - 1], b = P[n - 2], d = P[n - 3], d1 = b && Math.max(.004, (a.t - b.t) / 1000), d2 = d && Math.max(.004, (b.t - d.t) / 1000);
    const move = get => { if (!b) return [0, 0, 0, 0]; const A = get(a), B = get(b), x = (A.x - B.x) / d1, y = (A.y - B.y) / d1; if (!d) return [x, y, 0, 0]; const D = get(d), ax = (x - (B.x - D.x) / d2) / ((d1 + d2) / 2), ay = (y - (B.y - D.y) / d2) / ((d1 + d2) / 2); return [x + ax * d1 * .27, y + ay * d1 * .27, ax, ay]; };
    [p.vx, p.vy, p.ax, p.ay] = move(q => q.c); const z = this.size, gp = this.goP = first ? 1 : this.sp.step([[c.x / z, c.y / z]], [[p.x / z, p.y / z]], dt)[0], k = first ? 1 : mix(.05, ease(4.4, 1.26, Math.hypot(p.vx, p.vy) / z, dt), gp); p.x += (c.x - p.x) * k; p.y += (c.y - p.y) * k;
    if (first) this.f = a.f.map(q => ({ x: q.x, y: q.y, vx: 0, vy: 0 })); else { const G = this.go = this.sf.step(a.f.map(q => [q.x / z, q.y / z]), this.f.map(q => [q.x / z, q.y / z]), dt); this.f.forEach((q, i) => { const [vx, vy] = move(r => r.f[i]), e = mix(.06, ease(.45, 3, Math.hypot(vx, vy) / z, dt), G[PART[i]]); q.x += (a.f[i].x - q.x) * e; q.y += (a.f[i].y - q.y) * e; q.vx += (vx - q.vx) * .54; q.vy += (vy - q.vy) * .54; }); }
    if (w) { this.settle(w, dt, first); this.turning(w, dt, first); } this.pinching(h, w, dt, t);
  }
  // the same hand in 3D, steady: this.still, in metres. Depth is the grainiest part of a reading, so it is judged on its own
  settle(w, dt, first) {
    if (first || !this.still) { this.still = w.map(q => ({ x: q.x, y: q.y, z: q.z })); return; } const m = .09, S = this.still, A = this.sw.step(w.map(q => [q.x / m, q.y / m]), S.map(q => [q.x / m, q.y / m]), dt), B = this.sz.step(w.map(q => [q.z / m]), S.map(q => [q.z / m]), dt), fast = 1 - Math.exp(-dt * 34);
    S.forEach((q, i) => { const g = PART[i], a = mix(.05, fast, Math.max(A[g], A[0])), b = mix(.03, fast * .85, Math.max(B[g], B[0], A[g] * .6)); q.x += (w[i].x - q.x) * a; q.y += (w[i].y - q.y) * a; q.z += (w[i].z - q.z) * b; });
  }
  // Which way the hand is turned, as seen in the mirror: across the knuckles, along the palm, out of the palm. Three steady unit vectors.
  turning(w, dt, first) {
    const v = (a, b) => [-(w[a].x - w[b].x), -(w[a].y - w[b].y), -(w[a].z - w[b].z)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let up = v(9, 0), side = v(5, 17); if (this.up && !first) { const L = Math.hypot(...up), M = Math.hypot(...side), off = Math.acos(clamp(dot(unit(up), this.up), -1, 1)) + Math.acos(clamp(dot(unit(side), this.side), -1, 1)), k = ease(.9, 2.2, off / dt / 6, dt); up = this.up.map((q, i) => q + (up[i] / L - q) * k); side = this.side.map((q, i) => q + (side[i] / M - q) * k); }
    up = unit(up); const s = dot(side, up); this.side = unit(side.map((q, i) => q - up[i] * s)); this.up = up; this.out = cross(this.side, up);
  }
  // Is the thumb touching the index finger? Measured in 3D and on the picture, in hand sizes, so distance and angle don't matter.
  pinching(h, w, dt, t) {
    const flat = far(h[4], h[8]) / palmSize(h), d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), deep = w ? d3(w[4], w[8]) / Math.max(.05, d3(w[0], w[9])) : flat, g = Math.max(flat, deep - .45), was = this.gap; this.gap = g; this.flat = flat; this.deep = deep;
    const closing = (was - g) / dt;                // shuts per second: a finger snapping shut is trusted sooner than one drifting near
    if (!this.pinch) { this.tight = g < .33 ? this.tight + 1 : 0; if (g < .24 || (g < .33 && (this.tight >= 2 || closing > 2))) { this.pinch = true; this.since = t; this.loose = 0; } }
    else { this.loose = g > .42 ? this.loose + 1 : 0; if (g > .62 || this.loose >= 2) { this.pinch = false; this.open = t; this.tight = 0; } }
  }
  // where a point is at time t, a little after the last picture. A slow hand needs no guessing ahead, and guessing would only shake it
  at(i, t) { const d = clamp((t - this.t) / 1000, -.05, .07), p = this.palm, f = this.f[i], vx = p.vx + f.vx * .3, vy = p.vy + f.vy * .3, k = .92 * clamp((Math.hypot(vx, vy) / this.size - .6) / .23, 0, 1) * Math.max(this.goP, this.go[PART[i]]), c = d * d * .34; return { x: p.x + f.x + (vx * d + p.ax * c) * k, y: p.y + f.y + (vy * d + p.ay * c) * k }; }
  speed(i) { return Math.hypot(this.palm.vx + this.f[i].vx, this.palm.vy + this.f[i].vy) / this.size; }        // hand sizes per second
  down(i) { return (this.palm.vy + this.f[i].vy) / this.size; }
  mid(t) { const a = this.at(4, t), b = this.at(8, t); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  get folded() { const h = this.raw; return [4, 8, 12, 16, 20].map((i, k) => k > 0 && far(h[i], h[0]) < far(h[i - 2], h[0]) * 1.02); }          // which fingers are folded into the palm
  get fist() { const h = this.raw, s = this.size; return !this.pinch && [8, 12, 16, 20].every(i => far(h[i], h[0]) < far(h[i - 2], h[0]) * 1.02 && far(h[i], h[9]) < s * .8); }
}
