// Gateway City Crime — HUD, dialogue, menus, minimap, map
import { G, P, ROAD, RIVER, BRIDGES, XR, ZR, POI, region, REGION_NAME, fmtMoney, fmtClock, keys, hit, padHit } from './core.js';
import { W, route } from './world.js';
import { heat } from './entities.js';
import { STATIONS, A as AU } from './audio.js';

const $ = id => document.getElementById(id);
let dlgResolve = null, choiceResolve = null, choiceN = 0, toastT = 0, bigT = 0, hintT = 0, promptTxt = null;

export const UI = {
  objective(t) { $('obj').textContent = t || ''; $('obj').style.display = t ? 'block' : 'none'; },
  hint(t) { $('hint').textContent = t; $('hint').style.opacity = 1; hintT = 8; },
  toast(t) { const e = $('toast'); e.textContent = t; e.style.opacity = 1; toastT = 3; },
  prompt(t) { promptTxt = t; $('prompt').textContent = t || ''; $('prompt').style.display = t ? 'block' : 'none'; },
  timer(s) { const e = $('timer'); if (s == null) { e.style.display = 'none'; return; } e.style.display = 'block'; e.textContent = `⏱ ${Math.max(0, Math.ceil(s))}s`; e.style.color = s < 10 ? '#ff5a5a' : '#fff'; },
  progress(p) { const e = $('prog'); if (p == null) { e.style.display = 'none'; return; } e.style.display = 'block'; e.firstChild.style.width = Math.min(100, p * 100) + '%'; },
  big(t, sub = '', dur = 3.5) { $('bigT').textContent = t; $('bigS').textContent = sub; $('big').style.opacity = 1; bigT = dur; },
  missionTitle(id, t, where) { this.big(t, `${id} · ${where}`, 3.5); },
  card(title, html) { $('card').innerHTML = `<b>${title}</b><div>${html}</div><small>Press Enter</small>`; $('card').style.display = 'block'; G.cardOpen = true; },
  dialogue(who, text) {
    return new Promise(res => {
      const box = $('dlg'); box.style.display = 'block'; $('dlgWho').textContent = who; $('dlgTxt').textContent = text; dlgResolve = res;
      UI._dlgAuto = 2.2 + text.length * .045;
    });
  },
  choice(prompt, opts) {
    return new Promise(res => {
      const box = $('choice'); box.innerHTML = `<b>${prompt}</b>` + opts.map((o, i) => `<button data-i="${i}">${i + 1}. ${o}</button>`).join('');
      box.style.display = 'block'; choiceResolve = res; choiceN = opts.length; G.inChoice = true; document.exitPointerLock?.();
      box.querySelectorAll('button').forEach(b => b.onclick = () => endChoice(+b.dataset.i));
    });
  },
  failScreen(msg, cp, retry, restart) {
    const e = $('fail'); e.innerHTML = `<h2>MISSION FAILED</h2><p>${msg}</p><button id="fRetry">${cp ? 'Retry from checkpoint' : 'Retry'}</button><button id="fRestart">Restart mission</button><button id="fQuit">Back to free roam</button>`;
    e.style.display = 'flex'; G.paused = true; document.exitPointerLock?.();
    const close = f => () => { e.style.display = 'none'; G.paused = false; f?.(); };
    $('fRetry').onclick = close(retry); $('fRestart').onclick = close(restart); $('fQuit').onclick = close();
  },
  subtitle(who, text, radio) {
    if (!G.settings.subs) return;
    const e = $('sub'); e.innerHTML = `<b>${who}:</b> ${text}`; e.style.opacity = 1; UI._subT = 3 + text.length * .05;
  },
  radioName(i) { const st = STATIONS[i]; const e = $('radio'); e.innerHTML = st ? `📻 <b>${st.name}</b><br><small>${st.tag}</small>` : '📻 <b>Radio Off</b>'; e.style.opacity = 1; UI._radT = 2.5; },
};
G.ui = UI; G.onSubtitle = (w, t, r) => UI.subtitle(w, t, r);
function endChoice(i) { if (!choiceResolve) return; $('choice').style.display = 'none'; const r = choiceResolve; choiceResolve = null; G.inChoice = false; r(i); }
function endDlg() { if (!dlgResolve) return; $('dlg').style.display = 'none'; const r = dlgResolve; dlgResolve = null; r(); }

