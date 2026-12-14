/* YOUFL '27 Road to the Draft: a story-mode start for Be a Pro.
   Chapters: 1 Bowl game (big moments) · 2 The Combine (timing drills) · 3 Team interviews · 4 Draft Day (live board).
   Ends by calling done({ team, ovr, pot, sal, pick, round, stock, college }) so pro.js can create the career. */
import { TEAMS } from './teams.js';

const pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COLLEGES = ['Lakeview State', 'Southern Plains', 'Coastal Tech', 'Mountain West A&M', 'Great River University', 'Pinecrest College', 'Desert Valley', 'Capital City University'];
const MOMENTS = {
  QB:[['3rd and 8 at midfield. The safety is creeping down.', [['🎯 Take the deep shot', 22, .45], ['✅ Hit the check-down', 8, .85], ['🏃 Scramble for it', 14, .6]]],
      ['Down 4, two minutes left. Your coach lets you call it.', [['⚡ Hurry-up, no huddle', 20, .55], ['🧠 Run the clock, take short gains', 10, .8]]],
      ['Red zone. The defense shows blitz.', [['🔄 Audible to a quick slant', 16, .7], ['💪 Stay with the play-action', 22, .45]]]],
  RB:[['Goal line, 4th and 1.', [['⬆️ Leap over the pile', 20, .55], ['↪️ Bounce it outside', 16, .6], ['🧱 Lower your shoulder', 10, .85]]],
      ['You break into the open field with one man to beat.', [['🌀 Juke him', 20, .55], ['💥 Truck him', 16, .6], ['🏃 Outrun him to the sideline', 12, .75]]],
      ['Blitz coming. You stay in to block.', [['🛡️ Pick up the linebacker', 14, .75], ['🎣 Leak out for a pass', 18, .5]]]],
  WR:[['Ball in the air, 50/50 with the corner.', [['🙌 High-point it', 22, .5], ['🧲 Box him out, wait for it', 14, .75]]],
      ['Your route is covered. The QB is scrambling.', [['↩️ Break it back to him', 14, .75], ['🚀 Take off deep', 22, .45]]],
      ['Catch on the sideline, a defender closing.', [['👟 Get two feet in', 12, .8], ['🏃 Turn upfield and fight', 18, .55]]]],
  LB:[['Read option. You have the quarterback.', [['🎯 Stay disciplined on the QB', 14, .75], ['💥 Crash the running back', 20, .5]]],
      ['3rd and long. Your coach calls a blitz.', [['⚡ Shoot the A-gap', 22, .5], ['🔍 Delay it a beat', 14, .7]]],
      ['Screen pass developing to your side.', [['🏃 Sprint to the ball', 16, .65], ['🧱 Take on the lineman first', 12, .8]]]],
  CB:[['Their best receiver lines up across from you.', [['🔒 Press him at the line', 20, .55], ['👀 Play off and read the QB', 14, .75]]],
      ['You read the quarterback\'s eyes.', [['🦅 Jump the route', 24, .4], ['🛡️ Stay over the top', 12, .8]]],
      ['Late in the game, they test you deep.', [['🙌 Play the ball', 20, .55], ['💪 Play the man', 14, .7]]]] };
const DRILLS = [['40-yard dash', '⏱️', 2.6, 'speed'], ['Vertical jump', '🦘', 2.0, 'jump'], ['Position drill', '🎯', 3.2, 'skill']];
const QS = [
  ['Why should we take you over the other players at your position?', [['😎 "I\'m the best player in this draft."', 2, -1], ['🤝 "I make everyone around me better."', 1, 2], ['📚 "Nobody will outwork me."', 1, 1]]],
  ['Tell us about a time you failed.', [['🪞 Own a real mistake', 0, 3], ['🙅 "I don\'t really fail."', 1, -2], ['😂 Crack a joke', 0, 1]]],
  ['Would you be okay starting your career as a backup?', [['✅ "Whatever the team needs."', 0, 2], ['🔥 "I\'ll take the job by Week 3."', 2, 0], ['😕 "I came here to start."', 1, -2]]] ];

