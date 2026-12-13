// Gateway City Crime — original procedural radio (8 stations) + sound effects. All music generated in code.
import { G, rng } from './core.js';

let ctx, master, musicBus, sfxBus, radioFilter, noiseBuf;
export const A = { station: 0, on: false, ready: false };

export const STATIONS = [
  { id: 'g1017', name: 'Gateway 101.7', tag: 'Classic Rock', bpm: 118, root: 40, scale: [0, 3, 5, 7, 10], lead: 'sawtooth', drive: 1, kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: 'roots8', chords: [[0, 5, 7, 5], [0, 10, 5, 7], [0, 3, 5, 0]] },
  { id: 'rb983', name: 'RiverBeat 98.3', tag: 'Hip-Hop / R&B', bpm: 88, root: 37, scale: [0, 3, 5, 7, 10], lead: 'sine', swing: .18, kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.xxx.x.x.xxx.x.', bass: 'sub', chords: [[0, 8, 3, 10], [0, 5, 8, 7], [0, 10, 8, 7]], keys: 1 },
  { id: 'mm1069', name: 'MetroMix 106.9', tag: 'Pop', bpm: 122, root: 45, scale: [0, 2, 4, 7, 9], lead: 'square', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'octave', chords: [[0, 7, 9, 5], [0, 5, 9, 7], [9, 5, 0, 7]], pad: 1 },
  { id: 'cur905', name: 'The Current 90.5', tag: 'Alternative', bpm: 132, root: 42, scale: [0, 2, 3, 7, 8], lead: 'sawtooth', drive: .7, kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: 'roots8', chords: [[0, 8, 3, 10], [0, 3, 8, 7]], pad: 1 },
  { id: 'hw941', name: 'Highway 94.1', tag: 'Country', bpm: 104, root: 43, scale: [0, 2, 4, 7, 9], lead: 'triangle', kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: 'boom', chords: [[0, 5, 7, 0], [0, 0, 5, 7], [0, 5, 0, 7]], pluck: 1 },
  { id: 'tg760', name: 'Talk Gateway 760', tag: 'Talk / News', talk: 1, bpm: 60, root: 40, scale: [0], chords: [[0]] },
  { id: 'ef1033', name: 'Eastside FM 103.3', tag: 'Electronic', bpm: 126, root: 38, scale: [0, 3, 5, 7, 10], lead: 'sawtooth', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'offbeat', chords: [[0, 0, 8, 10], [0, 3, 10, 8]], pad: 1, arp: 1 },
  { id: 'cl887', name: 'The Classics 88.7', tag: 'Oldies', bpm: 96, root: 41, scale: [0, 2, 4, 7, 9], lead: 'triangle', swing: .25, kick: 'x.......x.......', snare: '....x.......x...', hat: 'x..xx..xx..xx..x', bass: 'walk', chords: [[0, 9, 5, 7], [0, 5, 7, 5]], organ: 1 },
];

const DJ = {
  g1017: ['Gateway 101.7. Turn it up and keep it there.', 'Classic rock for the long way home. Gateway 101.7.', 'Bridge traffic is slow, so the guitars are fast. Gateway 101.7.'],
  rb983: ['RiverBeat 98.3. Southside to Metro East, this one is for you.', 'You are locked in to RiverBeat 98.3.', 'Late night, low lights, RiverBeat 98.3.'],
  mm1069: ['MetroMix 106.9! Hits all day, hits all night.', 'Sing along, nobody is listening. MetroMix 106.9.', 'MetroMix 106.9. Feel good radio for a city that needs it.'],
  cur905: ['The Current 90.5. Music that did not ask permission.', 'You are listening to The Current. Ninety point five.', 'The Current 90.5. Independent radio for independent people.'],
  hw941: ['Highway 94.1, country for the county line.', 'Windows down, Highway 94.1.', 'From the river to the farm roads, Highway 94.1.'],
  ef1033: ['Eastside FM 103.3. The night shift starts now.', 'Eastside FM. One oh three point three. Keep moving.', 'Bass for the bridges. Eastside FM.'],
  cl887: ['The Classics 88.7. The good stuff never left.', 'Sit back. The Classics 88.7.', 'The Classics, eighty eight point seven. Remember this one?'],
};
const TALK = [
  'Talk Gateway 760. The Gateway Renewal Initiative says the future is bright. Residents are asking whether the future comes with affordable parking.',
  'Weather on the sevens: hazy over the river, chance of storms by evening. Bring an umbrella and lower expectations.',
  'Caller from Belleville says the potholes on his street have names now. We asked for the names. He gave us the names.',
  'Traffic: the eastbound bridge is moving, the westbound bridge is thinking about it.',
  'Our consumer desk reminds you: if a deal sounds too good to be true, it is probably being sold out of a trunk.',
  'Sports talk tonight: is it a rebuilding year, or just a year? Lines are open.',
  'A Southside diner celebrates fifty years of the same coffee recipe. Regulars say it tastes like fifty years.',
  'City council debates bike lanes for the third straight hour. We will let you know if anyone moves.',
];
export const NEWS = { // story progression news (added by mission flags)
  after_M01: 'In business news, a regional delivery app announces contractor cuts across Metro East.',
  after_M08: 'Seven years later, the 2019 armored transfer case remains unsolved. Thirty-eight million dollars, still missing.',
};

function ensure() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
  radioFilter = ctx.createBiquadFilter(); radioFilter.type = 'lowpass'; radioFilter.frequency.value = 18000; radioFilter.connect(comp);
  musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(radioFilter);
  sfxBus = ctx.createGain(); sfxBus.connect(comp);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  A.ready = true; engineInit();
  setInterval(schedule, 25);
}
export function unlockAudio() { ensure(); ctx.resume(); }

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function env(g, t, a, peak, d, sus = 0, rel = .05) {
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sus, .0001), t + a + d);
}
function tone(type, f, t, dur, vol, dest = musicBus, cutoff = 0, detune = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  let node = o;
  if (cutoff) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cutoff, t); fl.frequency.exponentialRampToValueAtTime(Math.max(200, cutoff * .3), t + dur); o.connect(fl); node = fl; }
  node.connect(g); g.connect(dest); env(g, t, .005, vol, dur); o.start(t); o.stop(t + dur + .05);
  return o;
}
function noise(t, dur, vol, type, freq, dest = musicBus) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = ctx.createGain();
  s.connect(f); f.connect(g); g.connect(dest); env(g, t, .002, vol, dur); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); o.connect(g); g.connect(musicBus); env(g, t, .002, .9, .3); o.start(t); o.stop(t + .35); }