export function uiTick(dt) {
  if (dlgResolve) { UI._dlgAuto -= dt; if (hit('Enter') || hit('Space') || padHit(0) || G._clickAdv || UI._dlgAuto <= 0) endDlg();
  G._clickAdv = false; }
  if (choiceResolve) { for (let i = 0; i < choiceN; i++) if (hit('Digit' + (i + 1))) endChoice(i); }
  if (G.cardOpen && (hit('Enter') || padHit(0))) { $('card').style.display = 'none'; G.cardOpen = false; }
  if ((toastT -= dt) <= 0) $('toast').style.opacity = 0;
  if ((bigT -= dt) <= 0) $('big').style.opacity = 0;
  if ((hintT -= dt) <= 0) $('hint').style.opacity = 0;
  if ((UI._subT -= dt) <= 0) $('sub').style.opacity = 0;
  if ((UI._radT -= dt) <= 0) $('radio').style.opacity = 0;
  const pl = G.player, ch = G.save.chars[G.save.active];
  $('cash').textContent = fmtMoney(ch.cash);
  $('clock').textContent = fmtClock(G.clock) + (G.rain > .5 ? ' 🌧' : '');
  $('hp').style.width = Math.max(0, pl.hp) + '%'; $('armor').style.width = Math.max(0, pl.armor) + '%';
  $('stars').innerHTML = [1, 2, 3, 4, 5].map(i => `<span class="${i <= heat.level ? 'on' : ''}${heat.level && heat.seen <= 0 && i <= heat.level ? ' blink' : ''}">★</span>`).join('');
  const ab = pl.ability; $('abil').firstChild.style.width = (ab.active > 0 ? ab.active / ab.dur * 100 : 100 - ab.cd / 45 * 100) + '%';
  $('abil').dataset.label = `${ab.name} [Q]` + (ab.cd > 0 && !(ab.active > 0) ? ` · ${Math.ceil(ab.cd)}s` : '');
  $('abil').classList.toggle('ready', ab.cd <= 0 && !(ab.active > 0));
  if (pl.car) { $('speed').style.display = 'block'; $('speed').innerHTML = `${Math.round(Math.abs(pl.car.speed) * 2.237)}<small> MPH</small><div class="cdmg"><i style="width:${pl.car.hp / pl.car.hpMax * 100}%"></i></div>`; } else $('speed').style.display = 'none';
  const reg = region(pl.x, pl.z); if (reg !== UI._reg) { UI._reg = reg; const e = $('area'); e.textContent = REGION_NAME[reg]; e.style.opacity = 1; UI._areaT = 3; }
  if ((UI._areaT -= dt) <= 0) $('area').style.opacity = 0;
  drawMinimap();
}

