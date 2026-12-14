/* YOUFL Network: the broadcast layer for YOUFL '27 (score bug, booth, graphics, crawl, pregame, halftime, postgame). */
import { roar, horn } from './audio.js';
const MARK = '../assets/logos/youfl-net-mark.png', WORD = '../assets/logos/youfl-net-word.png';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
export const BOOTH = { pbp:'Dale Whitaker', color:'Marcus Reyes' };
let C = null;                       // { S:() => state, team, LOGO, TEAMS }
export function initNet(ctx){ C = ctx; }
const S = () => C.S();
const clk = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ord = n => ['1st', '2nd', '3rd', '4th'][n - 1] || 'OT';
const last = n => (n || '').split(' ').pop();

/* ---------- score bug ---------- */
export function bug(){
  const s = S(), [h, a] = s.teams, q = s.ot ? 'OT' : ord(s.q).toUpperCase();
  const dd = s.ret ? (s.ret === 'kickoff' ? 'KICK RETURN' : 'PUNT RETURN') : s.phase === 'pat' ? 'EXTRA POINT' : `${ord(s.down).toUpperCase()} & ${s.yard + s.togo >= 100 ? 'GOAL' : s.togo}`;
  const spot = s.yard === 50 ? '50' : s.yard < 50 ? `${C.team(s.poss).abbr} ${Math.round(s.yard)}` : `${C.team(1 - s.poss).abbr} ${Math.round(100 - s.yard)}`;
  const tm = (t, i) => `<div class="nb-tm${s.poss === i ? ' poss' : ''}" style="--c:${t.color}"><img src="${C.LOGO(t)}" alt=""><span>${esc(t.abbr)}</span><b>${s.score[i]}</b><i>${[0, 1, 2].map(k => `<u class="${k < s.timeouts[i] ? 'on' : ''}"></u>`).join('')}</i></div>`;
  $('bug').innerHTML = `<div class="nb"><div class="nb-net"><img src="${MARK}" alt="YOUFL Network"></div>${tm(a, 1)}${tm(h, 0)}
    <div class="nb-clk"><small>${q}</small>${clk(Math.max(0, s.clock))}</div>${s.pc != null && ['call', 'presnap'].includes(s.phase) ? `<div class="nb-pc${s.pc < 6 ? ' hot' : ''}">${Math.ceil(s.pc)}</div>` : ''}<div class="nb-dd${s.down === 3 || s.down === 4 ? ' hot' : ''}">${dd}<small>${s.ret ? '' : spot}</small></div>${s.flagUp ? '<div class="nb-flag">FLAG</div>' : ''}</div>`;
}

/* ---------- booth: play-by-play + analyst ---------- */
const COLOR = {
  td:['That is how you finish a drive. Execution, start to finish.', 'You could see that coming two plays ago. They had the matchup they wanted.', 'Watch the blocking on the replay, nobody laid a hand on him.'],
  sack:['He had nowhere to go. The protection just collapsed.', 'That is a drive killer right there.', 'Great disguise by the defense. The quarterback never saw him.'],
  int:['You cannot throw that ball. He read it the whole way.', 'Momentum just flipped in this stadium.', 'Bad decision. He was trying to force it into coverage.'],
  fumble:['Ball security! First thing you learn at this level.', 'Huge hit, and the ball comes loose. Game-changer.'],
  big:['That is a chunk play. The defense lost him in the shuffle.', 'Explosive! That is what this offense is built on.', 'He made the first man miss and it was off to the races.'],
  pen:['That is a drive-extender, and it was a needless one.', 'You hate to see a flag there. Discipline matters.', 'The officials got that one right. Clear as day on the replay.'],
  fg:['Points are points. Good to come away with something.', 'Money from that distance.'],
  third:['Big third down here. This is where games are won.', 'They need a conversion. Watch the safety rotation.'],
  stop:['Defense came to play. Three and out would be huge here.', 'Gang tackling. That is how you get off the field.'],
  ret:['What a return! Special teams just set them up.', 'Great lanes on that return. The coverage got washed out.'],
  to:['Smart timeout. Get everybody on the same page.', 'They are managing this clock well.'],
  open:['This is a matchup we have been circling all week.', 'Two teams with a lot to prove. Should be a great one.'],
};
let lastColor = 0;
export function say(t){ const s = S(); s.tick.unshift(t); s.tick.length = Math.min(s.tick.length, 1); booth(); }
export function analyst(kind, force){
  const s = S(); if(!COLOR[kind] || (!force && Date.now() - lastColor < 4500)) return; lastColor = Date.now();
  s.color = pick(COLOR[kind]); booth();
}
function booth(){
  const s = S();
  $('booth').innerHTML = `<div class="bo-h"><img src="${MARK}" alt="">YOUFL NETWORK · LIVE</div>
    <div class="bo-l"><b>${BOOTH.pbp}</b><span>${s.tick[0] || ''}</span></div>${s.color ? `<div class="bo-l c"><b>${BOOTH.color}</b><span>${esc(s.color)}</span></div>` : ''}`;
}

