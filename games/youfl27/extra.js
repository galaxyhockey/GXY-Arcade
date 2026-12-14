/* YOUFL '27 Group 3: Stats Hub, Weekly Challenges (+ Nexus S3 event), Card Mode, Online Ladder. */
import { TEAMS } from './teams.js';

const get = (k, d) => { try{ return JSON.parse(localStorage.getItem(k)) || d; }catch(e){ return d; } };
const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const SK = ['pass', 'rush', 'rec', 'td', 'tkl', 'sack', 'int'];
export const riftOpen = () => Date.now() >= Date.UTC(2027, 0, 1, 5) || !!sessionStorage.nx_test;

/* ---------- weekly challenges ---------- */
const POOL = [
  ['big', 'Win by 14 or more', r => r.win && r.margin >= 14],
  ['air', 'Throw for 250+ yards', r => r.st.pass >= 250],
  ['ground', 'Run for 120+ yards', r => r.st.rush >= 120],
  ['sacks', 'Get 3+ sacks', r => r.st.sack >= 3],
  ['picks', 'Make 2+ interceptions', r => r.st.int >= 2],
  ['tds', 'Score 4+ touchdowns', r => r.st.td >= 4],
  ['storm', 'Win in rain, snow, wind or fog', r => r.win && r.wx && r.wx !== 'clear'],
  ['drip', 'Win wearing Alternate, Throwback or Color Rush', r => r.win && ['alt', 'throw', 'rush'].includes(r.kit)],
  ['allpro', 'Win on All-Pro difficulty', r => r.win && r.diff > 1.05],
  ['wall', 'Hold the opponent to 7 or fewer', r => r.pa <= 7]];
