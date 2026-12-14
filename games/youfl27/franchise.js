/* YOUFL '27 Franchise: a persistent 32-team league (schedule, sims, standings, playoffs, cap, trades, re-signing, free agency, draft, progression).
   The same league engine backs Be a Pro (pro.js). Saved in localStorage. */
import { TEAMS } from './teams.js';
import { stadiumOf } from './stadium.js';
import { XF } from './gameday.js';
import { makeShow, showHTML } from './show.js';
import { rivalTag, rivalResult, makePresser, answerPresser, rollRoom, roomOptions, answerRoom, moraleBonus, moodTxt } from './story.js';

export const CAP = 255, ROSTER_MIN = 38, ROSTER_MAX = 46, WEEKS = 17;
export const POS = { QB:2, RB:3, WR:5, TE:2, OL:8, DL:6, LB:5, CB:4, S:3 };
const ROLE = { QB:['QB', 0], RB:['RB', 0], WR1:['WR', 0], WR2:['WR', 1], WR3:['WR', 2], TE:['TE', 0], LT:['OL', 0], LG:['OL', 1], C:['OL', 2], RG:['OL', 3], RT:['OL', 4],
  LE:['DL', 0], DT1:['DL', 1], DT2:['DL', 2], RE:['DL', 3], MLB:['LB', 0], OLB1:['LB', 1], OLB2:['LB', 2], CB1:['CB', 0], CB2:['CB', 1], FS:['S', 0], SS:['S', 1] };
const NUMS = { QB:[1, 19], RB:[20, 39], WR:[10, 19, 80, 89], TE:[80, 89], OL:[60, 79], DL:[90, 99], LB:[40, 59], CB:[20, 39], S:[20, 49] };
const FN = ['Jaylen','Marcus','Derek','Tyrell','Cody','Xavier','Deshawn','Trent','Brock','Malik','Cooper','Jaxon','Cameron','Aaron','Isaiah','Diego','Mason','Tavon','Reggie','Caleb','Darius','Owen','Andre','Lamar','Elijah','Rashad','Quinn','Nico','Bryce','Dante',
  'Tristan','Kendall','Omar','Bennett','Grady','Hollis','Javon','Keon','Luca','Marquise','Nolan','Percy','Roman','Silas','Terrell','Wade','Zeke','Alonzo','Beau','Corey','Desmond','Emmitt','Felix','Gavin','Hunter','Ivan','Jordy','Kobe','Landon','Myles'];
