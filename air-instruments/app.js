import { Harp } from './strings.js';
import { Keys, Taps, Stroke, Five, kit, drumAt, nearestDrum, KIT, WHO } from './taps.js';
import { Scan } from './scan.js';
import { Sound } from './sound.js';
import { Hands, loadEyes } from './hands.js';
import { TIPS, shape } from './engine.js';
const $ = i => document.getElementById(i), cv = $('art'), g = cv.getContext('2d'), video = $('cam'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, sound = new Sound();
const KINDS = { guitar: 'Guitar', bass: 'Bass', electric: 'Electric', piano: 'Piano', drums: 'Drums' }, RANGE = { guitar: [40, 84], electric: [40, 88], bass: [28, 60] };
const SWEET = new Set([0, 2, 4, 7, 9]), NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];       // strings settle on notes that always sound right together; the piano has all twelve
const set = { cam: '', fingers: [1, 1, 1, 1, 1], touch: 1, dim: .55, lines: true, bright: true }; let me = null; try { Object.assign(set, JSON.parse(localStorage.airSet || '{}')); me = JSON.parse(localStorage.airHand || 'null'); if (me?.wide) shape.wide = me.wide; } catch {}
let W = innerWidth, H = innerHeight, on = false, scan = null, kind = 'guitar', sparks = [], rings = [], drums = [], keyW = {}, plays = 0;
const strung = () => kind in RANGE;

// ---------- everything is made the same way: two points pulled apart. One scene per instrument, empty until you make something.
const scene = {}; for (const k in KINDS) {
  const h = scene[k] = new Harp((ev, { s, force = .5, u = .5, when = 0 }) => {
    if (ev === 'pluck') hitString(s, force, u, when);
    if (ev === 'made') { s.hit = s.rang = performance.now(); s.amp = .6; s.side = 1; if (k in RANGE) hitString(s, .5, .5); else { lay(true); burst(mid(s), k === 'piano' ? '255,255,255' : '255,214,102', .8, 0); } plays = 0; keep(); tell(); }
    if (ev === 'retune' && k in RANGE) sound.play(k, s.m, .3, 0, { id: s.id }); if (ev === 'gone') { sound.hush(v => v.id === s.id); lay(); keep(); tell(); }
  }); h.pcs = SWEET; if (RANGE[k]) [h.low, h.high] = RANGE[k]; else h.most = 1;
}
const now3 = () => scene[kind], mid = s => { const h = now3(), a = h.px(s.a), b = h.px(s.b); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
const keep = () => { try { localStorage.airStage = JSON.stringify({ kind, keyW, s: Object.fromEntries(Object.entries(scene).map(([k, h]) => [k, h.save()])) }); } catch {} };
function hitString(s, force, u, when = 0) {
  const h = now3(), a = h.px(s.a), b = h.px(s.b), p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  sound.play(kind, s.m, force, (p.x / W * 2 - 1) * .5, { id: s.id, when }); s.spark = { u, force, t: performance.now() }; played();
}
const played = () => { if (++plays === 6) tell(); };

// ---------- piano: its keys are as wide as your fingers, so each finger gets its own
const keys = new Keys(), handSize = () => hands.live.length ? hands.live.reduce((s, h) => s + h.size, 0) / hands.live.length : 0;
function spread(a, b) { const w = Math.abs(b.x - a.x), kw = Math.max(26, Math.min(110, keyW.piano || (handSize() ? handSize() * .34 : 52))); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w, kw, n: Math.max(0, Math.min(29, Math.round(w / kw))) }; }
function lay(fresh) {                              // place the piano or the kit where it was pulled out
  const h = now3(), s = h.list[0]; keys.list = []; drums = []; keys.down.clear(); if (!s || strung()) return; const a = h.px(s.a), b = h.px(s.b);
  if (kind === 'piano') { if (fresh && !keyW.piano) keyW.piano = Math.max(26, Math.min(110, handSize() ? handSize() * .34 : 52)); const q = spread(a, b); if (q.n < 5) { h.list = []; keyW.piano = 0; $('tip').textContent = 'Pull wider to open the piano'; return; }
    const kh = Math.min(q.w / q.n * 4.6, H * .5); keys.base = q.n < 10 ? 60 : q.n < 20 ? 48 : 36; keys.layout(q.x, Math.max(20, Math.min(q.y, H - kh - 70)), q.w, kh, q.n); sound.ready('piano', keys.list.map(k => k.m)); }
  else { const w = Math.abs(b.x - a.x); if (w < 220) { h.list = []; $('tip').textContent = 'Pull wider to lay out the drums'; return; } const kh = Math.min(w * .82, H - 90); drums = kit({ x: Math.min(a.x, b.x), y: Math.max(16, Math.min(Math.min(a.y, b.y), H - kh - 74)), w, h: kh }); sound.ready('drums', KIT.flatMap(d => [0, 1, 2].map(t => d[0] + ':' + t))); }
}
const whites = () => keys.list.filter(k => !k.black);
function press(id, k, force) { const o = keys.down.get(id); if (o === k.m) return; if (o !== undefined) release(id); keys.down.set(id, k.m); sound.play('piano', k.m, force, ((k.x + k.w / 2) / W * 2 - 1) * .5, { id: 'k' + k.m }); burst({ x: k.x + k.w / 2, y: k.y + k.h * (k.black ? .55 : .85) }, hue(k.m), force, -1.57); played(); }
function release(id) { const m = keys.down.get(id); if (m === undefined) return; keys.down.delete(id); if (![...keys.down.values()].includes(m)) sound.lift('k' + m); }
function hitDrum(d, force) { d.hit = performance.now(); d.force = force; sound.play('drums', d.name, force, (d.x / W * 2 - 1) * .6, { id: d.name === 'open' || d.name === 'hat' ? 'hat' : d.metal ? undefined : d.name }); burst({ x: d.x, y: d.y }, d.metal ? '255,214,102' : '120,214,255', force, null); played(); }

