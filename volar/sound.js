// Plays the notes: one mixing desk, five channels. The electric guitar goes through an amplifier, so its strings growl together like the real thing.
import { render } from './synth.js';
const LEVEL = { piano: 1, guitar: 1, bass: .95, electric: .95, drums: 1 };
export class Sound {
  constructor() { this.cache = new Map(); this.waiting = new Map(); this.live = []; this.drive = true; this.pedal = false; this.take = 0; this.pin = new Set(); }
  wake() {                                         // must run inside a tap
    if (!this.ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}   // iPhone: play even with the ring switch off
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, F = (type, f, q = .7, gain = 0) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n; };
      const shape = fn => { const w = c.createWaveShaper(), k = new Float32Array(2049); for (let i = 0; i < 2049; i++) k[i] = fn(i / 1024 - 1); w.curve = k; w.oversample = '4x'; return w; };
      this.out = G(.9); this.out.connect(shape(x => { const a = Math.abs(x); return a < .6 ? x : Math.sign(x) * (.6 + .38 * Math.tanh((a - .6) / .38)); })).connect(c.destination);   // untouched until it is loud, then a soft ceiling
      const n = Math.floor(c.sampleRate * 1.5), ir = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .35 * t); d[i] = i < c.sampleRate * .012 ? 0 : lp * (1 - t) ** 3; } }
      const room = c.createConvolver(); room.buffer = ir; this.wet = G(1); this.wet.connect(room).connect(this.out);
      this.bus = {}; const SEND = { piano: .2, guitar: .16, bass: .03, electric: .16, drums: .1 };
      for (const k in SEND) { const i = G(1), o = G(LEVEL[k]), s = G(SEND[k]); this.bus[k] = i; if (k !== 'electric') i.connect(o); o.connect(this.out); o.connect(s).connect(this.wet); this.bus[k].last = o; }
      // the amplifier: gain, valves, tone, then a 12 inch speaker that hears nothing much above 5 kHz
      const e = this.bus.electric, tight = F('highpass', 110), push = this.push = G(1), valve = shape(x => Math.tanh(x * 3.2 + .18) * .72 - Math.tanh(.18) * .72), mid = F('peaking', 850, .8, 4), low = F('highpass', 75), s1 = F('lowpass', 4700, .9), s2 = F('lowpass', 5600, .6), master = this.master = G(1);
      e.connect(tight).connect(push).connect(valve).connect(mid).connect(low).connect(s1).connect(s2).connect(master).connect(e.last); this.amp(this.drive);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }
  amp(on) { this.drive = on; if (this.push) { const t = this.ctx.currentTime; this.push.gain.setTargetAtTime(on ? 5.5 : .3, t, .02); this.master.gain.setTargetAtTime(on ? .3 : 1.25, t, .02); } }
  // notes are worked out ahead of time on another thread, so the first touch is as quick as the hundredth
  ready(kind, notes) {
    if (!this.ctx) return; const todo = notes.filter(m => !this.cache.has(kind + m) && !this.waiting.has(kind + m)); if (!todo.length) return;
    if (this.worker === undefined) { try { this.worker = new Worker(new URL('./synth-worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data: { key, a } }) => { this.waiting.delete(key); this.store(key, a); }; this.worker.onerror = e => { e.preventDefault?.(); this.worker = null; const w = [...this.waiting.values()]; this.waiting.clear(); this.idle(w); }; } catch { this.worker = null; } }
    const jobs = todo.map(m => ({ key: kind + m, kind, m, sr: this.ctx.sampleRate })); jobs.forEach(j => this.waiting.set(j.key, j)); if (this.worker) jobs.forEach(j => this.worker.postMessage(j)); else { this.waiting.clear(); this.idle(jobs); }
  }
  idle(jobs) { const go = () => { const j = jobs.shift(); if (!j) return; this.buffer(j.kind, j.m); setTimeout(go, 25); }; setTimeout(go, 25); }
  store(key, a) { if (this.cache.has(key)) return this.cache.get(key); const b = this.ctx.createBuffer(1, a.length, this.ctx.sampleRate); b.copyToChannel(a, 0); this.cache.set(key, b); if (this.cache.size > 190) for (const k of this.cache.keys()) if (!this.pin.has(k.replace(/:\d$/, ''))) { this.cache.delete(k); break; } return b; }
  buffer(kind, m) { const key = kind + m; return this.cache.get(key) || this.store(key, render(kind, m, this.ctx.sampleRate)); }
  hush(test, how = .03, t = this.ctx?.currentTime) { if (!this.ctx) return; this.live = this.live.filter(v => { if (!test(v)) return true; if (v.ev && !v.ev.end) v.ev.end = t; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, how); try { v.s.stop(t + how * 8); } catch {} return false; }); }
  // o: id = the string or key it belongs to, mute = palm or left hand resting on the string
  play(kind, m, force = .7, pan = 0, o = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, t = o.at ? Math.max(o.at, c.currentTime) : c.currentTime + Math.min(.05, (o.when || 0) / 1000), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), drum = kind === 'drums';
    if (o.id !== undefined) this.hush(v => v.id === o.id, drum ? .05 : .014, t);                       // one string holds one note
    if (this.live.length > 46) { const v = this.live[0]; this.hush(q => q === v, .06); }
    s.buffer = this.buffer(kind, drum ? m + ':' + (this.take = (this.take + 1) % 3) : m); if (drum) s.playbackRate.value = 1 + (Math.random() - .5) * .012;
    // soft playing is darker as well as quieter
    f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = o.mute ? 520 : Math.min(c.sampleRate * .45, drum ? 1500 + 17000 * force : kind === 'piano' ? 500 + 440 * 2 ** ((m - 69) / 12) * 2 + 11000 * force ** 2.2 : 900 + 13000 * force ** 1.6);
    g.gain.value = (o.mute ? .8 : 1) * (.12 + .88 * force ** 1.5); if (o.mute) g.gain.setTargetAtTime(0, t + .01, .035);
    s.connect(f).connect(g); let end = g; if (c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = Math.max(-.7, Math.min(.7, pan)); g.connect(end); }
    end.connect(o.to || this.bus[kind]); s.start(t); const v = { id: o.id, g, s, kind, m, held: true, loop: o.loop }; this.live.push(v); if (o.end) { g.gain.setTargetAtTime(0, o.end, kind === 'piano' ? .15 : .03); }
    if (!o.loop && !o.aside && this.tape) this.tape(v.ev = { kind, m, f: force, pan, id: o.id, t }); s.onended = () => { this.live = this.live.filter(q => q !== v); end.disconnect(); };
    return v;
  }
  lift(id) {                                       // a piano key comes up: the felt damper lands, unless the pedal is down. The top notes have no dampers.
    const v = this.live.find(q => q.id === id && q.kind === 'piano'); if (!v) return; v.held = false; if (!this.pedal && v.m < 90) this.hush(q => q === v, v.m < 45 ? .22 : .15);
  }
  setPedal(on) { this.pedal = on; if (!on) this.hush(v => v.kind === 'piano' && !v.held && v.m < 90, .07); }
}
