import { render } from './synth.js';
onmessage = ({ data: j }) => { const a = render(j.kind, j.m, j.sr); postMessage({ key: j.key, a }, [a.buffer]); };
