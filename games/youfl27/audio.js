/* YOUFL '27 sound: synthesized crowd, whistle, horn and an original stadium anthem (no audio files). */
let ctx = null, master, crowdG, crowdF, musicG, base = .1, song = null;
let muted = localStorage.y27_mute === '1';
export const isMuted = () => muted;
export function audioInit(){
  if(ctx) return; try{ ctx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ return; }
  master = ctx.createGain(); master.gain.value = muted ? 0 : .7; master.connect(ctx.destination);
  // crowd bed: looping brown noise through a band-pass, like a stadium murmur
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for(let ch = 0; ch < 2; ch++){ const d = buf.getChannelData(ch); let l = 0; for(let i = 0; i < len; i++){ l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  crowdF = ctx.createBiquadFilter(); crowdF.type = 'bandpass'; crowdF.frequency.value = 650; crowdF.Q.value = .5;
  crowdG = ctx.createGain(); crowdG.gain.value = 0; src.connect(crowdF).connect(crowdG).connect(master); src.start();
  musicG = ctx.createGain(); musicG.gain.value = .0; musicG.connect(master);
}
export function setMute(m){ muted = m; localStorage.y27_mute = m ? '1' : '0'; if(master) master.gain.setTargetAtTime(m ? 0 : .7, ctx.currentTime, .05); }
const now = () => ctx.currentTime;
export function crowd(level){ if(!ctx) return; base = level; crowdG.gain.setTargetAtTime(level, now(), .5); }
export function roar(power = 1){
  if(!ctx) return; const t = now();
  crowdG.gain.cancelScheduledValues(t); crowdG.gain.setValueAtTime(crowdG.gain.value, t);
  crowdG.gain.linearRampToValueAtTime(Math.min(.75, base + .45 * power), t + .35); crowdG.gain.setTargetAtTime(base, t + 2.2, .9);
  crowdF.frequency.setValueAtTime(950, t); crowdF.frequency.setTargetAtTime(650, t + 2, 1);
}
export function groan(){ if(!ctx) return; const t = now(); crowdF.frequency.setValueAtTime(380, t); crowdF.frequency.setTargetAtTime(650, t + 1.5, .8); roar(.4); }
function tone(f, t0, dur, type = 'square', vol = .12, dest = master, glide){
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if(glide) o.frequency.linearRampToValueAtTime(glide, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .015); g.gain.setTargetAtTime(0, t0 + dur * .7, dur * .2);
  o.connect(g).connect(dest); o.start(t0); o.stop(t0 + dur + .3);
}
export function whistle(){ if(!ctx) return; const t = now(), o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  o.frequency.value = 2900; lfo.frequency.value = 38; lg.gain.value = 140; lfo.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .02); g.gain.setValueAtTime(.08, t + .32); g.gain.linearRampToValueAtTime(0, t + .4);
  o.connect(g).connect(master); o.start(t); lfo.start(t); o.stop(t + .45); lfo.stop(t + .45); }
export function horn(){ if(!ctx) return; const t = now(); for(const f of [233, 294, 349]) tone(f, t, 1.4, 'sawtooth', .05); }
/* original anthem: a brassy 8-bar theme over bass and drums, looped while menus and shows are up */
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const MEL = [67, 0, 72, 74, 76, 0, 74, 72, 74, 0, 79, 0, 76, 0, 0, 0, 72, 0, 76, 79, 81, 0, 79, 76, 77, 0, 74, 0, 72, 0, 0, 0];
const BASS = [48, 48, 55, 55, 53, 53, 55, 55];
export function music(on){
  if(!ctx) return;
  if(!on){ if(song){ clearInterval(song); song = null; musicG.gain.setTargetAtTime(0, now(), .3); } return; }
  if(song) return; musicG.gain.setTargetAtTime(.9, now(), .2);
  const step = .2; let i = 0, next = now() + .05;
  const tick = () => { while(next < now() + .4){ const k = i % 32;
      if(MEL[k]) tone(N(MEL[k]), next, step * 1.8, 'square', .05, musicG);
      if(k % 4 === 0) tone(N(BASS[(k / 4) | 0]), next, step * 3.6, 'triangle', .14, musicG);
      if(k % 8 === 0) tone(110, next, .18, 'sine', .25, musicG, 40);                 // kick
      if(k % 8 === 4) noiseHit(next, .12, .1);                                          // snare
      i++; next += step; } };
  tick(); song = setInterval(tick, 100);
}
function noiseHit(t, dur, vol){ const b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(musicG); s.start(t); }
