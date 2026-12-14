/* Supermarket Wars Quick Play: walk-in store view (Grand Opening part 7).
   Reuses smw-store.js with a small shim: a G-like object that points at Quick Play's state S, so the layout lives in S.sv
   and is saved with the game. The layout multiplies your store's draw in the Quick Play market sim. */
(function(){
const store = () => ({ id:'qp', name:S.you.name, town:'', metro:'', capacity:S.you.capacity || 1400, lastRev:(S.lastResult && S.lastResult.you && S.lastResult.you.revenue) || 40000 });
let cur = null;
window.G = {
  get stores(){ if(!cur || cur.capacity !== (S.you.capacity || 1400)) cur = store(); cur.name = S.you.name; return [cur]; },
  get cash(){ return S.cash; }, set cash(v){ S.cash = v; },
  get sv(){ return S.sv; }, set sv(v){ S.sv = v; },
};
window.refreshHUD = () => { try{ render(); }catch(e){} };
window.switchTab = () => {};
const _attr = attractiveness;
attractiveness = function(st, cat){
  const a = _attr(st, cat);
  if(S && st === S.you && window.SMW_STORE && S.sv && S.sv.qp){ const v = S.sv.qp; v.auto = true; v.clean = 1; v.stock = 1; return a * SMW_STORE.analyze(G.stores[0]).m; }
  return a;
};
const btn = document.createElement('button');
btn.className = 'btn'; btn.textContent = '🏪 Walk in'; btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:60;display:none';
btn.onclick = () => smwWalkIn('qp');
document.body.appendChild(btn);
setInterval(() => { const g = document.getElementById('stats'); btn.style.display = S && !S.gameover && g && g.offsetParent ? '' : 'none'; }, 700);
})();