/* ---------- graphics ---------- */
let l3T = 0, banT = 0;
export function lower(tag, title, sub, color){
  $('l3').innerHTML = `<div class="nl3" style="--c:${color || '#1f5eff'}"><div class="nl3-tag"><img src="${MARK}" alt="">${esc(tag)}</div><div class="nl3-b"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>`;
  clearTimeout(l3T); l3T = setTimeout(() => $('l3').innerHTML = '', 3000);
  const k = /BIG PLAY/.test(tag) ? 'big' : /RETURN/.test(tag) ? 'ret' : /PENALTY/.test(tag) ? 'pen' : /TIMEOUT/.test(tag) ? 'to' : /FIELD GOAL|IT'S GOOD/.test(tag) ? 'fg' : null; if(k) analyst(k);
}
export function banner(text, color){
  $('banner').innerHTML = `<div class="nban" style="--c:${color}"><div class="nban-s"></div><img src="${MARK}" alt=""><span>${text}</span><div class="nban-s r"></div></div>`;
  clearTimeout(banT); banT = setTimeout(() => $('banner').innerHTML = '', 2400);
  if(/TOUCHDOWN/.test(text)){ horn(); roar(1.3); } else if(!/FLAG|REVIEW|FAKE/.test(text)) roar(.9);
  const k = /TOUCHDOWN/.test(text) ? 'td' : /SACK/.test(text) ? 'sack' : /INTERCEPT/.test(text) ? 'int' : /FUMBLE/.test(text) ? 'fumble' : /GOOD/.test(text) ? 'fg' : null; if(k) analyst(k, true);
}

/* ---------- around the league crawl (other games this week) ---------- */
export function crawlInit(){
  const s = S(), others = C.TEAMS.filter(t => !s.teams.some(x => x.abbr === t.abbr)).sort(() => Math.random() - .5);
  s.league = []; for(let i = 0; i + 1 < others.length && s.league.length < 8; i += 2) s.league.push({ a:others[i], h:others[i + 1], sa:0, sh:0 });
  crawl();
}
export function crawlTick(){       // called as game time passes: other games score too
  const s = S(); if(!s.league) return;
  for(const g of s.league) if(Math.random() < .18){ const p = pick([3, 7, 7, 7, 6, 2]); if(Math.random() < .5) g.sa += p; else g.sh += p; }
  crawl();
}
function crawl(){
  const s = S(), q = s.over ? 'FINAL' : s.ot ? 'OT' : ord(s.q).toUpperCase();
  const items = s.league.map(g => `<span><img src="${C.LOGO(g.a)}" alt="">${g.a.abbr} <b>${g.sa}</b> <img src="${C.LOGO(g.h)}" alt="">${g.h.abbr} <b>${g.sh}</b> <em>${q}</em></span>`).join('');
  $('crawl').innerHTML = `<div class="cr-tag"><img src="${MARK}" alt="">AROUND THE YOUFL</div><div class="cr-m"><div class="cr-in">${items}${items}</div></div>`;
}

