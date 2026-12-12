/* Brand Clicker '27 — Brand Battles 2.0: turn-based 3v3, types from each brand's box, 4 moves per brand
   (2 type moves, 1 brand signature, 1 rarity move). Uses the main script's globals (S, BR, BOXES, power…). */
(function(){
const css = document.createElement('style');
css.textContent = `
.b2{position:relative;border-radius:16px;overflow:hidden;background:linear-gradient(#5ec8ff 0 55%,#7bd66a 55%);height:230px;margin-bottom:10px}
.b2 .pad{position:absolute;width:130px;height:34px;border-radius:50%;background:#0002}
.b2 .mon{position:absolute;width:86px;height:86px;object-fit:contain;filter:drop-shadow(0 6px 4px #0005);transition:transform .2s}
.b2 .hud{position:absolute;background:#fffe;color:#111;border-radius:10px;padding:6px 9px;font-size:12px;min-width:140px;box-shadow:0 2px 6px #0003}
.b2 .hud b{display:block;font-size:13px}.b2 .hp{height:7px;border-radius:9px;background:#ddd;margin-top:4px;overflow:hidden}.b2 .hp i{display:block;height:100%;transition:width .4s}
.b2 .ty{font-size:10px;padding:1px 6px;border-radius:9px;color:#fff;margin-left:4px}
.b2msg{background:#111a;border:2px solid #fff3;border-radius:12px;padding:10px;min-height:42px;font-size:13px;margin-bottom:8px}
.b2mv{display:grid;grid-template-columns:1fr 1fr;gap:6px}.b2mv button{border:0;border-radius:10px;padding:9px 6px;color:#fff;font-weight:700;font-size:13px;cursor:pointer;text-align:left}
.b2mv button small{display:block;font-weight:500;opacity:.85;font-size:10px}.b2mv button:disabled{opacity:.4}
@keyframes b2hit{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}.b2 .mon.hit{animation:b2hit .3s 2;opacity:.7}
@media(max-width:600px){#btBody,#roomBody,#muBody{padding-bottom:110px}}
@keyframes b2lunge{50%{transform:translate(18px,-10px) scale(1.08)}}.b2 .mon.go{animation:b2lunge .3s}`;
document.head.appendChild(css);

// types: a ring — each beats the next one (x1.5) and is weak to the previous one (x0.67)
const RING = ['Tech', 'Gaming', 'Stream', 'Retro', 'Food', 'Sport', 'Car', 'Money'];
const TCOL = { Tech:'#7c4dff', Gaming:'#00a152', Stream:'#e50914', Retro:'#ff2e88', Food:'#ff7a00', Sport:'#1e88e5', Car:'#c62828', Money:'#b8860b', Brand:'#607d8b' };
const BOXTYPE = { everyday:'Money', snack:'Food', tech:'Tech', game:'Gaming', stream:'Stream', retro:'Retro', food:'Food', sport:'Sport', nhl:'Sport', car:'Car', money:'Money' };
const eff = (a, d) => { const i = RING.indexOf(a), j = RING.indexOf(d); if(i < 0 || j < 0) return 1; return (i + 1) % 8 === j ? 1.5 : (j + 1) % 8 === i ? .67 : 1; };
let TYPE;
const NAMETYPE = { 'New Balance':'Sport', Jordan:'Sport', Corsair:'Tech', MSI:'Tech', Alienware:'Tech', SpaceX:'Tech', NASA:'Tech', Razer:'Gaming', Pokémon:'Gaming', 'Nintendo Switch':'Gaming',
  Schnucks:'Food', 'GTA VI':'Gaming', 'Linus Tech Tips':'Tech', Nokia:'Retro', Kodak:'Retro', Blockbuster:'Retro', NBC:'Stream', FOX:'Stream', 'Warner Bros.':'Stream', HBO:'Stream', Crunchyroll:'Stream', ASUS:'Tech', FILA:'Sport', Ticketmaster:'Sport', NFL:'Sport', ESPN:'Stream', Wilson:'Sport',
  Sprite:'Food', 'Sprite Cranberry':'Food', "Reese's":'Food', Oreo:'Food', 'Dr. Pepper':'Food', 'RC Cola':'Food', Powerade:'Sport', Gatorade:'Sport', Spotify:'Stream', Logitech:'Tech', UNO:'Retro' };
const typeOf = id => { if(!TYPE){ TYPE = {}; for(const b of BOXES) if(BOXTYPE[b.k]) for(const k of Object.keys(b.w || {})) TYPE[k] = TYPE[k] || BOXTYPE[b.k]; }
  if(TYPE[id]) return TYPE[id]; const nm = BR[id].name.replace(/ (3D|2000s)$/, ''), nt = NAMETYPE[nm]; if(nt) return nt;
  if(nm !== BR[id].name){ const base = COLLECT.find(b => b.name.replace(/'/g, '') === nm.replace(/'/g, '')); if(base) return typeOf(base.id); } const ev = BC_EVENTS.find(e => e.brands.some(x => x[0] === id)); return ev ? ({ retro:'Retro', tv:'Stream', movie:'Stream', anime:'Gaming', sport:'Sport' })[ev.k] || 'Brand' : 'Brand'; };

// move = [name, power, effect]; effects: heal, atk (raise own attack), def (lower foe attack), shield, crit, drain
const TMOVES = { Tech:[['Firmware Update', 0, 'atk'], ['Overclock Zap', 30]], Gaming:[['Combo Chain', 30], ['Respawn', 0, 'heal']], Stream:[['Cliffhanger', 25, 'def'], ['Autoplay', 30]],
  Retro:[['Pixel Punch', 30], ['Rewind Tape', 0, 'heal']], Food:[['Value Meal', 0, 'heal'], ['Grease Fire', 30]], Sport:[['Fast Break', 30], ['Warm Up', 0, 'atk']],
  Car:[['Burnout', 30], ['Nitro', 0, 'atk']], Money:[['Cashback', 20, 'drain'], ['Interest Hike', 25, 'def']], Brand:[['Logo Slam', 30], ['Rebrand', 0, 'heal']] };
const RMOVE = { Starter:['Tech Tip', 35], Common:['Shelf Bash', 35], Uncommon:['Coupon Clip', 40], Rare:['Rare Find', 45], Epic:['Epic Combo', 55, 'crit'], Legendary:['Legacy Strike', 65],
  Event:['Limited Drop', 60, 'crit'], Exclusive:['Season Pass', 70], Secret:['Classified', 75, 'crit'], Chroma:['Prism Burst', 80, 'drain'], '3D':['Dimension Shift', 95, 'shield'] };
const SIG = { 'Red Bull':['Gives You Wings', 0, 'atk'], Netflix:['Binge Watch', 35, 'drain'], "McDonald's":['Happy Meal', 0, 'heal'], Nike:['Just Do It', 50, 'crit'],
  Apple:['Think Different', 30, 'def'], Tesla:['Autopilot', 45], 'Coca-Cola':['Fizz Blast', 45], 'Taco Bell':['Live Más', 45, 'crit'], KFC:["Finger Lickin'", 40, 'drain'],
  'Burger King':['Have It Your Way', 0, 'heal'], Google:['Search & Destroy', 50], YouTube:['The Algorithm', 35, 'def'], Amazon:['Prime Delivery', 45], PS5:['Triangle Combo', 50],
  PS4:['Share Play', 40], Nintendo:['Power-Up', 0, 'atk'], SEGA:['Blast Processing', 55], Atari:['Pong Bounce', 40], Ferrari:['Prancing Horse', 55], Lamborghini:['Raging Bull', 55, 'crit'],
  Porsche:['Launch Control', 50], Spotify:['Drop the Beat', 40, 'atk'], Discord:['Ping Spam', 35, 'def'], Twitch:['Hype Train', 0, 'atk'], Roblox:['Oof', 45], Steam:['Summer Sale', 30, 'def'],
  'Epic Games':['Free Game Friday', 0, 'heal'], NVIDIA:['Ray Trace', 55], AMD:['Overclock', 0, 'atk'], Intel:['Intel Inside', 45, 'shield'], PayPal:['Instant Transfer', 40, 'drain'],
  Mastercard:['Priceless', 50], 'American Express':["Don't Leave Home", 30, 'shield'], Walkman:['Mixtape', 40, 'atk'], Blockbuster:['Late Fee', 30, 'drain'], Kodak:['Kodak Moment', 35, 'def'],
  Nokia:['Unbreakable', 0, 'shield'], Hulu:['Ad Break', 30, 'def'], 'Prime Video':['Thursday Night', 45], Max:['Prestige TV', 50], 'Apple TV':['Severance', 55, 'def'],
  Oreo:["Twist, Lick, Dunk", 0, 'heal'], Costco:['Bulk Buy', 0, 'shield'], IKEA:['Flat Pack', 40, 'shield'], NASA:['Liftoff', 55], SpaceX:['Falcon Heavy', 60], Pokémon:['Gotta Catch', 45, 'drain'],
  Schnucks:['Friendly Neighbor', 0, 'heal'], 'Linus Tech Tips':['Drop It', 40, 'crit'], Gatorade:['Is It In You?', 0, 'heal'], Powerade:['Power Through', 40], 'New Balance':['Made in USA', 45], Jordan:['Jumpman Dunk', 55, 'crit'], Corsair:['RGB Overload', 45, 'def'], MSI:['Dragon Center', 50],
  Alienware:['Abduction', 45, 'drain'], Razer:['Snake Bite', 45, 'crit'], 'Nintendo Switch':['Joy-Con Drift', 35, 'def'], 'GTA VI':['Vice City Heist', 60, 'drain'], Crunchyroll:['Simulcast', 40], HBO:['Not TV', 45] };
const sigOf = b => SIG[b.name.replace(/ 3D$/, '')] || SIG[b.name.replace(/ 3D$/, '').replace(/'/g, '')] || SIG[b.name.replace(/ 3D$/, '').replace('McDonalds', "McDonald's")] || [b.name.replace(/ 3D$/, '') + ' Rush', 40];
const movesOf = id => { const b = BR[id], t = typeOf(id); const mv = (m, ty) => [m[0], m[1], m[2], ty]; return [...TMOVES[t].map(m => mv(m, t)), mv(sigOf(b), t), mv(RMOVE[b.rarity] || RMOVE.Common, b.rarity)]; };

const mk = id => { const p = power(id); return { id, t:typeOf(id), hp:Math.round(80 + p * 1.2), max:Math.round(80 + p * 1.2), a:p, atk:1, sh:0 }; };
let B = null, busy = false, picks = [], diff = 'easy';
const wait = ms => new Promise(r => setTimeout(r, ms));

function hit(u, f, m, who){ const [name, pw, fx, mt] = m, out = [];
  if(fx === 'heal'){ const h = Math.round(u.max * .35); u.hp = Math.min(u.max, u.hp + h); return [`${BR[u.id].name} used ${name}! Healed ${h} HP.`]; }
  if(fx === 'atk' && !pw){ u.atk = Math.min(2.5, u.atk * 1.35); return [`${BR[u.id].name} used ${name}! Attack rose!`]; }
  if(fx === 'shield' && !pw){ u.sh = 1; return [`${BR[u.id].name} used ${name}! It braces for the next hit.`]; }
  const e = RING.includes(mt) ? eff(mt, f.t) : 1, crit = Math.random() < (fx === 'crit' ? .35 : .08);
  let d = Math.round(pw * (.5 + u.a / 40) * u.atk * e * (crit ? 1.5 : 1) * (.85 + Math.random() * .3));
  if(f.sh){ d = Math.round(d * .3); f.sh = 0; out.push(`${BR[f.id].name} blocked most of it!`); }
  f.hp = Math.max(0, f.hp - d); out.unshift(`${who}${BR[u.id].name} used ${name}! ${d} damage.`);
  if(crit) out.push('A critical hit!'); if(e > 1) out.push("It's super effective!"); if(e < 1) out.push("It's not very effective…");
  if(fx === 'drain'){ const h = Math.round(d * .5); u.hp = Math.min(u.max, u.hp + h); out.push(`Drained ${h} HP.`); }
  if(fx === 'def') { f.atk = Math.max(.5, f.atk * .75); out.push(`${BR[f.id].name}'s attack fell!`); }
  if(fx === 'shield') u.sh = 1;
  return out; }

const bar = u => { const r = u.hp / u.max; return `<div class="hp"><i style="width:${r * 100}%;background:${r > .5 ? '#2ecc71' : r > .2 ? '#f1c40f' : '#e74c3c'}"></i></div>`; };
const hud = (u, me) => `<b>${BR[u.id].name}<span class="ty" style="background:${TCOL[u.t]}">${u.t}</span></b>${bar(u)}${me ? `<small>${u.hp} / ${u.max} HP</small>` : ''}`;
function draw(msg){ const me = B.me[B.i], fo = B.fo[B.j];
  $('btBody').innerHTML = `<div class="b2"><div class="pad" style="right:30px;top:92px"></div><div class="pad" style="left:20px;bottom:14px"></div>
    <img class="mon" id="b2fo" src="${BR[fo.id].logo}" style="right:52px;top:22px" alt=""><img class="mon" id="b2me" src="${BR[me.id].logo}" style="left:42px;bottom:24px;width:100px;height:100px" alt="">
    <div class="hud" style="left:10px;top:10px">${hud(fo)}<small>${B.fo.filter(u => u.hp).length} left</small></div><div class="hud" style="right:10px;bottom:10px">${hud(me, 1)}</div></div>
    <div class="b2msg" id="b2msg">${msg || `What will ${BR[me.id].name} do?`}</div>
    <div class="b2mv">${movesOf(me.id).map((m, k) => `<button data-m="${k}" style="background:${TCOL[m[3]] || '#455a64'}" ${busy ? 'disabled' : ''}>${m[0]}<small>${m[3]} · ${m[1] ? 'Power ' + m[1] : m[2] === 'heal' ? 'Heal' : m[2] === 'shield' ? 'Guard' : 'Boost'}</small></button>`).join('')}</div>`;
  $('btBody').querySelectorAll('[data-m]').forEach(b => b.onclick = () => turn(+b.dataset.m)); }

async function say(lines){ for(const l of lines){ $('b2msg').textContent = l; await wait(750); } }
async function turn(k){ if(busy || !B) return; busy = true; const me = B.me[B.i], fo = B.fo[B.j];
  const mm = movesOf(me.id)[k], fm = movesOf(fo.id)[Math.floor(Math.random() * 4)];
  const order = me.a * (.9 + Math.random() * .2) >= fo.a * (.9 + Math.random() * .2) ? [[me, fo, mm, '', 'b2me', 'b2fo'], [fo, me, fm, 'Rival ', 'b2fo', 'b2me']] : [[fo, me, fm, 'Rival ', 'b2fo', 'b2me'], [me, fo, mm, '', 'b2me', 'b2fo']];
  draw('…');
  for(const [u, f, m, who, ua, fa] of order){ if(!u.hp || !f.hp) continue;
    $(ua).classList.add('go'); const lines = hit(u, f, m, who); await wait(250); if(m[1]) $(fa).classList.add('hit'); sfx(m[1] ? 'common' : 'buy');
    await wait(450); draw(lines[0]); await say(lines);
    if(!f.hp){ await say([`${who ? '' : 'Rival '}${BR[f.id].name} fainted!`]); break; } }
  if(!fo.hp && ++B.j >= 3) return end(true); if(!me.hp && ++B.i >= 3) return end(false);
  busy = false; draw(!fo.hp ? `Rival sends out ${BR[B.fo[B.j].id].name}!` : !me.hp ? `Go, ${BR[B.me[B.i].id].name}!` : ''); }

// per-brand rest after a battle (minutes by rarity) — stronger brands sit out longer
const REST = { Starter:1, Common:1, Uncommon:2, Rare:4, Epic:8, Legendary:15, Event:15, Exclusive:20, Secret:20, Chroma:25, '3D':45 };
const restLeft = id => Math.max(0, ((S.brest || {})[id] || 0) - Date.now());
const mmss = ms => ms >= 6e4 ? Math.ceil(ms / 6e4) + 'm' : Math.ceil(ms / 1e3) + 's';
function end(won){ const d = BC_B2DIFF[diff]; S.brest = S.brest || {}; for(const u of B.me) S.brest[u.id] = Date.now() + REST[BR[u.id].rarity] * 6e4 * (u.hp ? 1 : 1.5); B = null; busy = false; S.st.battles++; S.bcd = Date.now() + 15000;
  if(won){ S.st.wins++; S.eth += d.eth; S.st.eth += d.eth; S.pass.xp += 60; S.pass2.xp += 60; sfx('rare'); if(window.GXY){ GXY.event('brand-clicker-27', 'wins'); if(diff === 'hard') GXY.event('brand-clicker-27', 'hardwins'); } } else sfx('common');
  save(); mon(); render(won ? `🏆 Victory! +${fmt(d.eth)} Ξ and +60 pass XP` : '💀 All your brands fainted. Rest up and try again.'); }

window.BC_B2DIFF = { easy:{ name:'Easy', pool:['Common', 'Uncommon', 'Rare'], eth:150 }, normal:{ name:'Normal', pool:['Rare', 'Epic', 'Legendary'], eth:500 }, hard:{ name:'Hard', pool:['Legendary', 'Event', 'Chroma', 'Exclusive', '3D'], eth:1500 } };
function render(note){ if(B) return draw(); const cd = Math.max(0, Math.ceil(((S.bcd || 0) - Date.now()) / 1000));
  picks = picks.filter(id => S.owned.includes(id) && !restLeft(id));
  $('btBody').innerHTML = `${note ? `<div class="b2msg">${note}</div>` : ''}<p class="note">Pick 3 brands and battle a rival team, turn by turn. Brands rest after a battle: 1 min for Common up to 45 min for 3D (×1.5 if they fainted). Types come from each brand's box: ${RING.map(t => `<span class="ty" style="background:${TCOL[t]};color:#fff;border-radius:9px;padding:1px 6px;font-size:10px">${t}</span>`).join(' ▸ ')} ▸ back to Tech. Each beats the next one.</p>
    <div class="filters">${Object.entries(BC_B2DIFF).map(([k, d]) => `<button class="f${k === diff ? ' on' : ''}" data-d="${k}">${d.name} · ${fmt(d.eth)} Ξ</button>`).join('')}</div>
    <p class="note">Your team: ${picks.map(id => `<b>${BR[id].name}</b>`).join(', ') || 'tap 3 brands below'}</p>
    <button class="btn" id="btGo" ${picks.length < 3 || cd ? 'disabled' : ''}>${cd ? `Rest ${cd}s` : 'Battle!'}</button>
    <div class="grid" style="margin-top:10px">${S.owned.slice().sort((a, b) => power(b) - power(a)).map(id => `<div class="cell${picks.includes(id) ? ' on' : ''}" data-t="${id}" style="${restLeft(id) ? 'opacity:.4' : ''}">${restLeft(id) ? `<span style="position:absolute;top:4px;right:6px;font-size:10px">😴 ${mmss(restLeft(id))}</span>` : ''}<img src="${BR[id].logo}" alt=""><b>${BR[id].name}</b><span class="lv" style="background:${TCOL[typeOf(id)]}">${typeOf(id)}</span></div>`).join('')}</div>`;
  $('btBody').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { diff = b.dataset.d; render(); });
  $('btBody').querySelectorAll('[data-t]').forEach(c => c.onclick = () => { const id = +c.dataset.t; if(restLeft(id)) return toast(`${BR[id].name} is resting · ${mmss(restLeft(id))} left`); picks = picks.includes(id) ? picks.filter(x => x !== id) : picks.length < 3 ? [...picks, id] : picks; render(); });
  if($('btGo')) $('btGo').onclick = () => { if(picks.length < 3 || (S.bcd || 0) > Date.now()) return; const pool = COLLECT.filter(b => BC_B2DIFF[diff].pool.includes(b.rarity)), foe = [];
    while(foe.length < 3){ const b = pool[Math.floor(Math.random() * pool.length)]; if(!foe.includes(b.id)) foe.push(b.id); }
    B = { me:picks.map(mk), fo:foe.map(mk), i:0, j:0 }; busy = false; draw(`A rival challenges you! They send out ${BR[foe[0]].name}!`); };
  if(cd) setTimeout(() => { if($('battle').classList.contains('on') && !B) render(); }, 1000); }
window.BC_B2 = { render, movesOf, typeOf, eff, start:ids => { picks = ids; render(); } };
})();