// ---------- what a hand does. The camera is always a moment late, so everything aims at where the finger is now, not where it was seen.
const LEAD = 16; let shownT = 0;
function useHand(h, now) {
  if (scan) { scan.feel(h, now); if (scan.step !== 'done') return; }
  const s = now3(), T = Math.min(now + LEAD, h.t + 72), id = h.id; h.taps ||= new Taps(me); h.taps.light = set.touch; h.five ||= new Five(); h.stroke ||= new Stroke(); if (kind === 'piano' && keys.list.length) h.keys = h.five.place(h, keys.box, keys.n);
  const busy = h.gap < .5 ? [0, 1] : [], skip = [0, 1, 2, 3, 4].filter(i => !set.fingers[i] || busy.includes(i)), taps = kind === 'piano' || kind === 'drums' ? h.taps.feel(h, skip) : [];
  if (h.pinch) { if (!h.loose && h.gap < .36) { const p = h.mid(Math.min(now, h.t + 25)); (h.pins ||= []).push({ t: h.t, p }); if (h.pins.length > 14) h.pins.shift(); if (kind === 'drums' && drums.length && !s.grips.has(id) && !s.endNear(p)) stick(h, h.mid(T), now); else { s.grip(id, p); if (s.grips.has(id)) lift(h); if (!strung() && s.grips.get(id)?.s) lay(); } } h.was = true; return; }
  if (h.was) { h.was = false; const calm = Math.hypot(h.palm.vx, h.palm.vy) < h.size * 1.6, back = calm && h.pins?.filter(q => q.t <= h.t - 115).at(-1); if (back && s.grips.has(id)) s.grip(id, back.p); h.pins = null; s.letGo(id);     // opening the fingers must not drag the end along, so it stays where you held it
    h.rest = now; if (!strung()) lay(); }
  if (h.fist) { if (!h.shut) { h.shut = true; if (kind !== 'drums') { sound.hush(() => true, .035); s.list.forEach(q => q.rang = q.hit = -1e9); } } if (kind !== 'drums') { lift(h); return; } } else h.shut = false;
  if (now - (h.rest || -1e9) < 140) return;
  if (kind === 'drums') { if (!drums.length) return; const r = stick(h, h.fist ? h.at(9, T) : h.at(8, T), now); if (!r && now - (h.hitAt || -1e9) > 160 && Math.abs(h.down(0)) < 2.2) for (const e of taps) if (e.down) hitDrum(nearestDrum(drums, h.at(TIPS[e.i], T)), e.force * .85); return; }
  if (kind === 'piano') { if (keys.list.length) for (const e of taps) { const k = id + TIPS[e.i]; if (e.down) { const key = keyUnder(h, e.i); if (key) press(k, key, e.force); } else release(k); } return; }
  const folded = h.folded, some = folded.some(Boolean);          // when you point with one finger, the folded ones don't play
  for (const [k, i] of TIPS.entries()) {
    if (skip.includes(k) || (some && folded[k])) { s.lift(id + i); continue; } const f = h.f[i], own = Math.hypot(f.vx, f.vy) > Math.hypot(h.palm.vx, h.palm.vy) * .8;
    s.tip(id + i, h.at(i, T), now, { T, hand: id, own, speed: h.speed(i) / set.touch, sure: Math.max(5, h.size * (h.speed(i) < 1.6 ? .15 : .05)) });
  }
}
// the key that belongs to this finger; if the fingertip is over a black key, that one
function keyUnder(h, i) { const w = whites()[h.keys?.[i]]; if (!w) return; const p = h.at(TIPS[i], shownT || h.t), b = keys.list.find(k => k.black && Math.abs(p.x - k.x - k.w / 2) < k.w * .6 && p.y > k.y && p.y < k.y + k.h); return b || w; }
function stick(h, p, now) { h.point = p; const r = h.stroke.feel(p.y, h.down(h.fist ? 9 : 8), h.size, now); if (r) { h.hitAt = now; hitDrum(nearestDrum(drums, { x: p.x, y: p.y + h.size * Math.min(.45, h.stroke.top * .05) }), Math.min(1, r / Math.sqrt(set.touch))); } return r; }      // an index finger, a fist or a pinched imaginary stick
const lift = h => { for (const i of TIPS) { now3().lift(h.id + i); release(h.id + i); } h.taps?.quiet(); };
const place = p => { const vw = video.videoWidth || video.width, vh = video.videoHeight || video.height, k = Math.max(W / vw, H / vh); return { x: W / 2 - (p.x - vw / 2) * k, y: H / 2 + (p.y - vh / 2) * k, z: p.z * k }; };       // the picture fills the screen, cropped and mirrored
const hands = new Hands(place, { hand: useHand, picture: film, gone(h) { now3().letGo(h.id); lift(h); if (!strung() && h.was) lay(); } });
hands.auto = set.bright;

