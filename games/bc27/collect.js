/* Brand Clicker '27 — Brand Museum (a trading card for every brand) + Pack Opening Room (rip boxes open in a 3D room).
   Uses the main script's globals (S, BR, COLLECT, BOXES, RORD, gain, rollBox, boxPrice…) and BC_B2 for types/moves. */
(function(){
const css = document.createElement('style');
css.textContent = `
.tc{--rc:#888;width:180px;height:252px;border-radius:12px;padding:7px;background:var(--rc);box-shadow:0 6px 18px #0007;position:relative;color:#111;font-size:10px;flex:none;transform-style:preserve-3d}
.tc .in{height:100%;border-radius:7px;background:linear-gradient(#fdf6e3,#efe3c2);display:flex;flex-direction:column;padding:6px;gap:4px;overflow:hidden;position:relative}
.tc .top{display:flex;justify-content:space-between;align-items:baseline;font-weight:800;font-size:12px}.tc .top small{color:#c62828;font-size:11px}
.tc .art{height:92px;border-radius:5px;border:2px solid #0003;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#fff,var(--tcol))}
.tc .art img{max-width:80%;max-height:78px;filter:drop-shadow(0 2px 3px #0006)}
.tc .ty{align-self:flex-start;color:#fff;border-radius:9px;padding:1px 7px;font-weight:700}
.tc .mv{display:flex;justify-content:space-between;border-bottom:1px solid #0001;padding:2px 0}.tc .mv b{font-weight:700}
.tc .ft{margin-top:auto;display:flex;justify-content:space-between;font-weight:700;opacity:.75}
.tc.foil .in::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,#ff00e566 42%,#00e5ff66 50%,#ffe60066 58%,transparent 70%);background-size:250% 100%;mix-blend-mode:color-dodge;animation:tcFoil 3s linear infinite;pointer-events:none}
@keyframes tcFoil{from{background-position:120% 0}to{background-position:-120% 0}}
.tc.lock{filter:grayscale(1) brightness(.45)}.tc.lock .art img{filter:brightness(0) opacity(.5)}
.tcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}.tcg .sl{height:158px;cursor:pointer}.tcg .tc{transform:scale(.6);transform-origin:0 0}
.tcz{position:fixed;inset:0;z-index:80;background:#000b;display:flex;align-items:center;justify-content:center;perspective:900px}.tcz .tc{transform:scale(1.6);transition:transform .1s}
/* pack room */
.room{position:relative;height:330px;border-radius:16px;overflow:hidden;perspective:700px;background:linear-gradient(#2b1d3a,#1a1030 62%,#120a22 62%)}
.room .wall{position:absolute;inset:0 0 38% 0;background:repeating-linear-gradient(90deg,#ffffff07 0 2px,transparent 2px 46px)}
.room .neon{position:absolute;top:14px;left:50%;transform:translateX(-50%);font:900 18px system-ui;color:#fff;text-shadow:0 0 6px #ff3d8b,0 0 16px #ff3d8b,0 0 30px #ff3d8b;animation:rmN 3s infinite;white-space:nowrap}
@keyframes rmN{0%,92%,100%{opacity:1}94%,97%{opacity:.4}}
.room .shelf{position:absolute;left:12px;right:12px;top:52px;height:62px;display:flex;justify-content:space-around;align-items:flex-end;border-bottom:8px solid #6d4c41;box-shadow:0 8px 10px -6px #000}
.room .shelf img{width:40px;height:40px;object-fit:contain;filter:drop-shadow(0 0 6px var(--g))}
.room .floor{position:absolute;left:-20%;right:-20%;bottom:-40px;height:190px;background:repeating-linear-gradient(90deg,#3e2723 0 40px,#4e342e 40px 80px);transform:rotateX(62deg);transform-origin:bottom}
.room .table{position:absolute;left:50%;bottom:34px;width:230px;height:60px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(#795548,#4e342e);box-shadow:0 12px 20px #0008}
.room .pk{position:absolute;left:50%;bottom:62px;transform:translateX(-50%);transition:transform .4s,opacity .4s}
.room .pk .bx,.room .pk img{width:96px;height:96px}
@keyframes rmShake{0%,100%{transform:translateX(-50%) rotate(0)}20%{transform:translateX(-52%) rotate(-7deg)}40%{transform:translateX(-48%) rotate(7deg)}60%{transform:translateX(-52%) rotate(-10deg)}80%{transform:translateX(-48%) rotate(10deg)}}
.room .pk.shake{animation:rmShake .35s 4}.room .pk.gone{transform:translateX(-50%) translateY(-60px) scale(1.6);opacity:0}
.room .burst{position:absolute;left:50%;bottom:110px;width:10px;height:10px;border-radius:50%;transform:translate(-50%,50%);box-shadow:0 0 0 0 var(--g);opacity:0}
.room .burst.on{animation:rmB .8s ease-out}@keyframes rmB{0%{opacity:1;box-shadow:0 0 0 0 var(--g)}100%{opacity:0;box-shadow:0 0 120px 140px var(--g)}}
.room .cardout{position:absolute;left:50%;bottom:40px;transform:translateX(-50%) rotateY(180deg) scale(.3);opacity:0;transition:transform .9s cubic-bezier(.2,1.4,.4,1),opacity .3s}
.room .cardout.on{transform:translateX(-50%) rotateY(0) scale(1);opacity:1}`;
document.head.appendChild(css);

const FOIL = ['Chroma', '3D', 'Secret', 'Exclusive', 'Legendary'];
const num = id => COLLECT.findIndex(b => b.id === id) + 1;
function card(id, locked){ const b = BR[id], t = BC_B2.typeOf(id), mv = BC_B2.movesOf(id), hp = Math.round(80 + POW[b.rarity] * 1.2);
  const tcol = { Tech:'#b39ddb', Gaming:'#a5d6a7', Stream:'#ef9a9a', Retro:'#f48fb1', Food:'#ffcc80', Sport:'#90caf9', Car:'#e57373', Money:'#ffe082' }[t] || '#cfd8dc';
  return `<div class="tc${FOIL.includes(b.rarity) && !locked ? ' foil' : ''}${locked ? ' lock' : ''}" style="--rc:var(--${b.rarity}, #888);--tcol:${tcol}"><div class="in">
    <div class="top"><span>${locked ? '???' : b.name}</span><small>HP ${hp}</small></div>
    <div class="art"><img src="${b.logo}" alt=""></div>
    <span class="ty" style="background:${{ Tech:'#7c4dff', Gaming:'#00a152', Stream:'#e50914', Retro:'#ff2e88', Food:'#ff7a00', Sport:'#1e88e5', Car:'#c62828', Money:'#b8860b' }[t] || '#607d8b'}">${t} type</span>
    ${mv.map(m => `<div class="mv"><b>${locked ? '—' : m[0]}</b><span>${m[1] || (m[2] === 'heal' ? '♥' : m[2] === 'shield' ? '🛡' : '▲')}</span></div>`).join('')}
    <div class="ft"><span>${b.rarity}</span><span>#${String(num(id)).padStart(3, '0')}/${COLLECT.length}</span></div></div></div>`; }

function zoom(id){ const z = document.createElement('div'); z.className = 'tcz'; z.innerHTML = card(id); document.body.appendChild(z);
  const c = z.firstChild; z.onmousemove = e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; c.style.transform = `scale(1.6) rotateY(${x * 30}deg) rotateX(${-y * 30}deg)`; };
  z.onclick = () => z.remove(); }

let filt = 'All';
function renderMuseum(){ const own = new Set(S.owned), list = COLLECT.filter(b => filt === 'All' || (filt === 'Owned' ? own.has(b.id) : b.rarity === filt));
  $('muBody').innerHTML = `<p class="note">Every brand has a trading card. <b>${COLLECT.filter(b => own.has(b.id)).length} / ${COLLECT.length}</b> collected · tap a card to look closer.</p>
    <div class="bar"><i style="width:${S.owned.length / COLLECT.length * 100}%"></i></div>
    <div class="filters">${['All', 'Owned', ...RORD.filter(r => r !== 'Starter')].map(r => `<button class="f${r === filt ? ' on' : ''}" data-mf="${r}">${r}</button>`).join('')}</div>
    <div class="tcg">${list.map(b => `<div class="sl" data-z="${own.has(b.id) ? b.id : ''}">${card(b.id, !own.has(b.id))}</div>`).join('')}</div>`;
  $('muBody').querySelectorAll('[data-mf]').forEach(b => b.onclick = () => { filt = b.dataset.mf; renderMuseum(); });
  $('muBody').querySelectorAll('[data-z]').forEach(s => s.onclick = () => s.dataset.z && zoom(+s.dataset.z)); }

// ---------- Pack Opening Room ----------
let rk = 'standard', ripping = false, free = false;
const shelfIds = () => S.owned.slice().sort((a, b) => RORD.indexOf(BR[b].rarity) - RORD.indexOf(BR[a].rarity)).slice(0, 8);
function renderRoom(msg){ const b = BOXES.find(x => x.k === rk) || BOXES[0], p = boxPrice(b), cur = b.eth ? S.eth : S.bi;
  $('roomBody').innerHTML = `<div class="room"><div class="wall"></div><div class="neon">PACK ROOM</div>
    <div class="shelf">${shelfIds().map(id => `<img src="${BR[id].logo}" title="${BR[id].name}" style="--g:var(--${BR[id].rarity})" alt="">`).join('') || '<span class="note">Your best pulls go on this shelf</span>'}</div>
    <div class="floor"></div><div class="table"></div><div class="burst" id="rmBurst"></div>
    <div class="pk" id="rmPk">${boxArt(b)}</div><div class="cardout" id="rmCard"></div></div>
    <p class="note" id="rmMsg">${msg || `${b.name} · ${fmt(p)} ${b.eth ? 'Ξ' : 'Brand Items'}`}</p>
    <button class="btn" id="rmGo" style="width:100%" ${(cur < p && !free) || ripping ? 'disabled' : ''}>${free ? '🎁 Open your FREE starter pack' : `Rip it open · ${fmt(p)} ${b.eth ? 'Ξ' : 'BI'}`}</button>
    <div class="filters" style="margin-top:10px">${BOXES.filter(x => x.price > 0).map(x => `<button class="f${x.k === rk ? ' on' : ''}" data-rk="${x.k}">${x.name}</button>`).join('')}</div>`;
  $('roomBody').querySelectorAll('[data-rk]').forEach(x => x.onclick = () => { if(!ripping){ rk = x.dataset.rk; renderRoom(); } });
  $('rmGo').onclick = rip; }

async function rip(){ const b = BOXES.find(x => x.k === rk), p = boxPrice(b); if(ripping) return;
  const wasFree = free; if(free) free = false; else if(b.eth){ if(S.eth < p) return; S.eth -= p; } else { if(S.bi < p) return; S.bi -= p; }
  ripping = true; if(window.GXY) GXY.event('brand-clicker-27', 'room'); $('rmGo').disabled = true; S.boxes++; S.pass.xp += 40; S.pass2.xp += 40; mon(); save(); sfx('shake');
  const id = rollBox(b, []), br = BR[id], pk = $('rmPk');
  pk.classList.add('shake'); await wait(1400); pk.classList.remove('shake'); pk.classList.add('gone');
  const bu = $('rmBurst'); bu.style.setProperty('--g', `var(--${br.rarity})`); bu.classList.add('on'); sfx(rarSfx(br.rarity));
  const r = gain(id); $('rmCard').innerHTML = card(id); await wait(80); $('rmCard').classList.add('on'); save(); mon();
  $('rmMsg').innerHTML = `<b>${br.name}</b> · ${br.rarity} · ${r.dup ? 'Duplicate' : 'New card!'} ${r.eth ? `· ${r.eth > 0 ? '+' : ''}${fmt(r.eth)} Ξ` : ''}`;
  await wait(2600); ripping = false; renderRoom($('rmMsg').innerHTML); if(wasFree) toast('Next up: try ⚔️ Brand Battles in the More menu!'); }

// sheets + hub buttons
document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="museum"><div class="glass"><div class="sh"><h2>🏛️ Brand Museum</h2><button class="x" data-close>✕</button></div><div id="muBody"></div></div></div>
  <div class="sheet" id="room"><div class="glass"><div class="sh"><h2>📦 Pack Opening Room</h2><button class="x" data-close>✕</button></div><div id="roomBody"></div></div></div>`);
window.BC_COLLECT = { renderMuseum, renderRoom, card, free:k => { rk = k; free = true; openSheet('room'); } };
})();