export function roadToDraft(ctx, info, done){
  const { el, esc, head, LOGO } = ctx, R = { pos:info.pos, name:info.name, college:pick(COLLEGES), stock:50, bowl:[], combine:[], char:0, interest:{}, mi:0, di:0, qi:0 };
  const teams3 = TEAMS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 3);
  const frame = (sub, body) => { el.innerHTML = `<div class="mbox fr">${head('Road to the Draft · ' + sub, 1)}<div class="card next"><div><small>${esc(R.pos)} · ${esc(R.college)}</small><b>${esc(R.name)}</b><span>Draft stock <b style="display:inline;font-size:20px">${Math.round(R.stock)}</b> · ${proj()}</span></div></div>${body}</div>`;
    el.querySelectorAll('[data-go="home"]').forEach(b => b.onclick = ctx.back); };
  const proj = () => R.stock >= 85 ? 'Projected: top 10 pick' : R.stock >= 72 ? 'Projected: 1st round' : R.stock >= 58 ? 'Projected: 2nd round' : R.stock >= 45 ? 'Projected: 3rd–4th round' : 'Projected: late rounds';

  function intro(){ frame('Prologue', `<div class="card"><h3>🎓 Senior year is over.</h3><p>${esc(R.name)} finished a big career at ${esc(R.college)}. Now comes the hardest stretch of all: the bowl game, the YOUFL Combine, team interviews, and finally Draft Day. Every choice moves your <b>draft stock</b>, and your stock decides where you go and how good you start.</p><div class="btns"><button class="go" id="rGo">🏟️ Kick off the bowl game</button></div></div>`);
    el.querySelector('#rGo').onclick = bowl; }
  function bowl(){
    const M = MOMENTS[R.pos], m = M[R.mi];
    if(!m){ R.stock = clamp(R.stock + R.bowl.reduce((a, b) => a + b, 0) / 4, 20, 99); return frame('Chapter 1 · Bowl game', `<div class="card"><h3>Final whistle</h3>${R.bowl.map((x, i) => `<p>${i + 1}. ${x > 0 ? '✅ Big play' : '❌ Missed chance'} (${x > 0 ? '+' : ''}${x})</p>`).join('')}<p>Scouts in the stands took notes. Next stop: the Combine.</p><div class="btns"><button class="go" id="rGo">⏱️ Go to the Combine</button></div></div>`), el.querySelector('#rGo').onclick = combine; }
    frame('Chapter 1 · Bowl game', `<div class="card"><h3>Big moment ${R.mi + 1} of ${M.length}</h3><p><b>${esc(m[0])}</b></p><div class="calls">${m[1].map(([t, gain, ok], k) => `<button class="call" data-k="${k}"><b>${t}</b><small>${ok >= .75 ? 'Safe' : ok >= .55 ? 'Some risk' : 'High risk, high reward'}</small></button>`).join('')}</div></div>`);
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const [t, gain, ok] = m[1][+b.dataset.k], hit = Math.random() < ok, v = hit ? gain : -Math.round(gain * .6);
      R.bowl.push(v); R.mi++; el.querySelector('.calls').outerHTML = `<p style="font-size:18px">${hit ? '✅ It works!' : '❌ It does not work out.'} ${t.replace(/^\S+ /, '')}: ${v > 0 ? '+' : ''}${v} stock pressure.</p><div class="btns"><button class="go" id="rNx">Next</button></div>`; el.querySelector('#rNx').onclick = bowl; }); }
  /* combine: a needle sweeps a bar; stop it in the green */
  function combine(){
    const d = DRILLS[R.di];
    if(!d){ const avg = R.combine.reduce((a, b) => a + b, 0) / R.combine.length; R.stock = clamp(R.stock + (avg - 60) / 3, 20, 99);
      return frame('Chapter 2 · The Combine', `<div class="card"><h3>Combine results</h3>${R.combine.map((s, i) => `<p>${DRILLS[i][1]} ${DRILLS[i][0]}: <b>${s}</b>/100</p>`).join('')}<p>${avg >= 80 ? 'Scouts are buzzing. You tested like a first-rounder.' : avg >= 60 ? 'Solid numbers. You did what you needed to.' : 'A rough day. The film will have to speak for you.'}</p><div class="btns"><button class="go" id="rGo">🤝 Team interviews</button></div></div>`), el.querySelector('#rGo').onclick = interview; }
    frame('Chapter 2 · The Combine', `<div class="card"><h3>${d[1]} ${d[0]} · drill ${R.di + 1} of ${DRILLS.length}</h3><p>Press <b>Space</b> or tap <b>STOP</b> when the needle is in the green.</p>
      <div style="position:relative;height:34px;background:linear-gradient(90deg,#ef4444 0 30%,#f59e0b 30% 42%,#22c55e 42% 58%,#f59e0b 58% 70%,#ef4444 70%);border-radius:8px;margin:12px 0"><div id="cNd" style="position:absolute;top:-4px;width:6px;height:42px;background:#fff;border-radius:3px;left:0"></div></div>
      <div class="btns"><button class="go" id="cStop">STOP</button></div></div>`);
    let t0 = performance.now(), on = true, raf;
    const pos = () => .5 + Math.sin((performance.now() - t0) / 1000 * d[2]) * .5;
    const tick = () => { if(!on) return; const n = el.querySelector('#cNd'); if(!n){ on = false; return; } n.style.left = `calc(${pos() * 100}% - 3px)`; raf = requestAnimationFrame(tick); }; tick();
    const stop = () => { if(!on) return; on = false; cancelAnimationFrame(raf); removeEventListener('keydown', key);
      const s = Math.round(clamp(100 - Math.abs(pos() - .5) * 220, 20, 100)); R.combine.push(s); R.di++;
      el.querySelector('#cStop').outerHTML = `<p style="font-size:18px">Score: <b>${s}</b> ${s >= 85 ? '🔥 Elite!' : s >= 65 ? '👍 Good' : '😬 Below average'}</p><button class="go" id="cNx">Next</button>`; el.querySelector('#cNx').onclick = combine; };
    const key = e => { if(e.key === ' '){ e.preventDefault(); stop(); } }; addEventListener('keydown', key); el.querySelector('#cStop').onclick = stop;
  }
  function interview(){
    const q = QS[R.qi], t = teams3[R.qi];
    if(!q) return frame('Chapter 3 · Interviews', `<div class="card"><h3>Interviews done</h3><p>Character grade: <b>${R.char >= 4 ? 'A' : R.char >= 1 ? 'B' : R.char >= -1 ? 'C' : 'D'}</b>. ${R.char >= 1 ? 'Teams loved meeting you.' : 'Some teams have questions about you.'}</p><div class="btns"><button class="go" id="rGo">🎤 It is Draft Day</button></div></div>`), el.querySelector('#rGo').onclick = draftDay;
    frame('Chapter 3 · Interviews', `<div class="card next"><img src="${LOGO(TEAMS[t])}" alt=""><div><small>INTERVIEW ${R.qi + 1} OF 3</small><b>${esc(TEAMS[t].city)} ${esc(TEAMS[t].name)}</b></div></div><div class="card"><p><b>"${esc(q[0])}"</b></p><div class="calls">${q[1].map(([a], k) => `<button class="call" data-k="${k}"><b>${a}</b></button>`).join('')}</div></div>`);
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const [, sw, ch] = q[1][+b.dataset.k]; R.char += ch; R.stock = clamp(R.stock + sw + ch, 20, 99); R.interest[t] = (R.interest[t] || 0) + 2 + ch * 3; R.qi++; interview(); }); }
  function draftDay(){
    // your slot: stock sets the pick, teams that liked you can trade up for you
    let slot = clamp(Math.round((100 - R.stock) * 2.6 + (Math.random() - .5) * 14), 1, 220);
    const fan = Object.entries(R.interest).filter(([, v]) => v >= 8).map(([t]) => +t)[0];
    const order = TEAMS.map((_, i) => i).sort(() => Math.random() - .5);
    let team = fan != null && Math.random() < .5 ? fan : order[(slot - 1) % 32];
    if(fan != null && team === fan) slot = Math.max(1, slot - 6);
    let n = 0, timer;
    const draw = () => { frame('Chapter 4 · Draft Day', `<div class="dr-h"><div><small>LIVE ON THE YOUFL NETWORK</small><b>The ${new Date().getFullYear() + 1} YOUFL Draft</b></div></div>
      <div class="card"><h3>${n < slot ? `Pick ${n + 1}… still waiting` : '📞 Your phone is ringing!'}</h3><div class="tick" id="dTk">${Array.from({ length:Math.min(n, slot - 1) }, (_, k) => `<p>${k + 1}. ${esc(TEAMS[order[k % 32]].abbr)} select a ${pick(['QB', 'OT', 'EDGE', 'WR', 'CB', 'S', 'DT', 'RB', 'LB', 'TE'])}</p>`).reverse().join('')}</div>
      ${n >= slot ? `<div class="card next"><img src="${LOGO(TEAMS[team])}" alt=""><div><small>ROUND ${Math.ceil(slot / 32)} · PICK ${slot}</small><b>The ${esc(TEAMS[team].city)} ${esc(TEAMS[team].name)} select ${esc(R.name)}, ${esc(R.pos)}, ${esc(R.college)}</b>${fan === team ? '<span>They traded up to get you!</span>' : ''}</div></div><div class="btns"><button class="go" id="rDone">⭐ Start my career</button></div>` : '<div class="btns"><button class="go ghost" id="rSkip">Skip ahead</button></div>'}</div>`);
      const sk = el.querySelector('#rSkip'); if(sk) sk.onclick = () => { n = slot; clearTimeout(timer); draw(); };
      const dn = el.querySelector('#rDone'); if(dn) dn.onclick = () => done({ team, pick:slot, round:Math.ceil(slot / 32), stock:Math.round(R.stock), college:R.college,
        ovr:Math.round(58 + R.stock * .14), pot:clamp(Math.round(86 + R.stock * .12), 86, 99), sal:Math.round(Math.max(.9, 9 - slot * .04) * 10) / 10 }); };
    const step = () => { if(n >= slot) return draw(); n = Math.min(slot, n + (slot - n > 40 ? 8 : 1)); draw(); timer = setTimeout(step, slot - n > 40 ? 120 : 380); };
    step();
  }
  intro();
}
