/* YOUFL '27 weekly highlight show: "YOUFL Tonight" on the YOUFL Network.
   makeShow(L, games, played) runs after each week; showHTML renders the episode. */
import { TEAMS } from './teams.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const PLAYS = {
  QB:[y => `threads a ${y}-yard touchdown between two defenders`, y => `escapes a sack and launches it ${y} yards`, () => `throws a no-look dime in the red zone`],
  RB:[y => `breaks four tackles on a ${y}-yard touchdown run`, () => `hurdles a safety at full speed`, y => `bounces outside and races ${y} yards`],
  WR:[y => `makes a one-handed grab for ${y} yards`, () => `toe-taps on the sideline in the end zone`, y => `takes a slant ${y} yards to the house`],
  TE:[y => `drags three defenders for ${y} yards`, () => `catches a jump ball over the linebacker`],
  LB:[() => `comes untouched for a strip-sack`, () => `stuffs a 4th-and-1 at the goal line`],
  CB:[y => `jumps the route for a ${y}-yard pick-six`, () => `makes a diving interception`],
  S:[() => `lays a huge hit to break up a deep ball`, y => `returns an interception ${y} yards`],
  DL:[() => `spins past the tackle for a sack`, () => `bats down a pass at the line`] };
const ANCHORS = ['Dana Whitlock', 'Ray Okonkwo'];

export function makeShow(L, games, label, played){
  const done = games.filter(g => g.r); if(!done.length) return;
  const byExc = done.slice().sort((a, b) => (Math.abs(a.r[0] - a.r[1]) - a.r[0] / 20 - a.r[1] / 20) - (Math.abs(b.r[0] - b.r[1]) - b.r[0] / 20 - b.r[1] / 20));
  const star = (t, poss) => Object.values(L.players).filter(p => p.t === t && poss.includes(p.pos) && !p.inj).sort((a, b) => b.ovr - a.ovr)[Math.floor(Math.random() * 2)];
  const plays = [];
  for(const g of byExc.slice(0, 6)){ const w = g.r[0] >= g.r[1] ? g.h : g.a, p = star(w, ['QB', 'RB', 'WR', 'TE', 'LB', 'CB', 'S', 'DL']); if(!p) continue;
    plays.push({ t:w, n:p.n, pos:p.pos, txt:pick(PLAYS[p.pos] || PLAYS.WR)(15 + Math.floor(Math.random() * 60)) }); }
  const mine = done.find(g => g.h === L.me || g.a === L.me);
  if(mine){ const w = mine.r[0] >= mine.r[1] ? mine.h : mine.a; if(w === L.me && !plays.some(x => x.t === L.me)){ const p = star(L.me, ['QB', 'RB', 'WR', 'CB']); if(p) plays.splice(1, 0, { t:L.me, n:p.n, pos:p.pos, txt:pick(PLAYS[p.pos] || PLAYS.WR)(20 + Math.floor(Math.random() * 50)) }); } }
  const off = star(byExc[0].r[0] >= byExc[0].r[1] ? byExc[0].h : byExc[0].a, ['QB', 'RB', 'WR']), dg = byExc[1] || byExc[0], def = star(dg.r[0] < dg.r[1] ? dg.a : dg.h, ['LB', 'CB', 'S', 'DL']);
  L.show = { label, season:L.season, gotw:byExc[0], scores:done, plays:plays.slice(0, 5), potw:[off && { n:off.n, pos:off.pos, t:off.t }, def && { n:def.n, pos:def.pos, t:def.t }].filter(Boolean),
    reel:!!(played && played.box && mine), seen:false, anchor:pick(ANCHORS) };
}

export function showHTML(L, logo, esc){
  const S = L.show; if(!S) return `<div class="card"><h3>📺 YOUFL Tonight</h3><p>The first episode airs after week 1.</p></div>`;
  const T = i => TEAMS[i], g = S.gotw, sc = x => `${logo(x.a)}${T(x.a).abbr} ${x.r[1]} @ ${logo(x.h)}${T(x.h).abbr} ${x.r[0]}`;
  return `<div class="dr-h" style="background:linear-gradient(90deg,#0b1220,#b91c1c)"><div><small>THE YOUFL NETWORK PRESENTS</small><b>📺 YOUFL TONIGHT · ${esc(S.label)}</b><small>with ${esc(S.anchor)}</small></div></div>
    <div class="two"><div class="card"><h3>🏟️ Game of the Week</h3><p style="font-size:18px"><b>${sc(g)}</b></p><p>${Math.abs(g.r[0] - g.r[1]) <= 3 ? 'Decided on the final possession. What a finish.' : 'A shootout that had everyone glued to the screen.'}</p>
      ${S.reel ? `<div class="btns"><button class="go" id="shReel">▶ Watch your game's highlights</button></div>` : ''}</div>
      <div class="card"><h3>🏅 Players of the Week</h3>${S.potw.map((p, k) => `<p>${k ? '🛡️ Defense' : '⚡ Offense'}: ${logo(p.t)}<b>${esc(p.n)}</b> (${p.pos})</p>`).join('')}</div></div>
    <div class="card"><h3>🔥 Top ${S.plays.length} plays of the week</h3>${S.plays.slice().reverse().map((x, k) => `<p style="font-size:16px"><b>#${S.plays.length - k}</b> ${logo(x.t)}<b>${esc(x.n)}</b> ${esc(x.txt)}${x.t === L.me ? ' <span class="ok">(your team!)</span>' : ''}</p>`).join('')}</div>
    <div class="card"><h3>📋 Around the league</h3><div class="tick" style="max-height:none;columns:2">${S.scores.map(x => `<p>${sc(x)}</p>`).join('')}</div></div>`;
}