/* ---------- shows ---------- */
const teamCard = (t, i, s, extra) => `<div class="sh-tm" style="--c:${t.color}"><img src="${C.LOGO(t)}" alt=""><b>${esc(t.city)}</b><span>${esc(t.name)}</span>${extra || ''}</div>`;
export function pregame(info, go){
  const s = S(), [h, a] = s.teams, ra = info.ratings;
  const slides = [
    () => `<div class="sh sh-open"><img class="sh-word" src="${WORD}" alt="YOUFL"><div class="sh-net">NETWORK</div><div class="sh-sub">YOUFL GAME DAY · PRESENTED LIVE</div></div>`,
    () => `<div class="sh"><div class="sh-k">TONIGHT'S MATCHUP</div><div class="sh-vs">${teamCard(a, 1, s, `<em>AWAY</em>`)}<div class="sh-at">AT</div>${teamCard(h, 0, s, `<em>HOME</em>`)}</div>
      <div class="sh-row">${info.venue} · ${info.weather}</div>`,
    () => `<div class="sh"><div class="sh-k">TALE OF THE TAPE</div><table class="sh-tt"><tr><th><img src="${C.LOGO(a)}"></th><th></th><th><img src="${C.LOGO(h)}"></th></tr>
      ${[['Overall', 'ovr'], ['Offense', 'off'], ['Defense', 'def'], ['Quarterback', 'qb']].map(([n, k]) => `<tr><td class="${ra[1][k] >= ra[0][k] ? 'w' : ''}">${ra[1][k]}</td><td>${n}</td><td class="${ra[0][k] >= ra[1][k] ? 'w' : ''}">${ra[0][k]}</td></tr>`).join('')}
      <tr><td>${esc(info.styles[1])}</td><td>Playbook</td><td>${esc(info.styles[0])}</td></tr></table></div>`,
    () => `<div class="sh"><div class="sh-k">KEYS TO THE GAME · ${BOOTH.color.toUpperCase()}</div><ol class="sh-keys">${info.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ol>
      <div class="sh-row">Play-by-play: <b>${BOOTH.pbp}</b> · Analyst: <b>${BOOTH.color}</b></div></div>`,
  ];
  let i = 0;
  const show = () => { C.panel(`<div class="show">${slides[i]()}<div class="sh-nav"><span>${slides.map((_, k) => `<u class="${k === i ? 'on' : ''}"></u>`).join('')}</span><button class="go" id="shNext">${i < slides.length - 1 ? 'Next ▸' : '🏈 Kickoff'}</button><button class="go ghost" id="shSkip">Skip show</button></div></div>`);
    $('shNext').onclick = () => { if(++i < slides.length) show(); else go(); }; $('shSkip').onclick = go; };
  show(); say(`Good evening and welcome to YOUFL Network coverage. The ${a.name} visit the ${h.name}.`); analyst('open', true);
}
const bars = (rows, s) => `<div class="sh-bars">${rows.map(([n, va, vh]) => { const t = Math.max(1, Math.abs(va) + Math.abs(vh)); return `<div class="sb"><b>${va}</b><div class="sb-t"><i style="width:${Math.abs(va) / t * 100}%;background:${s.teams[1].color}"></i><i style="width:${Math.abs(vh) / t * 100}%;background:${s.teams[0].color}"></i></div><b>${vh}</b><span>${n}</span></div>`; }).join('')}</div>`;
export function teamStats(s){
  const sum = (t, f) => s.pl.filter(p => p.team === t).reduce((v, p) => v + f(p.st), 0);
  return [0, 1].map(t => ({ pass:sum(t, x => x.pass), rush:sum(t, x => x.rush), yds:s.stats.yds[t], fd:s.stats.fd[t], to:s.stats.to[t], sacks:sum(1 - t, x => x.sack), pen:(s.stats.pen || [[0, 0], [0, 0]])[t][1] }));
}
const leaders = s => { const best = (f, l) => { const p = s.pl.filter(q => f(q.st) > 0).sort((a, b) => f(b.st) - f(a.st))[0]; return p ? `<div class="ld"><img src="${C.LOGO(s.teams[p.team])}"><b>${esc(p.name)}</b><span>${l(p.st)}</span></div>` : ''; };
  return `<div class="sh-ld">${best(x => x.pass, x => `${x.comp}/${x.att} · ${x.pass} pass yds`)}${best(x => x.rush, x => `${x.rush} rush yds`)}${best(x => x.rec, x => `${x.catches} rec · ${x.rec} yds`)}${best(x => x.tkl + x.sack * 2, x => `${x.tkl} tkl · ${x.sack} sacks`)}</div>`; };