// ---------- the picture you see is the very one the hands were read from, so the marks sit exactly on your fingers
const pic = $('pic'), px = pic.getContext('2d', { alpha: false }), reel = []; let shownPic = null;
function film(t, now) { const [w, h] = hands.size(); if (!w) return; const o = reel.length < 5 ? { c: document.createElement('canvas') } : reel.shift(); if (o.c.width !== w || o.c.height !== h) { o.c.width = w; o.c.height = h; } o.c.getContext('2d', { alpha: false }).drawImage(hands.video, 0, 0, w, h); o.t = t; o.came = now; reel.push(o); }
function project(now) {
  const read = Math.min(...hands.live.map(h => h.t)), o = reel.findLast(p => p.t <= read || now - p.came > 55) || (hands.live.length ? null : reel.at(-1)); if (!o || o === shownPic || o.t < shownT) return; shownPic = o; shownT = o.t;
  if (pic.width !== o.c.width || pic.height !== o.c.height) { pic.width = o.c.width; pic.height = o.c.height; } px.drawImage(o.c, 0, 0);
}

// ---------- words on the screen: one short line, only when it helps
let seenHand = 0, said = 0;
function tell() {
  if (scan && scan.step !== 'done') return;
  const made = now3().list.length; let t = '';
  if (!on) t = made ? '' : 'Or make one here: press and drag'; else if (!made) t = { piano: 'Pinch with both hands, pull sideways to open a piano', drums: 'Pinch with both hands, pull sideways to lay out drums' }[kind] || 'Pinch with both hands, then pull apart';
  else if (plays < 6) t = { piano: 'Tap any finger in the air', drums: 'Drum in the air' }[kind] || 'Now run your fingers through it'; $('tip').textContent = t; $('tip').style.top = on ? '' : 'calc(50% + 46px)'; document.body.classList.toggle('made', !!made); $('undo').hidden = $('clear').hidden = !made && !now3().past.length;
}
function watch(now) { if (!on || now - said < 400 || (scan && scan.step !== 'done')) return; said = now; if (hands.live.length) { if (seenHand < 0) tell(); seenHand = now; const big = hands.live.some(h => h.size > H * .42); if (big) { $('tip').textContent = 'Move back a little'; seenHand = -1; } return; } if (seenHand > 0 && now - seenHand > 1600) { $('tip').textContent = hands.stats.light < 38 ? 'It is too dark to see your hands. Turn on a light' : 'Show me your hands'; seenHand = -1; } }

