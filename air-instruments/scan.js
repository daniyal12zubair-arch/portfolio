// Getting to know your hands: all five fingers, both sides, then one tap of each finger. What it learns: how big the hand is from any angle,
// how far each finger bends when it taps, and how much its neighbours come along. Kept on this device only.
import { Taps, plain, WHO, TIP5 } from './taps.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), KNUCK = [2, 6, 10, 14, 18];
export const straight = h => TIP5.map((i, k) => far(h.raw[i], h.raw[k ? 0 : 17]) > far(h.raw[KNUCK[k]], h.raw[k ? 0 : 17]) * (k ? 1.12 : 1.04));
export class Scan {
  constructor(known, sound) { this.me = known?.known ? known : plain(); this.brief = !!known?.known; this.sound = sound; this.step = 'open'; this.hands = new Map(); this.ways = [0, 0]; this.finger = 0; this.t0 = null; }
  feel(h, now) {                                   // one reading of one hand
    this.t0 ??= now; let o = this.hands.get(h.id); if (!o) this.hands.set(h.id, o = { ring: [0, 0, 0, 0, 0], last: h.t, ratio: [] }); const dt = Math.min(100, h.t - o.last) / 1000; o.last = h.t; o.seen = now;
    if (this.step === 'open') {
      const s = straight(h), calm = Math.hypot(h.palm.vx, h.palm.vy) < h.size * 2.5; s.forEach((on, i) => o.ring[i] = Math.max(0, Math.min(1, o.ring[i] + (on && calm ? dt / (this.brief ? .3 : .7) : -dt * .5))));
      if (s.every(Boolean)) o.ratio.push(far(h.raw[0], h.raw[9]) / far(h.raw[5], h.raw[17]));
    } else if (this.step === 'turn') {
      const w = h.world, a = (w[5].z - w[17].z) / Math.max(.01, Math.hypot(w[5].x - w[17].x, w[5].y - w[17].y, w[5].z - w[17].z)); if (a > .45) this.ways[0] = Math.min(1, this.ways[0] + dt / .15); if (a < -.45) this.ways[1] = Math.min(1, this.ways[1] + dt / .15);
    } else if (this.step === 'tap') {
      const f = this.finger, T = o.taps ||= new Taps(plain()), ev = T.feel(h), was = o.hit === f, calm = now - ((now - (o.began ?? -1e9) < 90 ? o.prev : o.moved) ?? now) > 220; if (T.f.some((q, i) => i !== f && Math.abs(q.v) > Math.max(1.6, Math.abs(T.f[f].v) * .75)) || o.moved === undefined) { if (now - (o.moved ?? -1e9) > 90) { o.began = now; o.prev = o.moved ?? now; } o.moved = now; }       // a hand still turning is not tapping
      for (const e of ev) { if (e.down && e.i === f && calm) { o.hit = f; o.peak = T.f.map(q => Math.max(0, q.d)); } }
      if (o.hit !== f) return; T.f.forEach((q, i) => o.peak[i] = Math.max(o.peak[i], q.d)); if (!was || !ev.some(e => !e.down && e.i === f)) return; o.hit = null; const p = o.peak;
      if (!p.every((v, i) => i === f || v < p[f] * (f ? 1 : 1.6))) return; this.me.depth[f] = Math.max(f ? .4 : .25, Math.min(1.6, p[f])); this.me.pull[f] = p.map((v, i) => i === f ? 0 : Math.max(.04, Math.min(.65, v / p[f]))); this.learned = (this.learned || 0) + 1; this.next(now);
    }
  }
  next(now) { this.sound?.(this.finger); this.t0 = now; if (++this.finger > 4) this.end(); }
  end() { if (this.step === 'done') return; this.step = 'done'; if (!this.brief) this.me.known = true; const r = [...this.hands.values()].flatMap(o => o.ratio).sort((a, b) => a - b); if (r.length > 5) this.me.wide = Math.max(1, Math.min(1.8, r[r.length >> 1])); }
  tick(now, live) {                                // never gets stuck: every step moves on by itself
    if (this.step === 'done') return; if (!live.length) { this.t0 = null; return; } this.t0 ??= now; const on = live.map(h => this.hands.get(h.id)).filter(Boolean), full = on.filter(o => o.ring.every(r => r >= 1)), waited = now - this.t0;
    if (this.step === 'open') { if (full.length) this.first ??= now; if (full.length === 2 || (full.length && now - this.first > (this.brief ? 500 : 2200)) || waited > (this.brief ? 1800 : 9000)) { if (this.brief) this.end(); else { this.step = 'turn'; this.t0 = now; } } }
    else if (this.step === 'turn') { if (this.ways.every(w => w >= 1) || waited > 6500) { this.step = 'tap'; this.t0 = now; } }
    else if (waited > 5000) this.next(now);
  }
  get words() { return this.step === 'open' ? ['Show me your hands', 'Fingers spread, palms or backs'] : this.step === 'turn' ? ['Now turn them slowly', 'One way, then the other'] : this.step === 'tap' ? [`Tap your ${WHO[this.finger]}`, `${this.finger + 1} of 5`] : ['', '']; }
}
