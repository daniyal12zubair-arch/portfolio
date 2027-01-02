// Runs the engine on the camera: cuts out each hand, sends it to that hand's reader, and keeps the living hands.
import { isHand, loadHand } from './hand.js';
import { Seeker, Hand, palmSize, cutForPalm, lookAt, boxOf } from './engine.js';
async function pull(url, got) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); got(b.length); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got(value.length); }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } return all;
}
// newer browsers have faster maths instructions ("relaxed SIMD"); this tiny program only loads where they exist
const quick = () => WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,15,1,13,0,65,1,253,15,65,2,253,15,253,128,2,11]));
const base = new URL('.', import.meta.url).href; let eyes; const bytes = t => Uint8Array.from(atob(new TextDecoder().decode(t)), c => c.charCodeAt(0));          // the models travel as text, because some hosts refuse unknown binary files
export function loadEyes(onPart, size = 17.4e6, model = 'hand_lite') {
  return eyes ||= (async () => {
    let n = 0; const got = b => onPart(Math.min(1, (n += b) / size)), js = 'vendor/litert_wasm_' + (quick() ? '' : 'compat_') + 'internal.js';
    const [code, hand, palm, face] = await Promise.all([pull(base + js.replace(/js$/, 'wasm'), got), pull(base + `vendor/${model}.txt`, got), pull(base + 'vendor/palm_full.txt', got), pull(base + 'vendor/face.txt', got), loadHand()]), wasm = await WebAssembly.compile(code);
    const own = what => new Promise((yes, no) => { const w = new Worker(base + 'look.js'), slow = setTimeout(() => { w.terminate(); no(new Error('slow')); }, 60000); w.onerror = e => { e.preventDefault?.(); clearTimeout(slow); no(new Error(e.message || 'worker')); };
      w.onmessage = ({ data: d }) => { clearTimeout(slow); if (d.error) { w.terminate(); no(new Error(d.error)); return; } let back; w.onmessage = ({ data: q }) => q.note ? console.warn(q.note) : back(q.r, q.ms); yes({ how: Math.round(d.ready) + ' ms', see(frame, f, spot, faces) { back = f; w.postMessage({ frame, spot, faces }, [frame]); } }); }; w.postMessage({ load: base, js, wasm, ...what }); });
    return Promise.all([own({ hand: bytes(hand) }), own({ hand: bytes(hand) }), own({ palm: bytes(palm), face: bytes(face) })]);
  })().catch(e => { eyes = null; throw e; });
}
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), pen = n => new OffscreenCanvas(n, n).getContext('2d', { alpha: false });
export class Hands {
  // place: camera pixels to stage pixels. on: { hand(h, now), gone(h) }
  constructor(place, on) { this.place = place; this.on = on; this.live = []; this.n = 1; this.seek = [new Seeker(0), new Seeker(1)]; this.busy = [0, 0, 0]; this.sent = [0, 0, 0]; this.gain = 0; this.auto = true; this.stats = { ms: 20, fps: 0, light: 128, late: 40, reads: 0 }; this.frames = this.looks = 0; this.faces = []; }
  start(video, eyes) { this.video = video; this.eyes = eyes; this.running = true; const me = this.run = (this.run || 0) + 1;
    const next = video.requestVideoFrameCallback ? f => video.requestVideoFrameCallback(f) : f => requestAnimationFrame(n => { if (video.currentTime !== this.seenAt) { this.seenAt = video.currentTime; f(n, {}); } else next(f); });
    const go = (now, m) => { if (!this.running || me !== this.run) return; const n = performance.now(), c = m?.captureTime; next(go); this.frame(c && n - c > 0 && n - c < 150 ? c : n - 25, n); }; next(go); }
  stop() { this.running = false; this.drop(); }
  frame(t, now) {                                  // a new camera picture, taken at time t
    if (this.shown) this.stats.fps += (1000 / Math.max(5, now - this.came) - this.stats.fps) * .05; this.came = now; this.shown = t; if (this.frames++ % 20 === 0) this.meter(); this.on.picture?.(t, now); this.pump();
    for (const h of [...this.live]) if (t - h.t > (h.pinch ? 600 : 420)) { this.live.splice(this.live.indexOf(h), 1); this.on.gone(h); }
  }
  pump() { for (const k of [0, 1]) if (!this.busy[k]) this.read(k); if (!this.busy[2]) this.spot(); }
  meter() { try { const x = (this.mx ||= new OffscreenCanvas(32, 18).getContext('2d', { willReadFrequently: true })); x.drawImage(this.video, 0, 0, 32, 18); const d = x.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1; const g = this.stats.light = s / (d.length / 4); this.gain = !this.auto ? 0 : g < 45 ? 2 : g < 80 ? 1 : 0; } catch {} }
  size() { const v = this.video; return [v.videoWidth || v.width, v.videoHeight || v.height]; }
  snap(k, n, aim) {                                // a small square picture, cut out of the camera picture by aim(pen)
    const [W, H] = this.size(), x = (this.cx ||= [])[k] ||= pen(n); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); aim(x); x.drawImage(this.video, 0, 0, W, H);
    if (this.gain) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < this.gain; i++) x.drawImage(this.video, 0, 0, W, H); x.globalCompositeOperation = 'source-over'; } return x;       // a dark room: open the shutter in software
  }
  read(k) {
    const t = this.shown, s = this.seek[k]; if (this.sent[k] === t || !this.size()[0]) return; const c = s.plan(t); if (!c) return; this.sent[k] = t; this.busy[k] = 1; this.on.cut?.(k, c, t);
    const x = this.snap(k, 224, x => { const q = 224 / c.s; x.translate(112, 112); x.scale(q, q); x.rotate(-c.r); x.translate(-c.x, -c.y); });
    this.eyes[k].see(x.canvas.transferToImageBitmap(), (r, ms) => { this.busy[k] = 0; if (!this.running) return; this.stats.ms += (ms - this.stats.ms) * .1; this.stats.late += (performance.now() - t - this.stats.late) * .08; this.got(k, r, c, t); if (this.shown !== t || (s.miss === 1 && this.sent[k] === t)) { if (s.miss === 1) this.sent[k] = 0; this.read(k); } if (s.miss) this.spot(); });
  }
  // Faces are found first, a few times a second, so that a hand that drops out of sight can never be taken over by the face behind it.
  onFace(p) { return this.faces.some(f => Math.abs(p.x - f.x) < f.w * .45 && Math.abs(p.y - f.y) < f.h * .55); }
  findFaces(now) {
    const [W, H] = this.size(), M = Math.max(W, H), x0 = (W - M) / 2, y0 = (H - M) / 2; this.facedAt = now; this.busy[2] = 1; const x = this.snap(3, 128, x => { const q = 128 / M; x.scale(q, q); x.translate(-x0, -y0); });
    this.eyes[2].see(x.canvas.transferToImageBitmap(), r => { this.busy[2] = 0; if (!this.running) return; const N = (r || []).map(f => ({ x: x0 + f.x * M, y: y0 + f.y * M, w: f.w * M, h: f.h * M, t: now })); this.faces = N.concat(this.faces.filter(f => now - f.t < 1200 && !N.some(n => far(n, f) < f.w))); this.pump(); }, 0, true);
  }
  spot() {                                         // only works while a hand is missing or slipping away
    const now = performance.now(); if (!this.busy[2] && this.size()[0] && now - (this.facedAt || 0) > 600) return this.findFaces(now); const doubt = this.seek.find(s => s.locked && s.inFace && s.sure < .9 && now - s.proof > 220), just = !doubt && this.max === 1 && this.live.length && !this.seek.some(s => s.locked && s.miss); if (this.busy[2] || just && !this.search) return;
    const t = this.shown, lost = this.seek.find(s => s.locked && s.miss), open = this.seek.filter(s => !s.cut), [W, H] = this.size(); if (!(lost || doubt || open.length) || !W || (this.sent[2] === t && !lost)) return; if (just ? now - (this.lookedAt || 0) < 170 : !lost && !doubt && open.length === 1 && this.frames % (this.alone > 40 ? 5 : 2)) return;
    this.sent[2] = t; this.busy[2] = 1; this.lookedAt = now; const aim = lost || doubt, w = aim ? { x: aim.cut.x - aim.cut.s, y: aim.cut.y - aim.cut.s, s: aim.cut.s * 2 } : lookAt(W, H, this.looks++), x = this.snap(2, 192, x => { const q = 192 / w.s; x.scale(q, q); x.translate(-w.x, -w.y); }); this.alone = open.length === 1 ? (this.alone || 0) + 1 : 0;
    this.eyes[2].see(x.canvas.transferToImageBitmap(), r => { this.busy[2] = 0; if (!this.running) return; this.on.spot?.(w, r || []); if (just) return;
      if (doubt?.locked) { doubt.proof = now; if ((r || []).some(p => p.s > .3 && far(cutForPalm(p, w), doubt.cut) < doubt.cut.s * .5)) doubt.no = 0; else if (++doubt.no > 2) { doubt.free(); doubt.inFace = false; } }
      for (const p of r || []) { const c = cutForPalm(p, w); if (p.s < .3 && this.onFace({ x: w.x + p.x * w.s, y: w.y + p.y * w.s })) continue; const near = (q, f) => Math.hypot(q.cut.x - c.x, q.cut.y - c.y) < Math.min(q.cut.s, c.s) * f; if (this.seek.some(q => q.cut && !q.miss && near(q, .32))) continue;
        const s = this.seek.filter(q => q.locked && q.miss).sort((a, b) => Math.hypot(a.cut.x - c.x, a.cut.y - c.y) - Math.hypot(b.cut.x - c.x, b.cut.y - c.y))[0]; if (s && near(s, 1.1)) { s.found(c, t); this.sent[this.seek.indexOf(s)] = 0; continue; }
        const o = this.seek.find(q => !q.cut); if (!o) continue; o.aim(c, t); this.alone = 0; }
      this.pump(); }, .16);
  }
  got(k, r, cut, t) {
    const s = this.seek[k], was = s.locked; if (r) { const a = Math.cos(cut.r), b = Math.sin(cut.r), P = r.p.map(q => { const x = (q.x - .5) * cut.s, y = (q.y - .5) * cut.s; return { x: cut.x + x * a - y * b, y: cut.y + x * b + y * a, z: q.z * cut.s }; }), m = [0, 5, 9, 13, 17].reduce((c, i) => ({ x: c.x + P[i].x / 5, y: c.y + P[i].y / 5 }), { x: 0, y: 0 }), on = this.onFace(m), v = isHand(P, r.w, r.sure, palmSize(P), this.faces);
      s.real = was && s.real !== undefined ? s.real + (v - s.real) * (v > s.real ? .35 : .14) : v; if (on && !s.inFace) { s.proof = performance.now(); s.no = 0; } s.inFace = on;
      if (!this.trust) { if (!was && v < .2) r = null; else if (was && s.real < (on ? -1.7 : -2.8)) { s.free(); s.real = undefined; r = null; } } } else s.inFace = false; const held = s.take(r, cut, t, this.seek[1 - k]); if (!held) { s.mine = null; return; } if (s.t !== t) return; this.stats.reads++; 
    const pts = s.hand.map(this.place);
    if (!was || !s.mine || !this.live.includes(s.mine)) { const c = pts[9]; s.mine = this.live.filter(h => h !== this.seek[1 - k].mine && far(h.raw[9], c) < palmSize(pts) * 2.2)[0]; if (!s.mine) { if (s.age < 2) return; s.mine = new Hand('h' + this.n++ + '_'); s.mine.born = t; this.live.push(s.mine); } }     // a hand that blinked out comes back as itself; a new one must be seen twice
    if (t <= (s.mine.t ?? -1)) return; s.mine.step(pts, s.world, t); this.on.hand(s.mine, performance.now());
  }
  drop() { for (const h of this.live) this.on.gone(h); this.live = []; this.faces = []; this.seek = [new Seeker(0), new Seeker(1)]; }
}