// ---------- minimap ----------
let base = null; const BS = 0.5; // base map pixels per metre
function buildBase() {
  const w = (XR[1] - XR[0]) * P + 200, h = (ZR[1] - ZR[0]) * P + 200, ox = XR[0] * P - 100, oz = ZR[0] * P - 100;
  const c = document.createElement('canvas'); c.width = w * BS; c.height = h * BS; const g = c.getContext('2d');
  g.scale(BS, BS); g.translate(-ox, -oz);
  g.fillStyle = '#25303a'; g.fillRect(ox, oz, w, h);
  const col = { downtown: '#33414f', southside: '#3c3530', metro: '#36382f', belleville: '#33392f', westend: '#2f3a33', north: '#383838', airport: '#3a3a42' };
  for (let i = XR[0]; i < XR[1]; i++) for (let j = ZR[0]; j < ZR[1]; j++) { const cx = (i + .5) * P, cz = (j + .5) * P, r = region(cx, cz); if (r === 'river') continue; g.fillStyle = col[r] || '#333'; g.fillRect(i * P + ROAD / 2, j * P + ROAD / 2, P - ROAD, P - ROAD); }
  g.fillStyle = '#2d6f9a'; g.fillRect(RIVER[0], oz, RIVER[1] - RIVER[0], h);
  g.strokeStyle = '#9aa4ad'; g.lineWidth = ROAD * .7; g.lineCap = 'round';
  for (const n of W.nodes) for (const m of n.nb) if (m.id > n.id) { g.beginPath(); g.moveTo(n.x, n.z); g.lineTo(m.x, m.z); g.stroke(); }
  base = { c, ox, oz };
}
function drawMinimap() {
  if (!base) buildBase();
  const cv = $('mini'), g = cv.getContext('2d'), S = cv.width, pl = G.player;
  const scale = pl.car ? Math.max(.35, .75 - Math.abs(pl.car.speed) / 90) : .9; // px per metre
  g.save(); g.clearRect(0, 0, S, S);
  g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.clip();
  g.fillStyle = '#1b2228'; g.fillRect(0, 0, S, S);
  const yaw = G.camYaw || 0;
  g.translate(S / 2, S / 2); g.rotate(yaw + Math.PI); g.scale(scale, scale); g.translate(-pl.x, -pl.z);
  g.drawImage(base.c, base.ox, base.oz, base.c.width / BS, base.c.height / BS);
  if (G.gps || G.waypoint) {
    const tg = G.gps || G.waypoint;
    if (!G._route || G._routeT-- <= 0 || G._routeTo !== tg) { G._route = route(pl.x, pl.z, tg.x, tg.z); G._routeT = 30; G._routeTo = tg; }
    g.strokeStyle = G.gps ? '#ffd23f' : '#c06bff'; g.lineWidth = 6 / scale; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pl.x, pl.z);
    for (const [x, z] of G._route) g.lineTo(x, z); g.stroke();
  } else G._route = null;
  const dot = (x, z, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, z, r / scale, 0, 7); g.fill(); };
  for (const c of G.cars) if (c.kind === 'police' && heat.level) dot(c.x, c.z, (G.t * 4 | 0) % 2 ? '#ff3050' : '#3060ff', 5);
  for (const c of G.cars) if (c.kind === 'rival' && c.ctrl) dot(c.x, c.z, '#ff3030', 5);
  g.restore();
  // edge blips: markers & mission starts
  const blip = (x, z, color, label) => {
    const dx = x - pl.x, dz = z - pl.z, c = Math.cos(yaw + Math.PI), s = Math.sin(yaw + Math.PI);
    let rx = (dx * c - dz * s) * scale, rz = (dx * s + dz * c) * scale; const d = Math.hypot(rx, rz), R = S / 2 - 10;
    if (d > R) { rx *= R / d; rz *= R / d; }
    g.fillStyle = color; g.strokeStyle = '#000'; g.lineWidth = 2;
    if (label) { g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, S / 2 + rx, S / 2 + rz); }
    else { g.beginPath(); g.arc(S / 2 + rx, S / 2 + rz, 6, 0, 7); g.fill(); g.stroke(); }
  };
  for (const s of G.blips || []) blip(s.x, s.z, s.color, s.label);
  for (const mk of G.markersRef || []) blip(mk.x, mk.z, '#' + mk.color.toString(16).padStart(6, '0'));
  if (G.waypoint) blip(G.waypoint.x, G.waypoint.z, '#c06bff');
  // player arrow
  g.save(); g.translate(S / 2, S / 2); g.rotate(yaw - (pl.car ? pl.car.h : pl.h)); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.stroke();
}

// ---------- full map (pause tab) ----------
export function drawFullMap(cv) {
  if (!base) buildBase();
  const g = cv.getContext('2d'), w = cv.width, h = cv.height;
  const sc = Math.min(w / base.c.width, h / base.c.height);
  g.fillStyle = '#111'; g.fillRect(0, 0, w, h);
  const ox = (w - base.c.width * sc) / 2, oy = (h - base.c.height * sc) / 2;
  g.drawImage(base.c, ox, oy, base.c.width * sc, base.c.height * sc);
  const toPx = (x, z) => [ox + (x - base.ox) * BS * sc, oy + (z - base.oz) * BS * sc];
  g.font = 'bold 13px Arial'; g.textAlign = 'center';
  const regs = { downtown: [-60, -20], southside: [-60, 420], metro: [380, -300], belleville: [580, 200], westend: [-440, 120], north: [-200, -480], airport: [-760, -200] };
  for (const k in regs) { const [x, y] = toPx(...regs[k]); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText(REGION_NAME[k].toUpperCase(), x, y); }
  for (const p of Object.values(POI)) { const [x, y] = toPx(p.x, p.z); g.font = '14px Arial'; g.fillText(p.icon, x, y); }
  for (const s of G.blips || []) { const [x, y] = toPx(s.x, s.z); g.fillStyle = s.color; g.font = 'bold 16px Arial'; g.fillText(s.label || '●', x, y); }
  if (G.waypoint) { const [x, y] = toPx(G.waypoint.x, G.waypoint.z); g.fillStyle = '#c06bff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  const [px, py] = toPx(G.player.x, G.player.z); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill(); g.strokeStyle = '#000'; g.stroke();
  cv.onclick = e => {
    const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) * cv.width / r.width, my = (e.clientY - r.top) * cv.height / r.height;
    const x = (mx - ox) / (BS * sc) + base.ox, z = (my - oy) / (BS * sc) + base.oz;
    G.waypoint = G.waypoint && Math.hypot(G.waypoint.x - x, G.waypoint.z - z) < 30 ? null : { x, z };
    drawFullMap(cv);
  };
}