const RIFT = ['rift', 'Nexus S3 · Rift Run: win wearing Nexus Rift', r => r.win && r.kit === 'rift'];
const weekNo = () => Math.floor((Date.now() / 864e5 + 3) / 7);
export function weekly(){
  let h = weekNo() * 2654435761 >>> 0; const pool = POOL.slice(), out = [];
  while(out.length < 3){ h = (h * 1103515245 + 12345) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
  if(riftOpen()) out.push(RIFT);
  return out;
}

/* ---------- record every finished game (called from endGame) ---------- */
export function recordGame(r){
  const s = get('y27_stats', { g:0, w:0, l:0, t:0, pf:0, pa:0, car:{}, best:{}, teams:{}, log:[] }), c = get('y27_cards', { coins:300, cards:[] });
  s.g++; s[r.win ? 'w' : r.loss ? 'l' : 't']++; s.pf += r.pf; s.pa += r.pa;
  for(const k of SK){ s.car[k] = (s.car[k] || 0) + (r.st[k] || 0); if((r.st[k] || 0) > (s.best[k] || 0)) s.best[k] = r.st[k]; }
  if(r.margin > (s.best.margin || 0)) s.best.margin = r.margin;
  const tm = s.teams[r.team] = s.teams[r.team] || { w:0, l:0, t:0 }; tm[r.win ? 'w' : r.loss ? 'l' : 't']++;
  s.log.unshift(`${r.win ? 'W' : r.loss ? 'L' : 'T'} ${r.pf}-${r.pa} · ${r.team} vs ${r.opp} · ${r.mode}`); s.log.length = Math.min(s.log.length, 20);
  put('y27_stats', s);
  let earned = 50 + (r.win ? 100 : 0); const wk = weekNo(), done = get('y27_chal', {}), msgs = [];
  if(done.wk !== wk){ for(const k in done) delete done[k]; done.wk = wk; }
  for(const [k, n, test] of weekly()) if(!done[k] && test(r)){ done[k] = 1; const pay = k === 'rift' ? 500 : 150; earned += pay; msgs.push(`✅ ${n} (+${pay})`); }
  put('y27_chal', done); c.coins += earned; put('y27_cards', c);
  if(r.win) ladderWin(r.diff);
  return { earned, msgs };
}

/* ---------- online ladder (Firestore, same project as Nexus) ---------- */
let FB;
async function fb(){
  if(FB) return FB;
  const v = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  const A = await import(v + 'app.js'), Au = await import(v + 'auth.js'), F = await import(v + 'firestore.js');
  const app = A.getApps()[0] || A.initializeApp({ apiKey:"AIzaSyCN4mEtGMjSxdgsTlthhzX6FXIjxltJKHQ", authDomain:"gxyhockey.firebaseapp.com", projectId:"gxyhockey",
    storageBucket:"gxyhockey.firebasestorage.app", messagingSenderId:"474584991663", appId:"1:474584991663:web:b8986544418d6b85fa115a" });
  const auth = Au.getAuth(app); await auth.authStateReady(); if(!auth.currentUser) await Au.signInAnonymously(auth);
  return FB = { F, db:F.getFirestore(app), uid:auth.currentUser.uid };
}
const myName = () => (window.GXY ? GXY.profile().name : 'Player').slice(0, 24);
async function ladderWin(diff){
  const me = get('y27_ladder', { pts:0, w:0 }); me.pts += Math.round(10 * diff * diff); me.w++; put('y27_ladder', me);
  try{ const { F, db, uid } = await fb(); await F.setDoc(F.doc(db, 'trivia_rooms', 'youfl27_ladder', 'players', uid), { n:me.pts, w:me.w, name:myName(), t:Date.now() }); }catch(e){ console.warn('ladder', e); }
}
async function ladderTop(){
  const { F, db, uid } = await fb(); const s = await F.getDocs(F.collection(db, 'trivia_rooms', 'youfl27_ladder', 'players'));
  return { uid, rows:s.docs.map(d => ({ id:d.id, ...d.data() })).sort((a, b) => b.n - a.n).slice(0, 50) };
}

/* ---------- cards ---------- */
const ROLES = ['QB', 'RB', 'WR1', 'WR2', 'WR3', 'TE', 'LT', 'LG', 'C', 'RG', 'RT', 'LE', 'DT1', 'DT2', 'RE', 'OLB1', 'MLB', 'OLB2', 'CB1', 'CB2', 'FS', 'SS'];
const tier = r => r >= 90 ? ['Elite', '#c084fc'] : r >= 80 ? ['Gold', '#facc15'] : r >= 70 ? ['Silver', '#cbd5e1'] : ['Bronze', '#d97706'];
function openPack(roster){
  const out = [];
  for(let i = 0; i < 5; i++){ const t = Math.floor(Math.random() * 32), role = ROLES[Math.floor(Math.random() * ROLES.length)], p = roster(TEAMS[t])[role], x = Math.random();
    out.push({ role, n:p.name, num:p.num, t, rat:x < .04 ? 90 + Math.floor(Math.random() * 10) : x < .2 ? 80 + Math.floor(Math.random() * 10) : 62 + Math.floor(Math.random() * 18) }); }
  return out;
}
const lineup = c => { const best = {}; for(const k of c.cards) if(!best[k.role] || k.rat > best[k.role].rat) best[k.role] = k; return best; };
const cardHTML = (k, esc) => { const [tn, col] = tier(k.rat); return `<div class="ycard" style="--c:${col}"><i>${tn}</i><b>${k.rat}</b><span>${esc(k.n)}</span><small>#${k.num} · ${k.role} · ${TEAMS[k.t].abbr}</small></div>`; };

/* ---------- hubs ---------- */
export function statsHub(ctx){
  const { el, head, esc } = ctx, s = get('y27_stats', null), fr = get('y27_fr', null), pro = get('y27_pro', null);
  const row = (a, b) => `<p class="st"><span>${a}</span><b>${b}</b></p>`;
  el.innerHTML = `<div class="mbox fr">${head('Stats Hub', 1)}${!s ? '<div class="card"><p>Play a game and your numbers show up here.</p></div>' : `
    <div class="card"><h3>Career</h3>${row('Record', `${s.w}-${s.l}-${s.t}`)}${row('Points for / against', `${s.pf} / ${s.pa}`)}${SK.map(k => row({ pass:'Passing yards', rush:'Rushing yards', rec:'Receiving yards', td:'Touchdowns', tkl:'Tackles', sack:'Sacks', int:'Interceptions' }[k], s.car[k] || 0)).join('')}</div>
    <div class="card"><h3>Single-game records</h3>${row('Passing yards', s.best.pass || 0)}${row('Rushing yards', s.best.rush || 0)}${row('Touchdowns', s.best.td || 0)}${row('Sacks', s.best.sack || 0)}${row('Biggest win', '+' + (s.best.margin || 0))}</div>
    <div class="card"><h3>By team</h3>${Object.entries(s.teams).sort((a, b) => b[1].w - a[1].w).map(([t, r]) => row(t, `${r.w}-${r.l}-${r.t}`)).join('')}</div>
    <div class="card"><h3>Last games</h3>${s.log.map(x => `<p class="st"><span>${esc(x)}</span></p>`).join('')}</div>`}
    ${fr && fr.history && fr.history.length ? `<div class="card"><h3>Franchise history</h3>${fr.history.map(h => row(h.season, `${h.rec} · ${h.result}`)).join('')}</div>` : ''}
    ${pro && pro.awards && pro.awards.length ? `<div class="card"><h3>Be a Pro trophy case</h3><p>${pro.awards.map(esc).join(' · ')}</p></div>` : ''}</div>`;
  el.querySelectorAll('[data-go="home"]').forEach(b => b.onclick = ctx.back);
}

export function challengeHub(ctx){
  const { el, head } = ctx, done = get('y27_chal', {}), cur = done.wk === weekNo() ? done : {}, c = get('y27_cards', { coins:300, cards:[] });
  const left = 7 - ((Date.now() / 864e5 + 3) % 7);
  el.innerHTML = `<div class="mbox fr">${head('Weekly Challenges', 1)}
    <div class="card"><h3>This week · resets in ${Math.floor(left)}d ${Math.floor(left % 1 * 24)}h</h3>${weekly().map(([k, n]) => `<p class="st"><span>${cur[k] ? '✅' : '⬜'} ${n}</span><b>+${k === 'rift' ? 500 : 150} 🪙</b></p>`).join('')}
    <p class="hint" style="text-align:left">Any mode counts: Play Now, Franchise, Be a Pro or Card Mode. Every game pays 50 coins, wins pay 100 more.</p></div>
    <div class="card"><h3>Nexus Season 3</h3><p>${riftOpen() ? 'Live now: the <b>Nexus Rift</b> uniform is unlocked for every team, and the Rift Run challenge pays 500 coins each week.' : 'Starts January 1, 2027: the <b>Nexus Rift</b> uniform unlocks and a Rift Run challenge joins every week.'}</p></div>
    <div class="card"><h3>Coins: ${c.coins} 🪙</h3><p>Spend them on packs in Card Mode.</p></div></div>`;
  el.querySelectorAll('[data-go="home"]').forEach(b => b.onclick = ctx.back);
}

export function cardHub(ctx, note = ''){
  const { el, head, esc, start, roster } = ctx, c = get('y27_cards', { coins:300, cards:[] }); el.style.display = 'flex';
  const L = lineup(c), filled = ROLES.filter(r => L[r]).length, ovr = Math.round(ROLES.reduce((s, r) => s + (L[r] ? L[r].rat : 60), 0) / ROLES.length);
  const team = +(localStorage.y27_cteam || 0);
  el.innerHTML = `<div class="mbox fr">${head('Card Mode', 1)}${note}
    <div class="card"><h3>🪙 ${c.coins} coins · ${c.cards.length} cards · Lineup ${ovr} OVR (${filled}/22 slots filled, empty slots play as 60s)</h3>
    <div class="pills"><button class="go" id="cPack" ${c.coins < 250 ? 'disabled' : ''}>Open a pack · 250 🪙</button><button class="go" id="cPlay">Play a card game ▶</button>
    <label>Wear: <select id="cTeam">${TEAMS.map((t, i) => `<option value="${i}" ${i === team ? 'selected' : ''}>${esc(t.city)} ${esc(t.name)}</option>`).join('')}</select></label></div>
    <p class="hint" style="text-align:left">Your best card at each position starts. Card games pay coins like any game, plus 100 extra for a win.</p></div>
    <div class="card"><h3>Starting lineup</h3><div class="cards">${ROLES.map(r => L[r] ? cardHTML(L[r], esc) : `<div class="ycard empty"><i>${r}</i><b>60</b><span>Empty</span></div>`).join('')}</div></div></div>`;
  el.querySelector('[data-go="home"]').onclick = ctx.back;
  el.querySelector('#cTeam').onchange = e => localStorage.y27_cteam = e.target.value;
  el.querySelector('#cPack').onclick = () => { const k = openPack(roster); c.coins -= 250; c.cards.push(...k); put('y27_cards', c);
    cardHub(ctx, `<div class="card"><h3>📦 Pack opened!</h3><div class="cards">${k.map(x => cardHTML(x, esc)).join('')}</div></div>`); };
  el.querySelector('#cPlay').onclick = () => {
    const me = TEAMS[team], base = roster(me), ros = {}; for(const r of ROLES) ros[r] = L[r] ? { name:L[r].n, num:L[r].num, rat:L[r].rat } : { ...base[r], rat:60 };
    let o; do o = Math.floor(Math.random() * 32); while(o === team);
    el.style.display = 'none';
    start(me, TEAMS[o], 0, +(localStorage.y27_q || 5), ovr >= 85 ? 'allpro' : ovr >= 72 ? 'pro' : 'rookie', false,
      { ros:[ros, null], mode:'Card Mode', onEnd:res => { c.coins = get('y27_cards', c).coins; const w = res.score[0] > res.score[1]; if(w){ const cc = get('y27_cards', c); cc.coins += 100; put('y27_cards', cc); }
        cardHub(ctx, `<div class="card"><h3>${w ? '🏆 Win' : 'Final'} ${res.score[0]}-${res.score[1]}${w ? ' · +100 bonus coins' : ''}</h3></div>`); },
        onQuit:() => cardHub(ctx) });
  };
}

export async function onlineHub(ctx){
  const { el, head, esc } = ctx, me = get('y27_ladder', { pts:0, w:0 });
  const draw = body => { el.innerHTML = `<div class="mbox fr">${head('Online Ladder', 1)}
    <div class="card"><h3>Your ladder points: ${me.pts} (${me.w} wins)</h3><p>Every win in any mode posts to the worldwide YOUFL '27 ladder. Rookie wins are worth 7 points, Pro 10, All-Pro 13.</p>
    <p class="hint" style="text-align:left">Live head-to-head games against other players are coming in a later update.</p></div><div class="card"><h3>Top 50</h3>${body}</div></div>`;
    el.querySelectorAll('[data-go="home"]').forEach(b => b.onclick = ctx.back); };
  draw('<p>Loading…</p>');
  try{ const { uid, rows } = await ladderTop(); draw(rows.length ? rows.map((r, i) => `<p class="st"${r.id === uid ? ' style="color:#facc15"' : ''}><span>${i + 1}. ${esc(r.name || 'Player')}</span><b>${r.n} pts · ${r.w || 0} W</b></p>`).join('') : '<p>No one on the ladder yet. Win a game to be first!</p>'); }
  catch(e){ draw('<p>Could not reach the ladder. Check your connection and try again.</p>'); }
}
