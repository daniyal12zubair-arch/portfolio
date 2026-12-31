// Three things to do with your hands in the air: strings to pull and pluck, a line you draw in space, and blocks to stack.
// Each takes the same few calls: down, drag, up (a pinch, or a pressed mouse), touch (an open fingertip) and move (a move the AI called).
import * as T from './vendor/three.js'; import { Harp } from './strings.js'; import { Sound } from './sound.js'; import { LEFT, RIGHT, UP, DOWN } from './moves.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)); export const INK = ['#ff5426', '#f3ece6', '#6ea8ff', '#c97a4e', '#8d8a92'];

export class Strings {
  KINDS = [['guitar', 'Guitar', 43, 79], ['electric', 'Electric guitar', 43, 79], ['bass', 'Bass', 28, 52]]; k = 0; does = { [LEFT]: 'Next instrument', [RIGHT]: 'Previous instrument', [UP]: 'Undo', [DOWN]: 'Clear' }; hint = 'Pinch with both hands and pull them apart to make a string. Touch it to play.'; mouse = 'Press and drag to make a string. Move across it to play.';
  constructor(x) { this.x = x; this.sound = new Sound(); this.h = new Harp((ev, d) => this.on(ev, d)); this.h.pcs = new Set([0, 2, 4, 7, 9]); this.h.most = 14; this.set(0); }
  set(k) { this.k = (k + 3) % 3; const q = this.KINDS[this.k]; this.kind = q[0]; this.h.low = q[2]; this.h.high = q[3]; this.h.tuneAll(); this.ready(); }
  ready() { if (this.sound.ctx) this.sound.ready(this.kind, Array.from({ length: this.h.high - this.h.low + 1 }, (_, i) => this.h.low + i).filter(m => this.h.pcs.has(m % 12))); }
  get name() { return this.KINDS[this.k][1]; }
  size(W, H) { this.h.w = W; this.h.h = H; if (!this.h.list.length && !this.begun) { this.begun = 1; this.h.load(Array.from({ length: 7 }, (_, i) => [.2 + i * .1, .5 - .3 * (1 - i * .115), .2 + i * .1, .5 + .3 * (1 - i * .115)])); this.h.list.forEach((s, i) => this.h.tune(s)); } }
  wake() { this.sound.wake(); this.ready(); }
  on(ev, { s, force, when, u }) { if (ev === 'pluck') { s.amp = force; s.t0 = performance.now(); s.u = u; this.sound.play(this.kind, s.m, force, (s.a.x + s.b.x) / 2 - .5, { id: s.id, when }); } if (ev === 'made') { s.amp = .5; s.t0 = performance.now(); s.u = .5; this.sound.play(this.kind, s.m, .5, 0, { id: s.id }); } if (ev === 'gone') this.sound.hush(v => v.id === s.id); }
  down(id, p) { this.h.grip(id, p); } drag(id, p) { this.h.grip(id, p); } up(id) { this.h.letGo(id); } touch(id, p, now, own) { this.h.tip(id, p, now, own); } lift(id) { this.h.lift(id); }
  strum(i) { const s = this.h.list[i % this.h.list.length]; if (s) { s.amp = .55; s.t0 = performance.now(); s.u = .4; } }      // seen, not heard: for the demonstration
  move(m) { if (m === LEFT) this.set(this.k + 1); if (m === RIGHT) this.set(this.k - 1); if (m === UP) this.h.undo(); if (m === DOWN) this.h.clear(); }
  draw(now) {
    const x = this.x, h = this.h; x.lineCap = 'round'; h.list.forEach((s, n) => {
      const a = h.px(s.a), b = h.px(s.b), L = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L, age = (now - (s.t0 ?? -9e9)) / 1000, A = (s.amp || 0) * Math.exp(-age * 2.1) * Math.min(20, L * .06), col = INK[n % 5], w = 2.4 + (h.high - s.m) / (h.high - h.low) * 4.2, lit = Math.min(1, A / 7);
      const path = f => { x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, d = Math.sin(t * Math.PI) * f + Math.sin(t * Math.PI * 3) * f * .25; x[i ? 'lineTo' : 'moveTo'](a.x + (b.x - a.x) * t + nx * d, a.y + (b.y - a.y) * t + ny * d); } };
      if (A > .5) { x.globalAlpha = .2; x.strokeStyle = col; x.lineWidth = w; for (const f of [-1, -.5, .5, 1]) { path(A * f); x.stroke(); } } x.globalAlpha = .22 + lit * .3; x.strokeStyle = col; x.lineWidth = w * 3.4; path(A * Math.sin(age * 70)); x.stroke(); x.globalAlpha = 1; x.lineWidth = w; x.stroke(); x.fillStyle = '#fdf1ea'; for (const q of [a, b]) { x.beginPath(); x.arc(q.x, q.y, w * 1.35 + 2, 0, 7); x.fill(); } });
    const d = h.draft; if (d) { x.strokeStyle = '#fdf1ea'; x.lineWidth = 3; x.setLineDash([2, 10]); x.beginPath(); x.moveTo(d.a.x, d.a.y); x.lineTo(d.b.x, d.b.y); x.stroke(); x.setLineDash([]); }
  }
}

