/* YOUFL Football — Online 1v1 (2D play-calling). Built on sports-online.js (GXYNet).
   The host's browser runs the real Play Now game (PN). Each snap, both players call a play:
   the offense picks a play, the defense picks a call; the host resolves it and mirrors the game to the guest.
   Uses the page's PN, OFF_PLAYS, startPlayNow, renderPN, pnPlay, pnDef, resolveOffense, pnTouchdown, pnFieldGoal, pnPunt,
   changePoss, tickClock, pnLog, otCheck, pnEnd, vfnCallout, vfnLowerThird, showScreen, showModal, closeModal, toast, esc, ri, pick, $. */
(function(){
  const NET = { conn:null, role:null, mine:null, theirs:null, def:null };
  const isPass = k => { const p = OFF_PLAYS.find(x => x.key === k); return p && p.inc != null; };
  const cat = k => k === 'deep' || k === 'pa' ? 'deep' : isPass(k) ? 'pass' : 'run';
  const on = () => NET.conn && PN && !PN.done;

  /* ---------- host: wrap the game's own functions ---------- */
  const orig = { pnPlay, pnDef, renderPN, resolveOffense, pnEnd, vfnCallout, vfnLowerThird };

  // the defense's call shapes the offense's result (same rules the solo game uses for your defense)
  resolveOffense = function(pl, gain, incomplete, turnover){
    const d = NET.role === 'host' ? NET.def : null; NET.def = null;
    if(d && !pl.fg && !pl.punt){
      const c = cat(pl.key);
      if(d === 'run' && c === 'run') gain -= 4;
      if(d === 'pass' && c !== 'run'){ gain -= 4; if(!incomplete && Math.random() < .05) turnover = true; }
      if(d === 'blitz'){ if(Math.random() < .3){ gain = -ri(5, 9); incomplete = false; pnLog('🟢 <b>SACK!</b>'); } else if(c !== 'run') gain += 5; }
      gain = Math.max(-9, gain);
    }
    return orig.resolveOffense(pl, gain, incomplete, turnover);
  };

  function hostResolve(){
    const m = NET.mine, t = NET.theirs, want = PN.poss === 'my' ? 'def' : 'off';
    if(t && t.kind !== want) NET.theirs = null;
    if(!m || !NET.theirs) return;
    NET.mine = NET.theirs = null; waiting(false);
    if(PN.poss === 'my'){ NET.def = t.v; orig.pnPlay(m.v); NET.def = null; }                   // host on offense, guest defends
    else {                                                                      // guest on offense, host defends
      const k = t.v, p = OFF_PLAYS.find(x => x.key === k);
      if(p.fg) return pnFieldGoal(); if(p.punt) return pnPunt();
      netDefense(m.v, k);
    }
  }
  // guest's offense vs host's defensive call (mirrors pnDef, but with the guest's real play instead of a random one)
  function netDefense(call, key){
    const p = PN, pl = OFF_PLAYS.find(x => x.key === key), c = cat(key), diff = (p.opp.rating - p.my.rating) / 60;
    let gain, inc = false;
    if(pl.inc && Math.random() < pl.inc * (.7 - diff * .3)){ inc = true; gain = 0; }
    else { gain = Math.round(pl.mean + (Math.random() * 2 - 1) * pl.sd + diff * 4); if(Math.random() < pl.big * (1 + diff)) gain += ri(12, 30); }
    if(call === 'run' && c === 'run') gain -= 4;
    if(call === 'pass' && c !== 'run') gain -= 4;
    if(call === 'blitz'){ if(Math.random() < .3){ pnLog('🟢 <b>SACK!</b> ' + p.opp.city + ' loses yards.'); gain = -ri(5, 9); inc = false; } else if(c !== 'run') gain += 5; }
    gain = Math.max(-9, gain);
    const turnover = !inc && Math.random() < pl.turn * (1 - diff * .4) + (call === 'pass' && c !== 'run' ? .04 : 0);
    if(turnover){ pnLog('🟢 <b>Takeaway!</b> You force a turnover!'); vfnCallout('TAKEAWAY', p.my.city + ' defense comes up big', p.my.color, true, 1500); changePoss(); tickClock(); return renderPN(); }
    if(inc){ pnLog(p.opp.abbr + ' ' + pl.name + ': incomplete.'); p.down++; }
    else {
      p.ball += gain; p.toGo -= gain; pnLog(p.opp.abbr + ' ' + pl.name + ' for ' + gain + ' yds.');
      if(gain >= 18) vfnLowerThird('VFN', 'BIG PLAY · ' + p.opp.abbr, pl.name + ' goes for ' + gain + ' yards', p.opp.color, 1900);
      if(p.ball >= 100) return pnTouchdown();
      if(p.toGo <= 0){ p.down = 1; p.toGo = Math.min(10, 100 - p.ball); } else p.down++;
    }
    if(p.down > 4){ pnLog('⛔ ' + p.opp.city + ' turns it over on downs.'); changePoss(); }
    tickClock(); renderPN();
  }

  pnPlay = function(key){
    if(!on()) return orig.pnPlay(key);
    if(NET.role === 'guest') return guestPick('off', key);
    if(PN.poss !== 'my') return;
    NET.mine = { v:key }; waiting(true); hostResolve();
  };
  pnDef = function(call){
    if(!on()) return orig.pnDef(call);
    if(NET.role === 'guest') return guestPick('def', call);
    if(PN.poss === 'my') return;
    NET.mine = { v:call }; waiting(true); hostResolve();
  };
  renderPN = function(){
    if(NET.role === 'guest') return;                // the guest only draws what the host sends
    orig.renderPN();
    if(on() || (NET.conn && PN && PN.done)) send();
    if(on() && NET.mine) waiting(true);
  };
  // forward broadcast graphics to the guest
  vfnCallout = function(){ if(NET.role === 'host' && NET.conn) NET.conn.send({ t:'fx', f:'c', a:[...arguments] }, true); return orig.vfnCallout.apply(this, arguments); };
  vfnLowerThird = function(){ if(NET.role === 'host' && NET.conn) NET.conn.send({ t:'fx', f:'l', a:[...arguments] }, true); return orig.vfnLowerThird.apply(this, arguments); };
  pnEnd = function(){
    if(NET.role === 'host' && NET.conn && PN){ PN.done = true; send(); const won = PN.myScore > PN.oppScore;
      showModal(final(won ? '🏆 You Win!' : PN.myScore === PN.oppScore ? '🤝 Tie Game' : '😔 You Lost', PN.my, PN.myScore, PN.opp, PN.oppScore)); return leave(false); }
    return orig.pnEnd.apply(this, arguments);
  };

  const final = (h, a, as, b, bs) => `<h2>${h}</h2><div class="scoreboard" style="margin:1rem 0"><div class="sb-teams"><div class="sb-team"><div class="ab">${esc(a.abbr)}</div><div class="sc">${as}</div></div><div class="sb-mid">FINAL · ONLINE</div><div class="sb-team"><div class="ab">${esc(b.abbr)}</div><div class="sc">${bs}</div></div></div></div>
    <button class="btn pri big" onclick="window._allowClose=true;closeModal();fbOnline()">Play another online game</button><button class="btn ghost big" style="margin-top:.5rem" onclick="window._allowClose=true;closeModal();quitToModes()">Back to Modes</button>`;

  /* ---------- sync ---------- */
  const KEYS = ['quarter', 'clock', 'myScore', 'oppScore', 'ball', 'down', 'toGo', 'poss', 'quarters', 'log', 'overtime', 'weather', 'momentum', 'done'];
  function send(){ if(NET.lastPoss !== PN.poss){ NET.lastPoss = PN.poss; NET.mine = NET.theirs = null; waiting(false); } const s = {}; KEYS.forEach(k => s[k] = PN[k]); NET.conn.send({ t:'pn', s, my:PN.my, opp:PN.opp }, true); }
  function waiting(onOff){
    let w = document.getElementById('fbWait');
    if(!onOff){ if(w) w.remove(); return; }
    if(!w){ w = document.createElement('div'); w.id = 'fbWait'; w.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#0b1220ee;color:#fff;padding:.7rem 1.2rem;border-radius:10px;font-weight:700;z-index:50;border:1px solid #facc15'; document.body.appendChild(w); }
    w.textContent = NET.role === 'guest' ? '✅ Call locked in. Waiting for the host…' : '✅ Call locked in. Waiting for your opponent…';
  }
  function guestPick(kind, v){ NET.conn.send({ t:'pick', kind, v }, true); waiting(true); }
  function guestRender(m){
    // mirror: the guest sees their own team as "my"
    const s = m.s;
    PN = Object.assign(PN || {}, { my:m.opp, opp:m.my, quarter:s.quarter, clock:s.clock, myScore:s.oppScore, oppScore:s.myScore, ball:s.ball, down:s.down, toGo:s.toGo,
      poss:s.poss === 'my' ? 'opp' : 'my', quarters:s.quarters, log:s.log.map(l => l.replace(/\bYou\b/g, m.my.city).replace(/\byou\b/g, m.my.city)), overtime:s.overtime, weather:s.weather, momentum:-s.momentum,
      done:s.done, patPending:false, kickoffPending:false, audible:'none', gameMode:'standard' });
    if(PN.done){ waiting(false); showModal(final(PN.myScore > PN.oppScore ? '🏆 You Win!' : PN.myScore === PN.oppScore ? '🤝 Tie Game' : '😔 You Lost', PN.my, PN.myScore, PN.opp, PN.oppScore)); return leave(false); }
    orig.renderPN(); waiting(false);
    const body = document.getElementById('gameBody'); if(body){ body.querySelectorAll('.playbtn').forEach(b => { if(/pnPullStarters|pnFieldGoal/.test(b.getAttribute('onclick') || '')) b.remove(); }); body.querySelectorAll('[onclick*="pnPullStarters"]').forEach(b => b.remove()); }
  }
  function attach(conn, role){
    NET.conn = conn; NET.role = role; NET.mine = NET.theirs = null;
    conn.on(m => {
      if(m.t === 'pick' && role === 'host'){ const want = PN.poss === 'my' ? 'def' : 'off'; if(m.kind === want){ NET.theirs = { v:m.v, kind:m.kind }; hostResolve(); } }
      else if(m.t === 'pn' && role === 'guest') guestRender(m);
      else if(m.t === 'fx' && role === 'guest'){ const a = m.a; (m.f === 'c' ? orig.vfnCallout : orig.vfnLowerThird).apply(null, a); }
      else if(m.t === 'bye'){ toast('The other player left the game.'); leave(true); }
    });
    conn.onclose = () => { if(NET.conn){ toast('Connection lost.'); leave(true); } };
  }
  function leave(toMenu){ const c = NET.conn; NET.conn = null; NET.role = null; waiting(false); if(c){ c.onclose = null; setTimeout(() => c.close(), 1500); } if(toMenu){ if(PN) PN.done = true; window._allowClose = true; closeModal(); fbOnline(); } }

  /* ---------- lobby ---------- */
  const lobby = html => { $('#setupBody').innerHTML = `<div class="logo" style="margin-bottom:1rem"><h1 style="font-size:2rem">🌐 Play Online</h1><p>You vs a friend: each snap, the offense calls a play and the defense calls a coverage at the same time.</p></div>${html}`; showScreen('setup'); };
  let pending = null;
  window.fbOnline = function(){
    if(!window.GXYNet) return toast('Online is still loading. Try again in a second.');
    const teams = FB_CITIES.map((c, i) => Object.assign({ id:i, rating:78 }, c));
    window._onTeams = teams; window._onSel = window._onSel || 0; window._onQ = window._onQ || 4;
    lobby(`<div class="card"><div class="field"><label>Host a game: your team</label><div class="teamgrid" id="onTeams"></div></div>
        <div class="field"><label>Quarters</label><div class="pickrow" id="onQ">${[2, 4].map(q => `<div class="pill ${q === window._onQ ? 'on' : ''}" onclick="window._onQ=${q};[...this.parentNode.children].forEach(p=>p.classList.toggle('on',p===this))"><div class="pn">${q} Quarters</div></div>`).join('')}</div></div>
        <button class="btn pri big" onclick="fbHost()">🏠 Host game</button></div>
      <div class="card"><div class="field"><label>Join a game: your team</label><div class="teamgrid" id="onTeams2"></div></div>
        <div class="field"><label>Room code</label><input id="fbCode" maxlength="5" placeholder="Room code" style="text-transform:uppercase;font:800 1.3rem Inter;letter-spacing:.2em;text-align:center"></div>
        <button class="btn pri big" onclick="fbJoin()">🔗 Join</button><p id="fbErr" style="color:var(--red,#ef4444);min-height:1.2em"></p></div>
      <p style="color:var(--dim);font-size:.8rem;text-align:center">Teams are evenly rated online, so it comes down to the play calls.</p>
      <button class="btn ghost big" onclick="quitToModes()">← Back</button>`);
    window._onSel2 = window._onSel2 || 1;
    renderTeamGrid('onTeams', teams, () => window._onSel, i => { window._onSel = i; });
    renderTeamGrid('onTeams2', teams, () => window._onSel2, i => { window._onSel2 = i; });
  };
  window.fbHostCancel = () => { if(pending){ pending.cancel(); pending = null; } fbOnline(); };
  window.fbHost = async function(){
    const my = window._onTeams[window._onSel], q = window._onQ;
    lobby('<div class="card" style="text-align:center"><p>Setting up the room…</p></div>');
    try{ pending = await GXYNet.host('youfl', { team:my, q }); }catch(e){ return lobby(`<div class="card"><p>Couldn't create a room: ${esc(e.message || e.code || e)}</p></div><button class="btn ghost big" onclick="fbOnline()">← Back</button>`); }
    lobby(`<div class="card" style="text-align:center"><p style="color:var(--dim)">Send this code to your friend:</p><div style="font:900 3rem Oswald,Inter;letter-spacing:.25em;color:var(--gold,#f5c518);margin:.4rem 0">${pending.code}</div>
      <p>You are <b>${esc(my.city)}</b> · ${q} quarters</p><p style="color:var(--dim)">Waiting for them to join…</p></div><button class="btn ghost big" onclick="fbHostCancel()">Cancel</button>`);
    const me = pending, conn = await me.connected; if(pending !== me) return conn.close(); pending = null;
    const them = await new Promise(r => { const f = m => { if(m.t === 'team') r(m.team); }; conn.on(f); });
    if(them.abbr === my.abbr) them.abbr = them.abbr + '2';
    attach(conn, 'host');
    startPlayNow(Object.assign({}, my, { rating:78 }), Object.assign({}, them, { rating:78 }), { quarters:q, weather:'clear', title:'Online · YOUFL' });
  };
  window.fbJoin = async function(){
    const c = $('#fbCode').value, err = $('#fbErr'); if(c.trim().length < 5) return err.textContent = 'Enter the 5-letter code.';
    err.textContent = 'Connecting…';
    try{
      const j = await GXYNet.join(c, 'youfl'), conn = await j.connected, my = window._onTeams[window._onSel2];
      attach(conn, 'guest'); conn.send({ t:'team', team:Object.assign({}, my, { rating:78 }) }, true);
      PN = null; showScreen('game'); $('#gTtl').textContent = 'Online · YOUFL';
      $('#gameBody').innerHTML = '<div class="panel" style="text-align:center"><h2>🏈 Connected</h2><div class="sub">Waiting for kickoff…</div></div>';
    }catch(e){ err.textContent = e.message || 'Could not join.'; }
  };

  // menu entry
  const modes = document.querySelector('#scr-modes .modes');
  if(modes) modes.insertAdjacentHTML('afterbegin', `<div class="mode" onclick="fbOnline()" style="border-color:#2563eb"><span class="mic">🌐</span><div class="mt"><h3>Play Online <span style="font-size:.6rem;background:#2563eb;color:#fff;padding:.1rem .4rem;border-radius:5px;vertical-align:middle">NEW</span></h3><p>You vs a friend with a room code. Call plays against each other, snap by snap.</p></div><span class="arrow">→</span></div>`);
})();
