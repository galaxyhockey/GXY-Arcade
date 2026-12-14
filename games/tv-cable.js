/* TV Battles: Cable Boom (XP Store DLC). Run national cable networks alongside your broadcast network, 1980 to 2010.
   Each week of the season moves the cable calendar forward 6 months. Launch genre channels, sign carriage deals with
   cable operators, read the cable guide, and build a multi-network portfolio.
   Loaded after the main script and gxy.js; uses G, GENRES, finishWeek, refreshHUD, showModal, closeModal, toast, money, esc. */
(function(){
  const owned = !!(window.GXY && GXY.wallet().owned['cable-boom']) || !!sessionStorage.dlc_test;
  const bar = document.querySelector('[onclick="openDeals()"]');
  if(!bar) return;
  if(!owned){ bar.insertAdjacentHTML('afterend', ` <a class="btn sm" href="../store.html" title="XP Store DLC: national cable networks from 1980 to 2010">📡 Cable Boom</a>`); return; }
  bar.insertAdjacentHTML('afterend', ` <button class="btn sm" onclick="cbOpen()">📡 Cable</button>`);

  // genre heat by era: how hot a channel type is (1 = normal)
  const HEAT = { news:[.8, 1.4, 1.5, 1.3], sports:[1.2, 1.3, 1.4, 1.5], movie:[1.5, 1.2, 1, .8], kids:[1, 1.4, 1.3, 1.1], reality:[.4, .7, 1.5, 1.4],
    documentary:[.9, 1.1, 1.3, 1], sitcom:[.8, 1, 1.1, .9], drama:[.7, .9, 1.1, 1.5], talk:[1, 1.1, 1, .9], gameshow:[.9, 1, .9, .8] };
  const MUSIC = { name:'Music Videos', emoji:'🎸', heat:[1.6, 1.4, .9, .5] };
  const OPS = [['Coastline Cable', 9], ['Heartland Cablevision', 7], ['Metro Systems', 12], ['Sunbelt Cable', 8], ['Northern Wire', 5], ['Satellite One', 10]]; // millions of homes by 2010
  const RIVALS = ['ScreenMax', 'Sportsline 24', 'NewsWire', 'Toon Town TV', 'Hitbox', 'Lifestyle Plus', 'HistoryVault', 'Comedy Corner'];
  const era = y => y < 1988 ? 0 : y < 1996 ? 1 : y < 2004 ? 2 : 3;
  const heat = (g, y) => (g === 'music' ? MUSIC.heat : HEAT[g] || [1, 1, 1, 1])[era(y)];
  const gname = g => g === 'music' ? MUSIC.emoji + ' ' + MUSIC.name : GENRES[g].emoji + ' ' + GENRES[g].name;
  const cs = () => G.cable || (G.cable = { y:1980, nets:[], hist:0, rivals:RIVALS.slice(0, 2) });
  const year = c => Math.floor(c.y);
  // homes wired for cable: 15M in 1980 growing to 70M by 2000
  const wired = y => Math.round(15 + Math.min(55, (y - 1980) * 2.75));
  const opHomes = (op, y) => +(op[1] * wired(y) / 70).toFixed(1);

  window.cbLaunch = function(g){ const c = cs(), cost = 250000 + c.nets.length * 150000;
    if(G.cash < cost) return toast('Not enough cash to launch a channel.');
    const name = prompt('Name your new cable channel:', (G.netName.split(' ')[0] + ' ' + (g === 'music' ? 'Music' : GENRES[g].name)).slice(0, 24)); if(!name) return;
    G.cash -= cost; c.nets.push({ name:name.slice(0, 24), g, q:50, deals:{}, ch:20 + c.nets.length * 7 + Math.floor(Math.random() * 5), since:year(c) });
    toast('📡 ' + name + ' is on the air!'); refreshHUD(); cbOpen(); };
  window.cbDeal = function(n, o){ const c = cs(), net = c.nets[n], op = OPS[o], fee = Math.round(opHomes(op, year(c)) * 60000);
    if(G.cash < fee) return toast('Not enough cash for the carriage deal.');
    G.cash -= fee; net.deals[o] = 1; toast(`🤝 ${op[0]} now carries ${net.name}.`); refreshHUD(); cbOpen(); };
  window.cbInvest = function(n){ const net = cs().nets[n]; if(G.cash < 120000 || net.q >= 100) return; G.cash -= 120000; net.q = Math.min(100, net.q + 10); refreshHUD(); cbOpen(); };
  window.cbSell = function(n){ const c = cs(), net = c.nets[n], v = Math.round(netWorth(net, year(c)));
    if(!confirm(`Sell ${net.name} for ${money(v)}?`)) return; G.cash += v; c.nets.splice(n, 1); refreshHUD(); cbOpen(); };
  const subs = (net, y) => Object.keys(net.deals).reduce((s, o) => s + opHomes(OPS[o], y), 0);
  // weekly income (half a year of cable time): $0.012 per home per week of fees + ads, scaled by quality and genre heat
  const income = (net, y) => Math.round(subs(net, y) * 1e6 * .012 * (net.q / 60) * heat(net.g, y)) - 25000;
  const netWorth = (net, y) => Math.max(100000, income(net, y) * 40);

  window.cbOpen = function(){ const c = cs(), y = year(c), owned = c.nets.length;
    const genres = ['music', ...Object.keys(GENRES)];
    const guide = [...c.nets.map(n => ({ ch:n.ch, name:n.name, g:n.g, mine:1 })), ...c.rivals.map((r, i) => ({ ch:30 + i * 6, name:r }))].sort((a, b) => a.ch - b.ch);
    showModal(`<h2>📡 Cable Boom · ${y}</h2><p class="dim">${wired(y)}M homes wired for cable. Each week of your season moves cable time ahead 6 months (to 2010).</p>
      <h3 style="margin-top:12px">📺 Cable guide</h3><div style="font-family:monospace;background:#0a1a3a;color:#7dd3fc;padding:8px;border-radius:6px;max-height:140px;overflow:auto">${guide.map(e => `<div${e.mine ? ' style="color:#fde047"' : ''}>CH ${String(e.ch).padStart(3, ' ')}  ${esc(e.name)}${e.mine ? '  ★' : ''}</div>`).join('')}</div>
      <h3 style="margin-top:12px">Your networks (${owned})</h3>${c.nets.map((n, i) => `<div style="border:1px solid #334;border-radius:8px;padding:8px;margin:6px 0">
        <b>${esc(n.name)}</b> · ${gname(n.g)} · CH ${n.ch} · quality ${n.q} · genre heat ${heat(n.g, y).toFixed(1)}×<br>${subs(n, y).toFixed(1)}M subscribers · ${money(income(n, y))}/week
        <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px">${OPS.map((op, o) => n.deals[o] ? `<span class="btn sm" style="opacity:.6">✓ ${op[0]}</span>` : `<button class="btn sm" onclick="cbDeal(${i},${o})">🤝 ${op[0]} · ${money(Math.round(opHomes(op, y) * 60000))}</button>`).join('')}
        <button class="btn sm" onclick="cbInvest(${i})">🎬 Better shows $120K</button><button class="btn sm" onclick="cbSell(${i})">💰 Sell</button></div></div>`).join('') || '<p class="dim">No cable channels yet.</p>'}
      <h3 style="margin-top:12px">Launch a channel · ${money(250000 + owned * 150000)}</h3><div style="display:flex;flex-wrap:wrap;gap:4px">${genres.map(g => `<button class="btn sm" onclick="cbLaunch('${g}')">${gname(g)} ${heat(g, y) >= 1.3 ? '🔥' : ''}</button>`).join('')}</div>
      <p class="dim" style="margin-top:8px">🔥 = hot genre this era. Cable history so far: ${money(c.hist)} earned.</p>
      <button class="btn" style="margin-top:10px" onclick="window._allowClose=true;closeModal()">Close</button>`); };

  const _fw = finishWeek;
  window.finishWeek = finishWeek = function(){
    const c = cs();
    if(c.y < 2010){ const y = year(c); let tot = 0; c.nets.forEach(n => tot += income(n, y)); G.cash += tot; c.hist += tot;
      c.y += .5; const ny = year(c);
      if(ny !== y && c.rivals.length < RIVALS.length && ny % 3 === 0) c.rivals.push(RIVALS[c.rivals.length]);
      if(ny !== y && window.GXY) GXY.event('tv-battles', 'cable', c.nets.length);
      if(tot) toast(`📡 Cable networks: ${tot >= 0 ? '+' : ''}${money(tot)} this week.`); }
    return _fw.apply(this, arguments);
  };
})();
