/* GXY Trivia DLC packs (XP Store). Owners get the pack as a quiz set plus its special modes; everyone else gets a short preview.
   Loaded after gxy.js; uses trivia.html globals (SETS, cfg, G, startGame, nextTurn, shuffle, build, store, esc, app, home). */
(function(){
  const PACKS = [];
  const owned = id => !!(window.GXY && GXY.wallet().owned[id]) || !!sessionStorage.dlc_test;
  const D = { casual:1, fan:2, expert:3 };
  function addPack(p){
    const data = window[p.global]; if(!data) return;
    p.rows = data.records.map(r => [r.question, r.answer, r.acceptedAnswers || [], D[r.difficulty] || 2, r.id, r.show || '']);
    p.set = { id:'dlc:' + p.id, show:p.icon + ' ' + p.short, name:p.title, qs:p.rows };
    PACKS.push(p);
    if(owned(p.id) && !SETS.some(s => s.id === p.set.id)) SETS.push(p.set);
  }
  function fixedGame(p, rows, label){
    const name = store.get('tv_name', 'You');
    G = { mode:'unlimited', dlc:label, players:[{ name, score:0, streak:0, best:0, right:0, asked:0 }], turn:0, round:1, rounds:rows.length,
      fixed:rows.map(r => build(p.set, r)), sets:[p.set.id], facts:new Set() };
    nextTurn();
  }
  window.dlcPlay = function(id, mode){
    const p = PACKS.find(x => x.id === id); if(!p) return;
    if(mode === 'preview') return fixedGame(p, shuffle(p.rows.filter(r => r[3] === 1)).slice(0, 3), 'Preview');
    if(!owned(id)) return home();
    if(mode === 'marathon') return fixedGame(p, shuffle(p.rows.filter(r => r[3] === 3)).slice(0, 50), p.marathon);
    if(mode === 'showdown'){ cfg.sets = [p.set.id]; cfg.mode = 'versus'; while(cfg.players.length < 2) cfg.players.push('Player ' + (cfg.players.length + 1)); return startGame(); }
    if(mode === 'set'){ cfg.sets = [p.set.id]; return home(); }
  };
  const origHome = window.home;
  window.home = function(){
    origHome.apply(this, arguments);
    const first = document.querySelector('#app .card'); if(!first || !PACKS.length) return;
    first.insertAdjacentHTML('beforebegin', PACKS.map(p => owned(p.id) ? `<div class="card" style="border-color:#facc15"><h2>${p.icon} ${esc(p.title)} <span class="dim" style="font-size:.8rem">· DLC owned</span></h2>
      <div class="grid"><button class="tile" onclick="dlcPlay('${p.id}','marathon')"><div class="ic">🏃</div><b>${esc(p.marathon)}</b><span>50 expert questions, solo</span></button>
      <button class="tile" onclick="dlcPlay('${p.id}','showdown')"><div class="ic">⚔️</div><b>${esc(p.showdown)}</b><span>2–4 players · this pack only</span></button>
      <button class="tile" onclick="dlcPlay('${p.id}','set')"><div class="ic">🧠</div><b>Use in any mode</b><span>${p.rows.length} questions</span></button></div></div>`
      : `<div class="card"><h2>${p.icon} ${esc(p.title)} <span class="dim" style="font-size:.8rem">· XP Store DLC</span></h2><p class="dim">${esc(p.blurb)}</p>
      <div class="grid"><button class="tile" onclick="dlcPlay('${p.id}','preview')"><div class="ic">👀</div><b>Free preview</b><span>3 sample questions</span></button>
      <a class="tile" href="../store.html" style="text-decoration:none"><div class="ic">🛒</div><b>Get it in the XP Store</b><span>Unlocks every mode</span></a></div></div>`).join(''));
  };
  addPack({ id:'cartoon-classics', global:'CARTOON_CLASSICS', icon:'📺', short:'Cartoons', title:'Cartoon Classics', marathon:'Expert Marathon', showdown:'Cartoon Showdown',
    blurb:'Expert-level animated TV trivia: 200+ questions across 50 shows, an Expert Marathon and Cartoon Showdown.' });
  addPack({ id:'sports-legends', global:'SPORTS_LEGENDS', icon:'🏆', short:'Sports', title:'Sports Legends', marathon:'Legends Marathon', showdown:'Sports Showdown',
    blurb:'Sports trivia across football, basketball, baseball, hockey, soccer and the Olympics, in three difficulty tiers.' });
  if(window.GXY && GXY.onChange) GXY.onChange(() => { PACKS.forEach(p => { if(owned(p.id) && !SETS.some(s => s.id === p.set.id)) SETS.push(p.set); }); });
  if(!G) home();
})();