export function halftime(go, reel){
  const s = S(), [h, a] = s.teams, st = teamStats(s);
  C.panel(`<div class="show"><div class="sh"><div class="sh-k">HALFTIME REPORT · YOUFL NETWORK STUDIO</div>
    <div class="sh-score">${teamCard(a, 1, s, `<strong>${s.score[1]}</strong>`)}<div class="sh-at">HALF</div>${teamCard(h, 0, s, `<strong>${s.score[0]}</strong>`)}</div>
    ${bars([['Total yards', st[1].yds, st[0].yds], ['Passing', st[1].pass, st[0].pass], ['Rushing', st[1].rush, st[0].rush], ['First downs', st[1].fd, st[0].fd], ['Turnovers', st[1].to, st[0].to]], s)}
    <div class="sh-k" style="margin-top:10px">FIRST-HALF LEADERS</div>${leaders(s)}</div>
    <div class="sh-nav">${s.hl && s.hl.length ? `<button class="go ghost" id="shHL">▶ First-half highlights (${s.hl.length})</button>` : ''}<button class="go" id="shGo">Second-half kickoff ▸</button></div></div>`);
  say(`Here at the half: ${a.city} ${s.score[1]}, ${h.city} ${s.score[0]}.`);
  $('shGo').onclick = go; if($('shHL')) $('shHL').onclick = () => reel(() => halftime(go, reel));
}
export function postgame(pog, line, again, reel){
  const s = S(), [h, a] = s.teams, w = s.score[0] > s.score[1] ? 0 : s.score[1] > s.score[0] ? 1 : -1, st = teamStats(s);
  C.panel(`<div class="show"><div class="sh"><div class="sh-k">FINAL${s.ot ? ' / OVERTIME' : ''} · YOUFL NETWORK POSTGAME</div>
    <div class="sh-score">${teamCard(a, 1, s, `<strong class="${w === 1 ? 'w' : ''}">${s.score[1]}</strong>`)}<div class="sh-at">FINAL</div>${teamCard(h, 0, s, `<strong class="${w === 0 ? 'w' : ''}">${s.score[0]}</strong>`)}</div>
    <div class="sh-row big">${w < 0 ? 'A tie in the books.' : `${esc(C.team(w).city)} ${esc(C.team(w).name)} win${s.us === w ? ' · you won!' : ''}`}</div>
    ${bars([['Total yards', st[1].yds, st[0].yds], ['Passing', st[1].pass, st[0].pass], ['Rushing', st[1].rush, st[0].rush], ['First downs', st[1].fd, st[0].fd], ['Turnovers', st[1].to, st[0].to], ['Penalty yards', st[1].pen, st[0].pen]], s)}
    <div class="pog" style="--c:${C.team(pog.team).color}"><div class="pog-k">⭐ PLAYER OF THE GAME</div><img src="${C.LOGO(C.team(pog.team))}" alt=""><div><b>${esc(pog.name)}</b><span>#${pog.num} · ${esc(C.team(pog.team).abbr)} ${pog.role.replace(/\d/, '')}</span><em>${esc(line(pog))}</em></div></div></div>
    <div class="sh-nav">${s.hl && s.hl.length ? `<button class="go ghost" id="shHL">▶ Game highlights (${s.hl.length})</button>` : ''}<button class="go" id="shAgain">Play again</button><a class="go ghost" href="../index.html">Back to the arcade</a></div></div>`);
  say(w < 0 ? 'And that is how it ends, all square.' : `That is the final from here. The ${C.team(w).name} take it.`); crawl();
  $('shAgain').onclick = again; if($('shHL')) $('shHL').onclick = () => reel(() => postgame(pog, line, again, reel));
}
