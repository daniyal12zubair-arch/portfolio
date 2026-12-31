// The strings: where they are, what they are tuned to, and what fingers do to them. No drawing, no camera, no sound.
export const SHORTEST = .1, REMOVE = .075, GRAB = .055, MOST = 16;
// halve a string and it sounds an octave higher, then it settles on the nearest note of the key
export function noteFor(len, low, high, pcs) {
  const raw = Math.max(low, Math.min(high, high - 12 * Math.log2(Math.max(len, SHORTEST) / SHORTEST)));
  let best = low, d = 99; for (let m = low; m <= high; m++) if (pcs.has(m % 12) && Math.abs(m - raw) < d) { d = Math.abs(m - raw); best = m; }
  return best;
}
export function cross(a, b, c, d) {             // where does move a-b cut string c-d? 0..1 along the string, or null
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, k = rx * sy - ry * sx; if (Math.abs(k) < 1e-9) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / k, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / k;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u : null;
}
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Harp {
  // on(event, data): 'pluck' {s,force,at}, 'made' {s}, 'retune' {s}, 'gone' {s}
  constructor(on) { this.on = on; this.list = []; this.most = MOST; this.low = 40; this.high = 84; this.pcs = new Set([0]); this.w = this.h = 1; this.id = 1; this.grips = new Map(); this.tips = new Map(); this.draft = null; this.past = []; }
  get unit() { return Math.sqrt(this.w * this.h) * .8; }          // lengths are measured against the screen
  px(p) { return { x: p.x * this.w, y: p.y * this.h }; }
  un(p) { return { x: p.x / this.w, y: p.y / this.h }; }
  len(s) { return far(this.px(s.a), this.px(s.b)) / this.unit; }
  tune(s) { const m = noteFor(this.len(s), this.low, this.high, this.pcs), moved = s.m !== m; s.m = m; return moved; }
  tuneAll() {                                  // new key or new instrument: every string keeps its own note, moved only as far as the key asks
    for (const s of this.list) { if (s.m === undefined) { this.tune(s); continue; } while (s.m < this.low) s.m += 12; while (s.m > this.high) s.m -= 12; for (const d of [0, -1, 1, -2, 2]) if (this.pcs.has((s.m + d + 12) % 12) && s.m + d >= this.low && s.m + d <= this.high) { s.m += d; break; } }
  }
  keep() { this.past.push(this.save()); if (this.past.length > 40) this.past.shift(); }
  save() { return this.list.map(s => [s.a.x, s.a.y, s.b.x, s.b.y, s.m].map(v => +v.toFixed(4))); }
  load(rows) { this.list = rows.map(r => ({ id: this.id++, a: { x: r[0], y: r[1] }, b: { x: r[2], y: r[3] }, m: r[4], hit: -1e9, amp: 0 })); this.tuneAll(); }
  undo() { if (this.past.length) this.load(this.past.pop()); }
  clear() { if (this.list.length) { this.keep(); this.list = []; } }
  add(a, b) {                                   // stage pixels
    this.keep(); if (this.list.length >= this.most) this.list.shift();
    const s = { id: this.id++, a: this.un(a), b: this.un(b), hit: -1e9, amp: 0 }; this.tune(s); this.list.push(s); this.on('made', { s }); return s;
  }
  endNear(p, reach = GRAB) {
    let best = null, d = reach * this.unit;
    for (const s of this.list) for (const e of ['a', 'b']) { const q = far(this.px(s[e]), p); if (q < d && ![...this.grips.values()].some(g => g.s === s && g.e === e)) { d = q; best = { s, e }; } }
    return best;
  }
  // a grip is a pinched hand, or a finger held on the glass
  grip(id, p, { draw = true, reach } = {}) {
    let g = this.grips.get(id);
    if (!g) { const n = this.endNear(p, reach); g = n ? { ...n } : draw && !(this.most === 1 && this.list.length) ? { from: p } : null; if (!g) return false; if (g.s) this.keep(); this.grips.set(id, g); }
    g.p = p;
    if (g.s) { g.s[g.e] = this.un(p); if (this.tune(g.s)) this.on('retune', { s: g.s }); }
    this.sketch(); return true;
  }
  sketch() {                                    // the string being pulled out right now
    const free = [...this.grips.entries()].filter(([, g]) => !g.s && !g.done);
    if (free.length >= 2) this.draft = { a: free[0][1].p, b: free[1][1].p, ids: [free[0][0], free[1][0]] };
    else if (free.length === 1) this.draft = { a: free[0][1].from, b: free[0][1].p, ids: [free[0][0]] };
    else this.draft = null;
    if (this.draft) { this.draft.l = far(this.draft.a, this.draft.b) / this.unit; this.draft.m = noteFor(this.draft.l, this.low, this.high, this.pcs); }
  }
  letGo(id) {
    const g = this.grips.get(id); if (!g) return;
    if (g.s) { if (this.len(g.s) < REMOVE) { this.list = this.list.filter(s => s !== g.s); this.on('gone', { s: g.s }); } else this.on('made', { s: g.s, old: true }); }
    else if (this.draft?.ids.includes(id)) {
      const d = this.draft; if (d.l >= (d.ids.length > 1 ? SHORTEST : SHORTEST * 1.6)) this.add(d.a, d.b);
      d.ids.forEach(i => { const o = this.grips.get(i); if (o) o.done = true; });      // the other hand must open before it draws again
    }
    this.grips.delete(id); this.sketch();
  }
  // A fingertip moved to p, where it will be at time T. It plays a string the moment it goes through. To play the same string again it must first
  // get clear of it (sure), so a finger resting on a string stays silent. speed is in hand sizes a second; own = the finger moves by itself.
  tip(id, p, now, { T = now, hand = id, own = true, speed = null, sure = Math.max(4, this.unit * .009) } = {}) {
    let o = this.tips.get(id); if (!o || now - o.now > 300) { o = { side: new Map(), p, T, now, v: 0 }; this.tips.set(id, o); }
    const from = o.p, T0 = o.T, v = speed ?? far(from, p) / this.unit / Math.max(.004, (T - T0) / 1000) * 2.2; o.v = Math.max(v, o.v * .5); o.p = p; o.T = T; o.now = now; const hits = [];
    for (const s of this.list) {
      if ([...this.grips.values()].some(g => g.s === s)) { o.side.delete(s.id); continue; }
      const a = this.px(s.a), b = this.px(s.b), l = far(a, b) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, d = (p.x - a.x) * nx + (p.y - a.y) * ny, d0 = (from.x - a.x) * nx + (from.y - a.y) * ny, side = Math.sign(d) || 1; let q = o.side.get(s.id);
      if (!q) { o.side.set(s.id, { side, max: Math.abs(d) }); continue; }
      if (q.side !== side) {
        if (q.max >= sure) { const f = d0 === d ? 1 : Math.max(0, Math.min(1, d0 / (d0 - d))), x = from.x + (p.x - from.x) * f, y = from.y + (p.y - from.y) * f, u = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / l / l;
          if (u > -.02 && u < 1.02 && now - (q.at ?? -1e9) > 60) { hits.push({ s, u: Math.max(0, Math.min(1, u)), side, f, when: Math.max(0, T0 + (T - T0) * f - now) }); q.at = now; } }
        q.side = side; q.max = 0;
      }
      q.max = Math.max(q.max, Math.abs(d));
    }
    hits.sort((x, y) => x.f - y.f);                       // a fast sweep plays them in the order, and at the moments, it met them
    for (const { s, u, side, when } of hits) {
      const force = Math.min(1, .16 + .84 * Math.min(1, o.v / 7) ** .75);
      if (s.by && s.by.hand === hand && s.by.id !== id && !own && now - s.hit < 120) { s.amp = Math.min(1, Math.max(s.amp, force)); continue; }      // five fingers of one fast sweep are one stroke
      s.by = { hand, id, side }; this.strike(s, force, u, now, side, when);
    }
    return hits.length;
  }
  strike(s, force, u = .4, now = performance.now(), side = 1, when = 0) { s.hit = now; s.force = force; s.u = u; this.on('pluck', { s, force, u, when }); }
  lift(id) { this.tips.delete(id); }
}