const LN = ['Carter','Brooks','Sanders','Hayes','Woods','Ellis','Grant','Foster','Reed','Cross','Malone','Vance','Boone','Rivers','Steele','Cruz','Ramsey','Okafor','Bishop','Whitfield','Price','Holloway','Mercer','Dupree','Lockett','Stroud','Banks','Ferrell','Tate','Wilder',
  'Ashby','Blaylock','Calloway','Dorsey','Easley','Fairchild','Gaines','Hightower','Ingram','Jessup','Kingsley','Langford','McCray','Nwosu','Oduya','Pruitt','Quarles','Redmond','Sutton','Thibodeaux','Underwood','Vickers','Westbrook','Yancey','Zeller','Abernathy','Brantley','Coleman','Drummond','Everett'];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const hash = s => { let h = 7; for(const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const teamBase = t => 72 + hash(t.abbr) % 18;
export const salaryFor = (ovr, age) => Math.round(Math.max(.8, ((clamp(ovr, 50, 99) - 50) / 45) ** 2.3 * 32 * (age > 31 ? .7 : 1)) * 10) / 10;
export const value = p => Math.max(1, p.ovr - 50) ** 1.7 * (p.age <= 25 ? 1.15 : p.age <= 29 ? 1 : p.age <= 31 ? .75 : .45) * (1 + Math.max(0, p.pot - p.ovr) / 60) * (p.pos === 'QB' ? 1.5 : 1);
export const ovr = p => Math.round(p.ovr);
const conf = i => i < 16 ? 0 : 1, div = i => Math.floor(i / 4);
export const DIVS = ['Nova North', 'Nova East', 'Nova South', 'Nova West', 'Apex North', 'Apex East', 'Apex South', 'Apex West'], CONFS = ['Nova', 'Apex'];

function newPlayer(L, pos, base, age, t){
  const id = L.nextId++, o = clamp(base + gauss() * 7, 45, 97);
  const p = { id, n:pick(FN) + ' ' + pick(LN), pos, age, ovr:o, pot:clamp(o + Math.max(0, (27 - age)) * rnd(1, 3.2), o, 99), t, num:0, sal:0, yrs:1 + Math.floor(Math.random() * 4) };
  p.sal = salaryFor(p.ovr, age); L.players[id] = p; return p;
}
function number(L, p){
  const used = new Set(teamPlayers(L, p.t).filter(q => q !== p).map(q => q.num)), r = NUMS[p.pos];
  for(let k = 0; k < 60; k++){ const pair = r.length > 2 && Math.random() < .5 ? [r[2], r[3]] : [r[0], r[1]]; const n = pair[0] + Math.floor(Math.random() * (pair[1] - pair[0] + 1)); if(!used.has(n)){ p.num = n; return; } }
  p.num = r[0];
}
export const capOf = L => (L && L.cap) || CAP;
/* ---------- Part 2: injuries, depth chart, XP, X Factors, contracts ---------- */
const INJ = [['Ankle sprain', 1, 2, 30], ['Hamstring strain', 1, 3, 25], ['Concussion', 1, 2, 12], ['Shoulder sprain', 2, 4, 12], ['High ankle sprain', 3, 6, 9], ['Broken hand', 3, 5, 6], ['Knee sprain (MCL)', 3, 6, 4], ['Torn ACL', 99, 99, 2]];
export function injure(L, p){
  if(!p || p.pro || p.inj) return null;
  let r = Math.random() * INJ.reduce((a, x) => a + x[3], 0), k = INJ[0]; for(const x of INJ){ if((r -= x[3]) < 0){ k = x; break; } }
  const w = k[1] === 99 ? 99 : k[1] + Math.floor(Math.random() * (k[2] - k[1] + 1));
  p.inj = { k:k[0], w }; if(w >= 8) p.ir = true;
  if(p.t === L.me) addNews(L, `🚑 ${p.n} (${p.pos}): ${k[0]}, ${w >= 99 ? 'out for the season' : `out ${w} week${w > 1 ? 's' : ''}`}.`);
  return p.inj;
}
const XFPOS = { QB:['dime', 'gunslinger'], RB:['bulldozer', 'ankle'], WR:['ankle', 'velcro', 'deep'], TE:['bulldozer', 'velcro'], DL:['edge'], LB:['edge', 'enforcer'], CB:['lockdown', 'hawk'], S:['enforcer', 'hawk'] };
export const xfOptions = p => XFPOS[p.pos] || [];
export const upCost = p => Math.round(60 + Math.max(0, p.ovr - 60) * 6) * (p.ovr >= p.pot ? 2 : 1);
export const XF_COST = 600;
function weeklyXP(L, box){
  const d = depth(L, L.me);
  for(const pos in d) d[pos].forEach((p, k) => { const starter = k < (ROLE_COUNT[pos] || 1); if(p.inj) return;
    const st = box && box[p.id]; let x = starter ? 10 : 4;
    if(st) x += Math.round((st.pass || 0) * .06 + (st.rush || 0) * .2 + (st.rec || 0) * .2 + (st.td || 0) * 25 + (st.tkl || 0) * 4 + (st.sack || 0) * 20 + (st.int || 0) * 30);
    else if(starter) x += Math.floor(Math.random() * 12);
    p.xp = (p.xp || 0) + x; });
}
export const teamPlayers = (L, t) => Object.values(L.players).filter(p => p.t === t);
export const payroll = (L, t) => Math.round((teamPlayers(L, t).reduce((s, p) => s + p.sal, 0) + ((L.dead || {})[t] || 0)) * 10) / 10;
export function depth(L, t){
  const d = {}; for(const k in POS) d[k] = [];
  for(const p of teamPlayers(L, t)) d[p.pos].push(p);
  for(const k in d) d[k].sort((a, b) => (a.inj ? 1 : 0) - (b.inj ? 1 : 0) || (b.pro ? 1 : 0) - (a.pro ? 1 : 0) || (a.dc ?? 99) - (b.dc ?? 99) || b.ovr - a.ovr); return d;
}
/* role -> { name, num, rat } for the 3D game */
export function rosterFor(L, t){
  const d = depth(L, t), out = {};
  for(const role in ROLE){ const [pos, i] = ROLE[role], p = d[pos][i] || d[pos][d[pos].length - 1] || { n:'Reserve Player', num:99, ovr:55 };
    out[role] = { name:p.n, num:p.num, rat:clamp(Math.round(p.ovr) - (p.unhappy ? 3 : 0) - (p.inj ? 12 : 0) + ((p.mood || 0) >= 2 ? 1 : (p.mood || 0) <= -2 ? -2 : 0), 50, 99), id:p.id, xf:p.xf || null }; }
  return out;
}
export function teamOvr(L, t){
  const r = rosterFor(L, t), w = { QB:3, RB:1.2, WR1:1.2, WR2:1, TE:.8, CB1:1.1, CB2:1, MLB:1, LE:1, RE:1 };
  let s = 0, n = 0; for(const k in r){ const x = w[k] || .6; s += r[k].rat * x; n += x; } return Math.round(s / n) + (t === L.me ? moraleBonus(L) : 0);
}
function schedule(){
  const ids = [...Array(32).keys()].sort(() => Math.random() - .5), weeks = [];   // circle method: valid one-game-per-week rounds
  for(let r = 0; r < WEEKS; r++){ const wk = [];
    for(let i = 0; i < 16; i++){ const a = ids[i], b = ids[31 - i]; wk.push(r % 2 ? { h:a, a:b } : { h:b, a }); }
    weeks.push(wk); ids.splice(1, 0, ids.pop()); }
  return weeks;   // ponytail: circle-method rounds, not an NFL-style division-weighted slate
}
export function newLeague(me, opts = {}){
  const L = { v:1, me, season:2027, week:0, phase:'regular', nextId:1, players:{}, sched:schedule(), news:[], history:[], q:opts.q || 5, diff:opts.diff || 'pro', po:null, draft:null };
  TEAMS.forEach((t, ti) => { const b = teamBase(t);
    for(const pos in POS) for(let k = 0; k < POS[pos]; k++){ const p = newPlayer(L, pos, b - k * 4 - (k >= 2 ? 3 : 0), 22 + Math.floor(Math.random() * 11), ti); number(L, p); }
    fitCap(L, ti); });
  addNews(L, `Welcome to the ${TEAMS[me].city} ${TEAMS[me].name}. The ${L.season} season starts now.`);
  return L;
}
function fitCap(L, t){ const pay = payroll(L, t); if(pay > capOf(L)){ const k = capOf(L) * .97 / pay; teamPlayers(L, t).forEach(p => p.sal = Math.round(p.sal * k * 10) / 10); } }
export function addNews(L, s){ L.news.unshift(`${L.phase === 'regular' ? 'Wk ' + (L.week + 1) : L.phase === 'playoffs' ? 'Playoffs' : 'Offseason'} · ${s}`); L.news.length = Math.min(L.news.length, 30); }
export const save = (key, L) => localStorage.setItem(key, JSON.stringify(L));
export const load = key => { try{ return JSON.parse(localStorage.getItem(key)); }catch(e){ return null; } };

/* ---------- games ---------- */
function footballScore(x){ x = Math.max(0, Math.round(x)); const td = Math.floor(x / 7), r = x % 7; return td * 7 + (r >= 5 ? 6 : r >= 3 ? 3 : r >= 2 ? 2 : 0); }
export function simGame(L, h, a, playoff){
  const dh = teamOvr(L, h), da = teamOvr(L, a);
  let sh = footballScore(22 + (dh - da) * .9 + 1.5 + gauss() * 10), sa = footballScore(22 + (da - dh) * .9 + gauss() * 10);
  if(sh === sa && (playoff || Math.random() < .8)){ if(Math.random() < .5 + (dh - da) / 40) sh += 3; else sa += 3; }
  return [sh, sa];
}
export function myGame(L){
  if(L.phase === 'regular') return L.sched[L.week].find(g => g.h === L.me || g.a === L.me);
  if(L.phase === 'playoffs' && L.po) return L.po.games.find(g => !g.r && (g.h === L.me || g.a === L.me));
  return null;
}
export function recordResult(L, g, sh, sa){
  if(sh === sa && g.po){ if(Math.random() < .5) sh++; else sa++; }
  g.r = [sh, sa];
}
function growWeekly(L){ for(const p of Object.values(L.players)) if(p.t >= 0 && p.age <= 24 && p.ovr < p.pot) p.ovr = Math.min(p.pot, p.ovr + (p.pot - p.ovr) * .012 + .05); }
/* finish the current week/round: sim every unplayed game, then advance */
function weekInjuries(L, games, played){
  for(const p of Object.values(L.players)) if(p.inj && p.inj.w < 99 && --p.inj.w <= 0){ if(p.t === L.me) addNews(L, `✅ ${p.n} is back from his ${p.inj.k.toLowerCase()}.`); p.inj = null; p.ir = false; }
  const mine = played && myGame(L);
  for(const g of games) for(const t of [g.h, g.a]){
    if(mine && g === mine){ (played.inj || []).forEach(id => { const p = L.players[id]; if(p && p.t === t) injure(L, p); }); continue; }
    for(let k = 0; k < 2; k++) if(Math.random() < .3){ const tp = teamPlayers(L, t).filter(p => !p.inj && !p.pro); injure(L, pick(tp)); }
  }
}
function afterMyGame(L, g){
  const opp = g.h === L.me ? g.a : g.h, us = g.r[g.h === L.me ? 0 : 1], them = g.r[g.h === L.me ? 1 : 0], mine = teamPlayers(L, L.me);
  L.morale = Math.max(0, Math.min(100, (L.morale ?? 50) + (us > them ? 3 : us < them ? -3 : 0)));
  rivalResult(L, opp, us > them, addNews); makePresser(L, opp, us, them, mine); rollRoom(L, mine);
}
function holdout(L){
  if(L.phase !== 'regular' || L.week !== 3 || L.hold) return;
  const p = teamPlayers(L, L.me).filter(p => p.ovr >= 83 && p.yrs <= 1 && !p.pro && !p.unhappy).sort((a, b) => b.ovr - a.ovr)[0];
  if(p){ L.hold = { id:p.id, ask:Math.round(salaryFor(p.ovr, p.age) * 1.12 * 10) / 10 }; addNews(L, `💼 ${p.n} wants a new contract before the season ends.`); }
}
export function holdoutAnswer(L, yes, yrs = 4){
  const h = L.hold, p = h && L.players[h.id]; if(!p){ L.hold = null; return null; }
  if(yes){ if(payroll(L, L.me) - p.sal + h.ask > capOf(L)) return 'Not enough cap space for that deal.'; p.sal = h.ask; p.yrs = yrs + 1; addNews(L, `✍️ ${p.n} signs a ${yrs}-year extension at $${h.ask}M a year.`); }
  else { p.unhappy = true; addNews(L, `😠 ${p.n} is unhappy after contract talks broke down (−3 OVR this season).`); }
  L.hold = { done:true }; return null;
}
export function finishWeek(L, played){
  if(L.phase === 'regular'){
    for(const g of L.sched[L.week]) if(!g.r) g.r = simGame(L, g.h, g.a);
    weekInjuries(L, L.sched[L.week], played); weeklyXP(L, played && played.box); makeShow(L, L.sched[L.week], `Week ${L.week + 1}`, played);
    const mg = myGame(L); if(mg){ const w = mg.r[mg.h === L.me ? 0 : 1], o = mg.r[mg.h === L.me ? 1 : 0]; addNews(L, `${w > o ? 'Win' : w < o ? 'Loss' : 'Tie'}, ${w}-${o} vs ${TEAMS[mg.h === L.me ? mg.a : mg.h].abbr}.`); afterMyGame(L, mg); }
    growWeekly(L); aiTrades(L); holdout(L);
    if(++L.week >= WEEKS){ L.phase = 'playoffs'; startPlayoffs(L); }
    return;
  }
  if(L.phase === 'playoffs'){ for(const g of L.po.games) if(!g.r){ g.r = simGame(L, g.h, g.a, true); } weekInjuries(L, L.po.games, played); weeklyXP(L, played && played.box); makeShow(L, L.po.games, roundName(L.po.round), played); const pg = L.po.games.find(g => g.h === L.me || g.a === L.me); if(pg) afterMyGame(L, pg); advancePlayoffs(L); }
}
/* ---------- standings ---------- */
export function standings(L){
  const T = TEAMS.map((t, i) => ({ i, w:0, l:0, t:0, pf:0, pa:0, dw:0 }));
  for(const wk of L.sched) for(const g of wk){ if(!g.r) continue; const [sh, sa] = g.r, H = T[g.h], A = T[g.a];
    H.pf += sh; H.pa += sa; A.pf += sa; A.pa += sh;
    if(sh > sa){ H.w++; A.l++; if(div(g.h) === div(g.a)) H.dw++; } else if(sa > sh){ A.w++; H.l++; if(div(g.h) === div(g.a)) A.dw++; } else { H.t++; A.t++; } }
  T.forEach(x => x.pct = (x.w + x.t * .5) / Math.max(1, x.w + x.l + x.t));
  return T;
}
const rank = (a, b) => b.pct - a.pct || b.dw - a.dw || (b.pf - b.pa) - (a.pf - a.pa) || b.pf - a.pf;
export function seeds(L){
  const T = standings(L), out = [[], []];
  for(const c of [0, 1]){ const ct = T.filter(x => conf(x.i) === c), winners = [];
    for(let d = c * 4; d < c * 4 + 4; d++) winners.push(ct.filter(x => div(x.i) === d).sort(rank)[0]);
    winners.sort(rank); const wc = ct.filter(x => !winners.includes(x)).sort(rank).slice(0, 3);
    out[c] = [...winners, ...wc].map(x => x.i); }
  return out;
}
const RNAMES = ['Wild Card', 'Divisional', 'Conference Championship', 'YOUFL Championship'];
export const roundName = r => RNAMES[r];
function startPlayoffs(L){
  const s = seeds(L); L.po = { round:0, seeds:s, alive:[s[0].slice(), s[1].slice()], games:[], done:[] };
  addNews(L, `Playoff field set. Top seeds: ${TEAMS[s[0][0]].name} (${CONFS[0]}) and ${TEAMS[s[1][0]].name} (${CONFS[1]}).`);
  if(!s[0].includes(L.me) && !s[1].includes(L.me)) addNews(L, `The ${TEAMS[L.me].name} miss the playoffs.`);
  roundGames(L);
}
function roundGames(L){
  const po = L.po, sd = i => po.seeds[conf(i)].indexOf(i);
  po.games = [];
  if(po.round === 0) for(const c of [0, 1]){ const s = po.seeds[c]; po.games.push({ h:s[1], a:s[6], po:1 }, { h:s[2], a:s[5], po:1 }, { h:s[3], a:s[4], po:1 }); }
  else if(po.round < 3) for(const c of [0, 1]){ const a = po.alive[c].slice().sort((x, y) => sd(x) - sd(y));
    if(po.round === 1) po.games.push({ h:a[0], a:a[3], po:1 }, { h:a[1], a:a[2], po:1 }); else po.games.push({ h:a[0], a:a[1], po:1 }); }
  else { const [x, y] = [po.alive[0][0], po.alive[1][0]], T = standings(L); po.games.push(T[x].pct >= T[y].pct ? { h:x, a:y, po:1, final:1 } : { h:y, a:x, po:1, final:1 }); }
}
function advancePlayoffs(L){
  const po = L.po;
  for(const g of po.games){ const w = g.r[0] > g.r[1] ? g.h : g.a, l = w === g.h ? g.a : g.h; po.alive[conf(l)] = po.alive[conf(l)].filter(x => x !== l);
    po.done.push({ ...g, round:po.round, w });
    if(g.h === L.me || g.a === L.me) addNews(L, w === L.me ? `${roundName(po.round)} win over the ${TEAMS[l].name}, ${Math.max(...g.r)}-${Math.min(...g.r)}!` : `Season over: ${roundName(po.round)} loss to the ${TEAMS[w].name}.`); }
  if(po.round === 3){ const w = po.done[po.done.length - 1].w; po.champ = w; endSeason(L); return; }
  po.round++; roundGames(L);
}
/* ---------- offseason ---------- */
function endSeason(L){
  const T = standings(L), me = T[L.me], champ = L.po.champ;
  const myRes = L.po.done.filter(g => g.h === L.me || g.a === L.me), last = myRes[myRes.length - 1];
  L.history.unshift({ season:L.season, champ, rec:`${me.w}-${me.l}${me.t ? '-' + me.t : ''}`, result:champ === L.me ? '🏆 YOUFL Champions' : last ? `Lost in the ${roundName(last.round)}` : 'Missed the playoffs' });
  addNews(L, `🏆 The ${TEAMS[champ].city} ${TEAMS[champ].name} win the ${L.season} YOUFL Championship!`);
  // Gridiron Dynasty bookkeeping (always recorded; shown to DLC owners)
  L.titles = L.titles || {}; L.titles[champ] = (L.titles[champ] || 0) + 1;
  for(const p of Object.values(L.players)){ p.peak = Math.max(p.peak || 0, Math.round(p.ovr)); p.szn = (p.szn || 0) + 1; if(p.t === champ) p.rings = (p.rings || 0) + 1; }
  const rec = L.records = L.records || {}, pct = (me.w + me.t / 2) / Math.max(1, me.w + me.l + me.t);
  if(!rec.best || pct > rec.best.pct) rec.best = { pct, rec:L.history[0].rec, season:L.season };
  if(!rec.worst || pct < rec.worst.pct) rec.worst = { pct, rec:L.history[0].rec, season:L.season };
  if(!rec.pf || me.pf > rec.pf.v) rec.pf = { v:me.pf, season:L.season };
  if(L.goal){ const made = { po:!!last || champ === L.me, div:!!last || champ === L.me, title:champ === L.me, rebuild:pct >= .35 }[L.goal.k]; L.legacy = (L.legacy || 0) + (made ? L.goal.pts : -Math.round(L.goal.pts / 3)); L.goal.done = made; L.goals = [{ ...L.goal, season:L.season }, ...(L.goals || [])].slice(0, 30); L.goal = null; }
  if(champ === L.me) L.legacy = (L.legacy || 0) + 50;
  // draft order: non-playoff teams by record, then playoff teams by exit round, champion last
  const exit = {}; L.po.done.forEach(g => { const l = g.w === g.h ? g.a : g.h; exit[l] = g.round; }); exit[champ] = 9;
  const order = T.slice().sort((a, b) => (exit[a.i] ?? -1) - (exit[b.i] ?? -1) || a.pct - b.pct || (a.pf - a.pa) - (b.pf - b.pa)).map(x => x.i);
  progress(L);
  L.phase = 'draft'; L.draft = newDraft(L, order);
}
function progress(L){
  const retired = [];
  L.hold = null;
  for(const p of Object.values(L.players)){
    p.unhappy = false; if(p.inj){ if(p.inj.w >= 99) p.ovr -= 2; p.inj = null; p.ir = false; }
    p.age++; const a = p.age;
    const d = a <= 24 ? rnd(1, 3 + (p.pot - p.ovr) / 3) : a <= 28 ? rnd(-1, 2.5) : a <= 31 ? rnd(-3, 1) : rnd(-6, -1);
    p.ovr = clamp(p.ovr + d, 40, Math.max(p.pot, p.ovr)); if(p.ovr > p.pot) p.pot = p.ovr;
    if(p.t >= 0) p.yrs--;
    if(!p.pro && (a >= 36 || (a >= 32 && p.ovr < 62 && Math.random() < .5) || (a >= 33 && Math.random() < .25))){ retired.push(p); delete L.players[p.id];
      const pk = Math.max(p.peak || 0, Math.round(p.ovr)); if((pk >= 88 && (p.szn || 0) >= 8) || (pk >= 85 && (p.rings || 0) >= 2) || pk >= 93){ L.hof = L.hof || []; L.hof.unshift({ n:p.n, pos:p.pos, peak:pk, szn:p.szn || 0, rings:p.rings || 0, t:p.t, year:L.season + 1 }); addNews(L, `🏛️ ${p.n} (${p.pos}) heads to the Hall of Fame.`); } }
  }
  const big = retired.filter(p => p.ovr >= 78).slice(0, 3); if(big.length) addNews(L, `Retiring: ${big.map(p => `${p.n} (${p.pos})`).join(', ')}.`);
}
function newDraft(L, order){
  const W = { QB:3, RB:3, WR:5, TE:2, OL:7, DL:6, LB:4, CB:4, S:3 }, bag = Object.entries(W).flatMap(([k, n]) => Array(n).fill(k)), pros = [];
  for(let i = 0; i < 224; i++){ const top = Math.random() ** 1.6, age = 21 + Math.floor(Math.random() * 3);
    const o = clamp(48 + top * 28 + gauss() * 3, 45, 80), pot = clamp(o + rnd(6, 26) * (.6 + top * .6), o + 3, 97);
    const p = { id:L.nextId++, n:pick(FN) + ' ' + pick(LN), pos:pick(bag), age, ovr:o, pot, t:-2, num:0, sal:0, yrs:4,
      est:Math.round(o + gauss() * 6), potG:grade(pot + gauss() * 7), sc:false, proj:0 };
    p.proj = value(p) * (1 + gauss() * .25); L.players[p.id] = p; pros.push(p.id); }
  pros.sort((a, b) => L.players[b].proj - L.players[a].proj);
  return { order:[...order, ...order, ...order, ...order, ...order, ...order, ...order], pick:0, pros, picks:[], scout:15 };
}
export const grade = v => v >= 88 ? 'A' : v >= 80 ? 'B' : v >= 72 ? 'C' : 'D';
export const onClock = L => L.draft.order[L.draft.pick];
export function draftPlayer(L, id){
  const d = L.draft, t = onClock(L), p = L.players[id], no = d.pick + 1, rd = Math.floor(d.pick / 32) + 1;
  p.t = t; p.yrs = 4; p.sal = Math.round(Math.max(.8, 9 - d.pick * .04) * 10) / 10; delete p.est; delete p.potG; delete p.proj; number(L, p);
  d.pros = d.pros.filter(x => x !== id); d.picks.push({ no, rd, t, id, n:p.n, pos:p.pos }); d.pick++;
  if(t === L.me) addNews(L, `Drafted ${p.n} (${p.pos}) with pick ${no}.`);
  return d.picks[d.picks.length - 1];
}
export function aiDraftPick(L){
  const t = onClock(L), d = depth(L, t), need = pos => (d[pos].length < POS[pos] ? 1.6 : 1) * (d[pos][0] && d[pos][0].ovr < 72 ? 1.25 : 1);
  const best = L.draft.pros.slice(0, 24).map(id => L.players[id]).sort((a, b) => b.proj * need(b.pos) * (1 + gauss() * .15) - a.proj * need(a.pos) * (1 + gauss() * .15))[0];
  return draftPlayer(L, best.id);
}
export function finishDraft(L){
  for(const id of L.draft.pros) delete L.players[id];       // undrafted prospects leave the league
  L.draft.done = true; L.phase = 'resign'; addNews(L, 'The draft is complete. Time to re-sign your players.');
}
export const expiring = (L, t) => teamPlayers(L, t).filter(p => p.yrs <= 0);
export function resign(L, p, yrs){ p.yrs = yrs; p.sal = salaryFor(p.ovr, p.age); }
export function tag(L, p){ p.yrs = 1; p.sal = Math.round(salaryFor(p.ovr, p.age) * 1.25 * 10) / 10; p.tagged = true; L.tagged = L.season; addNews(L, `🏷️ Franchise tag on ${p.n}: one year at $${p.sal}M.`); }
export function release(L, p){ const dead = Math.round(p.sal * Math.min(Math.max(p.yrs, 1), 2) * .5 * 10) / 10; L.dead = L.dead || {}; L.dead[p.t] = Math.round(((L.dead[p.t] || 0) + dead) * 10) / 10; p.t = -1; p.yrs = 0; return dead; }
export function startFA(L){
  for(const p of expiring(L, L.me)) { p.t = -1; p.yrs = 0; }
  for(let t = 0; t < 32; t++){ if(t === L.me) continue;
    for(const p of expiring(L, t)){ if(p.ovr >= 70 && payroll(L, t) + salaryFor(p.ovr, p.age) - p.sal <= capOf(L) && Math.random() < .7) resign(L, p, 1 + Math.floor(Math.random() * 4)); else { p.t = -1; p.yrs = 0; } } }
  for(const p of Object.values(L.players)) if(p.t === -1) p.sal = salaryFor(p.ovr, p.age);
  L.phase = 'fa'; addNews(L, `Free agency opens with ${freeAgents(L).length} players available.`);
}
export const freeAgents = L => Object.values(L.players).filter(p => p.t === -1).sort((a, b) => b.ovr - a.ovr);
export function sign(L, p, t, yrs){ p.t = t; p.yrs = yrs; p.sal = salaryFor(p.ovr, p.age); number(L, p); }
/* top free agents may pick another team unless you overpay */
export function bid(L, p, over){
  const ask = salaryFor(p.ovr, p.age), price = Math.round(ask * (over ? 1.15 : 1) * 10) / 10;
  if(!over && p.ovr >= 78 && Math.random() < .45){ const t = [...Array(32).keys()].filter(t => t !== L.me && payroll(L, t) + ask <= capOf(L))[Math.floor(Math.random() * 20)];
    if(t != null){ sign(L, p, t, 3); addNews(L, `${p.n} chose the ${TEAMS[t].name} instead.`); return `${p.n} signed with the ${TEAMS[t].city} ${TEAMS[t].name} instead.`; } }
  sign(L, p, L.me, over ? 3 : 2); p.sal = price; addNews(L, `Signed free agent ${p.n} (${p.pos}) at $${price}M.`); return null;
}
export function newSeason(L){
  for(let t = 0; t < 32; t++){ if(t === L.me) continue;      // AI teams fill holes from free agency, then sign camp bodies
    const d = depth(L, t);
    for(const pos in POS) while(d[pos].length < POS[pos]){ const fa = freeAgents(L).find(p => p.pos === pos && payroll(L, t) + p.sal <= capOf(L));
      const p = fa || newPlayer(L, pos, 58, 23, t); if(fa) sign(L, fa, t, 1 + Math.floor(Math.random() * 3)); else { p.sal = .8; number(L, p); } d[pos].push(p); } }
  for(let t = 0; t < 32; t++){ if(t === L.me) continue; const tp = teamPlayers(L, t).sort((a, b) => value(a) - value(b));
    for(const p of tp){ if(teamPlayers(L, t).length <= ROSTER_MAX - 2) break; if(depth(L, t)[p.pos].length > POS[p.pos]){ p.t = -1; p.yrs = 0; } } }
  { const d = depth(L, L.me); for(const pos in POS) while(d[pos].length < POS[pos]){ const p = newPlayer(L, pos, 56, 23, L.me); p.sal = .8; p.yrs = 1; number(L, p); d[pos].push(p); } }
  for(const p of Object.values(L.players)){ if(p.t === -1 && Math.random() < .5) delete L.players[p.id]; if(p.t >= 0 && p.yrs <= 0) p.yrs = 1; }
  L.cap = Math.round(capOf(L) * 1.04); L.dead = {}; L.hold = null; for(const p of Object.values(L.players)) p.tagged = false;
  L.season++; L.week = 0; L.phase = 'regular'; L.sched = schedule(); L.po = null; L.draft = null;
  addNews(L, `The salary cap rises to $${L.cap}M.`);
  addNews(L, `The ${L.season} season kicks off.`);
}
/* ---------- trades ---------- */
export function tradeCheck(L, give, get){
  const them = get.length ? get[0].t : null; if(them == null || !give.length) return { ok:false, why:'Pick players on both sides.' };
  const vg = give.reduce((s, p) => s + value(p), 0), vt = get.reduce((s, p) => s + value(p), 0);
  const myPay = payroll(L, L.me) - give.reduce((s, p) => s + p.sal, 0) + get.reduce((s, p) => s + p.sal, 0);
  const thPay = payroll(L, them) - get.reduce((s, p) => s + p.sal, 0) + give.reduce((s, p) => s + p.sal, 0);
  if(myPay > capOf(L)) return { ok:false, why:`That puts you $${(myPay - capOf(L)).toFixed(1)}M over the cap.`, ratio:vg / vt };
  if(thPay > capOf(L)) return { ok:false, why:`They can't fit that salary under the cap.`, ratio:vg / vt };
  if(teamPlayers(L, them).length - get.length + give.length > ROSTER_MAX) return { ok:false, why:'Their roster would be too big.', ratio:vg / vt };
  if(L.phase === 'regular' && L.week >= 11) return { ok:false, why:'The trade deadline has passed (after week 11).' };
  const ratio = vg / vt; return { ok:ratio >= 1.08, ratio, why:ratio >= 1.08 ? 'They accept!' : ratio >= .9 ? 'Close. They want a little more.' : 'Not even close.' };
}
export function doTrade(L, give, get){ const them = get[0].t; give.forEach(p => { p.t = them; number(L, p); }); get.forEach(p => { p.t = L.me; number(L, p); });
  addNews(L, `TRADE: ${give.map(p => p.n).join(', ')} to ${TEAMS[them].abbr} for ${get.map(p => p.n).join(', ')}.`); }
function aiTrades(L){ if(Math.random() < .12 && L.week < 11){ const a = Math.floor(Math.random() * 32), b = Math.floor(Math.random() * 32); if(a === b || a === L.me || b === L.me) return;
  const pa = pick(teamPlayers(L, a)), pb = teamPlayers(L, b).find(p => p.pos === pa.pos && Math.abs(value(p) - value(pa)) < value(pa) * .15);
  if(pb){ pa.t = b; pb.t = a; number(L, pa); number(L, pb); L.news.unshift(`League · ${TEAMS[a].abbr} trade ${pa.n} to ${TEAMS[b].abbr} for ${pb.n}.`); } } }

/* ================= Franchise UI ================= */
const KEY = 'y27_fr';
const css = `<style>.fr .tabs{margin:6px 0 12px}.fr table{width:100%;border-collapse:collapse;font-size:14px}.fr td,.fr th{padding:6px 8px;border-bottom:1px solid #ffffff14;text-align:left}.fr th{color:#93c5fd;font-size:11px;letter-spacing:.1em;text-transform:uppercase}
.fr .me{background:#1f5eff22}.fr img.s{height:22px;vertical-align:middle;margin-right:6px}.fr .card{background:#ffffff0a;border:1px solid #ffffff18;border-radius:14px;padding:14px;margin-bottom:12px}
.fr .two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.fr .next{display:flex;align-items:center;gap:16px}.fr .next img{height:80px}.fr .next b{font:900 26px "Arial Black",Arial;display:block}
.fr .btns{display:flex;gap:8px;flex-wrap:wrap}.fr .btns .go{margin-top:0;font-size:15px;padding:10px 18px}.fr .news p{margin:4px 0;font-size:13px;color:#cbd5e1}.fr .ok{color:#4ade80}.fr .bad{color:#f87171}
.fr .pl{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:5px 8px;border-radius:8px;cursor:pointer}.fr .pl:hover{background:#ffffff10}.fr .pl.on{background:#1f5eff55}
.fr .scroll{max-height:52vh;overflow:auto}.fr .dr-h{background:linear-gradient(90deg,#071230,#1f5eff);border-radius:12px;padding:12px 16px;display:flex;align-items:center;gap:14px}.fr .dr-h img{height:64px}
.fr .dr-h b{font:900 24px "Arial Black",Arial}.fr .tick{font-size:13px;color:#cbd5e1;max-height:130px;overflow:auto}.fr select,.fr input{background:#0b1220;color:#fff;border:1px solid #334155;border-radius:8px;padding:8px}
.fr .bracket{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.fr .bg{background:#ffffff0a;border-radius:8px;padding:6px 8px;margin-bottom:6px;font-size:13px}.fr .bg .w{font-weight:900;color:#fde047}</style>`;
export function franchiseHub(ctx){
  const { el, start, back, LOGO, esc, head } = ctx; let L = load(KEY), tab = 'home', sel = { give:new Set(), get:new Set(), team:(L ? (L.me + 1) % 32 : 1) };
  const T = i => TEAMS[i], logo = i => `<img class="s" src="${LOGO(TEAMS[i])}" alt="">`;
  const persist = () => save(KEY, L);
  const wireBack = () => el.querySelectorAll('[data-go="home"]').forEach(b => b.onclick = back);
  function setup(){
    let me = +(localStorage.y27_me || 0), q = 5, diff = 'pro';
    const draw = () => { el.innerHTML = `<div class="mbox fr">${css}${head('Franchise · New League', 1)}<div class="card"><h3>Pick your franchise</h3><div class="grid">${TEAMS.map((t, i) => `<button class="tm ${me === i ? 'on' : ''}" style="--c:${t.color}" data-i="${i}"><img class="lg" src="${LOGO(t)}" alt=""><b>${t.abbr}</b><small>${esc(t.city)}</small><i>${teamBase(t)}</i></button>`).join('')}</div>
      <div class="row"><div><h3>Quarter length</h3><div class="pills">${[3, 5, 8, 15].map(v => `<button class="${q === v ? 'on' : ''}" data-q="${v}">${v} min</button>`).join('')}</div></div>
      <div><h3>Difficulty</h3><div class="pills">${[['rookie', 'Rookie'], ['pro', 'Pro'], ['allpro', 'All-Pro']].map(([v, n]) => `<button class="${diff === v ? 'on' : ''}" data-d="${v}">${n}</button>`).join('')}</div></div></div>
      <p class="hint">You will be GM and head coach: play or sim every game, manage the salary cap ($${capOf(L)}M), trade, re-sign, sign free agents and run the draft, season after season.</p>
      <button class="go" id="frGo">🏆 Start the ${2027} season with the ${esc(T(me).name)}</button></div></div>`;
      el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { me = +b.dataset.i; draw(); });
      el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { q = +b.dataset.q; draw(); });
      el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { diff = b.dataset.d; draw(); });
      el.querySelector('#frGo').onclick = () => { L = newLeague(me, { q, diff }); persist(); sel.team = (me + 1) % 32; draw2(); }; wireBack(); };
    draw();
  }
  const rec = (S, i) => `${S[i].w}-${S[i].l}${S[i].t ? '-' + S[i].t : ''}`;
  function playMine(g){
    const h = TEAMS[g.h], a = TEAMS[g.a], us = g.h === L.me ? 0 : 1;
    start({ ...h, rating:teamOvr(L, g.h) }, { ...a, rating:teamOvr(L, g.a) }, us, L.q, L.diff, false,
      { ros:[rosterFor(L, g.h), rosterFor(L, g.a)], rival:rivalTag(g.h, g.a), playoff:L.phase === 'playoffs' ? roundName(L.po.round) : null, final:L.phase === 'playoffs' && L.po.round === 3, onEnd:res => { L = load(KEY); const mg = myGame(L); recordResult(L, mg, res.score[0], res.score[1]); finishWeek(L, res); persist(); el.style.display = 'flex'; tab = 'home'; draw2(); },
        onQuit:() => { el.style.display = 'flex'; draw2(); } });
  }
  function draw2(){
    const S = standings(L), g = myGame(L), phase = L.phase;
    const dyn = !!(window.GXY && GXY.wallet().owned['gridiron-dynasty']) || !!sessionStorage.dlc_test;
    if(dyn && !L.goal && phase === 'regular'){ const o = teamOvr(L, L.me), k = o >= 84 ? 'title' : o >= 79 ? 'po' : o >= 74 ? 'div' : 'rebuild';
      L.goal = { k, pts:{ title:60, po:35, div:30, rebuild:20 }[k], txt:{ title:'Win the YOUFL Championship', po:'Make the playoffs', div:'Make the playoffs', rebuild:'Win at least 6 games and show progress' }[k] }; save(KEY, L); }
    const tabs = [['home', 'Home'], ['sched', 'Schedule'], ['stand', 'Standings'], ['roster', 'Roster'], ['depth', 'Depth Chart'], ['dev', 'Development'], ['room', 'Locker Room'], ['show', L.show && !L.show.seen ? '📺 YOUFL Tonight •' : '📺 YOUFL Tonight'], ['trade', 'Trades'], ...(L.po ? [['po', 'Playoffs']] : []), ['hist', 'History'], ['dyn', dyn ? '🏛️ Dynasty' : '🔒 Dynasty']];
    let body = '';
    if(tab === 'home'){
      let main = '';
      if(phase === 'regular' || phase === 'playoffs'){
        if(g){ const opp = g.h === L.me ? g.a : g.h, home = g.h === L.me;
          main = `<div class="card next"><img src="${LOGO(T(opp))}" alt=""><div><small>${phase === 'regular' ? `WEEK ${L.week + 1} OF ${WEEKS}` : roundName(L.po.round).toUpperCase()} · ${home ? 'HOME' : 'AWAY'}</small><b>${home ? 'vs' : '@'} ${esc(T(opp).city)} ${esc(T(opp).name)}</b>${rivalTag(L.me, opp) ? `<em style="color:#fb923c;font-weight:900">${rivalTag(L.me, opp)} · rivalry game: bigger morale and hype swings</em>` : ''}
            <span>${rec(S, opp)} · OVR ${teamOvr(L, opp)} · ${esc(stadiumOf(TEAMS, T(g.h)).name)}</span></div></div>
            <div class="btns"><button class="go" id="fPlay">🏈 Play the game</button><button class="go ghost" id="fSim">Sim ${phase === 'regular' ? 'week' : 'game'}</button>${phase === 'regular' ? `<button class="go ghost" id="fSimAll">Sim to the playoffs</button>` : ''}</div>`; }
        else main = `<div class="card"><b>${phase === 'playoffs' ? 'Your season is over. The playoffs go on.' : 'Bye week.'}</b></div><div class="btns"><button class="go" id="fSim">${phase === 'playoffs' ? 'Sim the next round' : 'Sim week'}</button></div>`;
      } else if(phase === 'draft') main = `<div class="card"><b>🎤 The ${L.season + 1} YOUFL Draft is live on the YOUFL Network.</b><p>Use your 15 scouting points, then make your picks.</p></div><div class="btns"><button class="go" id="fDraft">Go to the draft</button></div>`;
      else if(phase === 'resign') main = `<div class="card"><b>✍️ Re-sign your players</b><p>${expiring(L, L.me).length} contracts are expiring. Anyone you don't re-sign becomes a free agent.</p></div><div class="btns"><button class="go" id="fRe">Open contracts</button></div>`;
      else if(phase === 'fa') main = `<div class="card"><b>🖊️ Free agency is open</b><p>Cap space: $${(capOf(L) - payroll(L, L.me)).toFixed(1)}M. Fill your roster to at least ${ROSTER_MIN}.</p></div><div class="btns"><button class="go" id="fFA">Browse free agents</button><button class="go ghost" id="fNew">Start the ${L.season + 1} season</button></div>`;
      if(L.room){ main = `<div class="card" style="border-color:#a855f7"><h3>🚪 Locker room</h3><p><b>${esc(L.room.txt)}</b></p><div class="btns">${roomOptions(L).map((a, k) => `<button class="go ghost" data-rm="${k}">${a[0]}<br><small style="font-weight:400">${esc(a[1])}</small></button>`).join('')}</div></div>` + main; }
      if(L.presser){ const P = L.presser, q = P.qs[P.i];
        main = `<div class="card" style="border-color:#1f5eff"><h3>🎤 Postgame press conference · question ${P.i + 1} of ${P.qs.length}</h3><p><b>${esc(q.q)}</b></p><div class="btns">${q.a.map((a, k) => `<button class="go ghost" data-pq="${k}" title="${esc(a[1])}">${a[0]}<br><small style="font-weight:400">“${esc(a[1])}”</small></button>`).join('')}</div></div>` + main; }
      if(L.show && !L.show.seen) main += `<div class="card" style="border-color:#b91c1c"><b>📺 New episode of YOUFL Tonight: ${esc(L.show.label)}</b> · top plays, game of the week and players of the week. <button class="mback" id="goShow">Watch</button></div>`;
      const hp = L.hold && L.hold.id && L.players[L.hold.id], hurt = teamPlayers(L, L.me).filter(p => p.inj).sort((a, b) => b.ovr - a.ovr);
      if(hp) main += `<div class="card"><h3>💼 Contract demand</h3><p><b>${esc(hp.n)}</b> (${hp.pos}, ${ovr(hp)} OVR) is in the last year of his deal and wants an extension: <b>$${L.hold.ask}M a year</b> (now $${hp.sal}M). Say no and he plays the rest of the season unhappy (−3 OVR).</p><div class="btns"><button class="go" id="hoYes">Extend 4 years</button><button class="go ghost" id="hoNo">Refuse</button></div></div>`;
      main += `<div class="card"><h3>🚑 Injury report</h3>${hurt.length ? hurt.map(p => `<p>${p.pos} <b>${esc(p.n)}</b> · ${esc(p.inj.k)} · <span class="bad">${p.inj.w >= 99 ? 'Out for the season' : `Out ${p.inj.w} wk`}</span></p>`).join('') : '<p class="ok">Everyone is healthy.</p>'}</div>`;
      body = `${main}<div class="two"><div class="card"><h3>${esc(T(L.me).city)} ${esc(T(L.me).name)} · ${L.season}</h3><p>Record ${rec(S, L.me)} · Team OVR ${teamOvr(L, L.me)} · Payroll $${payroll(L, L.me)}M / $${capOf(L)}M · Roster ${teamPlayers(L, L.me).length}</p>
        <table>${DIVS.map((d, di) => di !== Math.floor(L.me / 4) ? '' : TEAMS.map((t, i) => Math.floor(i / 4) === di ? `<tr class="${i === L.me ? 'me' : ''}"><td>${logo(i)}${t.abbr}</td><td>${rec(S, i)}</td></tr>` : '').join('')).join('')}</table></div>
        <div class="card news"><h3>League news</h3>${L.news.slice(0, 12).map(n => `<p>${esc(n)}</p>`).join('')}</div></div>`;
    }
    if(tab === 'sched'){ body = `<div class="card scroll"><table><tr><th>Week</th><th>Opponent</th><th>Result</th></tr>${L.sched.map((wk, w) => { const m = wk.find(x => x.h === L.me || x.a === L.me), opp = m.h === L.me ? m.a : m.h, mine = m.h === L.me ? 0 : 1;
      return `<tr class="${w === L.week && phase === 'regular' ? 'me' : ''}"><td>${w + 1}</td><td>${m.h === L.me ? 'vs' : '@'} ${logo(opp)}${esc(T(opp).city)} ${esc(T(opp).name)}</td><td>${m.r ? `<b class="${m.r[mine] > m.r[1 - mine] ? 'ok' : m.r[mine] < m.r[1 - mine] ? 'bad' : ''}">${m.r[mine] > m.r[1 - mine] ? 'W' : m.r[mine] < m.r[1 - mine] ? 'L' : 'T'} ${m.r[mine]}-${m.r[1 - mine]}</b>` : ''}</td></tr>`; }).join('')}</table></div>`; }
    if(tab === 'stand'){ body = `<div class="two">${[0, 1].map(c => `<div class="card"><h3>${CONFS[c]} Conference</h3>${[0, 1, 2, 3].map(k => { const di = c * 4 + k;
      return `<table><tr><th>${DIVS[di]}</th><th>W-L-T</th><th>PF</th><th>PA</th></tr>${S.filter(x => Math.floor(x.i / 4) === di).sort(rank).map(x => `<tr class="${x.i === L.me ? 'me' : ''}"><td>${logo(x.i)}${T(x.i).abbr}</td><td>${rec(S, x.i)}</td><td>${x.pf}</td><td>${x.pa}</td></tr>`).join('')}</table>`; }).join('')}</div>`).join('')}</div>`; }
    if(tab === 'roster'){ const d = depth(L, L.me);
      const dead = (L.dead || {})[L.me] || 0, top = teamPlayers(L, L.me).sort((a, b) => b.sal - a.sal).slice(0, 3);
      body = `<div class="card"><h3>💰 Cap sheet</h3><p>Salary cap <b>$${capOf(L)}M</b> · Payroll <b>$${payroll(L, L.me)}M</b> · Space <b class="${capOf(L) - payroll(L, L.me) < 0 ? 'bad' : 'ok'}">$${(capOf(L) - payroll(L, L.me)).toFixed(1)}M</b> · Dead money $${dead}M</p><p>Biggest deals: ${top.map(p => `${esc(p.n)} $${p.sal}M`).join(' · ')}</p><p class="hint">Releasing a player leaves half of up to two years of his salary on this season's cap as dead money. The cap rises 4% every season.</p></div>
        <div class="card scroll"><p>${teamPlayers(L, L.me).length} players · set starters on the Depth Chart tab.</p><table><tr><th>Pos</th><th>#</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th><th>Contract</th><th></th></tr>
        ${Object.keys(POS).map(pos => d[pos].map((p, k) => `<tr><td>${pos}${k < (ROLE_COUNT[pos] || 1) ? ' ★' : ''}</td><td>${p.num}</td><td>${esc(p.n)}${p.xf ? ` ${XF[p.xf].ic}` : ''}${p.inj ? ' 🚑' : ''}${p.unhappy ? ' 😠' : ''}${p.tagged ? ' 🏷️' : ''}</td><td>${p.age}</td><td><b>${ovr(p)}</b></td><td>${grade(p.pot)}</td><td>$${p.sal}M × ${Math.max(p.yrs, 0)}y</td><td><button class="mback" data-rel="${p.id}">Release</button></td></tr>`).join('')).join('')}</table></div>`; }
    if(tab === 'show'){ body = showHTML(L, logo, esc); if(L.show && !L.show.seen){ L.show.seen = true; persist(); } }
    if(tab === 'room'){ const mine = teamPlayers(L, L.me).sort((a, b) => Math.abs(b.mood || 0) - Math.abs(a.mood || 0) || b.ovr - a.ovr), bar = (v, c) => `<div style="background:#ffffff14;border-radius:6px;height:12px"><div style="width:${v}%;background:${c};height:12px;border-radius:6px"></div></div>`;
      body = `<div class="two"><div class="card"><h3>Team morale · ${L.morale ?? 50}</h3>${bar(L.morale ?? 50, '#22c55e')}<p class="hint">High morale adds up to +4 team OVR, low morale costs up to −4. Wins, press conferences and locker room calls move it.</p>
        <h3>Fan hype · ${L.hype ?? 50}</h3>${bar(L.hype ?? 50, '#f97316')}<p class="hint">Hype grows with wins, rivalry wins and bold quotes.</p></div>
        <div class="card"><h3>Rivalries</h3>${[0, 1, 2, 3].map(k => Math.floor(L.me / 4) * 4 + k).filter(i => i !== L.me).map(i => { const r = (L.rv || {})[i] || { w:0, l:0 }; return `<p>${logo(i)}${esc(T(i).city)} ${esc(T(i).name)} · <b>${r.w}-${r.l}</b> ${rivalTag(L.me, i)}</p>`; }).join('')}</div></div>
        <div class="card scroll"><h3>Player moods</h3><table><tr><th>Pos</th><th>Name</th><th>OVR</th><th>Mood</th></tr>${mine.map(p => `<tr><td>${p.pos}</td><td>${esc(p.n)}</td><td>${ovr(p)}</td><td>${moodTxt(p.mood || 0)}</td></tr>`).join('')}</table><p class="hint">Fired-up players play +1 OVR, unhappy ones −2.</p></div>`; }
    if(tab === 'depth'){ const d = depth(L, L.me);
      body = `<div class="card"><p>Move players up or down to set your starters. Injured players drop to the bottom automatically and come back when healthy.</p></div><div class="two">${Object.keys(POS).map(pos => `<div class="card"><h3>${pos} · ${ROLE_COUNT[pos] || 1} starting</h3>${d[pos].map((p, k) => `<div class="pl" style="cursor:default"><span>${k < (ROLE_COUNT[pos] || 1) ? '★' : `${k + 1}.`} ${esc(p.n)} <b>${ovr(p)}</b>${p.xf ? ' ' + XF[p.xf].ic : ''}${p.inj ? ` <span class="bad">🚑 ${esc(p.inj.k)}</span>` : ''}</span><span>${k > 0 && !p.inj ? `<button class="mback" data-up="${p.id}">▲</button>` : ''}${k < d[pos].length - 1 && !p.inj ? `<button class="mback" data-dn="${p.id}">▼</button>` : ''}</span></div>`).join('')}</div>`).join('')}</div>`; }
    if(tab === 'dev'){ const tp = teamPlayers(L, L.me).sort((a, b) => (b.xp || 0) - (a.xp || 0) || b.ovr - a.ovr);
      body = `<div class="card"><h3>📈 Player development</h3><p>Players earn XP every week: starters more than backups, and big games in the 3D game earn the most. Spend it to raise OVR (it costs double once a player passes his potential), or unlock an <b>X Factor</b> (${XF_COST} XP, OVR 82+) that he brings into every game.</p></div>
        <div class="card scroll"><table><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th><th>XP</th><th>Upgrade</th><th>X Factor</th></tr>${tp.map(p => { const c = upCost(p), xo = xfOptions(p);
          return `<tr><td>${p.pos}</td><td>${esc(p.n)}</td><td>${p.age}</td><td><b>${ovr(p)}</b></td><td>${grade(p.pot)}</td><td>${p.xp || 0}</td><td>${p.ovr < 99 ? `<button class="mback" data-upg="${p.id}" ${(p.xp || 0) < c ? 'disabled style="opacity:.4"' : ''}>+1 OVR · ${c}</button>` : 'MAX'}</td>
            <td>${p.xf ? `${XF[p.xf].ic} ${XF[p.xf].n}` : xo.length && p.ovr >= 82 ? xo.map(k => `<button class="mback" title="${esc(XF[k].d)}" data-xf="${p.id}" data-k="${k}" ${(p.xp || 0) < XF_COST ? 'disabled style="opacity:.4"' : ''}>${XF[k].ic} ${XF[k].n}</button>`).join(' ') : '<small>—</small>'}</td></tr>`; }).join('')}</table></div>`; }
    if(tab === 'trade'){ const them = sel.team, list = (t, set, side) => `<div class="scroll">${teamPlayers(L, t).sort((a, b) => b.ovr - a.ovr).map(p => `<div class="pl ${set.has(p.id) ? 'on' : ''}" data-${side}="${p.id}"><span>${p.pos} · ${esc(p.n)} · ${p.age}y</span><span><b>${ovr(p)}</b> · $${p.sal}M</span></div>`).join('')}</div>`;
      const give = [...sel.give].map(id => L.players[id]).filter(Boolean), get = [...sel.get].map(id => L.players[id]).filter(Boolean), chk = give.length && get.length ? tradeCheck(L, give, get) : null;
      body = `<div class="two"><div class="card"><h3>You give</h3>${list(L.me, sel.give, 'g')}</div><div class="card"><h3>You get · <select id="trTeam">${TEAMS.map((t, i) => i === L.me ? '' : `<option value="${i}" ${i === them ? 'selected' : ''}>${t.city} ${t.name}</option>`).join('')}</select></h3>${list(them, sel.get, 'x')}</div></div>
        <div class="card"><b>${chk ? `<span class="${chk.ok ? 'ok' : 'bad'}">${chk.why}</span>` : 'Select players on both sides.'}</b>${chk && chk.ratio ? ` <small>(value ratio ${chk.ratio.toFixed(2)}, they need 1.08)</small>` : ''}<div class="btns" style="margin-top:8px"><button class="go" id="trGo" ${chk && chk.ok ? '' : 'disabled style="opacity:.5"'}>Make the trade</button></div></div>`; }
    if(tab === 'po' && L.po){ const rounds = [0, 1, 2, 3].map(r => L.po.done.filter(g => g.round === r).concat(L.po.round === r ? L.po.games : []));
      body = `<div class="bracket">${rounds.map((gs, r) => `<div><h3>${roundName(r)}</h3>${gs.map(g => `<div class="bg"><div class="${g.w === g.a ? 'w' : ''}">${logo(g.a)}${T(g.a).abbr} ${g.r ? g.r[1] : ''}</div><div class="${g.w === g.h ? 'w' : ''}">${logo(g.h)}${T(g.h).abbr} ${g.r ? g.r[0] : ''}</div></div>`).join('')}</div>`).join('')}</div>`; }
    if(tab === 'dyn'){ body = !dyn ? `<div class="card"><h3>🏛️ Gridiron Dynasty · XP Store DLC</h3><p>Add a Hall of Fame, an all-time record book, owner goals every season and a legacy score that follows your franchise for decades.</p><div class="btns"><a class="go" href="../store.html">Get it in the XP Store</a></div></div>`
      : `<div class="card"><h3>Legacy score: ${L.legacy || 0}</h3><p>${L.goal ? `This season the owner wants you to: <b>${L.goal.txt}</b> (+${L.goal.pts}). Titles add +50.` : 'Owner goal arrives with the regular season.'}</p>${(L.goals || []).slice(0, 8).map(g => `<p>${g.season}: ${g.txt} · ${g.done ? '✅' : '❌'}</p>`).join('')}</div>
      <div class="card"><h3>Record book</h3>${L.records ? `<p>Best season: ${L.records.best.rec} (${L.records.best.season})</p><p>Worst season: ${L.records.worst.rec} (${L.records.worst.season})</p><p>Most points: ${L.records.pf.v} (${L.records.pf.season})</p>` : '<p>Finish a season to start the book.</p>'}
      <h3>Championships by team</h3><p>${Object.entries(L.titles || {}).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${logo(+t)}${T(+t).abbr} ${n}`).join(' · ') || 'None yet.'}</p></div>
      <div class="card"><h3>Hall of Fame (${(L.hof || []).length})</h3><table><tr><th>Class</th><th>Player</th><th>Pos</th><th>Peak</th><th>Seasons</th><th>Rings</th></tr>${(L.hof || []).map(h => `<tr><td>${h.year}</td><td>${esc(h.n)}</td><td>${h.pos}</td><td>${h.peak}</td><td>${h.szn}</td><td>${h.rings}</td></tr>`).join('') || '<tr><td colspan="6">Players with long, great careers get in when they retire.</td></tr>'}</table></div>`; }
    if(tab === 'hist'){ body = `<div class="card"><table><tr><th>Season</th><th>Champion</th><th>Your record</th><th>Your finish</th></tr>${L.history.map(h => `<tr><td>${h.season}</td><td>${logo(h.champ)}${esc(T(h.champ).city)} ${esc(T(h.champ).name)}</td><td>${h.rec}</td><td>${h.result}</td></tr>`).join('') || '<tr><td colspan="4">Your first season is underway.</td></tr>'}</table></div>
      <div class="btns"><button class="go ghost" id="fDel">Delete this franchise</button></div>`; }
    el.innerHTML = `<div class="mbox fr">${css}${head(`Franchise · ${L.season} ${phase === 'regular' ? 'Season' : phase === 'playoffs' ? 'Playoffs' : 'Offseason'}`, 1)}<div class="tabs">${tabs.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>${body}</div>`;
    wireBack(); const on = (id, f) => { const b = el.querySelector('#' + id); if(b) b.onclick = f; };
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw2(); });
    on('fPlay', () => playMine(g)); on('fSim', () => { finishWeek(L); persist(); draw2(); });
    on('fSimAll', () => { while(L.phase === 'regular') finishWeek(L); persist(); draw2(); });
    on('fDraft', drawDraft); on('fRe', drawResign); on('fFA', drawFA);
    on('fNew', () => { if(teamPlayers(L, L.me).length > ROSTER_MAX) return alert(`Cut down to ${ROSTER_MAX} players first.`); newSeason(L); persist(); tab = 'home'; draw2(); });
    on('fDel', () => { if(confirm('Delete this franchise? This cannot be undone.')){ localStorage.removeItem(KEY); L = null; setup(); } });
    el.querySelectorAll('[data-rel]').forEach(b => b.onclick = () => { const p = L.players[b.dataset.rel]; if(teamPlayers(L, L.me).length <= ROSTER_MIN - 2) return alert('Your roster is too thin to release anyone.');
      const dm = Math.round(p.sal * Math.min(Math.max(p.yrs, 1), 2) * .5 * 10) / 10;
      if(confirm(`Release ${p.n}? He becomes a free agent and $${dm}M stays on your cap as dead money.`)){ release(L, p); addNews(L, `Released ${p.n} ($${dm}M dead money).`); persist(); draw2(); } });
    el.querySelectorAll('[data-pq]').forEach(b => b.onclick = () => { answerPresser(L, +b.dataset.pq, addNews); persist(); draw2(); });
    el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { answerRoom(L, +b.dataset.rm, teamPlayers(L, L.me), addNews); persist(); draw2(); });
    on('goShow', () => { tab = 'show'; draw2(); }); on('shReel', () => ctx.theater && ctx.theater());
    on('hoYes', () => { const e = holdoutAnswer(L, true); if(e) return alert(e); persist(); draw2(); }); on('hoNo', () => { holdoutAnswer(L, false); persist(); draw2(); });
    const shift = (id, dir) => { const p = L.players[id], list = depth(L, L.me)[p.pos].filter(q => !q.inj), i = list.indexOf(p), j = i + dir; if(j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]]; list.forEach((q, k) => q.dc = k); persist(); draw2(); };
    el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => shift(+b.dataset.up, -1)); el.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => shift(+b.dataset.dn, 1));
    el.querySelectorAll('[data-upg]').forEach(b => b.onclick = () => { const p = L.players[b.dataset.upg], c = upCost(p); if((p.xp || 0) < c) return; p.xp -= c; p.ovr = Math.min(99, Math.round(p.ovr) + 1); if(p.ovr > p.pot) p.pot = p.ovr; persist(); draw2(); });
    el.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => { const p = L.players[b.dataset.xf]; if((p.xp || 0) < XF_COST) return; p.xp -= XF_COST; p.xf = b.dataset.k; addNews(L, `${XF[p.xf].ic} ${p.n} unlocks the ${XF[p.xf].n} X Factor.`); if(window.GXY) try{ GXY.event('youfl27', 'xfactor'); }catch(e){} persist(); draw2(); });
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const id = +b.dataset.g; sel.give.has(id) ? sel.give.delete(id) : sel.give.add(id); draw2(); });
    el.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const id = +b.dataset.x; sel.get.has(id) ? sel.get.delete(id) : sel.get.add(id); draw2(); });
    const tt = el.querySelector('#trTeam'); if(tt) tt.onchange = () => { sel.team = +tt.value; sel.get.clear(); draw2(); };
    on('trGo', () => { const give = [...sel.give].map(id => L.players[id]), get = [...sel.get].map(id => L.players[id]); if(!tradeCheck(L, give, get).ok) return; doTrade(L, give, get); sel.give.clear(); sel.get.clear(); persist(); draw2(); });
  }
  function drawDraft(){
    const d = L.draft; let auto = null;
    const draw = () => {
      if(d.pick >= d.order.length){ finishDraft(L); persist(); tab = 'home'; return draw2(); }
      const t = onClock(L), mine = t === L.me, rd = Math.floor(d.pick / 32) + 1, last = d.picks[d.picks.length - 1];
      const board = d.pros.slice(0, 80).map(id => L.players[id]);
      el.innerHTML = `<div class="mbox fr">${css}${head(`${L.season + 1} YOUFL Draft · Live on the YOUFL Network`, 1)}
        <div class="dr-h"><img src="${LOGO(T(t))}" alt=""><div><small>ROUND ${rd} · PICK ${d.pick + 1} · ON THE CLOCK</small><b>${esc(T(t).city)} ${esc(T(t).name)}</b></div><div style="margin-left:auto;text-align:right"><small>Scouting points</small><b>${d.scout}</b></div></div>
        ${last ? `<div class="card" style="margin-top:10px"><b>With pick ${last.no}, the ${esc(T(last.t).city)} ${esc(T(last.t).name)} select ${esc(last.n)}, ${last.pos}.</b></div>` : ''}
        <div class="two"><div class="card scroll"><h3>Big board</h3><table><tr><th>#</th><th>Name</th><th>Pos</th><th>Age</th><th>OVR</th><th>POT</th><th></th></tr>${board.map((p, k) => `<tr><td>${k + 1}</td><td>${esc(p.n)}</td><td>${p.pos}</td><td>${p.age}</td>
          <td>${p.sc ? `<b>${ovr(p)}</b>` : `${p.est - 4}–${p.est + 4}`}</td><td>${p.sc ? `<b>${grade(p.pot)}</b> (${Math.round(p.pot)})` : p.potG + '?'}</td>
          <td>${!p.sc && d.scout > 0 ? `<button class="mback" data-sc="${p.id}">Scout</button>` : ''}${mine ? `<button class="mback" data-dp="${p.id}">Draft</button>` : ''}</td></tr>`).join('')}</table></div>
          <div class="card"><h3>Draft tracker</h3><div class="tick">${d.picks.slice().reverse().map(x => `<p>${x.no}. ${logo(x.t)}${T(x.t).abbr} · ${esc(x.n)} (${x.pos})</p>`).join('') || '<p>The commissioner steps to the podium…</p>'}</div>
          <h3>Your picks</h3><div class="tick">${d.picks.filter(x => x.t === L.me).map(x => `<p>Rd ${x.rd}: ${esc(x.n)} (${x.pos})</p>`).join('') || '<p>None yet</p>'}</div>
          <div class="btns" style="margin-top:10px">${mine ? '<b>You are on the clock!</b>' : `<button class="go" id="drRun">Sim to my pick</button>`}<button class="go ghost" id="drAll">Auto-draft the rest</button></div></div></div></div>`;
      wireBack();
      el.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { L.players[b.dataset.sc].sc = true; d.scout--; persist(); draw(); });
      el.querySelectorAll('[data-dp]').forEach(b => b.onclick = () => { draftPlayer(L, +b.dataset.dp); persist(); draw(); });
      const run = el.querySelector('#drRun'); if(run) run.onclick = () => { const go = () => { if(d.pick < d.order.length && onClock(L) !== L.me){ aiDraftPick(L); draw(); auto = setTimeout(go, 110); } else { persist(); draw(); } }; go(); };
      el.querySelector('#drAll').onclick = () => { clearTimeout(auto); while(d.pick < d.order.length){ if(onClock(L) === L.me) draftPlayer(L, d.pros[0]); else aiDraftPick(L); } persist(); draw(); };
    };
    draw();
  }
  function drawResign(){
    const list = expiring(L, L.me);
    if(!list.length){ startFA(L); persist(); tab = 'home'; return draw2(); }
    el.innerHTML = `<div class="mbox fr">${css}${head('Re-sign players', 1)}<div class="card"><p>Cap space $${(capOf(L) - payroll(L, L.me)).toFixed(1)}M (expiring deals still count until you decide).</p><table><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>Asking</th><th></th></tr>
      ${list.map(p => `<tr><td>${p.pos}</td><td>${esc(p.n)}</td><td>${p.age}</td><td><b>${ovr(p)}</b></td><td>$${salaryFor(p.ovr, p.age)}M/yr</td><td>${[1, 2, 3, 4].map(y => `<button class="mback" data-rs="${p.id}" data-y="${y}">${y}y</button>`).join(' ')}${L.tagged !== L.season ? ` <button class="mback" data-tag="${p.id}" title="One year at 125% of his asking price">🏷️ Tag $${Math.round(salaryFor(p.ovr, p.age) * 12.5) / 10}M</button>` : ''}</td></tr>`).join('')}</table><p class="hint">🏷️ Franchise tag: keep one player for one year at a premium. One tag per offseason.</p>
      <div class="btns" style="margin-top:10px"><button class="go" id="reDone">Let the rest go · open free agency</button></div></div></div>`;
    wireBack();
    el.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { const p = L.players[b.dataset.rs]; resign(L, p, +b.dataset.y); addNews(L, `Re-signed ${p.n}, ${b.dataset.y} years.`); persist(); drawResign(); });
    el.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { tag(L, L.players[b.dataset.tag]); persist(); drawResign(); });
    el.querySelector('#reDone').onclick = () => { startFA(L); persist(); tab = 'home'; draw2(); };
  }
  function drawFA(){
    const space = capOf(L) - payroll(L, L.me), n = teamPlayers(L, L.me).length;
    el.innerHTML = `<div class="mbox fr">${css}${head('Free agency', 1)}<div class="card"><p>Cap space <b>$${space.toFixed(1)}M</b> · Roster ${n}/${ROSTER_MAX}</p><div class="scroll"><table><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th><th>Asking</th><th></th></tr>
      ${freeAgents(L).slice(0, 120).map(p => `<tr><td>${p.pos}</td><td>${esc(p.n)}</td><td>${p.age}</td><td><b>${ovr(p)}</b></td><td>${grade(p.pot)}</td><td>$${p.sal}M</td><td>${p.sal <= space && n < ROSTER_MAX ? `<button class="mback" data-fa="${p.id}">Offer 2y</button>` : ''}${p.ovr >= 78 && p.sal * 1.15 <= space && n < ROSTER_MAX ? ` <button class="mback" data-fo="${p.id}" title="Pay 15% more and he signs for sure">Overpay 3y $${Math.round(p.sal * 11.5) / 10}M</button>` : ''}</td></tr>`).join('')}</table></div><p class="hint">Top free agents (78+) have other suitors: a normal offer might lose him to another team. Overpay to lock him in.</p>
      <div class="btns" style="margin-top:10px"><button class="go ghost" id="faBack">Done</button></div></div></div>`;
    wireBack();
    const offer = (id, over) => { const msg = bid(L, L.players[id], over); persist(); drawFA(); if(msg) alert(msg); };
    el.querySelectorAll('[data-fa]').forEach(b => b.onclick = () => offer(b.dataset.fa, false)); el.querySelectorAll('[data-fo]').forEach(b => b.onclick = () => offer(b.dataset.fo, true));
    el.querySelector('#faBack').onclick = () => { tab = 'home'; draw2(); };
  }
  if(!L) setup(); else draw2();
}
const ROLE_COUNT = { QB:1, RB:1, WR:3, TE:1, OL:5, DL:4, LB:3, CB:2, S:2 };
