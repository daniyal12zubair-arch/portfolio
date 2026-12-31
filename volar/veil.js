// Shows the hand and nothing else. The whole picture is squeezed down to a few dozen dots and blown up again, so a face or a room
// can't be made out; then only the hand is laid back on top, clear, inside a soft outline drawn from its own 21 points.
const CH = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]], pad = () => document.createElement('canvas').getContext('2d');
export class Veil {
  constructor() { this.a = pad(); this.b = pad(); this.m = pad(); this.c = pad(); this.v = null; }
  // the outline of one hand, white on nothing. to: camera pixels to mask pixels
  mask(x, P, to, k, size) {
    const w = size * k, q = P.map(to), go = (ids, t) => { x.lineWidth = w * t; x.beginPath(); ids.forEach((i, n) => x[n ? 'lineTo' : 'moveTo'](q[i].x, q[i].y)); x.stroke(); }; x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
    CH.forEach((c, i) => go(c, i ? .3 - (i === 4) * .05 : .34)); x.lineWidth = w * .34; x.beginPath(); [0, 1, 2, 5, 9, 13, 17].forEach((i, n) => x[n ? 'lineTo' : 'moveTo'](q[i].x, q[i].y)); x.closePath(); x.fill(); x.stroke();
    const d = { x: q[0].x - q[9].x, y: q[0].y - q[9].y }; x.lineWidth = w * .56; x.beginPath(); x.moveTo(q[0].x, q[0].y); x.lineTo(q[0].x + d.x * .16, q[0].y + d.y * .16); x.stroke();
  }
  // only the hand, cut out: returns a canvas in the same space as (w, h) with M = [a, b, c, d, e, f] taking camera pixels there
  cutout(src, W, H, hands, w, h, M) {
    const m = this.m, c = this.c, s = .25, mw = Math.max(2, Math.ceil(w * s)), mh = Math.max(2, Math.ceil(h * s)); if (m.canvas.width !== mw || m.canvas.height !== mh) { m.canvas.width = mw; m.canvas.height = mh; } else m.clearRect(0, 0, mw, mh); if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; }
    const k = Math.hypot(M[0], M[1]) * s, to = p => ({ x: (M[0] * p.x + M[2] * p.y + M[4]) * s, y: (M[1] * p.x + M[3] * p.y + M[5]) * s }); for (const q of hands) this.mask(m, q.P, to, k, q.size);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(m.canvas, 0, 0, w, h); c.globalCompositeOperation = 'source-in'; c.setTransform(...M); c.drawImage(src, 0, 0, W, H); c.setTransform(1, 0, 0, 1, 0, 0); return c.canvas;
  }
  // x: pen of a canvas w by h. hands: [{ P, size }] in camera pixels. zoom: follow the hand closely. dark: 0..1 over the blurred part
  draw(x, w, h, src, W, H, hands, { zoom = true, dark = .45, over = 1, tint = '#0b090d' } = {}) {
    const full = { x: W / 2, y: H / 2, k: Math.max(w / W, h / H) * over }; let to = full;
    if (zoom && hands.length) { const P = hands[0].P; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of P) { a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y); } to = { x: (a + c) / 2, y: (b + d) / 2, k: Math.max(full.k, Math.min(w / (c - a), h / (d - b)) * .62) }; }
    const v = this.v = zoom && this.v ? this.v : { ...to }, e = .12; v.x += (to.x - v.x) * e; v.y += (to.y - v.y) * e; v.k *= Math.pow(to.k / v.k, e); if (zoom) { const a = w / 2 / v.k, b = h / 2 / v.k; v.x = Math.max(a, Math.min(W - a, v.x)); v.y = Math.max(b, Math.min(H - b, v.y)); } const M = this.M = [-v.k, 0, 0, v.k, w / 2 + v.x * v.k, h / 2 - v.y * v.k];
    const { a, b } = this, q = Math.round(26 * W / H / 1.4), r = 26; if (a.canvas.width !== q) { a.canvas.width = q; a.canvas.height = r; b.canvas.width = q * 5; b.canvas.height = r * 5; } for (const o of [a, b, x]) { o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high'; }
    a.globalAlpha = .4; a.drawImage(src, 0, 0, q, r); b.drawImage(a.canvas, 0, 0, q * 5, r * 5); x.setTransform(...M); x.drawImage(b.canvas, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = dark; x.fillStyle = tint; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
    if (hands.length) x.drawImage(this.cutout(src, W, H, hands, w, h, M), 0, 0); return p => ({ x: M[0] * p.x + M[4], y: M[3] * p.y + M[5] });
  }
}
