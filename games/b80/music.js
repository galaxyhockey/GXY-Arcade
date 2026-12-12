// Back in the 80s — original chiptune soundtrack (all melodies written for this game; no copyrighted songs).
// WebAudio: square lead, triangle bass, noise hats. Picks a track from where you are. M or the ♪ button mutes.
{ const SONGS = {
    title:{ bpm:132, lead:'E5 G5 C6 - B5 G5 E5 - F5 A5 C6 - B5 A5 G5 - E5 G5 C6 - D6 C6 B5 A5 G5 - E5 - D5 - C5 -', bass:'C3 . C3 . A2 . A2 . F2 . F2 . G2 . G2 .', hat:1 },
    town:{ bpm:112, lead:'C5 - E5 G5 A5 - G5 E5 F5 - A5 - G5 - . . C5 - E5 G5 A5 - C6 A5 G5 - E5 D5 C5 - . .', bass:'C3 . G2 . F2 . C3 . A2 . E2 . F2 . G2 .', hat:1 },
    night:{ bpm:84, lead:'A4 - - C5 E5 - - D5 C5 - - - . . . . F4 - - A4 C5 - - B4 G4 - - - . . . .', bass:'A2 - - - F2 - - - D2 - - - E2 - - -', hat:0 },
    ballpark:{ bpm:150, lead:'G4 C5 E5 G5 - E5 G5 - A5 G5 E5 C5 D5 - . . G4 C5 E5 G5 - E5 G5 - A5 B5 C6 - G5 - . .', bass:'C3 C3 G2 G2 C3 C3 G2 G2 F2 F2 C3 C3 G2 G2 G2 G2', hat:2 },
    florida:{ bpm:120, lead:'D5 . F#5 A5 . F#5 B5 . A5 . F#5 . E5 - . . D5 . F#5 A5 . B5 D6 . C#6 . A5 . B5 - . .', bass:'D3 . A2 . G2 . A2 . B2 . F#2 . G2 . A2 .', hat:1 },
    mall:{ bpm:104, lead:'E5 - B4 - C#5 - E5 F#5 E5 - - - . . . . A4 - C#5 - E5 - G#5 F#5 E5 - - - . . . .', bass:'E2 . E3 . A2 . A3 . C#3 . C#3 . B2 . B2 .', hat:1 },
    flashback:{ bpm:72, lead:'E5 - - D5 C5 - - - G4 - - A4 B4 - - - C5 - - B4 A4 - - G4 A4 - - - - - - -', bass:'C3 - - - E2 - - - A2 - - - F2 - G2 -', hat:0 },
    sad:{ bpm:76, lead:'A4 - - - G4 - F4 - E4 - - - . . . . D4 - F4 - A4 - G4 - E4 - - - - - . .', bass:'D2 - - - C2 - - - A1 - - - E2 - - -', hat:0 } };
  const FL = ['khoury', 'locker'], FLA = ['condo', 'beach', 'beachshop', 'daniel', 'fmyers', 'plane'], MALL = ['mall', 'malllot', 'goody', 'target', 'fairview', 'lambert'];
  function pick(){ if(typeof mode !== 'undefined' && mode === 'title') return 'title'; if(typeof cur === 'undefined' || !cur || !M[cur]) return 'title';
    const id = (typeof mission === 'function' && mission() || {}).id; if(M[cur].sepia) return 'flashback';
    if(typeof scene !== 'undefined' && scene && (scene.kind === 'bat' || scene.kind === 'field')) return id === 'M12' ? 'sad' : 'ballpark';
    if(FL.includes(cur)) return id === 'M12' ? 'sad' : 'ballpark'; if(FLA.includes(cur)) return st.time === 'night' || st.time === 'rain' ? 'night' : 'florida';
    if(MALL.includes(cur)) return 'mall'; return st.time === 'night' || st.time === 'rain' ? 'night' : 'town'; }
  const freq = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * Math.pow(2, ('C D EF G A B'.indexOf(m[1]) + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
  let ac = null, out = null, noise = null, song = null, name = '', step = 0, next = 0, muted = localStorage.getItem('b80_mute') === '1';
  function tone(type, f, t, dur, vol){ const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02); }
  function hat(t){ const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = noise; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .04); s.connect(g).connect(out); s.start(t); s.stop(t + .05); }
  function len(arr, i){ let n = 1; while(arr[(i + n) % arr.length] === '-' && n < arr.length) n++; return n; }
  function tick(){ if(!ac) return; const want = pick(); if(want !== name){ name = want; song = SONGS[want]; song.L = song.L || song.lead.split(' '); song.B = song.B || song.bass.split(' '); step = 0; next = ac.currentTime + .05; }
    const sp = 60 / song.bpm / 2; while(next < ac.currentTime + .2){ const l = song.L[step % song.L.length], b = song.B[step % song.B.length];
      if(l !== '-' && l !== '.') tone('square', freq(l), next, sp * len(song.L, step % song.L.length) * .95, .06);
      if(b !== '-' && b !== '.') tone('triangle', freq(b), next, sp * len(song.B, step % song.B.length) * .95, .16);
      if(song.hat && (song.hat === 2 || step % 2 === 0)) hat(next); next += sp; step++; } }
  function start(){ if(ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate); const d = noise.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; setInterval(tick, 50); }
  function toggle(){ muted = !muted; localStorage.setItem('b80_mute', muted ? '1' : '0'); if(out) out.gain.value = muted ? 0 : 1; const b = document.getElementById('mute'); if(b) b.textContent = muted ? '♪ OFF' : '♪ ON'; }
  addEventListener('pointerdown', start); addEventListener('keydown', e => { start(); if(e.key === 'm' || e.key === 'M') toggle(); });
  addEventListener('DOMContentLoaded', () => { const b = document.getElementById('mute'); if(b){ b.textContent = muted ? '♪ OFF' : '♪ ON'; b.addEventListener('pointerdown', e => { e.stopPropagation(); start(); toggle(); }); } });
  window.b80music = { pick, get name(){ return name; }, toggle }; }
