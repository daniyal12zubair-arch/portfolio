// The opening. It scrolls, and the real rooms behind it are the pictures: nothing in it is a recording of the prototype.
const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Story {
  // go(room, step) puts a room behind the text, pull(0..1) opens whatever stands in it, play(room) ends the story
  constructor({ go, pull, play }) {
    this.go = go; this.pull = pull; this.on = false; this.i = -1; this.box = $('home'); this.parts = [...this.box.querySelectorAll('article')];
    for (const b of this.box.querySelectorAll('[data-play]')) b.onclick = () => play('apart'); $('see').onclick = () => this.box.scrollTo({ top: this.parts[1].offsetTop, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  start() { this.on = true; this.i = -1; document.body.classList.add('home'); this.box.scrollTop = 0; this.box.focus({ preventScroll: true }); this.step(); }
  stop() { if (!this.on) return; this.on = false; document.body.classList.remove('home'); delete document.body.dataset.part; }
  step() {
    if (!this.on) return; const y = this.box.scrollTop, H = this.box.clientHeight; let i = 0; this.parts.forEach((p, k) => { if (p.offsetTop <= y + H * .5) i = k; }); const p = this.parts[i], k = clamp((y - p.offsetTop + H * .25) / Math.max(1, p.offsetHeight - H + H * .25), 0, 1);
    if (i !== this.i) { this.i = i; document.body.dataset.part = p.dataset.part; this.go(p.dataset.room, +p.dataset.step || 0); } this.pull(p.dataset.room === 'signs' || p.dataset.part === 'end' ? 0 : ease(k, .2, .82));
  }
}