class Room {                                       // the 3D stage that drawing and building share
  constructor(canvas) { const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; this.cam = new T.PerspectiveCamera(30, 1, .1, 80); this.s = new T.Scene(); this.s.add(new T.HemisphereLight('#fff6ee', '#1a1620', 1.3)); const l = this.l = new T.DirectionalLight('#fff1e4', 2.8); l.position.set(-5, 9, 9); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 5; l.shadow.normalBias = .04; Object.assign(l.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 }); this.s.add(l); }
  size(W, H, d) { this.W = W; this.H = H; this.r.setPixelRatio(d); this.r.setSize(W, H, false); this.cam.aspect = W / H; this.cam.position.set(0, 0, 16); this.cam.updateProjectionMatrix(); this.u = 2 * 16 * Math.tan(15 * Math.PI / 180) / H; }
  to(p, z = 0) { const k = (16 - z) / 16; return V((p.x - this.W / 2) * this.u * k, (this.H / 2 - p.y) * this.u * k, z); }
}
const paint = c => new T.MeshPhysicalMaterial({ color: c, roughness: .32, clearcoat: .7, clearcoatRoughness: .25, emissive: c, emissiveIntensity: .16 });

export class Draw {
  does = { [LEFT]: 'Next colour', [RIGHT]: 'Previous colour', [UP]: 'Undo', [DOWN]: 'Clear' }; hint = 'Pinch and move your hand to draw. Come closer to the camera to draw nearer to you.'; mouse = 'Press and drag to draw. It hangs in space, so watch it turn.'; c = 0; list = []; falling = []; pens = new Map(); swing = 0; still = 0;
  constructor(room) { this.R = room; this.g = new T.Group(); room.s.add(this.g); this.g.visible = false; } get name() { return ['Ember', 'Bone', 'Ice', 'Copper', 'Steel'][this.c]; }
  size() { }
  mesh(s) { const P = s.P; if (P.length < 2) return; const g = new T.TubeGeometry(new T.CatmullRomCurve3(P, false, 'centripetal'), Math.min(320, P.length * 4), s.w, 12, false); if (!s.m) { s.m = new T.Mesh(g, paint(INK[s.c])); s.m.castShadow = s.m.receiveShadow = true; this.g.add(s.m); s.e = [0, 1].map(() => { const b = new T.Mesh(new T.SphereGeometry(s.w, 20, 14), s.m.material); s.m.add(b); return b; }); } else { s.m.geometry.dispose(); s.m.geometry = g; } s.e[0].position.copy(P[0]); s.e[1].position.copy(P[P.length - 1]); }
  down(id, p) { const s = { P: [this.g.worldToLocal(this.R.to(p, p.z || 0))], c: this.c, w: .13 }; this.pens.set(id, s); this.list.push(s); if (this.list.length > 40) this.drop(this.list.shift()); }
  drag(id, p) { const s = this.pens.get(id); if (!s || s.P.length > 260) return; const q = this.g.worldToLocal(this.R.to(p, p.z || 0)), e = s.P[s.P.length - 1], d = q.distanceTo(e); if (d < .13) return; q.lerp(e, .3); s.P.push(q); this.mesh(s); }
  up(id) { const s = this.pens.get(id); this.pens.delete(id); if (s && s.P.length < 2) this.list = this.list.filter(q => q !== s); this.still = performance.now(); }
  drop(s) { if (s?.m) { s.v = 0; s.r = (Math.random() - .5) * 2; this.falling.push(s); } }
  move(m) { if (m === LEFT) this.c = (this.c + 1) % 5; if (m === RIGHT) this.c = (this.c + 4) % 5; if (m === UP) this.drop(this.list.pop()); if (m === DOWN) { this.list.forEach(s => this.drop(s)); this.list = []; } }
  touch() { } lift() { } wake() { }
  draw(now, dt) { const idle = !this.pens.size && now - this.still > 900; this.swing += ((idle ? Math.sin(now / 2100) * .62 : 0) - this.swing) * (1 - Math.exp(-dt * (idle ? 1.6 : 12))); this.g.rotation.y = this.swing; this.falling = this.falling.filter(s => { s.v += dt * 22; s.m.position.y -= s.v * dt; s.m.rotation.z += s.r * dt; if (s.m.position.y > -16) return true; this.g.remove(s.m); s.m.geometry.dispose(); return false; }); this.R.r.render(this.R.s, this.R.cam); }
}

