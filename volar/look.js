// Sees hands. Two small neural networks (Google's, Apache 2.0) run on the processor in this thread: one spots palms in a picture,
// the other reads 21 points of one hand from a tight, turned cut-out. Pictures are used once and thrown away; nothing is sent anywhere.
const real = self.fetch.bind(self), home = self.location.origin;
self.fetch = (u, o) => { const h = String(u.url || u); return h.startsWith('blob:') || h.startsWith('data:') || new URL(h, self.location.href).origin === home ? real(u, o) : Promise.reject(new Error('blocked')); };
importScripts('vendor/litert.js');
const N = 224, D = 192; let hand, palm, face, fx, fin, hx, px, hin, pin; const anchors = [];
for (const [side, each] of [[24, 2], [12, 6]]) for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) for (let k = 0; k < each; k++) anchors.push([(x + .5) / side, (y + .5) / side]);
const seats = []; for (const [side, each] of [[16, 2], [8, 6]]) for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) for (let k = 0; k < each; k++) seats.push([(x + .5) / side, (y + .5) / side]);
const pen = n => new OffscreenCanvas(n, n).getContext('2d', { willReadFrequently: true, alpha: false });
async function run(model, x, n, ctx) {
  const d = ctx.getImageData(0, 0, n, n).data; for (let i = 0, j = 0; i < d.length; i += 4) { x[j++] = d[i] / 255; x[j++] = d[i + 1] / 255; x[j++] = d[i + 2] / 255; }
  const t = new LRT.Tensor(x, [1, n, n, 3]), out = await model.run(t), r = out.map(q => { const a = q.toTypedArray(); return Float32Array.from(a.length === undefined ? a[0] : a); }); t.delete(); out.forEach(q => q.delete()); return r;
}
const sig = v => 1 / (1 + Math.exp(-Math.max(-100, Math.min(100, v))));
async function read(img) {                         // 21 points in the cut-out, 0..1
  hx.drawImage(img, 0, 0, N, N); const [a, sure, side, w] = await run(hand, hin, N, hx), s = sure[0], p = [], q = [];
  for (let i = 0; i < 21; i++) { p.push({ x: a[i * 3] / N, y: a[i * 3 + 1] / N, z: a[i * 3 + 2] / N }); q.push({ x: w[i * 3], y: w[i * 3 + 1], z: w[i * 3 + 2] }); } return { p, w: q, sure: s, side: side[0] };
}
async function spot(img, least) {                  // palms in the picture: box and seven points, 0..1
  px.drawImage(img, 0, 0, D, D); const r = await run(palm, pin, D, px), [b, c] = r[0].length > r[1].length ? r : [r[1], r[0]], L = [];
  for (let i = 0; i < anchors.length; i++) { const s = sig(c[i]); if (s < least) continue; const [ax, ay] = anchors[i], o = i * 18, k = []; for (let j = 0; j < 7; j++) k.push({ x: b[o + 4 + j * 2] / D + ax, y: b[o + 5 + j * 2] / D + ay }); L.push({ s, x: b[o] / D + ax, y: b[o + 1] / D + ay, w: b[o + 2] / D, h: b[o + 3] / D, k }); }
  L.sort((p, q) => q.s - p.s); const keep = []; for (const p of L) if (!keep.some(q => over(p, q) > .3)) keep.push(p); return keep.slice(0, 6);
}
const F = 128; async function faces(img) {        // where the faces are, 0..1, so that they are never taken for a hand
  fx.drawImage(img, 0, 0, F, F); const d = fx.getImageData(0, 0, F, F).data; for (let i = 0, j = 0; i < d.length; i += 4) { fin[j++] = d[i] / 127.5 - 1; fin[j++] = d[i + 1] / 127.5 - 1; fin[j++] = d[i + 2] / 127.5 - 1; }
  const t = new LRT.Tensor(fin, [1, F, F, 3]), out = await face.run(t), r = out.map(q => { const a = q.toTypedArray(); return Float32Array.from(a.length === undefined ? a[0] : a); }); t.delete(); out.forEach(q => q.delete()); const [b, c] = r[0].length > r[1].length ? r : [r[1], r[0]], L = [];
  for (let i = 0; i < seats.length; i++) { const s = sig(c[i]); if (s < .5) continue; const [ax, ay] = seats[i], o = i * 16; L.push({ s, x: b[o] / F + ax, y: b[o + 1] / F + ay, w: b[o + 2] / F, h: b[o + 3] / F }); }
  L.sort((p, q) => q.s - p.s); const keep = []; for (const p of L) if (!keep.some(q => over(p, q) > .3)) keep.push(p); return keep.slice(0, 4);
}
const over = (a, b) => { const w = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2), h = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2); return w > 0 && h > 0 ? w * h / (a.w * a.h + b.w * b.h - w * h) : 0; };
onmessage = async ({ data: d }) => {
  if (d.load) {
    try {
      self.Module = { instantiateWasm: (im, ok) => { WebAssembly.instantiate(d.wasm, im).then(i => ok(i, d.wasm)); return {}; } }; await LRT.loadLiteRt(new URL(d.js, d.load).href);
      if (d.hand) { hand = await LRT.loadAndCompile(new Uint8Array(d.hand), { accelerator: 'wasm' }); hin = new Float32Array(N * N * 3); hx = pen(N); } if (d.palm) { palm = await LRT.loadAndCompile(new Uint8Array(d.palm), { accelerator: 'wasm' }); pin = new Float32Array(D * D * 3); px = pen(D); } if (d.face) { face = await LRT.loadAndCompile(new Uint8Array(d.face), { accelerator: 'wasm' }); fin = new Float32Array(F * F * 3); fx = pen(F); }
      let ms = 0; for (let i = 0; i < 3; i++) { const a = performance.now(); if (hand) await run(hand, hin, N, hx); if (palm) await run(palm, pin, D, px); ms = performance.now() - a; } postMessage({ ready: ms });
    } catch (e) { postMessage({ error: String(e && e.message || e) }); } return;
  }
  const a = performance.now(); let r = null; try { r = d.faces ? await faces(d.frame) : d.spot ? await spot(d.frame, d.spot) : await read(d.frame); } catch (e) { r = null; self.bad = e; if (!self.told) { self.told = 1; postMessage({ note: String(e && e.message || e) }); } } d.frame.close(); postMessage({ r, ms: performance.now() - a });
};