// ---- scheduler: continuous "live" radio. Each station plays from its own clock, so switching feels like real radio.
let nextStep = 0, curStation = -1, trackSeed = 0, lastDJ = 0, talkIdx = 0;
function schedule() {
  if (!A.on || !ctx) return;
  const st = STATIONS[A.station]; if (!st) return;
  if (st.talk) { talkLoop(); return; }
  const spb = 60 / st.bpm / 4; // seconds per 16th
  const now = ctx.currentTime;
  if (curStation !== A.station) { curStation = A.station; nextStep = Math.ceil(now / spb); }
  while (nextStep * spb < now + .12) {
    const t = nextStep * spb + ((nextStep % 2) ? (st.swing || 0) * spb : 0);
    if (t > now - .01) playStep(st, nextStep, t, spb);
    nextStep++;
  }
}
function playStep(st, step, t, spb) {
  const barLen = 16, bar = Math.floor(step / barLen), s = step % barLen;
  const track = Math.floor(bar / 48), sect = Math.floor((bar % 48) / 8); // 48-bar tracks, 8-bar sections
  const r = rng((track + 1) * 7919 + st.bpm * 31 + st.root);
  const prog = st.chords[Math.floor(r() * st.chords.length)];
  const chord = prog[bar % prog.length], root = st.root + chord;
  const intro = sect === 0, breakdown = sect === 3, outro = sect === 5;
  if (bar % 48 === 0 && s === 0) djBreak(st);
  const P = (pat, i) => pat && pat[i] === 'x';
  if (!intro || bar % 8 >= 4) { if (P(st.kick, s) && !breakdown) kick(t); if (P(st.snare, s)) noise(t, .18, .5, 'bandpass', 1800); if (P(st.hat, s) && !outro) noise(t, .04, .18, 'highpass', 8000); }
  // bass
  const bq = st.bass;
  if (bq === 'roots8' && s % 2 === 0) tone('sawtooth', mtof(root - 12), t, spb * 1.8, .22, musicBus, 900);
  if (bq === 'sub' && (s === 0 || s === 7 || s === 10)) tone('sine', mtof(root - 12), t, spb * 5, .5);
  if (bq === 'octave' && s % 2 === 0) tone('square', mtof(root - 12 + (s % 4 ? 12 : 0)), t, spb * 1.5, .12, musicBus, 1400);
  if (bq === 'boom' && (s === 0 || s === 8)) tone('triangle', mtof(root - 12 + (s ? 7 : 0)), t, spb * 3, .4);
  if (bq === 'offbeat' && s % 4 === 2) tone('sawtooth', mtof(root - 12), t, spb * 1.5, .25, musicBus, 1200);
  if (bq === 'walk' && s % 4 === 0) tone('triangle', mtof(root - 12 + [0, 4, 7, 9][s / 4]), t, spb * 3.5, .4);
  // chords / pads
  const triad = [0, st.scale.includes(3) ? 3 : 4, 7];
  if (st.pad && s === 0 && !intro) for (const n of triad) for (const dt of [-8, 8]) tone('sawtooth', mtof(root + n), t, spb * 15, .035, musicBus, 2200, dt);
  if (st.keys && (s === 0 || s === 6)) for (const n of [...triad, 10]) tone('sine', mtof(root + 12 + n), t, spb * 5, .07);
  if (st.organ && s % 4 === 2) for (const n of triad) tone('square', mtof(root + 12 + n), t, spb * 1.2, .03, musicBus, 1800);
  if (st.pluck && s % 2 === 0) tone('triangle', mtof(root + 12 + triad[(s / 2) % 3]), t, spb * 1.5, .12);
  if (st.drive && s % 2 === 0 && !breakdown) for (const n of [0, 7, 12]) tone('sawtooth', mtof(root + n), t, spb * 1.6, .045, musicBus, 1500);
  if (st.arp && !intro) tone('square', mtof(root + 12 + [0, 7, 12, 3, 10, 7, 12, 15][s % 8]), t, spb * .8, .05, musicBus, 3000);
  // lead melody: motif per track, repeats with variation
  if (!intro && !outro && st.lead) {
    const motif = []; for (let i = 0; i < 16; i++) motif.push(r() < .38 ? st.scale[Math.floor(r() * st.scale.length)] + (r() < .3 ? 12 : 0) : null);
    const n = motif[s]; if (n !== null && (sect % 2 === 1 || bar % 2 === 0)) tone(st.lead, mtof(root + 12 + n), t, spb * (st.lead === 'sine' ? 3 : 1.6), st.lead === 'sawtooth' ? .06 : .1, musicBus, st.lead === 'sawtooth' ? 2600 : 0);
  }
}
function djBreak(st) {
  if (performance.now() - lastDJ < 25000) return; lastDJ = performance.now();
  const line = pickLine(DJ[st.id] || ['']); say(line, st.name, true);
}
let talkBusy = false;
function talkLoop() {
  if (talkBusy) return; talkBusy = true;
  const news = Object.entries(NEWS).filter(([k]) => G.save?.flags?.[k]).map(([, v]) => v);
  const pool = [...TALK, ...news, ...news];
  const line = pool[talkIdx++ % pool.length];
  say(line, 'Talk Gateway 760', true, () => setTimeout(() => talkBusy = false, 1500));
}
const pickLine = a => a[Math.floor(Math.random() * a.length)];
export function say(text, who, radio, done) {
  G.onSubtitle?.(who, text, radio);
  const s = window.speechSynthesis;
  if (!s || G.settings.speech <= 0) { setTimeout(() => done?.(), 2500 + text.length * 45); return; }
  const u = new SpeechSynthesisUtterance(text); u.volume = G.settings.speech * (radio ? .8 : 1); u.rate = radio ? 1.08 : 1.02; u.pitch = radio ? .9 : 1;
  u.onend = () => done?.(); u.onerror = () => done?.();
  s.speak(u);
}

