// Five instruments made from maths, no recordings. Runs in a worker or in the page; gives plain arrays of samples.
const hz = m => 440 * 2 ** ((m - 69) / 12);
const TAU = 2 * Math.PI, rng = s => { let r = (s * 7919 + 13) % 2147483647; return () => (r = r * 16807 % 2147483647) / 1073741823 - 1; };
function finish(a, sr, level, fade = .2) {          // same loudness for every note, no clicks at either end
  const h = Math.min(a.length, Math.floor(sr * .3)); let e = 0, top = 0, dc = 0; for (let i = 0; i < h; i++) e += a[i] * a[i]; for (const v of a) { const t = Math.abs(v); if (t > top) top = t; }
  const k = Math.min(level / Math.sqrt(e / h), .98 / top), f = Math.floor(sr * fade), n = a.length;
  for (let i = 0; i < n; i++) a[i] *= k * Math.min(1, (n - i) / f); return a;
}

// ---------- plucked strings: a wave runs up and down the string, losing its edge as it goes
const STRING = {
  guitar:   { ring: 4.6, dull: .40, at: .15, tilt: 1.0, top: 5200, pickup: 0,   body: [[103, .5, 20], [204, .4, 26], [390, .15, 40]], thump: .09, level: .13 },
  bass:     { ring: 4.4, dull: .46, at: .22, tilt: 1.15, top: 1900, pickup: .20, body: [], thump: 0, level: .2 },
  electric: { ring: 6.5, dull: .30, at: .12, tilt: 1.0, top: 6500, pickup: .13, body: [], thump: 0, level: .13 },
};
function pluck(kind, m, sr) {
  const k = STRING[kind], f = hz(m), ring = Math.min(9, k.ring * (220 / f) ** .4), sec = Math.min(5, ring * .9 + .3), n = Math.floor(sec * sr), out = new Float32Array(n), period = sr / f, rnd = rng(m);
  const P = Math.max(4, Math.round(period)), ex = new Float32Array(P), H = Math.min(P >> 1, 220);
  // the starting shape, harmonic by harmonic: where you pluck decides which ones are missing
  for (let h = 1; h <= H; h++) { const a = Math.abs(Math.sin(Math.PI * h * k.at)) / h ** k.tilt / (1 + (h * f / k.top) ** 4) ** .5, ph = rnd() * Math.PI; for (let i = 0; i < P; i++) ex[i] += a * Math.sin(TAU * h * i / P + ph); }
  const s = k.dull, L = Math.ceil(period) + 8, line = new Float32Array(L), fall = 10 ** (-3 * period / sr / ring), d = period - s; let w = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const p = w - d + L * 2, a = Math.floor(p), t = p - a, v = line[a % L] * (1 - t) + line[(a + 1) % L] * t, o = fall * ((1 - s) * v + s * prev) + (i < P ? ex[i] : 0);
    prev = v; line[w] = o; w = (w + 1) % L; out[i] = o;
  }
  if (k.pickup) { const g = Math.max(1, Math.round(P * k.pickup)); for (let i = n - 1; i >= g; i--) out[i] -= out[i - g] * .85; }       // a magnetic pickup hears one spot on the string
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) out[i] *= Math.min(1, i / 30) / top;
  if (kind === 'bass') for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * 1.6) + .12 * out[i] * out[i];            // a little warmth, so small speakers still show the low notes
  for (const [bf, g, q] of k.body) for (let i = 0, e = Math.min(n, sr * .25); i < e; i++) out[i] += Math.sin(TAU * bf * i / sr) * g * k.thump * 3 * Math.exp(-i / sr * q * 1.6);
  return finish(out, sr, k.level);
}

