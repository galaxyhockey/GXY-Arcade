/* Brand Clicker '27 — first-time intro (new players) / "What's new in '27" (returning players). Shows once. */
(function(){
const css = document.createElement('style');
css.textContent = `#intro{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%,#3b1460,#05060a 70%)}
#intro .ib2{width:min(380px,92%);text-align:center;color:#fff}#intro .big{font-size:64px;animation:inPop .5s cubic-bezier(.2,1.6,.4,1)}
#intro h2{margin:8px 0;font-size:22px}#intro p{color:#c9c3e6;font-size:14px;line-height:1.45;min-height:84px}
#intro .dots{display:flex;gap:6px;justify-content:center;margin:12px 0}#intro .dots i{width:8px;height:8px;border-radius:50%;background:#fff3}#intro .dots i.on{background:#fff}
@keyframes inPop{from{transform:scale(.3);opacity:0}}`;
document.head.appendChild(css);
const SLIDES = [
  ['🖱️', "Welcome to Brand Clicker '27", () => `The original clicker, rebuilt for 2027. Tap the logo for Brand Items, open boxes and collect <b>${COLLECT.length} real brands</b>, from Commons all the way up to Chroma and 3D.`],
  ['⚔️', 'Brand Battles', () => 'Pokémon-style turn-based fights. Every brand has a type, 4 moves and its own signature move: Red Bull gives you wings, Netflix binge-watches. Brands rest after battling, so build a deep team.'],
  ['🏛️', 'Museum & Pack Room', () => 'Every brand is a trading card with holo foil for the rare ones. Rip boxes open by hand in the Pack Room and show off your best pulls on the shelf.'],
  ['🎟️', 'Battle Pass & Events', () => 'Two Battle Passes, weekly events like Retro Rewind, and the Playoff Kickoff in January. New brands keep showing up.']
];
let i = 0;
function show(){ const [ico, h, body] = SLIDES[i], last = i === SLIDES.length - 1, el = document.getElementById('intro');
  el.innerHTML = `<div class="ib2"><div class="big" key="${i}">${ico}</div><h2>${h}</h2><p>${body()}</p>
    <div class="dots">${SLIDES.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
    <button class="btn" id="inNext" style="width:100%">${last ? (S.boxes ? "Let's go" : '🎁 Open my free starter pack') : 'Next'}</button>
    <button class="lnk" id="inSkip" style="margin-top:10px;color:#aaa">Skip</button></div>`;
  document.getElementById('inNext').onclick = () => last ? done(true) : (i++, show());
  document.getElementById('inSkip').onclick = () => done(false); }
function done(go){ S.intro27 = 1; save(); document.getElementById('intro').remove(); if(go && !S.boxes) BC_COLLECT.free('everyday'); }
function start(){ if(S.intro27 || document.getElementById('intro')) return; const d = document.createElement('div'); d.id = 'intro'; document.body.appendChild(d); i = 0; show(); }
window.BC_INTRO = { start };
// new players see it after picking a username; returning players see it on load
const ok = $('askOk'), prev = ok.onclick; ok.onclick = () => { prev(); if(S.name) start(); };
if(S.name) start();
})();