const SHAPE = ['Block', 'Drum', 'Roof'];
export class Build {
  does = { [LEFT]: 'Next shape', [RIGHT]: 'Previous shape', [UP]: 'Undo', [DOWN]: 'Knock it down' }; hint = 'Pinch and pull to make a block, then let go to drop it. Pinch a block to move it.'; mouse = 'Press and drag to make a block, then let go to drop it.'; k = 0; c = 0; list = []; loose = []; held = new Map(); floor = -3.35;
  constructor(room) { this.R = room; this.g = new T.Group(); room.s.add(this.g); this.g.visible = false; const f = new T.Mesh(new T.CylinderGeometry(40, 40, .3, 96), new T.MeshStandardMaterial({ color: '#1d1a21', roughness: .7 })); f.position.y = this.floor - .15; f.receiveShadow = true; this.g.add(f); this.R0 = [.24, 0]; } get name() { return SHAPE[this.k]; }
  size() { if (this.begun) return; this.begun = 1; const wide = this.R.W > 700; for (const [x, w, h, k] of wide ? [[-1.7, 1.2, 1.5, 0], [1.7, 1.2, 1.5, 0], [0, 4.6, .55, 0], [-1.2, 1, 1.1, 1], [1.2, 1, 1.1, 1], [0, 3.6, .5, 0], [0, 2.2, 1.3, 2]] : [[0, 1.8, 1.2, 0], [0, 1.2, 1.1, 1], [0, 1.6, 1, 2]]) { const b = this.make(k); b.w = w; b.h = h; b.x = x; this.settle(b); b.y = b.rest + 5 + this.list.length * 1.6; this.list.push(b); this.put(b); } }
  make(k) { const g = [() => new T.BoxGeometry(1, 1, 1), () => new T.CylinderGeometry(.5, .5, 1, 48), () => new T.CylinderGeometry(.02, .7071, 1, 4, 1)][k](); if (k === 2) g.rotateY(Math.PI / 4); const m = new T.Mesh(g, paint(INK[this.c++ % 5])); if (k === 2) m.material.flatShading = true; m.castShadow = m.receiveShadow = true; this.g.add(m); return { m, k, w: .1, h: .1, x: 0, y: 0, v: 0, r: 0 }; }
  deep(b) { return b.k === 1 ? b.w : 1.25; }
  put(b) { b.m.scale.set(b.w, b.h, this.deep(b)); b.m.position.set(b.x, b.y, 0); b.m.rotation.z = b.r; }
  settle(b) { let y = this.floor; for (const o of this.list) if (o !== b && !o.held && Math.abs(o.x - b.x) < (o.w + b.w) / 2 - .06) y = Math.max(y, o.rest + o.h / 2); b.rest = y + b.h / 2; b.v = 0; }
  again() { const L = [...this.list].filter(b => !b.held).sort((a, b) => a.rest - b.rest), all = this.list; this.list = []; for (const b of L) { this.settle(b); this.list.push(b); } this.list = all; }
  down(id, p) { const q = this.R.to(p), hit = [...this.list].reverse().find(b => !b.held && Math.abs(q.x - b.x) < b.w / 2 + .1 && Math.abs(q.y - b.y) < b.h / 2 + .1); if (hit) { hit.held = true; this.held.set(id, { b: hit, dx: hit.x - q.x, dy: hit.y - q.y }); this.again(); return; } const b = this.make(this.k); b.held = true; b.x = q.x; b.y = Math.max(q.y, this.floor + .3); b.fresh = true; this.list.push(b); this.held.set(id, { b, a: q }); this.put(b); }
  drag(id, p) { const g = this.held.get(id); if (!g) return; const q = this.R.to(p), b = g.b; if (g.a) { b.w = clamp(Math.abs(q.x - g.a.x), .35, 6); b.h = clamp(Math.abs(q.y - g.a.y), .35, 4); b.x = (q.x + g.a.x) / 2; b.y = (q.y + g.a.y) / 2; } else { b.x = q.x + g.dx; b.y = q.y + g.dy; } b.y = Math.max(b.y, this.floor + b.h / 2); }
  up(id) { const g = this.held.get(id); this.held.delete(id); if (!g) return; const b = g.b; if (g.a && b.w < .5 && b.h < .5) { b.w = b.h = 1.1; } b.held = false; this.settle(b); if (b.rest > b.y) b.y = b.rest; if (this.list.length > 40) this.fling(this.list.shift()); }
  fling(b) { b.vx = (Math.random() - .5) * 9; b.vy = 2 + Math.random() * 5; b.vr = (Math.random() - .5) * 9; b.vz = Math.random() * 5; this.loose.push(b); }
  move(m) { if (m === LEFT) this.k = (this.k + 1) % 3; if (m === RIGHT) this.k = (this.k + 2) % 3; if (m === UP) { const b = this.list.pop(); if (b) { this.g.remove(b.m); this.again(); } } if (m === DOWN) { this.list.forEach(b => this.fling(b)); this.list = []; this.held.clear(); } }
  touch() { } lift() { } wake() { }
  draw(now, dt) {
    for (const b of this.list) { if (!b.held && b.y > b.rest) { b.v -= 30 * dt; b.y += b.v * dt; if (b.y < b.rest) { b.y = b.rest; b.v = b.v < -4 ? -b.v * .18 : 0; if (b.v) b.y += .001; } } else if (!b.held && b.y < b.rest) b.y += (b.rest - b.y) * .3; this.put(b); }
    this.loose = this.loose.filter(b => { b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.z = (b.z || 0) + b.vz * dt; this.put(b); b.m.position.z = b.z; if (b.y > -12) return true; this.g.remove(b.m); return false; }); const c = this.R.cam; this.R.r.render(this.R.s, c);
  }
}
export { Room };
