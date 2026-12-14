/* Supermarket Wars: Disaster Pack (XP Store DLC). Supply disruptions and emergencies with a choice each time.
   Loaded after smw-*.js and gxy.js. Uses G, DEPTS, smwRunWeek, showModal, closeModal, toast, money. State: G.dis. */
(function(){
  const owned = () => !!(window.GXY && GXY.wallet().owned['disaster-pack']) || !!sessionStorage.dlc_test;
  const fmt = n => (window.money ? money(n) : '$' + Math.round(n).toLocaleString());
  const scale = () => Math.max(1, G.stores.length);
  const emp = () => G.emp || (G.emp = { supply:{}, short:{}, stocks:{ own:{}, price:{}, hist:{} }, news:[], goal:null, won:false });
  const short = (n, wk) => { const d = DEPTS.slice().sort(() => Math.random() - .5).slice(0, n); d.forEach(x => emp().short[x] = Math.max(emp().short[x] || 0, wk)); return d.map(x => x.slice(2)).join(', '); };
  const sat = d => G.stores.forEach(s => { if(s.sat) s.sat = Math.max(1, Math.min(5, s.sat + d)); });
  const EV = [
    { icon:'🌀', t:'Hurricane warning', d:'A hurricane is headed for your home metro.', a:['Board up and stock generators', () => { const c = 6000 * scale(); G.cash -= c; return `Prep cost ${fmt(c)}. Stores reopen fast.`; }],
      b:['Stay open and hope', () => Math.random() < .5 ? 'It turned out to sea. Lucky.' : (() => { const c = 20000 * scale(); G.cash -= c; sat(-.4); short(3, 3); return `Flooding and closures cost ${fmt(c)}.`; })()] },
    { icon:'🚚', t:'Trucker strike', d:'Drivers walk out across the region. Deliveries are stalled.', a:['Pay premium freight', () => { const c = 5000 * scale(); G.cash -= c; return `Air freight bill: ${fmt(c)}. Shelves stay full.`; }],
      b:['Wait it out', () => `Shortages hit: ${short(3, 3)}.`] },
    { icon:'🥩', t:'Product recall', d:'A supplier recalls ground beef that may be contaminated.', a:['Pull everything today', () => { const c = 3000 * scale(); G.cash -= c; sat(.2); return `Recall cost ${fmt(c)}. Shoppers trust you more.`; }],
      b:['Quietly pull the bad lot', () => Math.random() < .4 ? (sat(-.6), 'A reporter found out. Ratings drop hard.') : 'Nobody noticed.'] },
    { icon:'⚡', t:'Grid failure in a heat wave', d:'Rolling blackouts threaten your freezers.', a:['Rent generators', () => { const c = 4000 * scale(); G.cash -= c; return `Generators: ${fmt(c)}. Nothing spoiled.`; }],
      b:['Ride it out', () => { const c = 9000 * scale(); G.cash -= c; short(2, 2); return `Spoiled stock: ${fmt(c)}.`; }] },
    { icon:'💻', t:'Ransomware attack', d:'Your checkout and ordering systems are locked.', a:['Hire a recovery firm', () => { const c = 7000 * scale(); G.cash -= c; return `Systems back in a day. Cost ${fmt(c)}.`; }],
      b:['Rebuild in-house', () => { short(2, 2); sat(-.3); return 'A slow week: lines out the door and empty shelves.'; }] },
    { icon:'🌊', t:'Warehouse flood', d:'Your main distribution center took on water.', a:['Lease a backup warehouse', () => { const c = 8000 * scale(); G.cash -= c; return `Backup lease: ${fmt(c)}.`; }],
      b:['Repair and reroute', () => `Shortages: ${short(4, 2)}.`] },
    { icon:'🦠', t:'Flu wave', d:'Half your staff called in sick this week.', a:['Pay overtime and temps', () => { const c = 3500 * scale(); G.cash -= c; return `Labor cost ${fmt(c)}.`; }],
      b:['Cut hours', () => { sat(-.3); return 'Shorter hours annoy shoppers.'; }] },
    { icon:'🚢', t:'Port backlog', d:'Imported goods are stuck offshore.', a:['Switch to local suppliers', () => { const c = 4500 * scale(); G.cash -= c; return `Local premium: ${fmt(c)}.`; }],
      b:['Wait for the ships', () => `Shortages: ${short(2, 4)}.`] },
    { icon:'🧑‍⚕️', t:'Surprise health inspection', d:'A health inspector is visiting one of your stores tomorrow. The letter grade goes on the front door.', a:['Deep clean overnight', () => { const c = 2500 * scale(); G.cash -= c; sat(.15); return `Cleaning crews: ${fmt(c)}. Grade A on the door!`; }],
      b:['Business as usual', () => { const s = G.stores[Math.floor(Math.random() * G.stores.length)], v = window.SMW_STORE ? SMW_STORE.SV(s) : { clean:.8, stock:.8 }, q = v.clean * .7 + v.stock * .3, g = q > .85 ? 'A' : q > .6 ? 'B' : 'C';
        s.reputation = Math.max(.7, Math.min(1.3, (s.reputation || 1) + (g === 'A' ? .02 : g === 'B' ? -.01 : -.05))); if(g === 'C') sat(-.3); return `${s.town} got a grade ${g}${g === 'C' ? '. Shoppers saw it on the door.' : '.'}`; }] },
    { icon:'🔌', t:'Store power outage', d:'A transformer blew next to one of your stores. The freezers are warming up.', a:['Rent a generator truck', () => { const c = 3000 + 600 * scale(); G.cash -= c; return `Generator truck: ${fmt(c)}. Ice cream saved.`; }],
      b:['Close and wait for the utility', () => { const s = G.stores[Math.floor(Math.random() * G.stores.length)]; if(window.SMW_STORE){ const v = SMW_STORE.SV(s); v.stock = Math.max(0, v.stock - .5); } const c = 6000; G.cash -= c; return `${s.town} lost ${fmt(c)} in frozen food and closed for a day.`; }] },
    { icon:'🕵️', t:'Shoplifting ring', d:'An organized ring is hitting your stores for razors, baby formula and medicine.', a:['Hire security and lock cases', () => { const c = 2000 * scale(); G.cash -= c; sat(-.05); return `Security: ${fmt(c)}. The ring moved on.`; }],
      b:['Ignore it', () => { const c = 3500 * scale(); G.cash -= c; return `Stolen goods cost ${fmt(c)} before they moved on.`; }] },
    { icon:'🌧️', t:'Roof leak in a storm', d:'Water is dripping into the cereal aisle.', a:['Emergency roofer tonight', () => { const c = 5000; G.cash -= c; return `Roof patched for ${fmt(c)}.`; }],
      b:['Buckets and a tarp', () => { const s = G.stores[Math.floor(Math.random() * G.stores.length)]; if(window.SMW_STORE){ const v = SMW_STORE.SV(s); v.clean = Math.max(0, v.clean - .4); } sat(-.15); return `${s.town} looks rough. Shoppers noticed the buckets.`; }] } ];

  // setup toggle
  const wrap = document.querySelector('#scr-setup .wrap');
  if(wrap){ const f = wrap.querySelector('.field');
    f.insertAdjacentHTML('afterend', owned() ? `<label class="field" style="max-width:420px;display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="disOn" checked style="width:auto"> 🌪️ <b>Disaster Pack:</b> emergencies and supply disruptions</label>`
      : `<p style="max-width:420px;color:var(--dim);font-size:13px">🌪️ <b>Disaster Pack</b> (XP Store DLC): hurricanes, strikes, health inspections, outages, shoplifting and more, each with a tough choice. <a href="../store.html" style="color:inherit">Get it in the XP Store</a></p>`); }

  window.disPick = function(i, side){
    const e = EV[i], msg = e[side][1](); closeModal('modal');
    G.dis.log.unshift(`${e.icon} ${e.t}: ${msg}`); G.dis.log.length = Math.min(G.dis.log.length, 12);
    if(emp().news){ emp().news.unshift(`${e.icon} ${e.t}: ${msg}`); emp().news.length = Math.min(emp().news.length, 10); }
    toast(`${e.icon} ${msg}`); if(window.refreshHUD) refreshHUD();
  };
  const _run = window.smwRunWeek;
  window.smwRunWeek = function(){
    const r = _run.apply(this, arguments);
    if(!r || !G || !owned()) return r;
    if(!G.dis){ const box = document.getElementById('disOn'); G.dis = { on:G.week === 1 && G.stores.length <= 1 && box ? box.checked : true, next:G.week + 6, log:[] }; }
    const D = G.dis, wk = G.year * 52 + G.week; if(!D.on) return r;
    if(!D.at) D.at = wk + 6;
    if(wk >= D.at){ D.at = wk + 8 + Math.floor(Math.random() * 8); const i = Math.floor(Math.random() * EV.length), e = EV[i];
      showModal(`<h2>${e.icon} ${e.t}</h2><p style="margin:8px 0 14px">${e.d}</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="disPick(${i},'a')">${e.a[0]}</button><button class="btn ghost" onclick="disPick(${i},'b')">${e.b[0]}</button></div>`); }
    return r;
  };
})();
