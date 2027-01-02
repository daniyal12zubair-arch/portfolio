// Is it a hand at all? The reader answers for anything you show it, a face or a sleeve too. This small network, trained here, looks at
// the shape of the 21 points, how sure the reader was and where the faces are, and throws the impostors out. Above 0 means a hand.
let N = null;
export async function loadHand() { const r = await fetch('hand.json'); if (!r.ok) throw new Error('hand.json ' + r.status); N = await r.json(); }
const F = new Float64Array(122), box = v => v < -4 ? -4 : v > 4 ? 4 : v;
function turn(p, m, k, o) { const ux = (p[9].x - p[0].x) * m, uy = p[9].y - p[0].y, z = Math.max(Math.hypot(ux, uy), Math.hypot(p[5].x - p[17].x, p[5].y - p[17].y) * 1.2, 1e-6), a = Math.atan2(ux, -uy), c = Math.cos(a), s = Math.sin(a), q = k || 1 / z;
  for (let i = 1; i < 21; i++) { const x = (p[i].x - p[0].x) * m * q, y = (p[i].y - p[0].y) * q; F[o++] = box(x * c + y * s); F[o++] = box(-x * s + y * c); F[o++] = box((p[i].z - p[0].z) * q); } return [s, c]; }
export function shape(h, w) { let out = 0; for (const m of [1, -1]) { turn(h, m, 0, 0); turn(w, m, 10, 60); for (const [mu, sd, A, a, B, b] of N.nets) { const H = a.length, hid = new Float64Array(H); for (let i = 0; i < 120; i++) { const v = (F[i] - mu[i]) / sd[i], R = A[i]; for (let j = 0; j < H; j++) hid[j] += v * R[j]; } let z = b[0]; for (let j = 0; j < H; j++) z += Math.tanh(hid[j] + a[j]) * B[j][0]; out += z; } } return out / 2 / N.nets.length; }
// h: 21 points in camera pixels, w: in metres, sure: the reader's own 0..1, z: palm size, faces: boxes in camera pixels
export function isHand(h, w, sure, z, faces) {
  if (!N) return 1; let f = [3, 3, 0, 1], cx = 0, cy = 0; for (const p of h) { cx += p.x / 21; cy += p.y / 21; }
  let near = Infinity; for (const a of faces) { let n = 0; for (const p of h) { const dx = (p.x - a.x) / a.w, dy = (p.y - a.y) / a.h; if (Math.abs(dx) < .65 && dy < 1.1 && dy > -.9) n++; } const b = [Math.min(3, Math.abs(cx - a.x) / a.w), Math.min(3, Math.abs(cy - a.y) / a.h), n / 21, Math.min(3, z / a.w)]; if (b[0] + b[1] < near) { near = b[0] + b[1]; f = b; } }
  const s = Math.max(1e-4, Math.min(1 - 1e-4, sure)), l = Math.max(-4, Math.min(6, Math.log(s / (1 - s)))), g = Math.max(-6, Math.min(6, shape(h, w))), v = [l, ...f, g, l * l / 5, g * g / 5, l * f[2], g * f[2]], [mu, sd, W] = N.mix; return v.reduce((a, x, i) => a + (x - mu[i]) / sd[i] * W[i], W[v.length]);
}