// ---------- piano: stiff strings, so every overtone sits a little sharp; two or three strings per note; loud first, then a long quiet tail
const B = m => Math.exp(.0926 * m - 13.64) + Math.exp(-.0847 * m - 5.82);
const tune = {}; function pianoHz(m) {              // tuned by ear like a real one: octaves stretch until the overtones agree
  if (!tune[69]) { tune[69] = 440; const step = q => { const lo = q, hi = q + 12, c = 1200 + 1200 * Math.log2(Math.sqrt((1 + 4 * B(lo)) / (1 + B(lo))) / 1) ; return 2 ** (c / 14400); };
    for (let q = 70; q < 109; q++) tune[q] = tune[q - 1] * step(q - 12); for (let q = 68; q > 20; q--) tune[q] = tune[q + 1] / step(q); }
  return tune[m];
}
function piano(m, sr) {
  const f1 = pianoHz(m), b = B(m), f0 = f1 / Math.sqrt(1 + b), t60 = Math.min(16, 9.5 * (261 / f1) ** .62), sec = Math.min(6, t60 * .75 + .3), n = Math.floor(sec * sr), out = new Float32Array(n), rnd = rng(m);
  const at = m < 72 ? .122 : .122 - (m - 72) * .0018, strings = m < 32 ? 1 : m < 44 ? 2 : 3;
  for (let h = 1; h < 90; h++) {
    const f = h * f0 * Math.sqrt(1 + b * h * h); if (f > Math.min(11000, sr * .45)) break;
    const a = (Math.abs(Math.sin(Math.PI * h * at)) + .04) * h ** -.75 * Math.exp(-f / 2600) * f / Math.sqrt(f * f + 90 * 90); if (a < 2e-4) continue;
    const slow = 6.91 / t60 * .75 + f * .00045, fast = slow * 4 + 1.5;
    // together (fades fast), then the strings drifting very slightly apart (rings on)
    const parts = strings === 1 ? [[0, .55, fast * .6], [0, .45, slow]] : strings === 2 ? [[0, .62, fast], [.35, .22, slow], [-.35, .16, slow]] : [[0, .64, fast], [.45, .2, slow], [-.4, .16, slow]];
    for (const [ct, g, dec] of parts) {
      const w = TAU * f * 2 ** (ct / 1200) / sr, r = Math.exp(-dec / sr), c = 2 * r * Math.cos(w), rr = r * r, ph = 0, len = Math.min(n, Math.floor(8.5 / dec * sr)); let y1 = Math.sin(ph - w) / r, y2 = Math.sin(ph - 2 * w) / rr; const A = a * g;
      for (let i = 0; i < len; i++) { const y = c * y1 - rr * y2; y2 = y1; y1 = y; out[i] += A * y; }
    }
  }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); let lp = 0, l2 = 0;
  for (let i = 0; i < sr * .09; i++) { lp += (rnd() - lp) * .09; l2 += (lp - l2) * .2; out[i] = out[i] * Math.min(1, i / (sr * .0012)) + top * (.5 * l2 * Math.exp(-i / sr * 55)); }     // felt on string, wood behind it
  return finish(out, sr, .13);
}

