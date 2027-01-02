// The learned gesture reader: a small network over the last second of hand points.
// Learned from IPN Hand (CC BY 4.0, Benitez-Garcia et al., ICPR 2021). It is not part of the engine's own rules.
const T = 32, C = 128, SHAPES = [[640, 64], [64], [320, 96], [96], [288, 128], [128], [512, 128], [128], [128, 15], [15], [C], [C]];
export function weights(text) {
  const raw = Uint8Array.from(atob(text.trim()), c => c.charCodeAt(0)), all = new Float32Array(raw.buffer); let o = 0;
  return SHAPES.map(s => { const n = s.reduce((a, b) => a * b, 1), v = all.subarray(o, o + n); o += n; return v; });
}
// frames: 32 entries, 30 a second apart; each is 63 numbers (21 points x, y, z in picture heights) or null when no hand was seen
export function features(frames) {
  const ok = frames.map((f, i) => f ? i : -1).filter(i => i >= 0); if (ok.length < 3) return null;
  const Q = frames.map((f, t) => { if (f) return f; let a = ok[0], b = ok[ok.length - 1]; for (const i of ok) { if (i < t) a = i; if (i > t) { b = i; break; } } if (t < ok[0]) b = a; if (t > ok[ok.length - 1]) a = b; const k = a === b ? 0 : (t - a) / (b - a); return frames[a].map((v, j) => v + (frames[b][j] - v) * k); });
  const spans = Q.map(q => Math.hypot(q[27] - q[0], q[28] - q[1])), s = [...spans].sort((a, b) => a - b), palm = (s[15] + s[16]) / 2 + 1e-6;
  const mx = Q.reduce((a, q) => a + q[0], 0) / T, my = Q.reduce((a, q) => a + q[1], 0) / T, X = new Float32Array(T * 64);
  Q.forEach((q, t) => { const o = t * 64; for (let j = 3; j < 63; j++) X[o + j - 3] = (q[j] - q[j % 3]) / palm; X[o + 60] = (q[0] - mx) / palm; X[o + 61] = (q[1] - my) / palm; X[o + 62] = Math.log(spans[t] / palm + 1e-6); X[o + 63] = frames[t] ? 1 : 0; });
  return X;
}
function dense(x, rows, W, b, outs, relu, leak = 0) {
  const ins = x.length / rows, y = new Float32Array(rows * outs);
  for (let r = 0; r < rows; r++) { const o = r * outs; for (let i = 0; i < ins; i++) { const v = x[r * ins + i]; if (v === 0) continue; for (let j = 0; j < outs; j++) y[o + j] += v * W[i * outs + j]; } for (let j = 0; j < outs; j++) { y[o + j] += b[j]; if (relu && y[o + j] < 0) y[o + j] *= leak; } }
  return y;
}
export const off = [0, 1, 2, 3, 4].map(() => new Set());  // cells switched off by hand, layer by layer
export const seen = {};                            // what the network last looked at, layer by layer, for showing
// Two networks, trained apart on different lessons, look at the same second; the answer is where they agree. P.twin is the second one
export function think(P, frames, quiet) {
  const a = one(P, frames, quiet); if (!a || !P.twin || off.some(s => s.size)) return a; const b = one(P.twin, frames, true, P.twin.leak), m = a.map((v, i) => Math.pow(v + 1e-6, .7) * Math.pow(b[i] + 1e-6, .3)), sum = m.reduce((p, q) => p + q, 0); return m.map(v => v / sum);
}
function one(P, frames, quiet, leak) {
  const t0 = performance.now(), dark = (v, l, c) => { if (leak) return v; for (const q of off[l]) for (let i = q; i < v.length; i += c) v[i] = 0; return v; };
  const X = features(frames); if (!X) return null; const mu = P[10], sd = P[11]; let a = new Float32Array(T * C), t = T;
  for (let i = 0; i < T; i++) for (let j = 0; j < 64; j++) { const v = X[i * 64 + j], dv = i ? (v - X[(i - 1) * 64 + j]) * 4 : 0; a[i * C + j] = (v - mu[j]) / sd[j]; a[i * C + 64 + j] = (dv - mu[64 + j]) / sd[64 + j]; }
  dark(a, 0, C); if (!quiet) { seen.input = a; seen.layers = []; }
  [[5, 64], [5, 96], [3, 128]].forEach(([k, outs], l) => {
    const c = a.length / t, z = new Float32Array(t * c * k), h = k >> 1;
    for (let i = 0; i < t; i++) for (let n = 0; n < k; n++) { const s = i + n - h; if (s >= 0 && s < t) z.set(a.subarray(s * c, (s + 1) * c), i * c * k + n * c); }
    const y = dense(z, t, P[2 * l], P[2 * l + 1], outs, true, leak); t /= 2; a = new Float32Array(t * outs);
    for (let i = 0; i < t; i++) for (let j = 0; j < outs; j++) a[i * outs + j] = Math.max(y[2 * i * outs + j], y[(2 * i + 1) * outs + j]);
    dark(a, l + 1, outs); if (!quiet) seen.layers.push({ t, c: outs, v: a });
  });
  const h = dark(dense(a, 1, P[6], P[7], 128, true, leak), 4, 128); if (!quiet) seen.last = h;
  const o = dense(h, 1, P[8], P[9], 15, false), m = Math.max(...o), e = Array.from(o, v => Math.exp(v - m)), sum = e.reduce((p, q) => p + q, 0);
  if (!quiet) { const ms = performance.now() - t0; seen.ms = seen.ms ? seen.ms + (ms - seen.ms) * .1 : ms; } return e.map(v => v / sum);
}
