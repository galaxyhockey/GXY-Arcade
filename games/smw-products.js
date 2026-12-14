/* Supermarket Wars: Grand Opening, part 2. Real products.
   A chain-wide shelf list of real brands: choose what to carry (popular brands pull shoppers, high-margin ones pay
   more), 3 end caps (brands pay a slotting fee, or feature a hot product for traffic), a brand deal of the week,
   weekly hot products, and product recalls you must pull in time. Hooks GXY_ENGINE.simTown. State: G.pr. */
(function(){
const ev = (t, v) => { try{ if(window.GXY) GXY.event('supermarket-wars', t, v); }catch(e){} };
const P = [ // [dept, brand product, popularity 1-5, margin multiplier]
  ['🥦 Produce','Dole Bananas',5,.95],['🥦 Produce','Chiquita Bananas',4,.95],['🥦 Produce','Driscoll’s Strawberries',4,1.05],['🥦 Produce','Fresh Express Salad',3,1.1],['🥦 Produce','Sunkist Oranges',3,1],['🥦 Produce','Green Giant Veggies',3,1],['🥦 Produce','Cuties Mandarins',4,1.05],
  ['🥩 Meat','Tyson Chicken',5,.95],['🥩 Meat','Oscar Mayer',4,1],['🥩 Meat','Ball Park Franks',4,1],['🥩 Meat','Hormel Bacon',4,1.05],['🥩 Meat','Johnsonville Brats',3,1.05],['🥩 Meat','Jimmy Dean Sausage',3,1],['🥩 Meat','Perdue Chicken',3,.95],
  ['🥛 Dairy','Kraft Singles',4,1],['🥛 Dairy','Land O’Lakes Butter',4,1],['🥛 Dairy','Chobani Yogurt',4,1.05],['🥛 Dairy','Yoplait',3,1],['🥛 Dairy','Philadelphia Cream Cheese',4,1.05],['🥛 Dairy','Tillamook Cheese',3,1.1],['🥛 Dairy','Fairlife Milk',3,1.1],
  ['🥖 Bakery','Wonder Bread',4,.95],['🥖 Bakery','Sara Lee',3,1],['🥖 Bakery','Thomas’ English Muffins',3,1.05],['🥖 Bakery','Little Debbie',5,1.05],['🥖 Bakery','Hostess Twinkies',4,1.05],['🥖 Bakery','Entenmann’s',3,1.1],['🥖 Bakery','King’s Hawaiian',4,1.1],
  ['🍿 Snacks','Doritos',5,1.1],['🍿 Snacks','Lay’s',5,1.05],['🍿 Snacks','Cheetos',4,1.1],['🍿 Snacks','Oreo',5,1.05],['🍿 Snacks','Pringles',4,1.05],['🍿 Snacks','Goldfish',4,1],['🍿 Snacks','Ritz Crackers',3,1],['🍿 Snacks','Pop-Tarts',4,1.05],
  ['🧊 Frozen','DiGiorno Pizza',4,1.05],['🧊 Frozen','Totino’s Pizza Rolls',4,1.1],['🧊 Frozen','Eggo Waffles',4,1],['🧊 Frozen','Ben & Jerry’s',4,1.15],['🧊 Frozen','Hot Pockets',4,1.05],['🧊 Frozen','Stouffer’s',3,1],['🧊 Frozen','Bagel Bites',3,1.05],
  ['🥤 Beverages','Coca-Cola',5,1.05],['🥤 Beverages','Pepsi',5,1.05],['🥤 Beverages','Gatorade',4,1.1],['🥤 Beverages','Mountain Dew',4,1.05],['🥤 Beverages','Dr Pepper',4,1.05],['🥤 Beverages','Tropicana',3,1],['🥤 Beverages','Folgers Coffee',3,1],['🥤 Beverages','Red Bull',4,1.15],
  ['🧻 Household','Charmin',5,1],['🧻 Household','Bounty',5,1],['🧻 Household','Tide',5,1.05],['🧻 Household','Clorox',4,1.05],['🧻 Household','Dawn Dish Soap',4,1],['🧻 Household','Glad Trash Bags',3,1.05],['🧻 Household','Ziploc',3,1.05],
].map(([dept, n, pop, mg], i) => ({ id:'p' + i, dept, n, pop, mg }));
const FEE = 150;                                         // per store per week, paid by a brand for a plain end cap
const fmt = n => (window.money ? money(n) : '$' + Math.round(n).toLocaleString());
const R = () => {
  if(!G.pr) G.pr = { drop:{}, caps:[], deal:null, hot:[], recall:null, wk:null, log:[] };
  if(!G.pr.hot.length) G.pr.hot = pickHot();
  return G.pr;
};
const pickHot = () => P.slice().sort(() => Math.random() - .5).slice(0, 3).map(p => p.id);
const byId = id => P.find(p => p.id === id);
const carried = () => { const r = R(); return P.filter(p => !r.drop[p.id]); };
const nStores = () => Math.max(1, G.stores.length);

function effects(){
  const r = R(), c = carried(), totPop = P.reduce((a, p) => a + p.pop, 0);
  const popShare = c.reduce((a, p) => a + p.pop, 0) / totPop;
  const avgMg = c.length ? c.reduce((a, p) => a + p.mg * p.pop, 0) / c.reduce((a, p) => a + p.pop, 0) : 1;
  const baseMg = P.reduce((a, p) => a + p.mg * p.pop, 0) / totPop;
  let demand = 0.78 + 0.22 * popShare, margin = avgMg / baseMg, fee = 0;
  r.caps.forEach(id => { if(r.drop[id]) return; if(r.hot.includes(id)) demand *= 1.03; else { demand *= 1.008; fee += FEE * nStores(); } });
  if(r.deal && !r.drop[r.deal]){ demand *= r.hot.includes(r.deal) ? 1.04 : 1.02; margin *= .985; }
  if(r.recall && !r.recall.pulled && !r.drop[r.recall.id]) demand *= .97;
  return { demand, margin, fee, popShare };
}
window.SMW_PRODUCTS = {
  P, carried,
  pick(dept){ const c = carried().filter(p => p.dept === dept); return c.length ? c[(Math.random() * c.length) | 0].n : null; },
  missingFav(dept){ const r = R(); const fav = P.filter(p => p.dept === dept && p.pop >= 5 && r.drop[p.id]); return fav.length ? fav[0].n : null; },
};

/* ---------- weekly tick ---------- */
function weekTick(){
  const r = R(), wk = G.year + '/' + G.week;
  if(r.wk === wk) return; r.wk = wk;
  // last week's recall: pulled or not?
  if(r.recall){
    if(!r.recall.pulled && !r.drop[r.recall.id]){
      const fine = 20000 + 2500 * nStores(); G.cash -= fine;
      G.stores.forEach(s => { s.reputation = Math.max(.7, (s.reputation || 1) - .05); });
      news(`⚠️ You kept selling recalled ${byId(r.recall.id).n}. Fined ${fmt(fine)}, and shoppers trust you less.`);
    } else news(`✅ The ${byId(r.recall.id).n} recall is over.`);
    r.recall = null;
  }
  r.hot = pickHot();
  if(r.deal) r.deal = null;
  if(Math.random() < .05){ const p = carried()[(Math.random() * carried().length) | 0]; if(p){ r.recall = { id:p.id, pulled:false }; news(`🚨 RECALL: ${p.n}. Pull it from your shelves this week (Products tab).`); setTimeout(() => toast(`🚨 Recall: ${p.n}! Pull it in the Products tab`), 600); } }
}
function news(t){ const r = R(); r.log.unshift({ t, wk:'Y' + G.year + ' W' + G.week }); r.log = r.log.slice(0, 12); }

const E = window.GXY_ENGINE, _sim = E.simTown;
E.simTown = function(){
  const res = _sim.apply(this, arguments);
  if(typeof G === 'undefined' || !G || !G.stores) return res;
  weekTick();
  const ef = effects();
  res.forEach(x => {
    if(x.store.isRival || !G.stores.includes(x.store)) return;
    const m = ef.demand, g0 = x.grossProfit;
    x.revenue *= m; x.grossProfit = g0 * m * ef.margin; x.net += x.grossProfit - g0 + ef.fee / nStores();
  });
  return res;
};

/* ---------- Products tab ---------- */
function render(){
  const r = R(), ef = effects(), pane = document.getElementById('pane-products'); if(!pane) return;
  const cap = id => r.caps.includes(id), hot = id => r.hot.includes(id);
  const depts = [...new Set(P.map(p => p.dept))];
  pane.innerHTML = `
    <div class="card" style="padding:14px;margin-bottom:12px">
      <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px">
        <div>🛒 Carrying <b>${carried().length}/${P.length}</b> brands</div>
        <div>👣 Shopper pull <b style="color:${ef.demand >= 1 ? '#2ecc71' : '#e74c3c'}">${ef.demand >= 1 ? '+' : ''}${((ef.demand - 1) * 100).toFixed(1)}%</b></div>
        <div>💵 Margin <b style="color:${ef.margin >= 1 ? '#2ecc71' : '#e74c3c'}">${ef.margin >= 1 ? '+' : ''}${((ef.margin - 1) * 100).toFixed(1)}%</b></div>
        <div>🏷️ End cap fees <b>${fmt(ef.fee)}/wk</b></div>
      </div>
      <div style="font-size:12px;color:var(--dim);margin-top:6px">Popular brands bring shoppers in. High-margin brands make more per sale. Changes apply to every store in your chain.</div>
      ${r.recall && !r.recall.pulled && !r.drop[r.recall.id] ? `<div style="margin-top:10px;padding:10px;border-radius:10px;background:#7f1d1d;color:#fff">🚨 <b>RECALL:</b> ${byId(r.recall.id).n}. Pull it now or face a fine next week. <button class="btn" onclick="smwPr('pull')">Pull it (${fmt(800 * nStores())})</button></div>` : ''}
      <div style="margin-top:10px;font-size:13px">🔥 Hot this week: ${r.hot.map(id => `<b>${byId(id).n}</b>`).join(', ')}</div>
      <div style="margin-top:4px;font-size:13px">🪧 End caps (${r.caps.length}/3): ${r.caps.map(id => byId(id).n).join(', ') || '<span style="color:var(--dim)">none. Tap 🪧 on a product</span>'}. Hot products on an end cap bring in shoppers; others earn a brand fee.</div>
      <div style="margin-top:4px;font-size:13px">💥 Deal of the week: ${r.deal ? `<b>${byId(r.deal).n}</b> 20% off` : '<span style="color:var(--dim)">none. Tap 💥 on a product</span>'}</div>
    </div>
    ${depts.map(d => `<div class="section-title" style="margin-top:10px">${d}</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px">
      ${P.filter(p => p.dept === d).map(p => { const on = !r.drop[p.id]; return `<div class="card" style="padding:8px 10px;display:flex;align-items:center;gap:6px;${on ? '' : 'opacity:.45'}">
        <div style="flex:1;min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${hot(p.id) ? '🔥 ' : ''}${p.n}</div><div style="font-size:11px;color:var(--dim)">${'★'.repeat(p.pop)} · margin ${p.mg > 1 ? '+' : ''}${Math.round((p.mg - 1) * 100)}%</div></div>
        <button class="prb" title="${on ? 'Stop carrying' : 'Carry'}" onclick="smwPr('t','${p.id}')">${on ? '✔' : '＋'}</button>
        ${on ? `<button class="prb" title="End cap" style="${cap(p.id) ? 'outline:2px solid #2ecc71' : ''}" onclick="smwPr('cap','${p.id}')">🪧</button><button class="prb" title="Deal of the week" style="${r.deal === p.id ? 'outline:2px solid #f59e0b' : ''}" onclick="smwPr('deal','${p.id}')">💥</button>` : ''}
      </div>`; }).join('')}</div>`).join('')}
    ${r.log.length ? `<div class="section-title" style="margin-top:14px">📰 Product news</div>${r.log.map(n => `<div style="font-size:13px;padding:3px 0"><span style="color:var(--dim)">${n.wk}</span> ${n.t}</div>`).join('')}` : ''}`;
}
window.smwPr = function(act, id){
  const r = R();
  if(act === 't'){ r.drop[id] = !r.drop[id]; if(r.drop[id]){ r.caps = r.caps.filter(x => x !== id); if(r.deal === id) r.deal = null; } }
  if(act === 'cap'){ if(r.caps.includes(id)) r.caps = r.caps.filter(x => x !== id); else if(r.caps.length < 3){ r.caps.push(id); ev('capsmax', r.caps.length); } else return toast('All 3 end caps are full. Tap one to remove it first.'); }
  if(act === 'deal'){ r.deal = r.deal === id ? null : id; if(r.deal) ev('deals'); }
  if(act === 'pull'){ const c = 800 * nStores(); if(G.cash < c) return toast('Not enough cash'); G.cash -= c; r.recall.pulled = true; ev('recall'); news(`🧺 You pulled ${byId(r.recall.id).n} from every shelf.`); refreshHUD(); }
  render();
};

/* add the tab */
function addTab(){
  const tabs = document.getElementById('gameTabs'); if(!tabs || document.querySelector('[data-tab="products"]')) return;
  const t = document.createElement('div'); t.className = 'tab'; t.dataset.tab = 'products'; t.textContent = '🥫 Products'; t.onclick = () => switchTab('products');
  const after = tabs.querySelector('[data-tab="stores"]'); after ? after.after(t) : tabs.appendChild(t);
  const pane = document.createElement('div'); pane.className = 'tabpane'; pane.id = 'pane-products';
  document.getElementById('pane-stores').after(pane);
}
addTab();
{ const st = document.createElement('style'); st.textContent = '.prb{all:unset;cursor:pointer;padding:5px 9px;border-radius:8px;background:rgba(255,255,255,.08);font-size:14px;line-height:1}.prb:hover{background:rgba(255,255,255,.16)}'; document.head.appendChild(st); }
const _st = window.switchTab;
window.switchTab = function(n){ _st(n); if(n === 'products') render(); };
})();