// ---------- drums: a round skin has its own set of tones, not a musical ladder (1, 1.59, 2.14 ...)
const SKIN = [[1, 1, 1], [1.594, .55, 1.5], [2.136, .34, 2], [2.296, .22, 2.2], [2.653, .16, 2.6], [2.918, .12, 3], [3.156, .09, 3.4], [3.6, .06, 4]];
function noise(n, rnd) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = rnd(); return a; }
function band(a, sr, lo, hi) { const kh = 1 - Math.exp(-TAU * hi / sr), kl = 1 - Math.exp(-TAU * lo / sr); let x1 = 0, x2 = 0, y = 0, z = 0; for (let i = 0; i < a.length; i++) { x1 += (a[i] - x1) * kh; x2 += (x1 - x2) * kh; y += (x2 - y) * kl; const u = x2 - y; z += (u - z) * kl; a[i] = u - z; } return a; }
function skin(out, sr, f, drop, dropT, dec, g, rnd) { for (const [r, a, q] of SKIN) { let ph = 0; const jit = 1 + rnd() * .006, A = a * g * (1 + rnd() * .12); for (let i = 0; i < out.length; i++) { const t = i / sr, e = Math.exp(-t * dec * q); if (e < 1e-4) break; ph += TAU * f * r * jit * (1 + drop * Math.exp(-t / dropT)) / sr; out[i] += Math.sin(ph) * A * e; } } }
function metal(sr, sec, lo, hi, count, dec, spread, rnd, wash) {      // a cymbal: hundreds of clashing tones, the high ones leaving first
  const n = Math.floor(sec * sr), out = new Float32Array(n);
  for (let j = 0; j < count; j++) { const f = lo * (hi / lo) ** ((j + .5 + rnd() * .5) / count), d = dec * (1 + spread * f / 8000), w = TAU * f / sr, r = Math.exp(-d / sr), c = 2 * r * Math.cos(w), rr = r * r, ph = rnd() * 3.14, A = (.5 + .5 * Math.abs(rnd())) / Math.sqrt(count), len = Math.min(n, Math.floor(8 / d * sr)); let y1 = Math.sin(ph - w) / r, y2 = Math.sin(ph - 2 * w) / rr; for (let i = 0; i < len; i++) { const y = c * y1 - rr * y2; y2 = y1; y1 = y; out[i] += A * y; } }
  const z = band(noise(n, rnd), sr, lo * 1.6, 14000); for (let i = 0; i < n; i++) out[i] += z[i] * wash * Math.exp(-i / sr * dec * (1 + spread * .9)); return out;
}
export const TOMS = { tom1: 146.8, tom2: 110, floor: 73.4 };          // D, A, D: a common, consonant way to tune three toms
export function drum(name, take, sr) {
  const rnd = rng(name.length * 131 + name.charCodeAt(0) * 17 + take * 977 + 5), z = s => new Float32Array(Math.floor(s * sr)); let o;
  if (name === 'kick') { o = z(.55); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; ph += TAU * (52 + 95 * Math.exp(-t / .016) + 16 * Math.exp(-t / .07)) / sr; o[i] = Math.sin(ph) * Math.exp(-t * 8.5) * 1.1 + Math.sin(ph * 2.02) * .16 * Math.exp(-t * 20); }
    const c = band(noise(Math.floor(sr * .03), rnd), sr, 1200, 5200); for (let i = 0; i < c.length; i++) o[i] += c[i] * 1.1 * Math.exp(-i / sr * 210); return finish(o, sr, .32, .05); }
  if (name === 'snare') { o = z(.42); for (const [f, a, d] of [[184, .95, 24], [331, .6, 30], [286, .22, 19], [396, .16, 21], [512, .1, 24], [620, .07, 28]]) for (let i = 0, ph = 0; i < o.length; i++) { const t = i / sr; ph += TAU * f * (1 + .12 * Math.exp(-t / .009)) * (1 + take * .002) / sr; o[i] += Math.sin(ph) * a * Math.exp(-t * d); }
    const w = band(noise(o.length, rnd), sr, 1500, 9000), s = band(noise(o.length, rnd), sr, 300, 5000); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] += w[i] * (1.5 * Math.exp(-t * 17) * Math.min(1, t / .002)) + s[i] * 1.4 * Math.exp(-t * 95); } return finish(o, sr, .22, .06); }
  if (TOMS[name]) { const f = TOMS[name]; o = z(1.1); skin(o, sr, f, .16, .05, 3.4 + f / 60, 1, rnd); const c = band(noise(Math.floor(sr * .03), rnd), sr, 700, 4200); for (let i = 0; i < c.length; i++) o[i] += c[i] * 1.2 * Math.exp(-i / sr * 170); return finish(o, sr, .24, .1); }
  if (name === 'hat') return finish(metal(sr, .16, 3200, 13500, 90, 38, .5, rnd, 1.6), sr, .075, .04);
  if (name === 'open') return finish(metal(sr, .95, 2900, 13500, 110, 4.6, .5, rnd, 1.1), sr, .075, .15);
  if (name === 'crash') { o = metal(sr, 2.8, 380, 13000, 190, 1.35, 1.6, rnd, 1.0); for (let i = 0; i < sr * .02; i++) o[i] *= .35 + .65 * i / (sr * .02); return finish(o, sr, .11, .6); }
  o = metal(sr, 2.4, 520, 9500, 120, 1.7, 1.2, rnd, .22); for (const [f, a] of [[3150, .5], [4390, .35], [5870, .22]]) for (let i = 0; i < sr * .3; i++) o[i] += Math.sin(TAU * f * i / sr) * a * Math.exp(-i / sr * 26); return finish(o, sr, .07, .6);        // ride: a clear stick "ping" over a low wash
}
export const render = (kind, m, sr) => kind === 'drums' ? drum(...m.split(':').map((v, i) => i ? +v : v), sr) : kind === 'piano' ? piano(m, sr) : pluck(kind, m, sr);
export { pianoHz };