export function setRadio(on, station) {
  ensure();
  if (station !== undefined) { A.station = (station + STATIONS.length) % STATIONS.length; curStation = -1; talkBusy = false; window.speechSynthesis?.cancel(); }
  A.on = on;
  const v = on && !STATIONS[A.station].talk ? G.settings.music * .55 : 0;
  musicBus.gain.setTargetAtTime(v, ctx.currentTime, .15);
  if (!on) window.speechSynthesis?.cancel();
}
export function radioMuffle(open) { if (radioFilter) radioFilter.frequency.setTargetAtTime(open ? 18000 : 900, ctx.currentTime, .1); }

// ---------------- SFX ----------------
let eng, engG, engF, skidG, sirenO, sirenG;
function engineInit() {
  eng = ctx.createOscillator(); eng.type = 'sawtooth'; engF = ctx.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 400; engG = ctx.createGain(); engG.gain.value = 0;
  const eng2 = ctx.createOscillator(); eng2.type = 'square'; eng2.detune.value = -1200; const g2 = ctx.createGain(); g2.gain.value = .4; eng2.connect(g2); g2.connect(engF);
  eng.connect(engF); engF.connect(engG); engG.connect(sfxBus); eng.start(); eng2.start(); A.eng2 = eng2;
  const sk = ctx.createBufferSource(); sk.buffer = noiseBuf; sk.loop = true; const skf = ctx.createBiquadFilter(); skf.type = 'bandpass'; skf.frequency.value = 1100; skf.Q.value = 3; skidG = ctx.createGain(); skidG.gain.value = 0; sk.connect(skf); skf.connect(skidG); skidG.connect(sfxBus); sk.start();
  sirenO = ctx.createOscillator(); sirenO.type = 'triangle'; sirenG = ctx.createGain(); sirenG.gain.value = 0; sirenO.connect(sirenG); sirenG.connect(sfxBus); sirenO.start();
}
export function engineSound(on, rpm, drift, sirenNear) {
  if (!A.ready) return; const t = ctx.currentTime, v = G.settings.sfx;
  sfxBus.gain.setTargetAtTime(v, t, .1);
  engG.gain.setTargetAtTime(on ? .12 + rpm * .06 : 0, t, .08);
  const f = 38 + rpm * 120; eng.frequency.setTargetAtTime(f, t, .05); A.eng2.frequency.setTargetAtTime(f, t, .05); engF.frequency.setTargetAtTime(300 + rpm * 1400, t, .05);
  skidG.gain.setTargetAtTime(on ? Math.min(.25, Math.max(0, drift - 3) * .03) : 0, t, .05);
  sirenG.gain.setTargetAtTime(sirenNear * .06, t, .1);
  sirenO.frequency.setValueAtTime(700 + 400 * Math.abs(Math.sin(t * 2.6)), t);
}
export function sfx(kind, vol = 1) {
  if (!A.ready) return; const t = ctx.currentTime, v = vol * G.settings.sfx;
  switch (kind) {
    case 'crash': noise(t, .35, .9 * v, 'lowpass', 1400, sfxBus); tone('square', 60, t, .2, .3 * v, sfxBus); break;
    case 'thud': noise(t, .12, .6 * v, 'lowpass', 600, sfxBus); break;
    case 'horn': tone('square', 392, t, .45, .12 * v, sfxBus, 1800); tone('square', 494, t, .45, .1 * v, sfxBus, 1800); break;
    case 'door': noise(t, .08, .5 * v, 'lowpass', 900, sfxBus); tone('sine', 120, t, .1, .3 * v, sfxBus); break;
    case 'pickup': [0, 4, 7, 12].forEach((n, i) => tone('triangle', mtof(76 + n), t + i * .06, .18, .2 * v, sfxBus)); break;
    case 'cash': [0, 7, 12].forEach((n, i) => tone('square', mtof(84 + n), t + i * .05, .12, .08 * v, sfxBus)); break;
    case 'pass': [0, 4, 7, 12, 16, 19].forEach((n, i) => tone('sawtooth', mtof(60 + n), t + i * .11, .5, .07 * v, sfxBus, 3000)); break;
    case 'fail': [7, 3, 0, -5].forEach((n, i) => tone('sawtooth', mtof(55 + n), t + i * .18, .5, .08 * v, sfxBus, 1500)); break;
    case 'star': tone('square', 880, t, .12, .08 * v, sfxBus); tone('square', 660, t + .12, .2, .08 * v, sfxBus); break;
    case 'tick': tone('sine', 1200, t, .05, .1 * v, sfxBus); break;
    case 'radio': noise(t, .25, .25 * v, 'bandpass', 2500, sfxBus); break;
    case 'whoosh': noise(t, .5, .3 * v, 'bandpass', 600, sfxBus); break;
  }
}
