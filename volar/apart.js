// The bench. One grip turns the thing, two grips carry it, line it up with your hands and pull it open.
// Nothing of the person is ever drawn here: only the thing answers.
import * as T from './vendor/three.js'; import { THINGS, V, clamp, ease } from './things.js';
export const ORDER = ['cube', 'earth', 'helix', 'eye', 'chip', 'lens'];
const Z = V(0, 0, 1), TURN = .6, off = (a, b) => new T.Quaternion().setFromUnitVectors(a, b), about = (a, r) => new T.Quaternion().setFromAxisAngle(a, r), turn = a => Math.atan2(Math.sin(a), Math.cos(a));

// short, quiet machine sounds
class Noise {
  wake() { try { this.c ||= new AudioContext(); this.c.resume(); if (!this.b) { const n = this.c.sampleRate, b = this.b = this.c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } } catch {} }
  hit(f, q, len, vol) { const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.b; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(c.destination); s.start(t, Math.random() * .7, len); }
}
// a bright photo studio: one large soft light above, two long strips at the sides, pale walls all round
export function studio(r, s) {
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
  const room = new T.Scene(), box = (x, y, z, w, h, d, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }; room.background = new T.Color('#9ba0a5'); box(0, 10, 3, 12, 7, .1, '#ffffff', 5.5); box(-10, 1, 4, 2.4, 10, .1, '#ffffff', 5); box(10, 2, 1, 1.4, 9, .1, '#ffffff', 4.5); box(0, -1, 13, 16, 3, .1, '#22252a', .6); box(0, -9, 0, 14, 14, .1, '#c9ccd0', .9); s.environment = new T.PMREMGenerator(r).fromScene(room, .04).texture; s.environmentIntensity = .82;
  const key = new T.DirectionalLight('#fffaf4', 2.2); key.position.set(-5, 10, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .035; key.shadow.radius = 7; Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); s.add(key); const back = new T.DirectionalLight('#ffffff', .9); back.position.set(7, 4, -7); s.add(back); return key;
}
export class Apart {
  constructor(canvas, names) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.setClearColor(0, 0); this.names = names?.getContext('2d'); const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, .1, 90); this.grips = new Map(); this.noise = new Noise(); this.used = false; this.demo = 0; this.all = {};
    this.q = new T.Quaternion(); this.Q = new T.Quaternion(); this.at = V(); this.to0 = V(); this.spin = V(); this.open = this.want = 0;
    studio(r, s);
    this.pivot = new T.Group(); s.add(this.pivot); this.pick('cube');
  }
  pick(k) { this.k = k; this.thing = this.all[k] ||= new THINGS[k](); this.pivot.clear(); this.pivot.add(this.thing.g); this.open = this.want = 0; this.home(); this.q.copy(this.Q).premultiply(about(V(0, 1, 0), -.9)); this.at.set(0, 0, 0); this.grow = .86; this.begin(); this.fit(); }
  // ---- with your hands: it stands still, side on, and only ever opens along one straight line
  steady(on) { this.air = on; this.fit(); this.step = 0; this.home(); this.begin(); }
  lineUp() { const t = this.thing, ax = t.axes[0]; t.ax = this.ax = ax; const now = ax.clone().applyQuaternion(this.Q), f = 1, lean = this.k === 'cube' ? .3 : t.lean ? .62 : .42, L = V(f, 0, lean * f * (ax === Z ? 1 : this.k === 'cube' ? 1 : 1)).normalize(); this.Q.premultiply(off(now, L)); if (t.flat) { const a = Z.clone().applyQuaternion(this.Q), c = Z.clone().addScaledVector(L, -L.z).normalize(); if (a.dot(c) < 0) c.negate(); this.Q.premultiply(off(a, c)); } else { const r = (Math.abs(ax.y) > .5 ? V(1, 0, 0) : V(0, 1, 0)).applyQuaternion(this.Q), c = V(0, 1, 0).addScaledVector(L, -L.y).normalize(); if (r.dot(c) < 0) c.negate(); this.Q.premultiply(off(r, c)); } this.Q.premultiply(about(V(1, 0, 0), this.k === 'cube' ? 0 : .1)).normalize(); }
  turn(d) { this.used = true; this.spin.set(0, 0, 0); this.Q.premultiply(about(V(0, 1, 0), d * Math.PI / 3)).normalize(); this.noise.hit(900, 5, .05, .2); }
  // d: how far apart the two closed hands are, in pixels. Small shakes are ignored, and nothing else is listened to
  spread(d, now) {
    if (d == null) { this.S = null; return; } this.used = true; const S = this.S ||= { d, want: this.want, v: d, t: now }, dt = Math.max(.004, (now - S.t) / 1000); S.t = now; const sp = Math.abs(d - S.v) / dt, a = 1 - Math.exp(-dt * (5 + sp * .03)); S.v += (d - S.v) * a; const k = Math.min(this.W * .4, this.thing.wide * .5 / this.unit), raw = S.want + (S.v - S.d) / k, to = clamp(raw, 0, 1); S.want += to - raw; const e = to - this.want; if (Math.abs(e) > .014) this.want += e - Math.sign(e) * .014; if (to === 0 || to === 1) this.want = to;
  }
  next(d = 1) { this.pick(ORDER[(ORDER.indexOf(this.k) + d + ORDER.length) % ORDER.length]); return this.k; }
  home() { const b = this.thing.begin; this.Q.setFromEuler ? this.Q.copy(about(V(1, 0, 0), b[0])).multiply(about(V(0, 1, 0), b[1])).multiply(about(Z, b[2])) : 0; this.to0.set(0, 0, 0); this.spin.set(0, 0, 0); this.roll = 0; if (this.air) this.lineUp(); }
  whole() { this.want = 0; this.home(); this.begin(); }
  size(W, H, d) { this.W = W; this.H = H; this.d = d; this.r.setPixelRatio(d); this.r.setSize(W, H, false); this.cam.aspect = W / H; if (this.names) { const c = this.names.canvas; this.nd = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(W * this.nd); c.height = Math.round(H * this.nd); } this.fit(); }
  fit() { if (!this.W) return; const a = this.W / this.H, t = this.thing, k = Math.tan(13 * Math.PI / 180); this.far = Math.max(Math.max(t.high, 7.2), t.wide / a * (a < 1 ? this.air ? .98 : .86 : 1)) / 2 / k * (a < 1 ? 1.06 : 1.2); this.cam.position.set(0, a < 1 ? 0 : -.28, this.far); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.unit = 2 * this.far * k / this.H; }
  // ---- grips. p: pixels on the bench, and roll: how the hand is twisted
  world(p) { return V((p.x - this.W / 2) * this.unit, (this.H / 2 - p.y) * this.unit, 0); }
  down(id, p) { if (!this.used) { this.used = true; } const w = this.world(p); this.grips.set(id, { at: w.clone(), to: w, was: w.clone(), a: p.roll, ra: p.roll, ta: p.roll }); this.begin(); }
  drag(id, p) { const g = this.grips.get(id); if (g) { g.to = this.world(p); g.ta = p.roll; } }
  up(id) { if (this.grips.delete(id)) this.begin(); }
  begin() {                                        // a grip came or went: carry on from exactly where things are now
    const G = [...this.grips.values()].slice(0, 2); for (const g of G) { g.was.copy(g.at); g.ra = g.a; } this.S = null; if (G.length > 1) this.spin.set(0, 0, 0);
  }
  line(G) { const L = G[1].at.clone().sub(G[0].at); if (L.length() < .2) L.set(1, 0, 0); return L.normalize(); }
  hold(dt) {
    const G = [...this.grips.values()].slice(0, 2), e = 1 - Math.exp(-dt * 34); for (const g of G) { g.at.lerp(g.to, e); if (g.ta != null) g.a = (g.a ?? g.ta) + turn(g.ta - (g.a ?? g.ta)) * e; }
    if (G.length === 1) {                          // one hand: the near side of the thing stays with the hand, however it is already turned
      const g = G[0], dx = g.at.x - g.was.x, dy = g.at.y - g.was.y, D = Math.hypot(dx, dy); g.was.copy(g.at); let r = g.a != null && g.ra != null ? turn(g.a - g.ra) : 0; g.ra = g.a; r *= ease(Math.abs(r) / (Math.abs(r) + D * .5 + 1e-4), .35, .8); const w = V(-dy * TURN, dx * TURN, r), a = w.length(); if (a > 1e-6) this.Q.premultiply(about(w.clone().multiplyScalar(1 / a), a)); this.spin.lerp(w.multiplyScalar(1 / Math.max(dt, .004)), 1 - Math.exp(-dt * 14)); if (this.spin.length() > 9) this.spin.setLength(9); return; }
    if (G.length === 2) { this.spread(G[0].to.distanceTo(G[1].to) / this.unit, performance.now()); return; }      // two fingers: straight open, straight shut
    if (this.S && !this.air) this.S = null;
    const a = this.spin.length() * dt; if (a > 1e-5) this.Q.premultiply(about(this.spin.clone().normalize(), a)).normalize(); this.spin.multiplyScalar(Math.exp(-dt * 1.9)); if (!this.used) { this.demo += dt; this.want = this.calm ? .8 : ease(Math.sin(this.demo * .55 - 1.1), -.35, .6) * .92; if (!this.calm) this.Q.premultiply(about(V(0, 1, 0), dt * .09)); } else if (this.want < .05) this.want *= Math.exp(-dt * 6);
  }
  draw(now, dt) {
    this.hold(dt); const was = this.open, k = this.grips.size ? 30 : this.air ? 5.5 : 11, t = this.thing; this.q.slerp(this.Q, 1 - Math.exp(-dt * k)); this.at.lerp(this.to0, 1 - Math.exp(-dt * k)); this.open += (this.want - this.open) * (1 - Math.exp(-dt * (this.S ? 16 : 7))); this.grow += (1 - this.grow) * (1 - Math.exp(-dt * 7)); this.pivot.quaternion.copy(this.q); this.pivot.position.copy(this.at); this.pivot.scale.setScalar(this.grow * (1 + (1 - ease(this.open, 0, .7)) * (t.near ?? .22)) * (this.W < this.H ? 1.12 - ease(this.open, 0, 1) * (t.shy || 0) * .9 : 1 - ease(this.open, 0, 1) * (t.shy || 0)));
    const c = this.q.clone().invert(), eye = Z.clone().applyQuaternion(c), up = eye.cross(t.ax || Z); if (up.length() < .05) up.set(0, 1, 0).applyQuaternion(c); t.step(this.open, now, up.normalize()); const n = Math.floor(this.open * 9); if (n !== Math.floor(was * 9)) this.noise.hit(2600 + n * 190, 7, .03, .22); if (was > .02 && this.open <= .02) this.noise.hit(420, 2, .09, .4);
    this.r.render(this.s, this.cam); if (this.names) this.name();
  }
  // the name of each part, on a thin line, clear of the thing itself
  name() {
    const x = this.names, d = this.nd, a = ease(this.open, .5, .86); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, this.W, this.H); if (a < .01) return; this.pivot.updateMatrixWorld(true); const t = this.thing, px = p => { const q = (t.world ? p.clone() : this.pivot.localToWorld(p.clone())).project(this.cam); return { x: (q.x * .5 + .5) * this.W, y: (.5 - q.y * .5) * this.H }; }, L = t.labels.map(([n, f, s]) => ({ n, s, p: px(f()) })), I = t.world ? 0 : t.inset ?? .55, small = this.W < 620; x.font = `500 ${small ? 14 : 16}px "Funnel Sans",system-ui,sans-serif`; x.textBaseline = 'middle';
    const o = px(t.world ? this.pivot.localToWorld(V()) : V()), ax = this.ax || t.ax, e = px(t.world ? this.pivot.localToWorld(ax.clone()) : ax.clone()), tall = Math.abs(e.y - o.y) > Math.abs(e.x - o.x), R = (t.rad || 2.2) / this.unit * 1.0; if (t.side) return this.beside(L, o, a, small);
    const used = []; L.sort((p, q) => tall ? p.p.y - q.p.y : p.p.x - q.p.x).forEach((l, i) => { const s = l.s || (i % 2 ? 1 : -1), w = x.measureText(l.n).width; let b, line; if (tall) { const X = clamp(l.p.x + s * (R + 34), s > 0 ? 20 : w + 20, this.W - (s > 0 ? w + 20 : 20)); b = { x: s > 0 ? X : X - w, y: l.p.y }; line = [l.p.x + s * R * I, l.p.y, X - s * 8, l.p.y]; } else { const Y = clamp((t.world ? o.y : l.p.y) + s * (R + 30), 84, this.H - 84); b = { x: clamp(l.p.x - w / 2, 16, this.W - w - 16), y: Y }; line = [l.p.x, l.p.y + s * R * I, l.p.x, Y - s * 15]; } if (used.some(u => Math.abs(u.y - b.y) < 20 && u.x < b.x + w + 14 && b.x < u.x + u.w + 14)) return; used.push({ ...b, w }); this.mark(l.n, b, line, a); });
  }
  beside(L, o, a, small) { const used = []; L.forEach(l => { const s = l.p.x < o.x ? -1 : 1, x = this.names, w = x.measureText(l.n).width, X = clamp(l.p.x + s * (small ? 26 : 62), s > 0 ? 16 : w + 16, this.W - (s > 0 ? w + 16 : 16)), b = { x: s > 0 ? X : X - w, y: l.p.y }; if (used.some(u => Math.abs(u.y - b.y) < 20 && u.x < b.x + w && b.x < u.x + u.w)) return; used.push({ ...b, w }); this.mark(l.n, b, [l.p.x, l.p.y, X - s * 8, l.p.y], a); }); }
  mark(n, b, l, a) { const x = this.names; x.globalAlpha = a * .8; x.strokeStyle = '#121418'; x.lineWidth = 1; x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); x.globalAlpha = a; x.fillStyle = '#121418'; x.beginPath(); x.arc(l[0], l[1], 2.4, 0, 7); x.fill(); x.fillText(n, b.x, b.y); x.globalAlpha = 1; }
}
