/* Airport Empire: Storm Season (XP Store DLC). Weather-disruption scenarios with recovery goals.
   Loaded after airport-empire.html's main script and gxy.js; uses its globals (S, WX, UPGRADES, PANELS, render, save, load, endDay, rollWeather, log, fmt, onTime, tab). */
(function(){
  const ID = 'storm-season', owned = () => !!(window.GXY && GXY.wallet().owned[ID]) || !!sessionStorage.dlc_test;
  // new severe weather (only appears in scenarios)
  Object.assign(WX, {
    hurricane:{ icon:'🌀', name:'Hurricane', cap:0, fix:'hardened', fixCap:.15 },
    blizzard:{ icon:'❄️', name:'Blizzard', cap:.12, fix:'plows', fixCap:.5 },
    groundstop:{ icon:'🛑', name:'ATC ground stop', cap:.25, fix:'iroc', fixCap:.45 },
    ice:{ icon:'🧊', name:'Ice storm', cap:.2, fix:'deice', fixCap:.55 },
  });
  const NEW_UP = [
    { id:'hardened', name:'Storm-hardened terminal', icon:'🏚️', cost:2200000, desc:'Storm Season: survive hurricanes with far less damage and reopen faster.' },
    { id:'plows', name:'Snow plow brigade', icon:'🚜', cost:1100000, desc:'Storm Season: keep a runway open through blizzards.' },
    { id:'iroc', name:'Irregular Ops Center', icon:'🖥️', cost:1400000, desc:'Storm Season: rebook passengers fast; on-time recovers quicker after any disruption.' },
  ];
  if(owned()) NEW_UP.forEach(u => { if(!UPGRADES.some(x => x.id === u.id)) UPGRADES.push(u); });

  const SCN = [
    { id:'hurricane', name:'Gulf Hurricane', icon:'🌀', days:21, cash:5000000, desc:'A major hurricane is forecast to make landfall in week two. Prepare, ride it out, and recover.',
      fx:d => d >= 8 && d <= 10 ? 'hurricane' : d === 7 || d === 11 ? 'storm' : null, goal:{ cash:4000000, ot:.7, keep:true } },
    { id:'blizzard', name:'Lake-Effect Blizzard', icon:'❄️', days:21, cash:4500000, desc:'Back-to-back blizzards bury the region. Keep flying and keep your airlines.',
      fx:d => [4, 5, 6, 12, 13].includes(d) ? 'blizzard' : [3, 7, 11, 14].includes(d) ? 'snow' : null, goal:{ cash:3500000, ot:.65, keep:true } },
    { id:'thunder', name:'Summer Storm Week', icon:'⛈️', days:14, cash:4000000, desc:'Pop-up thunderstorms every afternoon. Every airline is watching your on-time rate.',
      fx:d => d % 2 ? 'storm' : d % 5 === 0 ? 'groundstop' : null, goal:{ cash:4200000, ot:.75, keep:true } },
    { id:'gridlock', name:'Ground Stop Gridlock', icon:'🛑', days:14, cash:3500000, desc:'Nationwide ATC ground stops cascade into your airport. Recover faster than the rivals.',
      fx:d => [2, 3, 6, 9, 10].includes(d) ? 'groundstop' : null, goal:{ cash:3200000, ot:.7, rep:50 } },
    { id:'ice', name:'Polar Vortex', icon:'🧊', days:21, cash:5000000, desc:'Record cold, ice storms and frozen fuel lines. Survive three weeks of winter.',
      fx:d => [3, 4, 10, 11, 17].includes(d) ? 'ice' : [5, 12, 18].includes(d) ? 'blizzard' : d % 3 === 0 ? 'snow' : null, goal:{ cash:4000000, ot:.6, keep:true } },
  ];
  const best = () => { try{ return JSON.parse(localStorage.getItem('ae_storm_best')) || {}; }catch(e){ return {}; } };

  // scenario saves go to their own slot so the main airport is untouched
  const _save = save;
  window.save = save = function(){ if(S && S.scn){ try{ localStorage.setItem('ae_storm', JSON.stringify(S)); }catch(e){} return; } _save(); };
  const _roll = rollWeather;
  window.rollWeather = rollWeather = function(){ if(S && S.scn){ const f = SCN.find(x => x.id === S.scn.id).fx(S.day - S.scn.start + 1); if(f) return f; let w = _roll(); if(['snow', 'fog'].includes(w) && ['hurricane', 'thunder', 'gridlock'].includes(S.scn.id)) w = 'rain'; return w === 'storm' && Math.random() < .5 ? 'rain' : w; } return _roll(); };
  const _end = endDay;
  window.endDay = endDay = function(silent){
    if(S && S.scn && WX[S.wx].cap < .3){ const dmg = S.wx === 'hurricane' ? (S.up.hardened ? 150000 : 900000) : 120000; S.cash -= dmg; log(`${WX[S.wx].icon} ${WX[S.wx].name} damage and overtime: ${fmt(dmg)}.`); }
    if(S && S.scn && S.up.iroc && S.ot.length) S.ot[S.ot.length - 1] = Math.min(1, S.ot[S.ot.length - 1] + .12);
    _end(silent);
    if(S && S.scn && S.day - S.scn.start >= S.scn.days) finish();
  };
  function start(id){
    const sc = SCN.find(x => x.id === id);
    load(); const base = JSON.parse(JSON.stringify(S));
    S = Object.assign(base, { cash:sc.cash, log:[], ot:[], scn:{ id, start:base.day, days:sc.days, airlines:Object.keys(base.contracts).length }, wx:sc.fx(1) || 'clear', last:null });
    log(`${sc.icon} <b>${sc.name}</b> begins. ${sc.desc}`); save(); tab = 'build'; render();
  }
  function finish(){
    const sc = SCN.find(x => x.id === S.scn.id), g = sc.goal, ot = onTime(), kept = Object.keys(S.contracts).length >= S.scn.airlines;
    const checks = [[`Cash at least ${fmt(g.cash)}`, S.cash >= g.cash], [`On-time at least ${Math.round(g.ot * 100)}%`, ot >= g.ot], ...(g.keep ? [['No airline left you', kept]] : []), ...(g.rep ? [[`Reputation at least ${g.rep}`, S.rep >= g.rep]] : [])];
    const stars = checks.filter(c => c[1]).length, b = best(); b[sc.id] = Math.max(b[sc.id] || 0, stars); localStorage.setItem('ae_storm_best', JSON.stringify(b));
    if(window.GXY && stars === checks.length) GXY.event('airport-empire', 'storms');
    const res = { name:sc.name, checks, stars, of:checks.length };
    localStorage.removeItem('ae_storm'); load(); S.stormResult = res; render();
  }
  window.stormStart = start;
  window.stormQuit = () => { localStorage.removeItem('ae_storm'); load(); render(); };

  PANELS.storm = () => {
    if(!owned()) return `<h3>🌀 Storm Season · XP Store DLC</h3><p class="dim">Hurricanes, blizzards, ice storms and ATC ground stops: five scenarios with recovery goals, four new severe-weather types and three new upgrades (storm-hardened terminal, snow plow brigade, Irregular Ops Center).</p><a class="tool" href="../store.html" style="display:inline-block;margin-top:8px;text-decoration:none">🛒 Get it in the XP Store</a>`;
    const r = S.stormResult; let h = r ? `<div class="card" style="margin-bottom:10px"><h3>${r.stars === r.of ? '🏆' : '📋'} ${r.name}: ${r.stars}/${r.of} goals</h3>${r.checks.map(c => `<p>${c[1] ? '✅' : '❌'} ${c[0]}</p>`).join('')}</div>` : '';
    if(S.scn){ const sc = SCN.find(x => x.id === S.scn.id), d = S.day - S.scn.start + 1, fc = [0, 1, 2, 3, 4].map(i => sc.fx(d + i)).map((w, i) => `<span class="pill">Day ${d + i}: ${w ? WX[w].icon + ' ' + WX[w].name : '🌤️ Normal'}</span>`).join(' ');
      return h + `<h3>${sc.icon} ${sc.name} · day ${Math.min(d, sc.days)} of ${sc.days}</h3><p class="dim">${sc.desc}</p><p style="margin:8px 0">Forecast: ${fc}</p>
        <p>Goals: cash ≥ ${fmt(sc.goal.cash)} · on-time ≥ ${Math.round(sc.goal.ot * 100)}%${sc.goal.keep ? ' · keep every airline' : ''}${sc.goal.rep ? ` · reputation ≥ ${sc.goal.rep}` : ''}</p>
        <p class="dim">Tip: buy Storm Season upgrades in 🏗️ Build before the bad days hit. Your main airport is saved separately.</p><button class="tool" onclick="stormQuit()">✖ Abandon scenario</button>`; }
    const b = best();
    return h + `<h3>🌀 Storm Season scenarios</h3><p class="dim">Each scenario starts from a copy of your airport. Your real save is untouched.</p>` + SCN.map(sc => `<div class="card" style="margin:8px 0;padding:10px"><b>${sc.icon} ${sc.name}</b> <span class="dim">· ${sc.days} days · best ${'⭐'.repeat(b[sc.id] || 0) || 'not played'}</span><p class="dim">${sc.desc}</p><button class="tool" onclick="stormStart('${sc.id}')">Start</button></div>`).join('');
  };
  const _render = render;
  window.render = render = function(){
    _render(); const t = document.getElementById('tabs');
    if(t) t.insertAdjacentHTML('beforeend', `<button class="${tab === 'storm' ? 'on' : ''}" onclick="tab='storm';render()">🌀 Storm Season${S.scn ? ' (live)' : ''}</button>`);
  };
  // resume an unfinished scenario
  try{ const sv = JSON.parse(localStorage.getItem('ae_storm')); if(sv && sv.scn && owned()){ S = sv; tab = 'storm'; } }catch(e){}
  render();
})();