// ---------- drawing. Colour follows pitch: low is red, high is blue
const STOPS = [[255, 74, 61], [255, 150, 31], [255, 226, 61], [93, 255, 138], [53, 214, 255]];
const hue = m => { const [lo, hi] = RANGE[kind] || [40, 88], t = Math.max(0, Math.min(4, (m - lo) / (hi - lo - 8) * 4)), i = Math.min(3, Math.floor(t)), f = t - i; return STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * f)).join(','); };
function burst(p, c, force, dir) { rings.push({ ...p, c, t: performance.now() }); if (still) return; for (let i = 0; i < 5 + force * 12; i++) { const e = dir === null ? Math.random() * 6.28 : dir + (Math.random() < .5 ? 0 : Math.PI) + (Math.random() - .5) * 1.3, v = (60 + Math.random() * 280) * force; sparks.push({ x: p.x, y: p.y, vx: Math.cos(e) * v, vy: Math.sin(e) * v - 40, life: .25 + Math.random() * .4, c }); } if (sparks.length > 220) sparks.splice(0, sparks.length - 220); }
const line = (path, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(path); }, dot = (p, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); };
function text(t, x, y, px, c = '#fff', w = 600) { g.font = `${w} ${px}px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); }
// a string: at rest, held out of line by fingers, and ringing after they let go
function wire(a, b, c, amp, t, side, faint = 1, held = []) {
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, at = (u, v) => ({ x: a.x + (b.x - a.x) * u + nx * v, y: a.y + (b.y - a.y) * u + ny * v });
  const bow = v => { const p = new Path2D(), P = [a, ...held.map(q => at(q.u, q.d)), b]; p.moveTo(a.x, a.y); if (P.length === 2) { const m = at(.5, v); p.quadraticCurveTo(m.x, m.y, b.x, b.y); } else { for (let i = 1; i < P.length - 1; i++) { const k = .16, A = P[i - 1], M = P[i], B = P[i + 1]; p.lineTo(M.x + (A.x - M.x) * k, M.y + (A.y - M.y) * k); p.quadraticCurveTo(M.x, M.y, M.x + (B.x - M.x) * k, M.y + (B.y - M.y) * k); } p.lineTo(b.x, b.y); } return p; };
  const sway = held.length ? 0 : amp * Math.min(64, l * .2) * 2; if (sway > 1.5) for (const f of [1, .62, -.62, -1]) line(bow(sway * f), 1.4, `rgba(${c},${.45 * faint})`);
  const p = bow(sway * Math.cos(t * .055) * side), hot = 1 + (held.length ? .7 : amp * 1.6); for (const [w, o] of [[40, .018], [31, .024], [23, .036], [16, .06], [10, .12], [7, .18]]) line(p, w, `rgba(${c},${o * faint * hot})`); line(p, 3.8, `rgba(${c},${faint})`); line(p, 1.4, `rgba(255,255,255,${.95 * faint})`);
}
// Every visible fingertip pushes the strings it meets. The string leans with the finger, then slips off and rings.
function push(s, now) {
  const tips = []; for (const h of hands.live) { if (h.pinch || h.fist || now - (h.rest || -1e9) < 140) continue; const f = h.folded, some = f.some(Boolean); TIPS.forEach((i, k) => { if (set.fingers[k] && !(some && f[k]) && !(h.gap < .5 && k < 2)) tips.push({ id: h.id + i, p: h.at(i, shownT || h.t), r: h.size }); }); }
  for (const t of touch.values()) if (!t.hold && !s.grips.has(t.id)) tips.push({ id: t.id, p: t.p, r: 130 });
  for (const q of s.list) {
    const a = s.px(q.a), b = s.px(q.b), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, was = q.on || new Map(), nowOn = new Map(); q.near = []; q.held = [];
    for (const { id, p, r } of tips) {
      const d = (p.x - a.x) * nx + (p.y - a.y) * ny, u = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l / l, side = Math.sign(d) || 1, o = was.get(id) || { side, held: 0 }; if (u < -.03 || u > 1.03) { if (o.held) let_go(q, o, now); continue; } nowOn.set(id, o);
      const reach = Math.min(r * .24, l * .22) * Math.min(1, 5 * Math.min(u, 1 - u) + .15), soft = Math.abs(d) / r; if (soft < .5) q.near.push({ u: Math.max(0, Math.min(1, u)), k: 1 - soft / .5 });
      if (!o.held && side !== o.side) { o.held = side; o.far = 0; } if (o.held) { if (side !== o.held) { o.side = side; let_go(q, o, now); } else { o.far = Math.max(o.far, Math.min(1, Math.abs(d) / reach)); if (Math.abs(d) > reach) { o.side = side; let_go(q, o, now); } else q.held.push({ u: Math.max(.02, Math.min(.98, u)), d }); } } else o.side = side;
    }
    for (const [id, o] of was) if (!nowOn.has(id) && o.held) let_go(q, o, now); q.on = nowOn; q.held.sort((x, y) => x.u - y.u);
  }
}
function let_go(q, o, now) { const f = q.spark && now - q.spark.t < 700 ? q.spark.force : .3; q.amp = Math.max(.25 + .75 * f, q.amp * Math.exp(-(now - (q.rang || 0)) / 600)) * Math.max(.45, o.far || 1); q.rang = now; q.side = o.held; o.held = 0; if (q.spark && !q.spark.shown) { q.spark.shown = true; const s = now3(), a = s.px(q.a), b = s.px(q.b), u = q.spark.u; burst({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, hue(q.m), f, Math.atan2(b.y - a.y, b.x - a.x)); } }
function note(a, b, m, al) { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; let nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l; if (ny > 0) { nx = -nx; ny = -ny; } const t = NAMES[m % 12], x = Math.max(20, Math.min(W - 20, (a.x + b.x) / 2 + nx * 26)), y = (a.y + b.y) / 2 + ny * 26; g.globalAlpha = al; g.lineWidth = 4; g.strokeStyle = '#101112'; g.lineJoin = 'round'; g.font = '600 18px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(t, x, y); text(t, x, y, 18); g.globalAlpha = 1; }
function drawStrings(now, s) {
  push(s, now); g.globalCompositeOperation = 'lighter';
  for (const q of s.list) {
    const age = Math.max(0, now - (q.rang ?? -1e9)), a = s.px(q.a), b = s.px(q.b), c = hue(q.m); wire(a, b, c, still || age > 4500 ? 0 : (q.amp || 0) * Math.exp(-age / (380 + (84 - q.m) * 22)), age, q.side || 1, 1, q.held); dot(a, 5, '#fff'); dot(b, 5, '#fff');
    for (const n of q.near || []) { const x = a.x + (b.x - a.x) * n.u, y = a.y + (b.y - a.y) * n.u; if (!q.held.length) { dot({ x, y }, 5 + 12 * n.k, `rgba(${c},${.35 * n.k * n.k})`); dot({ x, y }, 4 * n.k, `rgba(255,255,255,${n.k})`); } }        // it lights up where a finger is about to touch
  }
  const d = s.draft; if (d) wire(d.a, d.b, hue(d.m), 0, 0, 1, d.l > .1 ? .9 : .35); g.globalCompositeOperation = 'source-over';
  for (const q of s.list) { const al = [...s.grips.values()].some(v => v.s === q) ? 1 : Math.min(1, 2 - (now - q.hit) / 500); if (al > 0) note(s.px(q.a), s.px(q.b), q.m, al); } if (d && d.l > .1) note(d.a, d.b, d.m, 1);
}
const WH = new Set([0, 2, 4, 5, 7, 9, 11]);
function drawKeys(list, faint = 1) {
  const lit = new Set(keys.down.values()), mine = new Map(); if (list === keys.list) for (const h of hands.live) if (h.keys && !h.pinch) [0, 1, 2, 3, 4].forEach(i => { if (set.fingers[i]) { const k = keyUnder(h, i); if (k) mine.set(k.m, { h, i, k }); } });
  g.globalAlpha = faint; for (const k of [...list.filter(k => !k.black), ...list.filter(k => k.black)]) { const hit = lit.has(k.m), own = mine.has(k.m), sink = hit ? 5 : 0; g.beginPath(); g.roundRect(k.x + 1, k.y + sink, k.w - 2, k.h, [0, 0, 7, 7]); g.fillStyle = hit ? `rgb(${hue(k.m)})` : k.black ? (own ? '#3a3f44' : '#101112') : own ? '#fff' : on ? 'rgba(226,226,222,.62)' : '#e9e9e6'; g.fill(); if (k.black) { g.lineWidth = 1; g.strokeStyle = '#5a5d5f'; g.stroke(); } if (!k.black && k.m % 12 === 0 && k.w > 24) text('C', k.x + k.w / 2, k.y + k.h - 16 + sink, 14, '#101112'); }
  // a thread from each finger to the key it plays, so you always see which one is yours
  for (const { h, i, k } of mine.values()) { const p = h.at(TIPS[i], shownT || h.t), hit = lit.has(k.m), c = hue(k.m), end = { x: k.x + k.w / 2, y: k.y + k.h * (k.black ? .8 : .74) }, q = new Path2D(); q.moveTo(p.x, p.y); q.bezierCurveTo(p.x, (p.y + end.y) / 2, end.x, (p.y + end.y) / 2, end.x, end.y); line(q, hit ? 5 : 1.6, `rgba(${hit ? c : '255,255,255'},${hit ? .95 : .4})`); if (hit) line(q, 14, `rgba(${c},.25)`); dot(end, hit ? 9 : 4.5, hit ? '#fff' : `rgb(${c})`); }
  g.globalAlpha = 1;
}
const ghost = new Keys(); function drawOpening(s) { const d = s.draft; if (!d) return; if (kind === 'piano') { const q = spread(d.a, d.b); line(new Path2D(`M${d.a.x} ${d.a.y}L${d.b.x} ${d.b.y}`), 3, '#fff'); if (q.n >= 3) { ghost.base = q.n < 10 ? 60 : q.n < 20 ? 48 : 36; ghost.layout(q.x, q.y, q.w, Math.min(q.w / q.n * 4.6, H * .5), q.n); drawKeys(ghost.list, q.n < 5 ? .3 : .75); } } else { const w = Math.abs(d.b.x - d.a.x); line(new Path2D(`M${d.a.x} ${d.a.y}L${d.b.x} ${d.b.y}`), 3, '#fff'); if (w > 90) { g.globalAlpha = w < 220 ? .3 : .75; drawDrums(0, kit({ x: Math.min(d.a.x, d.b.x), y: Math.min(d.a.y, d.b.y), w, h: Math.min(w * .82, H - 90) })); g.globalAlpha = 1; } } }
function handles(s) { const q = s.list[0]; if (q) for (const e of ['a', 'b']) dot(s.px(q[e]), 6, '#fff'); }
function drawDrums(now, list) { const aim = new Set(); if (list === drums && list.length) for (const h of hands.live) aim.add(nearestDrum(list, h.fist ? h.at(9, shownT) : h.at(8, shownT))); for (const d of list) { const age = Math.max(0, now - d.hit), e = d.hit < 0 ? 0 : Math.exp(-age / (d.metal ? 420 : 170)) * d.force, c = d.metal ? '255,214,102' : '120,214,255', r = d.r * (still ? 1 : 1 + e * .06); g.beginPath(); g.arc(d.x, d.y, r, 0, 7); g.fillStyle = `rgba(${c},${(aim.has(d) ? .24 : .09) + e * .45})`; g.fill(); for (const [w, o] of [[14, .05], [8, .12], [2.5, .95]]) line2(w, `rgba(${c},${o + e * .1})`); if (d.metal) for (const q of [.68, .22]) { g.beginPath(); g.arc(d.x, d.y, r * q, 0, 7); line2(1, `rgba(${c},.4)`); } if (d.r > 26) text(d.label, d.x, d.y + (d.metal ? r * .45 : 0), Math.max(13, Math.min(17, d.r * .28))); } }
const line2 = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]];
function drawHand(h) {
  const t = shownT || h.t, P = Array.from({ length: 21 }, (_, i) => h.at(i, t)), r = Math.max(3, h.size * .045), busy = scan && scan.step !== 'done'; h.tips = P;
  if (set.lines || busy) { g.lineJoin = 'round'; const p = new Path2D(); for (const b of BONES) b.forEach((i, k) => k ? p.lineTo(P[i].x, P[i].y) : p.moveTo(P[i].x, P[i].y)); line(p, 2, 'rgba(255,255,255,.4)'); }
  if (busy) { const o = scan.hands.get(h.id); TIPS.forEach((i, k) => { const full = scan.step === 'open' ? o?.ring[k] || 0 : scan.step === 'tap' ? (k < scan.finger ? 1 : 0) : 1, me = scan.step === 'tap' && k === scan.finger; g.beginPath(); g.arc(P[i].x, P[i].y, r * 3, 0, 7); line2(3, 'rgba(255,255,255,.28)'); if (full) { g.beginPath(); g.arc(P[i].x, P[i].y, r * 3, -1.57, -1.57 + 6.283 * full); line2(4, '#8fd3a8'); } if (me) { g.beginPath(); g.arc(P[i].x, P[i].y, r * (3.4 + Math.sin(performance.now() / 140) * .5), 0, 7); line2(5, '#ffd666'); } dot(P[i], r, me ? '#ffd666' : '#fff'); }); return; }
  TIPS.forEach((i, k) => { if (h.pinch && k < 2) return; const live = set.fingers[k], hit = keys.down.has(h.id + i); dot(P[i], r * (hit ? 3 : 2), live ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.08)'); dot(P[i], r * (hit ? 1.4 : 1), live ? '#fff' : '#8a8d8f'); }); if (h.pinch) { const m = h.mid(t); dot(m, r * 3.4, 'rgba(255,255,255,.22)'); dot(m, r * 1.5, '#fff'); }
}
function drawScan(now) { if (!scan) return; scan.tick(now, hands.live); if (scan.step === 'done') { me = scan.me; if (me.wide) shape.wide = me.wide; for (const h of hands.live) h.taps = null; try { localStorage.airHand = JSON.stringify(me); } catch {} scan = null; $('skip').hidden = true; plays = 0; tell(); return; }
  const [a, b] = scan.words; if ($('tip').textContent !== a) $('tip').textContent = a; text(b, W / 2, 118, 16, '#d5d7d8', 500); if (scan.step === 'turn') [-1, 1].forEach((d, i) => { const x = W / 2 + d * 46, y = 152; g.lineCap = 'round'; line(new Path2D(`M${x - d * 26} ${y}H${x + d * 26}`), 6, 'rgba(255,255,255,.25)'); if (scan.ways[i]) line(new Path2D(`M${x - d * 26} ${y}H${x - d * 26 + d * 52 * scan.ways[i]}`), 6, '#8fd3a8'); }); }
let last = 0; function draw(now) {
  const dt = Math.min(.05, (now - last) / 1000), s = now3(); last = now; if (on) project(now); const busy = scan && scan.step !== 'done'; g.clearRect(0, 0, W, H); g.lineCap = 'round';
  if (busy) {} else if (strung()) drawStrings(now, s); else { if (kind === 'piano') drawKeys(keys.list); else drawDrums(now, drums); drawOpening(s); handles(s); }
  for (const h of hands.live) drawHand(h); drawScan(now); g.globalCompositeOperation = 'lighter';
  for (const r of rings) { const t = Math.max(0, now - r.t) / 420; if (t < 1) { g.beginPath(); g.arc(r.x, r.y, 8 + 36 * t, 0, 7); line2(3 * (1 - t), `rgba(${r.c},${1 - t})`); } } while (rings.length && now - rings[0].t > 420) rings.shift();
  for (let i = sparks.length; i--;) { const p = sparks[i]; p.life -= dt; if (p.life <= 0) { sparks.splice(i, 1); continue; } p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.beginPath(); g.moveTo(p.x - p.vx * .02, p.y - p.vy * .02); g.lineTo(p.x, p.y); line2(2, `rgba(${p.c},${Math.min(1, p.life * 3)})`); }
  g.globalCompositeOperation = 'source-over';
}
function tick(now) { requestAnimationFrame(tick); now = performance.now(); watch(now); draw(now); readout(now); }

// ---------- camera
const label = t => $('go').querySelector('span').textContent = t; let lock; const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} }, warm = () => { sound.wake(); if (strung()) { const [a, b] = RANGE[kind]; sound.ready(kind, Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(m => SWEET.has(m % 12))); } else lay(); };
const ask = () => navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(set.cam ? { deviceId: { ideal: set.cam } } : { facingMode: 'user' }), width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
async function start() {
  const bar = $('go').querySelector('i'); $('go').disabled = true; warm(); let stream;
  try { if (!navigator.mediaDevices?.getUserMedia) throw new Error(); stream = await ask(); }
  catch (e) { $('tip').textContent = e.name === 'NotFoundError' ? 'No camera found here. You can still press and drag.' : e.name === 'NotReadableError' ? 'Another app is using the camera. Close it and try again.' : 'The camera is blocked here. If you are inside an app, open this page in Safari or Chrome.'; $('go').disabled = false; return; }
  label('Loading'); let eyes; try { eyes = await loadEyes(p => bar.style.transform = `scaleX(${p})`); video.srcObject = stream; await video.play(); }
  catch (e) { console.warn(e); stream.getTracks().forEach(t => t.stop()); $('tip').textContent = 'The hand engine did not load. Check the connection and try again.'; label('Try again'); $('go').disabled = false; return; }
  bar.style.transform = 'scaleX(0)'; live(eyes); stream.getVideoTracks()[0].onended = stop; hands.start(video, eyes); awake(); cameras();
}
function live() { on = true; reel.length = 0; shownT = 0; shownPic = null; document.body.classList.add('cam'); label('Camera off'); $('go').disabled = false; $('more').hidden = false; seenHand = performance.now(); plays = 0; learn(!me?.known); }
function learn(full) { sound.ready('piano', SCALE); scan = new Scan(full ? null : me, f => sound.play('piano', SCALE[f], .6)); $('skip').hidden = !full; $('tip').style.top = ''; }
const SCALE = [60, 62, 64, 65, 67];
function stop() { on = false; scan = null; hands.stop(); reel.length = 0; video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null; document.body.classList.remove('cam'); label('Turn on the camera'); $('more').hidden = $('skip').hidden = $('panel').hidden = true; lock?.release?.(); tell(); }
$('go').onclick = () => on ? stop() : start(); $('skip').onclick = () => { scan?.end(); if (scan && !scan.learned) scan.me.known = false; };

// ---------- the camera and finger settings
const saveSet = () => { try { localStorage.airSet = JSON.stringify(set); } catch {} };
async function cameras() { try { const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'), now = video.srcObject?.getVideoTracks()[0]?.getSettings().deviceId; $('cams').innerHTML = ''; l.forEach((d, i) => $('cams').add(new Option(d.label.replace(/\s*\([0-9a-f:]+\)$/i, '') || 'Camera ' + (i + 1), d.deviceId, false, d.deviceId === now))); } catch {} }
$('cams').onchange = async () => { set.cam = $('cams').value; saveSet(); video.srcObject?.getTracks().forEach(t => { t.onended = null; t.stop(); }); hands.drop(); try { const st = await ask(); video.srcObject = st; await video.play(); st.getVideoTracks()[0].onended = stop; } catch { stop(); $('tip').textContent = 'That camera did not start. Try another one.'; } };
$('fingers').innerHTML = WHO.map((w, i) => `<button data-i="${i}" aria-pressed="${!!set.fingers[i]}">${w[0].toUpperCase() + w.slice(1)}</button>`).join('');
$('fingers').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (set.fingers[i] && set.fingers.filter(Boolean).length === 1) return; set.fingers[i] = set.fingers[i] ? 0 : 1; b.setAttribute('aria-pressed', !!set.fingers[i]); for (const h of hands.live) lift(h); saveSet(); };
const look = () => pic.style.filter = `brightness(${set.dim}) saturate(.85)`; $('touch').value = 2.2 - set.touch; $('dim').value = set.dim; $('lines').checked = set.lines; $('bright').checked = set.bright; look();
$('touch').oninput = () => { set.touch = 2.2 - $('touch').value; saveSet(); }; $('dim').oninput = () => { set.dim = +$('dim').value; look(); saveSet(); }; $('lines').onchange = () => { set.lines = $('lines').checked; saveSet(); }; $('bright').onchange = () => { hands.auto = set.bright = $('bright').checked; hands.meter(); saveSet(); };
$('more').onclick = () => { $('panel').hidden = !$('panel').hidden; $('more').setAttribute('aria-expanded', !$('panel').hidden); }; $('again').onclick = () => { $('panel').hidden = true; learn(true); };
let read = 0; function readout(now) {
  if ($('panel').hidden || now - read < 200) return; read = now; const two = hands.live.slice().sort((a, b) => a.raw[9].x - b.raw[9].x), s = hands.stats;
  $('see').innerHTML = [0, 1].map(k => { const h = two.length === 1 ? (two[0].raw[9].x > W / 2 ? 1 : 0) === k && two[0] : two[k], f = h && h.folded; return `<div><b>${k ? 'Right' : 'Left'}</b>${WHO.map((w, i) => `<i class="${h ? f[i] ? 'half' : 'on' : ''}" title="${w}"></i>`).join('')}<span>${h ? '5 fingers' : 'not seen'}</span></div>`; }).join('');
  $('speed').textContent = `${Math.round(s.fps)} pictures a second, each hand read in ${Math.round(s.ms)} ms. Light: ${s.light < 45 ? 'too low, turn on a lamp' : s.light < 80 ? 'a bit low' : 'good'}.`;
}

// ---------- touch and mouse: drag on empty space to make, drag an end to change, swipe or tap to play
const touch = new Map(), at = e => ({ x: e.clientX, y: e.clientY });
cv.addEventListener('pointerdown', e => {
  warm(); try { cv.setPointerCapture(e.pointerId); } catch {} const s = now3(), id = 'p' + e.pointerId, p = at(e), t = { id, p, from: p }; touch.set(e.pointerId, t); t.hold = s.grip(id, p, { draw: false, reach: Math.max(.04, 24 / s.unit) }); if (t.hold) return;
  if (kind === 'piano' && keys.list.length) { const k = keys.at(p); if (k) { t.play = true; press(id, k, .42 + .5 * (p.y - k.y) / k.h); } return; } if (kind === 'drums' && drums.length) { const d = drumAt(drums, p, 6); if (d) hitDrum(d[1], 1 - .4 * d[0]); return; }
  t.make = [...touch.values()].filter(o => o.make).length < 1; s.tip(id, p, performance.now());
});
cv.addEventListener('pointermove', e => { const t = touch.get(e.pointerId); if (!t) return; const s = now3(); for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = t.p = at(q);
  if (t.hold) { s.grip(t.id, p); if (!strung()) lay(); } else if (t.play) { const k = keys.at(p); if (k) press(t.id, k, .42 + .5 * (p.y - k.y) / k.h); else release(t.id); }
  else if (strung() ? s.tip(t.id, p, q.timeStamp || performance.now()) : false) { t.make = false; s.grips.delete(t.id); s.sketch(); }        // it met a string, so this swipe is playing
  else if (t.make && Math.hypot(p.x - t.from.x, p.y - t.from.y) > 14) { if (!s.grips.has(t.id)) s.grips.set(t.id, { from: t.from, p }); s.grip(t.id, p); } } });
const up = e => { const t = touch.get(e.pointerId); if (!t) return; touch.delete(e.pointerId); release(t.id); now3().letGo(t.id); now3().lift(t.id); if (t.hold && !strung()) lay(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); document.addEventListener('gesturestart', e => e.preventDefault());

// some browsers drop the click that follows a fast swipe, so buttons listen for the finger coming up as well
const tapped = (el, fn) => { let from = null, done = 0; el.addEventListener('pointerdown', e => from = e.target.closest('button')); el.addEventListener('pointerup', e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('button'); if (b && b === from) { done = performance.now(); fn(b); } from = null; }); el.addEventListener('click', e => { const b = e.target.closest('button'); if (b && (e.detail === 0 || performance.now() - done > 500)) fn(b); }); };
document.addEventListener('pointerup', () => { if (sound.ctx && sound.ctx.state !== 'running') sound.wake(); }, true);
function show(k) { sound.hush(() => true, .06); for (const h of hands.live) { scene[kind].letGo(h.id); lift(h); h.keys = null; } scene[kind].grips.clear(); scene[kind].draft = null; kind = k; plays = 0; $('tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); lay(); if (sound.ctx) warm(); tell(); keep(); }
$('tabs').innerHTML = Object.entries(KINDS).map(([k, t]) => `<button data-k="${k}">${t}</button>`).join(''); tapped($('tabs'), b => show(b.dataset.k));
tapped($('fix'), b => { const s = now3(); s[b.id](); if (!strung() && !s.list.length) keyW[kind] = 0; lay(); keep(); tell(); });
function resize() { W = innerWidth; H = innerHeight; const d = Math.min(2, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); for (const k in scene) { scene[k].w = W; scene[k].h = H; } lay(); }
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden) hands.drop(); else if (on) { video.play().catch(() => {}); awake(); } });
resize(); try { const was = JSON.parse(localStorage.airStage); keyW = was.keyW || {}; for (const k in scene) scene[k].load(was.s[k] || []); if (KINDS[was.kind]) kind = was.kind; } catch {} show(kind); requestAnimationFrame(tick);
if (/[?&]test\b/.test(location.search)) window.app = { scene, hands, sound, keys, show, set, get scan() { return scan; }, noscan() { scan = null; tell(); }, get me() { return me; }, get drums() { return drums; }, get kind() { return kind; }, loadEyes, fake(v, eyes) { Object.defineProperty(video, 'videoWidth', { value: v.width }); Object.defineProperty(video, 'videoHeight', { value: v.height }); sound.wake(); live(); hands.start(v, eyes); } };
// open the page with #check to test that the hand engine loads, without using the camera
if (location.hash === '#check') loadEyes(p => $('tip').textContent = 'Checking ' + Math.round(p * 100) + '%').then(e => $('tip').textContent = 'Hand engine loads fine here (' + e.map(q => q.how).join('; ') + ')', e => $('tip').textContent = 'Hand engine problem: ' + e.message);
