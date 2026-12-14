/* YOUFL '27 Be a Pro: create one player and play only him, season after season. Runs on the Franchise league engine. */
import { TEAMS } from './teams.js';
import { roadToDraft } from './rtd.js';
import { newLeague, rosterFor, teamOvr, myGame, recordResult, finishWeek, standings, roundName, save, load, salaryFor, aiDraftPick, draftPlayer, finishDraft, startFA, newSeason, expiring, resign, onClock, WEEKS, addNews } from './franchise.js';

const KEY = 'y27_pro';
const POSS = [['QB', 'QB', 'Quarterback', 'Read the defense and make every throw. You call the plays.'], ['RB', 'RB', 'Running Back', 'Take handoffs, find the hole, break tackles.'],
  ['WR', 'WR1', 'Wide Receiver', 'Run routes, get open, press Space to call for the ball.'], ['LB', 'MLB', 'Middle Linebacker', 'Quarterback of the defense: stuff runs and blitz.'], ['CB', 'CB1', 'Cornerback', 'Shadow the top receiver and jump routes.']];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function gradeGame(pos, st){
  const g = { QB:() => 45 + st.pass / 12 + st.td * 6 - (st.ints || 0) * 8 + (st.att ? st.comp / st.att * 20 - 10 : 0), RB:() => 45 + st.rush / 4 + st.rec / 6 + st.td * 8,
    WR:() => 45 + st.rec / 4 + st.catches * 1.5 + st.td * 8, LB:() => 45 + st.tkl * 3.5 + st.sack * 8 + st.int * 12, CB:() => 50 + st.tkl * 3 + st.int * 14 + st.sack * 6 }[pos]();
  return Math.round(clamp(g, 30, 100));
}
function simLine(pos, ovr){
  const k = (ovr - 50) / 45, r = () => Math.random();
  return { QB:{ pass:Math.round(160 + k * 140 + r() * 90), comp:Math.round(16 + k * 8), att:Math.round(28 + r() * 10), td:Math.round(k * 2 + r() * 2), ints:r() < .45 ? 1 : 0, rush:0, rec:0, catches:0, tkl:0, sack:0, int:0 },
    RB:{ rush:Math.round(45 + k * 70 + r() * 50), rec:Math.round(r() * 30), catches:Math.round(r() * 4), td:r() < .3 + k * .4 ? 1 : 0, pass:0, tkl:0, sack:0, int:0 },
    WR:{ rec:Math.round(35 + k * 60 + r() * 50), catches:Math.round(3 + k * 4 + r() * 3), td:r() < .25 + k * .35 ? 1 : 0, pass:0, rush:0, tkl:0, sack:0, int:0 },
    LB:{ tkl:Math.round(4 + k * 5 + r() * 3), sack:r() < .2 + k * .3 ? 1 : 0, int:r() < .07 ? 1 : 0, pass:0, rush:0, rec:0, td:0 },
    CB:{ tkl:Math.round(2 + k * 3 + r() * 3), int:r() < .12 + k * .2 ? 1 : 0, sack:0, pass:0, rush:0, rec:0, td:0 } }[pos];
}
const SUMK = ['pass', 'comp', 'att', 'rush', 'rec', 'catches', 'td', 'ints', 'tkl', 'sack', 'int'];
const add = (a, b) => { for(const k of SUMK) a[k] = (a[k] || 0) + (b[k] || 0); return a; };
function statLine(pos, s){
  return { QB:`${s.comp || 0}/${s.att || 0}, ${s.pass || 0} yds, ${s.td || 0} TD, ${s.ints || 0} INT`, RB:`${s.rush || 0} rush yds, ${s.rec || 0} rec yds, ${s.td || 0} TD`,
    WR:`${s.catches || 0} catches, ${s.rec || 0} yds, ${s.td || 0} TD`, LB:`${s.tkl || 0} tackles, ${s.sack || 0} sacks, ${s.int || 0} INT`, CB:`${s.tkl || 0} tackles, ${s.int || 0} INT` }[pos];
}
export function proHub(ctx){
  const { el, start, back, LOGO, esc, head } = ctx; let C = load(KEY);
  const T = i => TEAMS[i], persist = () => save(KEY, C), wireBack = () => el.querySelectorAll('[data-go="home"]').forEach(b => b.onclick = back);
  const me = () => C.L.players[C.id];
  function create(){
    let name = '', pos = 'QB', team = +(localStorage.y27_me || 0), num = 7;
    const draw = () => { el.innerHTML = `<div class="mbox fr">${head('Be a Pro · Create your player', 1)}
      <div class="card"><h3>Name</h3><input id="pName" maxlength="22" placeholder="First Last" value="${esc(name)}" style="width:260px"> <h3>Jersey number</h3><input id="pNum" type="number" min="0" max="99" value="${num}" style="width:90px"></div>
      <div class="card"><h3>Position</h3><div class="calls">${POSS.map(([k, , n, d]) => `<button class="call ${pos === k ? 'sig' : ''}" data-p="${k}"><i>${k}</i><b>${n}</b><small>${d}</small></button>`).join('')}</div></div>
      <div class="card"><h3>Your team</h3><div class="grid">${TEAMS.map((t, i) => `<button class="tm ${team === i ? 'on' : ''}" style="--c:${t.color}" data-i="${i}"><img class="lg" src="${LOGO(t)}" alt=""><b>${t.abbr}</b><small>${esc(t.city)}</small></button>`).join('')}</div></div>
      <p class="hint">You start as a 22-year-old rookie, rated 66 with superstar potential. Game grades earn XP that raises your rating. The team plays without you when you are off the field.</p>
      <div class="btns"><button class="go" id="pRtd">🎓 Road to the Draft</button><button class="go ghost" id="pGo">⭐ Skip ahead: start as a rookie on my team</button></div>
      <p class="hint">Road to the Draft: play your bowl game's big moments, test at the Combine, interview with teams, then find out who drafts you. Your draft stock sets your starting rating. (Your team pick above is ignored: the draft decides.)</p></div>`;
      wireBack(); const nm = el.querySelector('#pName'); nm.oninput = () => name = nm.value; const nu = el.querySelector('#pNum'); nu.oninput = () => num = clamp(+nu.value || 0, 0, 99);
      el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { pos = b.dataset.p; draw(); });
      el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { team = +b.dataset.i; draw(); });
      const career = (t, o = {}) => { const L = newLeague(t, { q:5, diff:'pro' }), id = L.nextId++;
        L.players[id] = { id, n:name.trim(), pos, age:22, ovr:o.ovr || 66, pot:o.pot || 96, t, num, sal:o.sal || 1.2, yrs:4, pro:true };
        C = { L, id, pos, role:POSS.find(p => p[0] === pos)[1], xp:0, season:{ g:0, gr:[], st:{} }, career:{ g:0, st:{} }, log:[], awards:[], seasons:[], draft:o.pick ? o : null };
        addNews(L, o.pick ? `${name.trim()} (${o.college}) signs his rookie deal after going #${o.pick} overall.` : `${name.trim()} signs his rookie deal with the ${T(t).name}.`);
        if(window.GXY && o.pick) try{ GXY.event('youfl27', 'drafted'); if(o.round === 1) GXY.event('youfl27', 'firstround'); }catch(e){}
        persist(); hub(); };
      el.querySelector('#pGo').onclick = () => { if(!name.trim()) return alert('Give your player a name.'); career(team); };
      el.querySelector('#pRtd').onclick = () => { if(!name.trim()) return alert('Give your player a name.'); roadToDraft(ctx, { name:name.trim(), pos }, o => career(o.team, o)); };
    };
    draw();
  }
  function applyGame(st, simmed){
    const p = me(), gr = gradeGame(C.pos, st), xp = Math.round(gr * (simmed ? .6 : 1.4));
    C.xp += xp; const before = Math.round(p.ovr); p.ovr = Math.min(p.pot, p.ovr + xp / 420);
    C.season.g++; C.season.gr.push(gr); add(C.season.st, st); C.career.g++; add(C.career.st, st);
    C.log.unshift({ s:C.L.season, wk:C.L.phase === 'playoffs' ? roundName(C.L.po.round) : 'Week ' + (C.L.week + 1), gr, line:statLine(C.pos, st), sim:simmed });
    C.log.length = Math.min(C.log.length, 40);
    return { gr, xp, up:Math.round(p.ovr) - before };
  }
  function endOfSeason(){
    const L = C.L, S = standings(L), r = S[L.me], avg = C.season.gr.length ? C.season.gr.reduce((a, b) => a + b, 0) / C.season.gr.length : 0, aw = [];
    if(avg >= 72) aw.push('Pro Bowl'); if(avg >= 80) aw.push('All-YOUFL'); if(avg >= 86 && r.w >= 10) aw.push(['QB', 'RB', 'WR'].includes(C.pos) ? 'Offensive Player of the Year' : 'Defensive Player of the Year');
    if(C.seasons.length === 0 && avg >= 70) aw.push('Rookie of the Year'); if(L.history[0] && L.history[0].champ === L.me) aw.push('🏆 YOUFL Champion');
    C.awards.push(...aw.map(a => `${L.history[0] ? L.history[0].season : L.season} ${a}`));
    C.seasons.unshift({ season:L.history[0] ? L.history[0].season : L.season, team:L.me, g:C.season.g, avg:Math.round(avg), line:statLine(C.pos, C.season.st), rec:`${r.w}-${r.l}`, aw });
    // offseason runs itself in Be a Pro
    while(L.draft && L.draft.pick < L.draft.order.length) aiDraftPick(L); finishDraft(L);
    const p = me(); if(p.yrs <= 0){ resign(L, p, 3); p.sal = salaryFor(p.ovr, p.age) * 1.1; addNews(L, `${p.n} signs a 3-year extension worth $${p.sal.toFixed(1)}M a year.`); }
    for(const q of expiring(L, L.me)) if(q.ovr >= 70) resign(L, q, 2);
    startFA(L); newSeason(L); C.season = { g:0, gr:[], st:{} };
  }
  function playOrSim(play){
    const L = C.L, g = myGame(L);
    if(!g){ finishWeek(L); if(L.phase === 'draft') endOfSeason(); persist(); return hub(); }
    if(!play){ const res = applyGame(simLine(C.pos, me().ovr), true); finishWeek(L); if(L.phase === 'draft') endOfSeason(); persist(); return hub(res); }
    const us = g.h === L.me ? 0 : 1;
    start({ ...T(g.h) }, { ...T(g.a) }, us, L.q, L.diff, false, { ros:[rosterFor(L, g.h), rosterFor(L, g.a)], pro:{ role:C.role, id:C.id },
      onEnd:res => { C = load(KEY); const L2 = C.L, mg = myGame(L2); recordResult(L2, mg, res.score[0], res.score[1]); const out = applyGame(res.pro || {}, false);
        finishWeek(L2); if(L2.phase === 'draft') endOfSeason(); persist(); el.style.display = 'flex'; hub(out); },
      onQuit:() => { el.style.display = 'flex'; hub(); } });
  }
  function hub(last){
    const L = C.L, p = me(), S = standings(L), g = myGame(L), r = S[L.me];
    const opp = g ? (g.h === L.me ? g.a : g.h) : null, avg = C.season.gr.length ? Math.round(C.season.gr.reduce((a, b) => a + b, 0) / C.season.gr.length) : '–';
    el.innerHTML = `<div class="mbox fr">${head('Be a Pro', 1)}
      <div class="card next"><img src="${LOGO(T(L.me))}" alt=""><div><small>${esc(C.pos)} · #${p.num} · AGE ${p.age} · ${esc(T(L.me).city)} ${esc(T(L.me).name)}</small><b>${esc(p.n)}</b><span>Overall <b style="display:inline;font-size:20px">${Math.round(p.ovr)}</b> · XP ${C.xp} · $${p.sal}M × ${p.yrs}y${C.draft ? ` · Drafted R${C.draft.round} #${C.draft.pick} out of ${esc(C.draft.college)}` : ''}</span></div></div>
      ${last ? `<div class="card"><b>Last game grade: ${last.gr}</b> · +${last.xp} XP${last.up > 0 ? ` · <span class="ok">Overall +${last.up}!</span>` : ''}</div>` : ''}
      <div class="two"><div class="card"><h3>${L.season} ${L.phase === 'playoffs' ? 'Playoffs' : `Week ${L.week + 1} of ${WEEKS}`} · team ${r.w}-${r.l}${r.t ? '-' + r.t : ''}</h3>
        ${g ? `<p>Next: ${g.h === L.me ? 'vs' : '@'} <img class="s" src="${LOGO(T(opp))}" alt="">${esc(T(opp).city)} ${esc(T(opp).name)} (OVR ${teamOvr(L, opp)})</p>` : `<p>${L.phase === 'playoffs' ? 'Your team is out. The playoffs finish without you.' : 'Bye week.'}</p>`}
        <div class="btns">${g ? `<button class="go" id="pPlay">🏈 Play the game</button><button class="go ghost" id="pSim">Sim (less XP)</button>` : `<button class="go" id="pSim">Continue</button>`}</div>
        <h3>Season</h3><p>${C.season.g} games · avg grade ${avg}<br>${statLine(C.pos, C.season.st)}</p><h3>Career</h3><p>${C.career.g} games<br>${statLine(C.pos, C.career.st)}</p></div>
        <div class="card"><h3>Game log</h3><div class="tick">${C.log.map(x => `<p>${x.s} ${x.wk}: <b>${x.gr}</b> · ${x.line}${x.sim ? ' (sim)' : ''}</p>`).join('') || '<p>Your debut is next.</p>'}</div>
        <h3>Trophy case</h3><div class="tick">${C.awards.map(a => `<p>🏅 ${a}</p>`).join('') || '<p>Empty for now.</p>'}</div>
        <h3>Seasons</h3><div class="tick">${C.seasons.map(s => `<p>${s.season}: ${s.g} games, avg ${s.avg} · ${s.line} · team ${s.rec}</p>`).join('') || '<p>Rookie year.</p>'}</div></div></div>
      <div class="btns"><button class="go ghost" id="pRet">${p.age >= 30 ? 'Retire' : 'Delete career'}</button></div></div>`;
    wireBack(); const on = (id, f) => { const b = el.querySelector('#' + id); if(b) b.onclick = f; };
    on('pPlay', () => playOrSim(true)); on('pSim', () => playOrSim(false));
    on('pRet', () => { if(!confirm(p.age >= 30 ? 'Retire and end this career?' : 'Delete this career? This cannot be undone.')) return;
      if(p.age >= 30){ const hof = C.awards.length >= 6; alert(`${p.n} retires after ${C.seasons.length} seasons${hof ? ' and is a first-ballot Hall of Famer!' : '.'}`); }
      localStorage.removeItem(KEY); C = null; create(); });
  }
  if(!C) create(); else hub();
}
