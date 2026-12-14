/* YOUFL '27 Game Day update, part 1: X Factors and dynamic weather / time of day.
   game.js calls these at its hook points; nothing here touches the scene directly except through W3.setLook / W3.snow. */

/* ---------- X Factors ----------
   Each team's three best players at X Factor positions get an ability. It switches on ("In the Zone") after
   the player strings together big plays, and switches off after a bad one. */
export const XF = {
  dime:{ n:'Dime Dropper', ic:'🎯', d:'Near-perfect accuracy', roles:['QB'] },
  gunslinger:{ n:'Gunslinger', ic:'🔫', d:'Faster, tighter throws', roles:['QB'] },
  bulldozer:{ n:'Bulldozer', ic:'🦬', d:'Breaks tackles far more often', roles:['RB', 'TE'] },
  ankle:{ n:'Ankle Breaker', ic:'🌀', d:'Tacklers whiff much more', roles:['RB', 'WR1', 'WR2', 'WR3'] },
  velcro:{ n:'Velcro Hands', ic:'🧲', d:'No drops, wins contested catches', roles:['WR1', 'WR2', 'WR3', 'TE'] },
  deep:{ n:'Deep Threat', ic:'🚀', d:'Extra top speed', roles:['WR1', 'WR2', 'WR3'] },
  edge:{ n:'Edge Threat', ic:'⚡', d:'Sheds blocks and closes fast', roles:['LE', 'RE', 'DT1', 'DT2', 'OLB1', 'OLB2'] },
  enforcer:{ n:'Enforcer', ic:'💥', d:'Sure tackler, forces fumbles', roles:['MLB', 'OLB1', 'OLB2', 'SS'] },
  lockdown:{ n:'Lockdown', ic:'🔒', d:'Shadows receivers in coverage', roles:['CB1', 'CB2'] },
  hawk:{ n:'Ball Hawk', ic:'🦅', d:'Picks off contested passes', roles:['CB1', 'CB2', 'FS', 'SS'] } };
const NEED = 3;   // zone points to activate

export function assignXF(pl){
  for(const team of [0, 1]){
    const preset = pl.filter(p => p.team === team && p.xf && XF[p.xf]);   // franchise players bring their own unlocked X Factors
    if(preset.length){ pl.filter(p => p.team === team).forEach(p => { if(!preset.includes(p)) p.xf = null; p.xfp = 0; p.zone = false; }); continue; }
    const cand = pl.filter(p => p.team === team && Object.values(XF).some(x => x.roles.includes(p.role))).sort((a, b) => b.rat - a.rat).slice(0, 3);
    cand.forEach((p, i) => { const opts = Object.keys(XF).filter(k => XF[k].roles.includes(p.role)); p.xf = opts[(p.num + i) % opts.length]; p.xfp = 0; p.zone = false; });
  }
}
export const xf = (p, id) => !!(p && p.zone && p.xf === id);
export const xfList = (pl, team) => pl.filter(p => p.team === team && p.xf);

/* good/bad events: returns a message when the zone state changes */
export function xfEvent(p, pts){
  if(!p || !p.xf) return null;
  if(pts < 0){ if(!p.zone){ p.xfp = 0; return null; } p.zone = false; p.xfp = 0; return { on:false, p }; }
  if(p.zone) return null;
  p.xfp = (p.xfp || 0) + pts;
  if(p.xfp >= NEED){ p.zone = true; return { on:true, p }; }
  return null;
}

/* ---------- dynamic weather + time of day ---------- */
const NEXT = { cold:{ clear:['snow', 'wind'], snow:['clear'], wind:['snow', 'clear'], rain:['snow'], fog:['clear'] },
  wet:{ clear:['rain', 'fog'], rain:['clear'], fog:['rain'] }, mild:{ clear:['rain', 'wind'], rain:['clear'], wind:['clear'], fog:['clear'] },
  warm:{ clear:['rain'], rain:['clear'] }, desert:{ clear:['wind'], wind:['clear'] } };
const WX_NAME = { clear:'Skies clearing', rain:'Rain moving in', snow:'Snow starting to fall', wind:'Wind picking up', fog:'Fog rolling in' };

/* call once at kickoff: some games start in the afternoon and finish under the lights */
export function planDay(cond){
  if(cond.indoor) return;
  if(cond.time === 'day' && Math.random() < .5) cond.arc = ['day', 'day', 'dusk', 'night'];
  else if(cond.time === 'dusk') cond.arc = ['dusk', 'dusk', 'night', 'night'];
  cond.snowDepth = cond.weather === 'snow' ? .25 : 0;
}

/* call at each new quarter (q = 2..4). Returns a [title, line] for the lower third, or null */
export function quarterWeather(S, W3){
  const c = S.cond; if(c.indoor) return null;
  const msgs = [];
  if(c.arc && c.arc[S.q - 1] !== c.time){ c.time = c.arc[S.q - 1]; msgs.push(c.time === 'night' ? 'The stadium lights take over' : 'The sun is going down'); }
  const opts = (NEXT[S.st.climate] || {})[c.weather];
  if(opts && Math.random() < .3){ c.weather = opts[Math.floor(Math.random() * opts.length)]; msgs.push(WX_NAME[c.weather]);
    c.wind = c.weather === 'wind' ? 14 + Math.round(Math.random() * 12) : Math.round(Math.random() * 7);
    if(c.weather === 'snow' && c.temp > 34) c.temp = 30; }
  if(!msgs.length) return null;
  W3.setLook({ time:c.time, weather:c.weather, wind:c.wind });
  S.wxSpd = wxSpeed(c);
  return ['WEATHER UPDATE', msgs.join(' · ')];
}
/* snow piles up while it falls and melts slowly when it stops; deeper snow = slower footing */
export function snowTick(S, W3, dt){
  const c = S.cond; if(c.indoor) return;
  const was = c.snowDepth || 0;
  c.snowDepth = Math.max(0, Math.min(.75, was + (c.weather === 'snow' ? dt / 900 : -dt / 2400)));
  if(Math.abs(c.snowDepth - (c.shownDepth || 0)) > .01){ c.shownDepth = c.snowDepth; W3.snow(c.snowDepth); S.wxSpd = wxSpeed(c); }
}
export const wxSpeed = c => ({ snow:.93, rain:.97 }[c.weather] || 1) - (c.snowDepth || 0) * .06;
