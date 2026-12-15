// RETAIL 99 — shared game rules. Both the 3D (retail-99.html) and 2D (retail-99-2d.html) versions run on this file:
// the store simulation, customers, staff, back-office PC, popups, music and saves live here; each version only draws the
// world and moves the player. Store floor coordinates: x −12..12 (west/east), z −8..8 (back wall → front door at z = +8).
export const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const ev = (t, v) => { try{ GXY.event('retail-99', t, v); }catch(e){} };
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const W = 24, D = 16, H = 4.2;
const KEY = 'r99_save';
export const when = m => `${MON[((m % 12) + 12) % 12]} ${1999 + Math.floor(m / 12)}`;

/* ---------- catalog: category, the real product shoppers ask for, when it arrives and fades ---------- */
// id, name, real product, emoji, group, from(month), fade(month or 999), cost, price, color
export const P = [
  ['crt', 'CRT Television', 'Sony Trinitron', '📺', 'tv', 0, 84, 180, 299, '#2b6cb0'], ['vcr', 'VCR', 'Panasonic VCR', '📼', 'video', 0, 48, 60, 99, '#4a5568'],
  ['dvd', 'DVD Player', 'Toshiba DVD', '📀', 'video', 0, 999, 220, 329, '#805ad5'], ['pc', 'Desktop PC', 'Gateway PC', '🖥️', 'comp', 0, 999, 800, 1199, '#c7c2a8'],
  ['cons', 'Game Console', 'PlayStation', '🎮', 'games', 0, 60, 110, 149, '#2f855a'], ['disc', 'Portable CD Player', 'Sony Discman', '💿', 'music', 0, 54, 40, 69, '#d69e2e'],
  ['cam', 'Camcorder', 'JVC Camcorder', '📹', 'camera', 0, 96, 300, 449, '#1a202c'], ['cell', 'Cell Phone', 'Nokia 5110', '📱', 'phone', 0, 70, 80, 129, '#e53e3e'],
  ['pager', 'Pager', 'Motorola Pager', '📟', 'phone', 0, 30, 30, 59, '#38a169'], ['gbc', 'Handheld Game', 'Game Boy Color', '👾', 'games', 0, 40, 50, 79, '#9f7aea'],
  ['pet', 'Virtual Pet', 'Tamagotchi', '🥚', 'games', 0, 20, 8, 19, '#f687b3'], ['pda', 'Organizer', 'Palm Pilot', '🗒️', 'comp', 6, 96, 220, 349, '#4a5568'],
  ['digi', 'Digital Camera', 'Canon PowerShot', '📷', 'camera', 14, 999, 220, 329, '#319795'], ['ps2', 'Game Console 2', 'PlayStation 2', '🎮', 'games', 21, 100, 220, 299, '#1a365d'],
  ['lap', 'Laptop', 'Dell Inspiron', '💻', 'comp', 26, 999, 1000, 1399, '#718096'], ['gba', 'Handheld Game 2', 'Game Boy Advance', '👾', 'games', 29, 84, 60, 99, '#5a67d8'],
  ['mp3', 'MP3 Player', 'iPod', '🎧', 'music', 33, 999, 250, 399, '#e2e8f0'], ['xbox', 'Game Console 3', 'Xbox', '🟩', 'games', 34, 90, 220, 299, '#276749'],
  ['flat', 'Flat-Screen TV', 'Samsung Flat-Screen', '🖼️', 'tv', 62, 999, 1400, 1899, '#1a365d'], ['gps', 'GPS Navigator', 'Garmin GPS', '🧭', 'car', 66, 999, 180, 299, '#2c7a7b'],
  ['flip', 'Flip Phone', 'Motorola Razr', '📱', 'phone', 70, 115, 150, 249, '#c53030'], ['hdc', 'HD Game Console', 'Xbox 360', '🕹️', 'games', 82, 999, 280, 399, '#38a169'],
  ['wii', 'Motion Console', 'Nintendo Wii', '🎳', 'games', 94, 999, 200, 249, '#edf2f7'], ['smart', 'Smartphone', 'iPhone', '📲', 'phone', 102, 999, 380, 549, '#2d3748'],
  ['car1', 'Car Stereo', 'Pioneer Car Stereo', '🚗', 'car', 0, 999, 90, 159, '#2a4365', 1], ['car2', 'Subwoofer', 'Kicker Subwoofer', '🔊', 'car', 0, 999, 120, 199, '#1a202c', 1]
].map(([id, n, b, e, g, from, fade, cost, price, col, car]) => ({ id, n, b, e, g, from, fade, cost, price, col, car:!!car }));
export const byId = id => P.find(p => p.id === id);
const age = (p, m) => m - p.from;
export const costOf = (p, m) => Math.round(p.cost * Math.max(.35, 1 - Math.max(0, age(p, m)) * .011));
export const priceOf = (p, m) => Math.round(p.price * Math.max(.38, 1 - Math.max(0, age(p, m)) * .0105));
export function demand(p, m){ if(m < p.from || (p.car && !S.upg.caraudio)) return 0; let d = Math.min(1, .35 + age(p, m) / 18); if(m > p.fade) d *= Math.max(.04, 1 - (m - p.fade) / 26); return d; }
const LAUNCH = { 21:'ps2', 33:'mp3', 34:'xbox', 82:'hdc', 94:'wii', 102:'smart' };
const NEWS = { 0:'Happy New Year 1999! Everyone is talking about the Y2K bug.', 11:'Y2K panic: shoppers want new PCs before the year 2000.', 12:'The year 2000 arrives. The computers did not melt down.', 14:'Digital cameras land on shelves. No more film!',
  20:'PlayStation 2 launches NEXT MONTH. Pre-order stock in the back office now!', 21:'PLAYSTATION 2 LAUNCH DAY! There is a line out the door.', 26:'Laptops get light enough to carry around.', 30:'Nobody needs a pager anymore. Everyone has a cell phone.',
  33:'iPOD LAUNCH! 1,000 songs in your pocket.', 34:'XBOX LAUNCH DAY! Gamers are lined up in the parking lot.', 48:'DVD players now outsell VCRs.', 54:'Portable CD players are fading. Everyone wants an iPod.',
  62:'Flat-screen TVs arrive. Pricey, but stunning.', 66:'GPS navigators: no more printed directions.', 70:'The Motorola Razr is the phone everyone wants.', 82:'XBOX 360 LAUNCH DAY! Huge lines.', 84:'Nobody wants a big boxy CRT TV anymore.',
  94:'NINTENDO Wii LAUNCH! Grandparents are bowling in the living room.', 102:'iPHONE LAUNCH DAY! Phones will never be the same.', 120:'It is 2009. You survived a whole decade of tech!' };
for(const [m, id] of Object.entries(LAUNCH)) if(!NEWS[m - 1]) NEWS[m - 1] = `${byId(id).b} launches next month. Pre-order stock now, the supplier only has a few cases!`;
export const UPG = [['neon', '🌈 Neon window sign', 1500, 'More shoppers walk in'], ['arcade', '🕹️ Arcade cabinet by the door', 2500, 'Kids drag their parents in'], ['tvwall', '📺 Demo TV wall', 4000, 'TVs and video players sell better'],
  ['side', '🗄️ Two extra shelf units', 6000, 'Room for 8 products'], ['carpet', '✨ New carpet + lighting', 3000, 'Reputation grows faster'], ['music', '🎵 In-store radio', 800, 'Shoppers stay patient longer · M toggles the music'],
  ['cams', '📹 Security cameras', 2000, 'Half as many shoplifters try their luck']];
// expansion rooms (idea 16): each adds a station to the floor and a bit of rent
export const EXP = [['used', '♻️ Used & trade-in counter', 5000, 'Buy old gear from shoppers, sell it to bargain hunters'], ['repair', '🔧 Repair desk', 7000, 'Fix broken gadgets for a fee'],
  ['caraudio', '🚗 Car-audio bay', 9000, 'A ninth shelf + car stereos, subwoofers and GPS units']];
export const LOCS = [['mall2', '🏬 Fairview Mall store', 25000], ['strip', '🛍️ Strip-mall store', 40000]];
const ADS = [['paper', '📰 Newspaper ad', 300, 1.2], ['radio', '📻 Radio spot', 900, 1.45], ['tvad', '📺 Local TV commercial', 2500, 1.8], ['sale', '🎆 Blowout sale (10% off everything)', 600, 1.9]];
export const HOURS = { short:[10, 18, '10 AM–6 PM', .75, .7], std:[9, 21, '9 AM–9 PM', 1, 1], late:[8, 23, '8 AM–11 PM', 1.25, 1.35] };   // open, close, label, traffic, wages
const PAINT = { cream:'#f2ead8', teal:'#bfe9e4', lilac:'#e0d4fb', peach:'#ffd9c2', gray:'#d6d6dc' }, FLOORS = { confetti:'90s confetti carpet', checker:'Black & white checker', blue:'Blue commercial carpet' };
export { PAINT, FLOORS };
const NAMES = ['Kevin', 'Jessica', 'Tyler', 'Ashley', 'Brandon', 'Amanda', 'Justin', 'Brittany', 'Derek', 'Nicole', 'Travis', 'Heather', 'Chad', 'Crystal', 'Dustin', 'Tiffany', 'Kyle', 'Megan', 'Cody', 'Stephanie'];
const ROLES = { cashier:['🧑‍💼 Cashier', 'rings up the line', 55], stocker:['📦 Stock clerk', 'moves boxes from the pallet to shelves', 45], security:['🛡️ Security guard', 'stops shoplifters at the door', 60], tech:['🔧 Repair tech', 'works the repair desk', 70] };
// customer types (idea 1): budget multiplier, patience, chance to haggle, spawn weight
const TYPES = { regular:{ bud:1, pat:1, hag:.12, w:4 }, bargain:{ bud:.55, pat:1.1, hag:.5, w:3 }, impulse:{ bud:1.15, pat:.8, hag:.05, w:2 }, nerd:{ bud:1.35, pat:1.3, hag:.1, w:2 }, parent:{ bud:1, pat:.75, hag:.2, w:2 } };
const LINES = {
  browse:['Just looking, thanks.', 'Ooh, shiny.', 'Do you price match?', 'My cousin can get this cheaper.', 'Is this the new one?'],
  y2k:['Will this survive Y2K?', 'Is it Y2K compliant?', 'I\'m stocking up before 2000.'],
  help:['Excuse me? Anyone work here?', 'Where do you keep the…', 'Hello? Little help?'],
  happy:['Sweet!', 'Best store in the mall.', 'Can\'t wait to show my friends.', 'Thanks, dude!', 'Totally worth it.'],
  angry:['I\'m going to the other store.', 'Worst service ever.', 'Forget it.', 'I waited forever!'],
  pricey:['HOW much?!', 'That\'s highway robbery.', 'I\'ll wait for a sale.'],
  nerd:['Does it have the new chip?', 'I read about this on the internet.', 'What\'s the refresh rate?'],
  kid:['Mom, can I get it? PLEASE?', 'Everyone at school has one!', 'Dad! Dad! Look!'],
  launch:['I camped out all night for this!', 'Please tell me you have one left!', 'Launch day, baby!'] };
const GOALS = [['sale1', 'Sell your first item', s => s.sold >= 1], ['dvd100', 'Sell 100 DVD players', s => (s.soldBy.dvd || 0) >= 100], ['y2k', 'Survive Y2K (reach Jan 2000)', s => s.m >= 12],
  ['stars45', 'Reach a 4.5-star rating', s => stars(s) >= 4.5], ['thief10', 'Catch 10 shoplifters', s => s.caught >= 10], ['war50', 'Sell 50 warranties', s => s.warr >= 50], ['hag20', 'Win 20 haggles (no discount given)', s => s.hagWon >= 20],
  ['launch', 'Sell out on a launch day', s => s.launchSold], ['loanoff', 'Pay off a bank loan', s => s.loanPaid], ['rival', 'Drive the rival store out of business', s => s.rival.gone], ['3stores', 'Own three stores', s => s.locs.length >= 2],
  ['used25', 'Sell 25 used items', s => s.usedSold >= 25], ['fix25', 'Repair 25 gadgets', s => s.fixed >= 25], ['rich', 'Have $100,000 in the bank', s => s.money >= 100000], ['decade', 'Reach 2009', s => s.m >= 120], ['500', 'Sell 500 items', s => s.sold >= 500]];
export const MODES = { career:['🛒 Career', 'Start a tiny store in January 1999 with $5,000.'], sandbox:['🏖️ Sandbox', '$1,000,000, every upgrade unlocked to buy, and you can never go bankrupt.'],
  fail:['🚑 Save a failing store', 'It is Jan 1999, you are $2,000 in debt with a 1-star rating. Reach $10,000 in the bank within 12 months.'],
  y2k:['💾 Y2K Rush', 'Start in Sep 1999 with $8,000. Sell 40 Desktop PCs before the year 2000.'],
  flat:['🖼️ Flat-Screen Boom', 'Start in Jan 2004 with $20,000. Reach $150,000 by Jan 2006.'] };
const CHAL = { fail:{ end:12, win:s => s.money >= 10000, txt:'$10,000 in the bank' }, y2k:{ end:12, win:s => (s.soldBy.pc || 0) - (s.chal0 || 0) >= 40, txt:'40 Desktop PCs sold' }, flat:{ end:84, win:s => s.money >= 150000, txt:'$150,000 in the bank' } };

/* ---------- state ---------- */
export let S;
export const stars = s => Math.round(clamp(1 + (s || S).rep / 25, 1, 5) * 2) / 2;
function fresh(mode = 'career'){ const s = { mode, money:5000, rep:30, m:0, best:0, days:0, sold:0, soldBy:{}, upg:{}, staff:[], cands:[], shelves:[{ p:'crt', st:6, mk:1 }, { p:'vcr', st:6, mk:1 }, { p:'cons', st:6, mk:1 }, { p:'disc', st:6, mk:1 }, ...Array.from({ length:5 }, () => ({ p:null, st:0, mk:1 }))],
  pallet:[{ p:'cell', n:4 }, { p:'dvd', n:4 }], orders:[], debt:0, ad:null, hours:'std', decor:{ paint:'cream', floor:'confetti', posters:false }, locs:[], used:[], recent:[], reviews:[], goals:{}, yr:newYear(),
  rival:{ on:false, hp:100, cut:null, gone:false }, deal:null, caught:0, warr:0, hagWon:0, usedSold:0, fixed:0, launchSold:false, loanPaid:false, music:true };
  if(mode === 'sandbox'){ s.money = 1e6; } if(mode === 'fail'){ s.money = -2000; s.rep = 2; s.shelves[0].st = 1; s.shelves[1].st = 2; s.pallet = []; }
  if(mode === 'y2k'){ s.m = 8; s.money = 8000; s.chal0 = 0; } if(mode === 'flat'){ s.m = 60; s.money = 20000; s.rep = 50; s.shelves[0].p = 'dvd'; s.shelves[1].p = 'lap'; s.shelves[2].p = 'ps2'; s.shelves[3].p = 'mp3'; }
  refreshMonth(s); return s; }
function newYear(){ return { rev:0, profit:0, served:0, lost:0, byP:{}, ordered:{}, thefts:0 }; }
export const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };
function load(){ let s = null; try{ s = JSON.parse(localStorage.getItem(KEY)); }catch(e){} if(!s) return null;
  const f = fresh(s.mode || 'career'); s = Object.assign(f, s);   // older saves get every new field
  if(!Array.isArray(s.staff)){ const o = s.staff || {}; s.staff = []; for(const r of ['cashier', 'stocker']) if(o[r]) s.staff.push(hireable(r, 3)); }
  while(s.shelves.length < 9) s.shelves.push({ p:null, st:0, mk:1 }); return s; }
export const shelfCount = () => (S.upg.side ? 8 : 6) + (S.upg.caraudio ? 1 : 0);
export const shelfIdx = () => { const a = [0, 1, 2, 3, 4, 5]; if(S.upg.side) a.push(6, 7); if(S.upg.caraudio) a.push(8); return a; };
const season = () => S.m % 12 === 9 ? 'halloween' : S.m % 12 === 11 ? 'xmas' : null;
export { season };

/* ---------- store layout (shared by both versions) ---------- */
export const SPOTS = [[-9.5, -6.9, 0], [-5.8, -6.9, 0], [5.8, -6.9, 0], [9.5, -6.9, 0], [-2.2, -1.2, 0], [2.2, -1.2, 0], [-11.4, 0, Math.PI / 2], [11.4, 0, -Math.PI / 2], [4.4, 3.5, 0]];
export const FRONT = SPOTS.map(([x, z, ry]) => ({ x:x + Math.sin(ry) * 1.4, z:z + Math.cos(ry) * 1.4 }));
const NEAR_DOOR = [4, 5, 8], NEIGH = [[0, 1], [2, 3], [4, 5], [0, 6], [3, 7], [5, 8]];
const PAIR = ['tv|video', 'tv|games', 'comp|camera', 'music|phone', 'car|car', 'games|games'];
const paired = (a, b) => PAIR.includes(a + '|' + b) || PAIR.includes(b + '|' + a);
export const ST = { reg:{ x:8, z:5.2, w:3.8, d:1 }, pc:{ x:-6, z:6.6, w:1.8, d:.8 }, pallet:{ x:-10, z:6, w:1.6, d:1.6 }, arcade:{ x:-3.2, z:6.8, w:.9, d:.8 }, used:{ x:-7.4, z:3.4, w:2, d:.8 }, repair:{ x:0, z:-7, w:2.4, d:.8 } };
export function blocked(x, z){
  if(Math.abs(x) > W / 2 - .45 || z < -D / 2 + .45 || z > D / 2 - .45) return true;
  for(const i of shelfIdx()){ const [sx, sz, ry] = SPOTS[i], lx = x - sx, lz = z - sz, c = Math.cos(-ry), si = Math.sin(-ry), rx = lx * c + lz * si, rz = -lx * si + lz * c; if(Math.abs(rx) < 1.9 && Math.abs(rz) < .85) return true; }
  for(const [k, s] of Object.entries(ST)){ if((k === 'used' || k === 'repair') && !S.upg[k]) continue; if(k === 'arcade' && !S.upg.arcade) continue; if(Math.abs(x - s.x) < s.w / 2 + .3 && Math.abs(z - s.z) < s.d / 2 + .3) return true; }
  return false; }

/* ---------- the host (3D or 2D page) plugs in here ---------- */
export const host = { release(){}, capture(){}, float(t){}, visuals(){} };
export const pl = { x:0, z:4, carry:null };

/* ---------- customers ---------- */
export const CUST = [], queue = [];
let day = null, cid = 0;
export const getDay = () => day;
function line(c, k){ c.line = pick(LINES[k]); c.lineT = 3.2; }
export function say(c, e){ c.bub = e; }
function weight(p){ let d = demand(p, S.m); if(S.upg.tvwall && (p.g === 'tv' || p.g === 'video')) d *= 1.5; if(S.m >= 9 && S.m <= 11 && p.g === 'comp') d *= 2;
  if(LAUNCH[S.m] === p.id) d *= 5; const si = S.shelves.findIndex((s, i) => s.p === p.id && shelfIdx().includes(i)); if(NEAR_DOOR.includes(si)) d *= 1.3;   // idea 5: by the door sells faster
  return d; }
function pickWant(type){ let live = P.filter(p => demand(p, S.m) > 0);
  if(type === 'nerd') live = live.filter(p => age(p, S.m) < 30).concat(live.filter(p => age(p, S.m) < 10));   // nerds chase the newest gear
  if(type === 'parent') live = live.concat(live.filter(p => p.g === 'games' || p.g === 'music'));
  if(!live.length) live = P.filter(p => demand(p, S.m) > 0);
  const tot = live.reduce((s, p) => s + weight(p), 0); let r = Math.random() * tot; for(const p of live){ r -= weight(p); if(r <= 0) return p; } return live[0]; }
const door = () => ({ x:rnd(-.8, .8), z:D / 2 + 3 });
function mk(type, extra){ const p0 = door(); const c = Object.assign({ id:++cid, x:p0.x, z:p0.z, ry:Math.PI, type, state:'enter', path:[], t:0, items:[], bub:'', line:'', lineT:0, look:Math.random(), kid:type === 'parent' }, extra); CUST.push(c); return c; }
export function spawn(kind, wantId){
  const T = TYPES; let type = kind;
  if(!type){ const thiefW = (S.upg.cams ? .35 : .7) * (S.m % 12 === 11 ? 1.5 : 1), sellW = S.upg.used ? 1 : 0, fixW = S.upg.repair ? 1 : 0, bf = S.m % 12 === 10;
    const pool = Object.entries(T).map(([k, v]) => [k, k === 'bargain' && bf ? v.w * 3 : v.w]).concat([['thief', thiefW], ['seller', sellW], ['fixer', fixW]]); let r = Math.random() * pool.reduce((s, [, w]) => s + w, 0);
    for(const [k, w] of pool){ r -= w; if(r <= 0){ type = k; break; } } type = type || 'regular'; }
  if(type === 'seller'){ const p = pickWant('regular'); const c = mk('seller', { want:p.id, patience:rnd(30, 50) }); c.path = [{ x:c.x, z:D / 2 - 1 }, { x:ST.used.x, z:3 }, { x:ST.used.x, z:ST.used.z - 1 }]; say(c, '📦'); return c; }
  if(type === 'fixer'){ const p = pick(P.filter(p => S.m >= p.from)); const c = mk('fixer', { want:p.id, patience:rnd(35, 55) }); c.path = [{ x:c.x, z:D / 2 - 1 }, { x:0, z:3 }, { x:1.6, z:-2.6 }, { x:0, z:ST.repair.z + 1.1 }]; say(c, '🔧'); return c; }
  if(type === 'thief'){ const opts = shelfIdx().filter(i => S.shelves[i].p && S.shelves[i].st > 0); if(!opts.length) return; const i = pick(opts), c = mk('thief', { want:S.shelves[i].p, target:i, patience:99 }); route(c, i); say(c, '👀'); return c; }
  // used-gear shopper: a bargain hunter heads to the used counter instead
  if(type === 'bargain' && S.used.length && Math.random() < .4){ const c = mk('bargain', { want:S.used[0].p, usedBuy:true, patience:rnd(40, 60), budget:1 }); c.path = [{ x:c.x, z:D / 2 - 1 }, { x:ST.used.x, z:3 }, { x:ST.used.x, z:ST.used.z - 1 }]; say(c, '♻️'); return c; }
  const want = wantId ? byId(wantId) : pickWant(type), t = T[type] || T.regular;
  const c = mk(type, { want:want.id, patience:rnd(40, 70) * t.pat * (S.upg.music && S.music ? 1.35 : 1), budget:rnd(.15, .6) * (.6 + S.rep / 80) * t.bud });
  if(S.rival.on && !S.rival.gone && S.rival.cut === want.g) c.rivalCut = true;
  if(LAUNCH[S.m] === want.id){ c.launch = true; c.patience *= 1.6; }
  const si = shelfIdx().find(i => S.shelves[i].p === want.id), i = si != null ? si : pick(shelfIdx()); route(c, i); say(c, want.e);
  if(c.launch) line(c, 'launch'); else if(c.kid && Math.random() < .5) line(c, 'kid'); else if(S.m < 12 && Math.random() < .25) line(c, 'y2k'); else if(type === 'nerd' && Math.random() < .4) line(c, 'nerd'); else if(Math.random() < .2) line(c, 'browse');
  return c; }
function route(c, i){ c.target = i; const f = FRONT[i]; c.path = [{ x:c.x, z:D / 2 - 1 }, { x:f.x, z:i === 8 ? 6 : 3 }, { x:f.x, z:f.z }]; }
function leave(c, mood){ c.state = 'leave'; c.path = [{ x:c.x, z:Math.max(c.z, 3) }, { x:0, z:D / 2 - 1 }, { x:rnd(-1, 1), z:D / 2 + 4 }]; if(c.type === 'thief' && c.stole) c.speed = 2.6;
  if(mood){ say(c, mood); if(mood === '😠' || mood === '💸'){ S.rep = clamp(S.rep - .8, 0, 100); day.lost++; S.yr.lost++; review(mood === '💸' ? 2 : 1, mood === '💸' ? 'Way overpriced.' : pick(['Nobody helped me.', 'The line took forever.', 'Rude service.'])); line(c, mood === '💸' ? 'pricey' : 'angry'); } } }
const queueSpot = i => ({ x:8, z:4.2 - i * .9 });
function toQueue(c){ c.state = 'queue'; queue.push(c); say(c, c.ret ? '↩️' : '💵'); c.path = [...(c.z > D / 2 - 1 ? [{ x:c.x, z:D / 2 - 1 }] : []), { x:c.x, z:3 }, { x:8, z:3 }]; }
function review(n, txt){ S.reviews.unshift({ n, txt, m:S.m }); S.reviews.length = Math.min(S.reviews.length, 10); }
function custTick(c, dt){
  if(c.lineT > 0) c.lineT -= dt;
  const tgt = c.path[0];
  if(tgt){ const dx = tgt.x - c.x, dz = tgt.z - c.z, dist = Math.hypot(dx, dz), sp = (c.speed || 1.5) * dt; c.walk = true;
    if(dist < .08) c.path.shift(); else { const k = Math.min(1, sp / dist); c.x += dx * k; c.z += dz * k; c.ry = Math.atan2(dx, dz); }
    if(c.type === 'thief' && c.stole && c.state === 'steal' && c.z > D / 2 - 1.5 && !c.checked){ c.checked = true; const g = S.staff.find(s => s.role === 'security'); if(g && Math.random() < .25 + g.skill * .13){ caught(c, g.name); } }
    return; }
  c.walk = false; c.t += dt;
  if(c.state === 'enter'){ c.state = c.type === 'seller' || c.type === 'fixer' || c.usedBuy ? 'wait' : 'browse'; c.t = 0; c.ry = c.target != null ? SPOTS[c.target][2] + Math.PI : Math.PI; }
  if(c.state === 'wait'){ c.ry = 0; if(c.usedBuy){ if(c.t > 1.5){ const u = S.used.shift(); if(!u){ leave(c, '🙁'); return; } c.items = [{ id:u.p, mk:.5, used:true }]; toQueue(c); } return; }
    if(c.type === 'fixer'){ const tech = S.staff.find(s => s.role === 'tech'); if(tech && c.t > 9 - tech.skill){ fixIt(c, false); return; } }
    if(c.t > c.patience * .6) leave(c, '😠'); return; }
  if(c.state === 'browse' && c.t > 2.5){ const sh = S.shelves[c.target];
    if(c.type === 'thief'){ if(sh.p && sh.st > 0){ sh.st--; c.stole = sh.p; c.state = 'steal'; say(c, '😏'); leave(c); c.state = 'steal'; c.speed = 2.4; } else leave(c); return; }
    if(sh.p === c.want && sh.st > 0){ const tol = 1 + c.budget - (c.rivalCut && sh.mk > .92 ? .3 : 0);
      if(sh.mk <= tol){ sh.st--; c.items = [{ id:c.want, mk:sh.mk }]; addOn(c); if(c.launch && sh.st === 0 && day.launchQ > 4) S.launchSold = true; toQueue(c); } else leave(c, '💸'); }
    else { c.state = 'help'; c.t = 0; say(c, '❓'); if(Math.random() < .5) line(c, 'help'); } }
  if(c.state === 'help' && c.t > c.patience * .5) leave(c, '😠');
  if(c.state === 'queue'){ const qi = queue.indexOf(c), spot = queueSpot(qi); if(Math.hypot(c.x - spot.x, c.z - spot.z) > .1) c.path = [spot]; c.ry = 0; if(c.t > c.patience * 1.6 && !c.ret){ queue.splice(qi, 1); leave(c, '😠'); } }
  if(c.state === 'leave' && !c.path.length || c.state === 'steal' && !c.path.length){ if(c.state === 'steal'){ day.thefts++; S.yr.thefts++; } CUST.splice(CUST.indexOf(c), 1); } }
// idea 5: a related product on the shelf next door can tag along
function addOn(c){ const i = c.target, ch = (c.type === 'impulse' ? .55 : .2) * (c.kid ? 1.4 : 1);
  for(const [a, b] of NEIGH){ const j = a === i ? b : b === i ? a : -1; if(j < 0 || !shelfIdx().includes(j)) continue; const s = S.shelves[j], p = s.p && byId(s.p), mine = byId(c.want);
    if(p && s.st > 0 && p.id !== mine.id && paired(p.g, mine.g) && Math.random() < ch){ s.st--; c.items.push({ id:p.id, mk:s.mk }); return; } } }
function caught(c, by){ if(c.stole){ const s = S.shelves.find(s => s.p === c.stole); if(s && s.st < 12) s.st++; else S.pallet.push({ p:c.stole, n:1 }); }
  S.caught++; S.rep = clamp(S.rep + 1, 0, 100); day.caught++; c.stole = null; c.state = 'leave'; say(c, '😳'); c.line = by ? `${by} caught me!` : 'Okay, okay! Here, take it back!'; c.lineT = 3; c.speed = 1.8; host.float(by ? `🛡️ ${by} stopped a shoplifter!` : '🚨 Shoplifter caught!'); sfx(220, .2); }
function fixIt(c, byPlayer){ const fee = Math.round(rnd(40, 120) * (1 + S.m / 120)); S.money += fee; day.rev += fee; day.profit += fee; S.fixed++; day.fixed++; S.rep = clamp(S.rep + .6, 0, 100); leave(c, '😊'); line(c, 'happy'); if(byPlayer) host.float(`🔧 Fixed! +$${fee}`); sfx(700, .06); }

/* ---------- ringing up, haggling, returns ---------- */
export function ring(c, warranty, byPlayer){
  if(!c) return;
  if(c.ret){ queue.shift(); const p = byId(c.ret.id);
    if(c.ret.w){ S.rep = clamp(S.rep + 1.5, 0, 100); host.float('🛡️ Warranty swap. Happy customer!'); review(5, 'They swapped my broken one, no questions asked.'); }
    else { S.money -= c.ret.price; day.rev -= c.ret.price; day.returns++; S.pallet.push({ p:p.id, n:1 }); host.float(`↩️ Refund −$${c.ret.price}`); S.rep = clamp(S.rep - .2, 0, 100); }
    leave(c, '🙂'); return; }
  const list = c.items.map(it => ({ it, p:byId(it.id), pr:Math.round(priceOf(byId(it.id), S.m) * it.mk * (day.sale ? .9 : 1)) })), full = list.reduce((s, x) => s + x.pr, 0);
  const hag = (TYPES[c.type] || TYPES.regular).hag;
  if(!c.haggled && Math.random() < hag && full > 40){ c.haggled = true;
    if(byPlayer){ haggle(c, full, warranty); return; }
    const cas = S.staff.find(s => s.role === 'cashier'); finish(c, list, warranty, cas && cas.skill >= 4 ? 0 : .07); return; }
  finish(c, list, warranty, 0); }
function finish(c, list, warranty, disc){
  const i = queue.indexOf(c); if(i >= 0) queue.splice(i, 1);
  let tot = 0, w = 0; for(const x of list){ const pr = Math.round(x.pr * (1 - disc)); tot += pr; const cost = x.it.used ? 0 : costOf(x.p, S.m); day.profit += pr - cost; S.yr.profit += pr - cost; S.sold++; S.soldBy[x.p.id] = (S.soldBy[x.p.id] || 0) + 1; S.yr.byP[x.p.id] = (S.yr.byP[x.p.id] || 0) + 1; if(x.it.used) S.usedSold++; }
  if(warranty && !list[0].it.used){ if(Math.random() < .45){ w = Math.round(tot * .12); S.warr++; } else S.rep = clamp(S.rep - .4, 0, 100); }
  S.recent.push({ id:list[0].p.id, price:tot, w:!!w });
  S.money += tot + w; day.rev += tot + w; S.yr.rev += tot + w; day.profit += w; day.served++; S.yr.served++; S.rep = clamp(S.rep + .5 * (S.upg.carpet ? 1.5 : 1) * (S.decor.posters ? 1.15 : 1), 0, 100);
  host.float(`+$${tot + w}${w ? ' 🛡️' : ''}${list.length > 1 ? ' 🛍️×' + list.length : ''}${disc ? ` (−${Math.round(disc * 100)}%)` : ''}`); sfx(880, .08); setTimeout(() => sfx(1320, .1), 90); ev('sold', list.length); if(w) ev('warranty', 1);
  if(Math.random() < .25) review(c.haggled && !disc ? 3 : 5, pick(['Great prices!', 'Friendly staff.', 'Found exactly what I wanted.', 'Cool store, love the neon.', 'Fast checkout.']));
  leave(c, '😊'); if(Math.random() < .4) line(c, c.kid ? 'kid' : 'happy'); }
function haggle(c, full, warranty){ host.release(); const list = c.items.map(it => ({ it, p:byId(it.id), pr:Math.round(priceOf(byId(it.id), S.m) * it.mk * (day.sale ? .9 : 1)) }));
  popup(`<h2>🤝 "Can you do $${Math.round(full * .85)}?"</h2><p>${c.items.map(it => byId(it.id).e + ' ' + byId(it.id).b).join(' + ')} · full price <b>$${full}</b></p>
    <button class="btn g" data-h="15">Give 15% off · $${Math.round(full * .85)}</button><button class="btn g" data-h="7">Meet halfway · $${Math.round(full * .93)}</button><button class="btn" data-h="0">No deal · $${full}</button>`, b => {
    const d = +b.dataset.h; if(d === 0){ if(Math.random() < .45){ const i = queue.indexOf(c); if(i >= 0) queue.splice(i, 1); for(const x of list){ const s = S.shelves.find(s => s.p === x.p.id && s.st < 12); if(s) s.st++; } leave(c, '😠'); host.float('They walked out.'); return; } S.hagWon++; host.float('💪 They paid full price!'); }
    finish(c, list, warranty, d / 100); }); }
// idea 4: some of last month's sales come back
function returnsFor(){ const out = []; for(const r of S.recent) if(Math.random() < .05) out.push(r); S.recent = []; return out.slice(0, 4); }

/* ---------- interacting ---------- */
export function focus(fwd){   // fwd = {x,z} facing (3D) or null (2D: nearest)
  let best = null, bd = Infinity; const consider = (k, obj, x, z, r) => { const dx = x - pl.x, dz = z - pl.z, L = Math.hypot(dx, dz); if(L > r) return; if(fwd && L > .3 && (dx * fwd.x + dz * fwd.z) / L < .55) return; if(L < bd){ bd = L; best = { k, obj }; } };
  for(const c of CUST){ if(c.state === 'steal' && !pl.carry) consider('thief', c, c.x, c.z, 2.6); if(c.state === 'help' && !pl.carry) consider('cust', c, c.x, c.z, 2.4); }
  if(queue.length) consider('reg', null, ST.reg.x, ST.reg.z, 2.8);
  for(const i of shelfIdx()) consider('shelf', i, FRONT[i].x, FRONT[i].z, 2.4);
  consider('pallet', null, ST.pallet.x, ST.pallet.z, 2.4); consider('pc', null, ST.pc.x, ST.pc.z, 2.2);
  if(S.upg.used){ const c = CUST.find(c => c.type === 'seller' && c.state === 'wait'); if(c) consider('used', c, ST.used.x, ST.used.z, 2.4); }
  if(S.upg.repair){ const c = CUST.find(c => c.type === 'fixer' && c.state === 'wait'); if(c) consider('repair', c, ST.repair.x, ST.repair.z, 2.6); }
  return best; }
export function promptTxt(f){
  if(!f) return '';
  if(f.k === 'thief') return '<b>E</b> 🚨 Stop the shoplifter!';
  if(f.k === 'cust') return `<b>E</b> Help this shopper (wants ${byId(f.obj.want).e} ${byId(f.obj.want).b})`;
  if(f.k === 'reg') return queue[0] && queue[0].ret ? '<b>E</b> Handle the return' : '<b>E</b> Ring up · <b>R</b> Ring up + offer warranty';
  if(f.k === 'pallet') return pl.carry ? 'Your hands are full' : S.pallet.length ? `<b>E</b> Pick up a box (${S.pallet.length} on the pallet)` : 'Pallet is empty. Order stock at the back-office PC';
  if(f.k === 'pc') return '<b>E</b> Use the back-office PC';
  if(f.k === 'used') return `<b>E</b> Make an offer on their used ${byId(f.obj.want).n}`;
  if(f.k === 'repair') return `<b>E</b> Fix their ${byId(f.obj.want).n}`;
  const sh = S.shelves[f.obj], p = sh.p && byId(sh.p);
  if(pl.carry) return (!sh.p || sh.p === pl.carry.p) && sh.st < 12 ? `<b>E</b> Stock ${byId(pl.carry.p).n}` : `This shelf holds ${p ? p.n : '—'}. Empty it first in the PC`;
  return p ? `${p.e} ${p.b} · ${sh.st}/12 · $${Math.round(priceOf(p, S.m) * sh.mk)}${NEAR_DOOR.includes(f.obj) ? ' · 🚪 by the door' : ''}` : 'Empty shelf: carry a box here'; }
export function interact(f, warranty){
  if(!running || uiOpen() || !f) return;
  if(f.k === 'pc'){ host.release(); openPC(); return; }
  if(f.k === 'reg'){ ring(queue[0], warranty, true); return; }
  if(f.k === 'thief'){ caught(f.obj); return; }
  if(f.k === 'repair'){ fixIt(f.obj, true); return; }
  if(f.k === 'used'){ usedOffer(f.obj); return; }
  if(f.k === 'pallet'){ if(pl.carry || !S.pallet.length) return; const want = S.pallet.findIndex(b => shelfIdx().some(i => S.shelves[i].p === b.p && S.shelves[i].st < 12)); pl.carry = S.pallet.splice(Math.max(0, want), 1)[0]; sfx(330, .05); return; }
  if(f.k === 'shelf' && pl.carry){ const sh = S.shelves[f.obj]; if(sh.p && sh.p !== pl.carry.p) return; sh.p = pl.carry.p; const n = Math.min(12 - sh.st, pl.carry.n); sh.st += n; pl.carry.n -= n; if(pl.carry.n <= 0) pl.carry = null; sfx(520, .05); return; }
  if(f.k === 'cust') helpMenu(f.obj); }
const REL = { tv:['tv', 'video', 'games'], video:['video', 'tv'], music:['music', 'phone'], phone:['phone', 'music'], comp:['comp', 'camera'], games:['games'], camera:['camera', 'comp'], car:['car'] };
function helpMenu(c){
  host.release(); const want = byId(c.want), opts = shelfIdx().filter(i => S.shelves[i].p && S.shelves[i].st > 0);
  popup(`<h2>${want.e} "Do you have a ${want.b}?"</h2><p>Recommend something on your shelves instead:</p>${opts.map(i => { const s = S.shelves[i], p = byId(s.p); return `<button class="btn g" data-rec="${i}" style="display:block;width:100%;text-align:left">${p.e} ${p.b} · $${Math.round(priceOf(p, S.m) * s.mk)}</button>`; }).join('') || '<p>Nothing is in stock!</p>'}
    <button class="btn" data-rec="-1">Sorry, we're out</button>`, b => { const i = +b.dataset.rec;
    if(i < 0){ leave(c, '🙁'); return; }
    const s = S.shelves[i], p = byId(s.p), same = p.id === c.want, rel = (REL[want.g] || []).includes(p.g), ok = same ? .95 : rel ? (p.from > want.from ? .75 : .55) : .12;
    if(s.st > 0 && Math.random() < ok && s.mk <= 1 + c.budget + .1){ s.st--; c.items = [{ id:p.id, mk:s.mk }]; S.rep = clamp(S.rep + (rel && !same ? 1 : .3), 0, 100); toQueue(c); host.float('👍 Sold them on it!'); if(!same) ev('upsell', 1); }
    else leave(c, '🙁'); }); }
function usedOffer(c){ host.release(); const p = byId(c.want), val = Math.round(priceOf(p, S.m) * .5);
  popup(`<h2>📦 "What'll you give me for my old ${p.b}?"</h2><p>Used, works fine. It would resell for about <b>$${val}</b>.</p>
    <button class="btn g" data-o=".2">Lowball · $${Math.round(val * .2)}</button><button class="btn g" data-o=".4">Fair · $${Math.round(val * .4)}</button><button class="btn g" data-o=".6">Generous · $${Math.round(val * .6)}</button><button class="btn" data-o="0">No thanks</button>`, b => {
    const o = +b.dataset.o; if(!o){ leave(c, '🙂'); return; }
    if(Math.random() < (o >= .6 ? .95 : o >= .4 ? .7 : .3)){ const pay = Math.round(val * o); S.money -= pay; S.used.push({ p:p.id, paid:pay }); leave(c, '😊'); host.float(`♻️ Bought it for $${pay}`); }
    else { leave(c, '🙁'); c.line = 'Ha! No way.'; c.lineT = 3; } }); }

/* ---------- popup helper (uses #sum) ---------- */
export function popup(html, onPick){ $('#sumC').innerHTML = html; $('#sum').style.display = 'flex';
  $('#sumC').querySelectorAll('button').forEach(b => b.onclick = () => { $('#sum').style.display = 'none'; onPick && onPick(b); if(!uiOpen()) host.capture(); }); }
export const uiOpen = () => $('#pc').style.display === 'flex' || $('#sum').style.display === 'flex';

/* ---------- the day (= one month) ---------- */
export let running = false, clockMin = 9 * 60;
let spawnT = 0, staffT = {}, retQ = [], launchQ = 0;
const hrs = () => HOURS[S.hours] || HOURS.std;
export function startDay(){
  day = { rev:0, profit:0, served:0, lost:0, thefts:0, caught:0, returns:0, fixed:0, launchQ:0, sale:S.ad === 'sale', ad:S.ad }; clockMin = hrs()[0] * 60; spawnT = 2; staffT = {};
  for(const o of S.orders) S.pallet.push(o); S.orders = [];
  retQ = returnsFor(); launchQ = LAUNCH[S.m] ? 8 : 0; day.launchQ = launchQ;
  const bf = S.m % 12 === 10, news = NEWS[S.m] || (bf ? 'BLACK FRIDAY! Doorbuster crowds all day.' : S.m % 12 === 11 ? 'Holiday shoppers everywhere. Ho ho ho.' : S.rival.on && !S.rival.gone && S.rival.cut ? `ZapCity Electronics across the street slashed prices on ${S.rival.cut === 'tv' ? 'TVs' : S.rival.cut === 'comp' ? 'computers' : S.rival.cut}!` : pick(['Mall foot traffic is steady this month.', 'Shoppers are hunting for deals.', 'Back-to-school crowds are coming.', 'A new food court opened at the mall.']));
  $('#ticker').textContent = `📰 ${when(S.m)} · ${news}${S.deal ? ` · 🏷️ Supplier deal: ${byId(S.deal).b} 30% off by the dozen` : ''}${day.ad ? ` · 📣 ${ADS.find(a => a[0] === day.ad)[1]} running` : ''}`;
  running = true; $('#hud').style.display = 'block'; host.visuals(); music.update(); }
export function update(dt){
  clockMin += dt * 3;            // 1 real second = 3 store minutes
  const [h0, h1, , trafH] = hrs(), late = clockMin > 20 * 60;
  const traffic = trafH * (day.ad ? ADS.find(a => a[0] === day.ad)[3] : 1) * (S.m % 12 === 10 ? 2.5 : S.m % 12 === 11 ? 1.6 : 1) * (S.rival.on && !S.rival.gone ? .85 : 1) * (1 + (S.upg.neon ? .25 : 0) + (S.upg.arcade ? .2 : 0)) * (late && S.hours === 'late' ? 1.3 : 1);
  spawnT -= dt; const rate = (7 - S.rep / 25) / traffic, cap = S.m % 12 === 10 ? 20 : 14;
  if(spawnT <= 0 && clockMin < (h1 - .5) * 60){ spawnT = rnd(rate * .6, rate * 1.3);
    if(launchQ > 0){ launchQ--; spawn('nerd', LAUNCH[S.m]); } else if(retQ.length && Math.random() < .3){ const r = retQ.shift(), c = mk('regular', { want:r.id, ret:r, patience:200 }); c.path = [{ x:c.x, z:D / 2 - 1 }]; toQueue(c); }
    else if(CUST.length < cap) spawn(); }
  for(const c of [...CUST]) custTick(c, dt);
  for(const s of S.staff){ staffT[s.id] = (staffT[s.id] || 0) + dt * (s.lazy ? .6 : 1);
    if(s.role === 'cashier' && queue.length && staffT[s.id] > 5 - s.skill * .6){ staffT[s.id] = 0; ring(queue[0], s.skill >= 3, false); }
    if(s.role === 'stocker' && staffT[s.id] > 9 - s.skill){ staffT[s.id] = 0; const bi = S.pallet.findIndex(b => shelfIdx().some(i => S.shelves[i].p === b.p && S.shelves[i].st < 12));
      if(bi >= 0){ const b = S.pallet[bi], s2 = S.shelves[shelfIdx().find(i => S.shelves[i].p === b.p && S.shelves[i].st < 12)], n = Math.min(12 - s2.st, b.n); s2.st += n; b.n -= n; if(b.n <= 0) S.pallet.splice(bi, 1); } } }
  if(clockMin >= h1 * 60) for(const c of CUST) if(c.state === 'browse' || c.state === 'help' || c.state === 'wait') leave(c);
  if(clockMin >= h1 * 60 && !CUST.some(c => c.state !== 'leave' && c.state !== 'steal') || clockMin >= h1 * 60 + 30) endDay(); }
export const clockTxt = () => { const h = Math.floor(clockMin / 60), mm = Math.floor(clockMin % 60); return `🕘 ${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'} · ${when(S.m)}`; };
export const hudTxt = () => ({ money:`$${Math.round(S.money).toLocaleString()}${S.debt ? ` · 🏦 owe $${Math.round(S.debt).toLocaleString()}` : ''}`, rep:`${'★'.repeat(Math.floor(stars()))}${stars() % 1 ? '½' : ''} ${stars().toFixed(1)} · 🧍 ${queue.length} in line` });

function endDay(){
  running = false; host.release(); CUST.length = 0; queue.length = 0;
  const [, , , , wageMul] = hrs(), rooms = EXP.filter(e => S.upg[e[0]]).length * 150;
  const rent = 400 + S.m * 6 + (S.upg.side ? 200 : 0) + rooms, wages = Math.round(S.staff.reduce((s, x) => s + x.wage, 0) * wageMul), interest = Math.round(S.debt * .02);
  let other = 0, otherTxt = ''; for(const l of S.locs){ const spend = [1000, 2500, 5000][l.lvl || 0], ret = Math.round(spend * (0.8 + S.rep / 100 + rnd(-.15, .2)) + 300); other += ret - spend; otherTxt += `<p>${LOCS.find(x => x[0] === l.id)[1]}: ${ret - spend >= 0 ? '+' : '−'}$${Math.abs(ret - spend).toLocaleString()}</p>`; }
  S.debt += interest; S.money += other - rent - wages; S.days++; const mPrev = S.m; S.m++; S.best = Math.max(S.best, S.money);
  if(pl.carry){ S.pallet.push(pl.carry); pl.carry = null; }
  // staff morale (idea 7)
  const quit = []; for(const s of S.staff){ s.morale = clamp(s.morale - rnd(2, 6) + (s.wage > s.base * 1.15 ? 3 : 0) + (day.served > 25 ? -2 : 0), 0, 100); if(s.morale < 25 && Math.random() < .35) quit.push(s); }
  S.staff = S.staff.filter(s => !quit.includes(s));
  // rival store (idea 9)
  if(S.m >= 18 && !S.rival.on && !S.rival.gone){ S.rival.on = true; }
  if(S.rival.on && !S.rival.gone){ S.rival.hp -= S.rep > 70 ? 9 : S.rep > 50 ? 4 : 0; if(S.rival.hp <= 0){ S.rival.gone = true; S.rival.on = false; ev('rival', 1); } }
  refreshMonth(S); S.ad = null;
  ev('days', 1); if(S.m >= 12) ev('y2k', 1); if(S.m >= 120) ev('decade', 1); if(S.money >= 100000) ev('rich', 1);
  const newGoals = GOALS.filter(([id, , f]) => !S.goals[id] && f(S)); for(const [id] of newGoals){ S.goals[id] = true; ev('goals', 1); }
  const broke = S.mode !== 'sandbox' && S.money < -3000 - (S.mode === 'fail' ? 2000 : 0), ch = CHAL[S.mode]; let chal = '';
  if(ch && S.m >= ch.end && !S.chalDone){ S.chalDone = true; chal = ch.win(S) ? `<h2>🏆 CHALLENGE COMPLETE</h2><p>${MODES[S.mode][0]}: ${ch.txt}. You can keep playing this store.</p>` : `<h2>❌ Challenge failed</h2><p>${MODES[S.mode][0]} needed ${ch.txt}. You can keep playing anyway.</p>`; }
  else if(ch && !S.chalDone && ch.win(S)){ S.chalDone = true; chal = `<h2>🏆 CHALLENGE COMPLETE</h2><p>${MODES[S.mode][0]}: ${ch.txt}, with time to spare!</p>`; }
  const yearEnd = mPrev % 12 === 11 ? yearReport(mPrev) : '';
  const html = `${chal}<h2>${broke ? '💀 Out of business' : `🌙 Closing time · ${when(mPrev)}`}</h2>
    <p>🛒 Served <b>${day.served}</b> · walked out <b>${day.lost}</b>${day.thefts ? ` · 🥷 stolen <b>${day.thefts}</b>` : ''}${day.caught ? ` · 🚨 caught <b>${day.caught}</b>` : ''}${day.returns ? ` · ↩️ refunds <b>${day.returns}</b>` : ''}${day.fixed ? ` · 🔧 repairs <b>${day.fixed}</b>` : ''}</p>
    <p>💵 Sales: <b>$${day.rev.toLocaleString()}</b> · profit on goods: <b>$${day.profit.toLocaleString()}</b></p><p>🏠 Rent: −$${rent} · 👥 Wages: −$${wages}${interest ? ` · 🏦 Interest: −$${interest}` : ''}</p>${otherTxt}
    ${quit.length ? `<p>😤 ${quit.map(s => s.name).join(', ')} quit. Low morale: give raises next time.</p>` : ''}${newGoals.map(g => `<p>🏅 Goal complete: <b>${g[1]}</b></p>`).join('')}
    <p>Bank: <b style="color:${S.money < 0 ? '#ff7a7a' : '#7CFC8A'}">$${Math.round(S.money).toLocaleString()}</b> · Rating ${stars().toFixed(1)} ★</p>
    <p style="opacity:.75;font-size:13px">Each day in the store is one month. Next up: ${when(S.m)}.${NEWS[S.m] ? ' 📰 ' + NEWS[S.m] : ''}</p>
    ${broke ? `<button class="btn" id="again">Start over</button>` : `<button class="btn" id="nextD">▶ Open the store</button> <button class="btn g" id="nextPC">💾 Back office first</button>`}`;
  const show = () => { $('#sumC').innerHTML = html; $('#sum').style.display = 'flex';
    if(broke){ localStorage.removeItem(KEY); $('#again').onclick = () => { $('#sum').style.display = 'none'; location.reload(); }; return; }
    save(); $('#nextD').onclick = () => { $('#sum').style.display = 'none'; startDay(); host.capture(); }; $('#nextPC').onclick = () => { $('#sum').style.display = 'none'; startDay(); openPC(); }; };
  if(yearEnd){ $('#sumC').innerHTML = yearEnd + '<button class="btn" id="yrOk">Continue</button>'; $('#sum').style.display = 'flex'; $('#yrOk').onclick = show; } else show();
  if(!broke) save(); }
function refreshMonth(s){ const live = P.filter(p => s.m >= p.from && s.m < p.fade + 10 && (!p.car || s.upg.caraudio));
  s.deal = Math.random() < .7 && live.length ? pick(live).id : null; s.cands = Array.from({ length:3 }, () => hireable(pick(Object.keys(ROLES)), Math.ceil(rnd(.01, 5))));
  s.rival.cut = s.rival.on ? pick(['tv', 'comp', 'games', 'music', 'phone', 'camera']) : null; }
let sid = 0;
function hireable(role, skill){ const base = ROLES[role][2] + skill * 10; return { id:'s' + Date.now().toString(36) + (++sid), name:pick(NAMES), role, skill, lazy:Math.random() < .2, wage:base, base, morale:70 }; }
// idea 22: end-of-year report card
function yearReport(m){ const y = S.yr, yr = 1999 + Math.floor(m / 12), best = Object.entries(y.byP).sort((a, b) => b[1] - a[1])[0], flop = Object.entries(y.ordered).map(([id, n]) => [id, n - (y.byP[id] || 0)]).sort((a, b) => b[1] - a[1])[0];
  const emp = S.staff.slice().sort((a, b) => b.skill * b.morale - a.skill * a.morale)[0], grade = y.profit > 60000 ? 'A+' : y.profit > 30000 ? 'A' : y.profit > 15000 ? 'B' : y.profit > 5000 ? 'C' : y.profit > 0 ? 'D' : 'F';
  S.yr = newYear(); ev('years', 1);
  return `<h2>📋 ${yr} REPORT CARD · Grade ${grade}</h2><p>💵 Sales $${y.rev.toLocaleString()} · profit on goods $${y.profit.toLocaleString()}</p><p>🛒 Served ${y.served} · walked out ${y.lost} · shoplifted ${y.thefts}</p>
    <p>🏆 Best seller: <b>${best ? byId(best[0]).e + ' ' + byId(best[0]).b + ' (' + best[1] + ')' : '—'}</b></p><p>🪦 Worst flop: <b>${flop && flop[1] > 0 ? byId(flop[0]).e + ' ' + byId(flop[0]).b + ` (${flop[1]} unsold)` : 'none!'}</b></p>
    <p>⭐ Employee of the year: <b>${emp ? emp.name + ' · ' + ROLES[emp.role][0] : 'you, the only one here'}</b></p><p>Rating ${stars().toFixed(1)} ★</p>`; }

/* ---------- back office PC ---------- */
let pcTab = 'order';
export function openPC(){ $('#pc').style.display = 'flex'; drawPC(); sfx(440, .04); }
function closePC(){ $('#pc').style.display = 'none'; save(); host.visuals(); if(!uiOpen()) host.capture(); }
function drawPC(){
  const tabs = [['order', '📦 Order'], ['shelves', '🗄️ Shelves'], ['staff', '👥 Staff'], ['ads', '📣 Ads & hours'], ['upg', '🛠️ Upgrades'], ['decor', '🎨 Decor'], ['bank', '🏦 Bank'], ['stores', '🏬 Stores'], ['goals', '🏅 Goals'], ['stats', '📊 Stats']];
  $('#pcTabs').innerHTML = tabs.map(([k, n]) => `<button class="w98 ${pcTab === k ? 'on' : ''}" data-pt="${k}">${n}</button>`).join('');
  const bank = `Bank: $${Math.round(S.money).toLocaleString()}`, cant = c => S.money < c ? 'disabled' : '';
  let h = '';
  if(pcTab === 'order'){ const live = P.filter(p => S.m >= p.from - 1 && (!p.car || S.upg.caraudio));
    h = `<h4>Orders arrive on the pallet next morning · ${bank}</h4><table><tr><th>Product</th><th>Demand</th><th>Cost</th><th>Sells for</th><th></th></tr>${live.map(p => { const d = demand(p, S.m), soon = S.m < p.from, launch = LAUNCH[S.m] === p.id || LAUNCH[S.m + 1] === p.id, deal = S.deal === p.id, c4 = costOf(p, S.m) * 4, c12 = Math.round(costOf(p, S.m) * 12 * (deal ? .7 : .88));
      const capped = launch && S.orders.filter(o => o.p === p.id).length >= 2;
      return `<tr><td>${p.e} <b>${p.b}</b><br><small>${p.n}</small> ${soon ? '<span class="new">PRE-ORDER</span>' : age(p, S.m) < 3 ? '<span class="new">NEW!</span>' : ''}${deal ? ' <span class="new" style="background:#7CFC8A">DEAL −30%</span>' : ''}${launch ? ' <span class="new" style="background:#ff4fd8;color:#fff">LAUNCH · 2 cases max</span>' : ''}</td>
        <td>${soon ? '🔥 soon' : '█'.repeat(Math.max(1, Math.round(d * 5))) + (d < .3 ? ' fading' : '')}</td><td>$${costOf(p, S.m)}</td><td>$${priceOf(p, S.m)}</td>
        <td><button class="w98" data-ord="${p.id}" data-n="4" ${cant(c4)} ${capped ? 'disabled' : ''}>4 · $${c4}</button> <button class="w98" data-ord="${p.id}" data-n="12" ${cant(c12)} ${capped || launch ? 'disabled' : ''}>12 · $${c12}</button></td></tr>`; }).join('')}</table>
      <p>Bulk cases of 12 are 12% off (30% on the supplier deal). On order: ${S.orders.map(o => byId(o.p).e + '×' + o.n).join(' ') || 'nothing'} · On the pallet: ${S.pallet.map(o => byId(o.p).e + '×' + o.n).join(' ') || 'nothing'}</p>
      ${S.pallet.some(b => S.m > byId(b.p).fade) ? '<button class="w98" id="liq">🗑️ Sell fading pallet stock to the liquidator (40% of cost)</button>' : ''}`; }
  if(pcTab === 'shelves') h = `<h4>Markup 1.0× = normal price. Shelves marked 🚪 are by the door and sell faster. Related products on neighboring shelves sell together.</h4><table><tr><th>Shelf</th><th>Product</th><th>Stock</th><th>Price</th><th></th></tr>${shelfIdx().map(i => { const s = S.shelves[i], p = s.p && byId(s.p);
      return `<tr><td>#${i + 1}${NEAR_DOOR.includes(i) ? ' 🚪' : ''}${i === 8 ? ' 🚗' : ''}</td><td>${p ? p.e + ' ' + p.b + (S.m > p.fade ? ' <small style="color:#c00">fading</small>' : '') : '<i>empty</i>'}</td><td>${s.st}/12</td><td>${p ? `$${Math.round(priceOf(p, S.m) * s.mk)} (${s.mk.toFixed(1)}×)` : ''}</td><td>${p ? `<button class="w98" data-mk="${i}" data-d="-0.1">−</button> <button class="w98" data-mk="${i}" data-d="0.1">+</button> <button class="w98" data-clr="${i}">${s.st ? 'Pull to pallet' : 'Free shelf'}</button>${S.m > p.fade && s.st ? ` <button class="w98" data-liqs="${i}">Liquidate</button>` : ''}` : ''}</td></tr>`; }).join('')}</table><p>To put a new product on a shelf, free it here, then carry a box to it.</p>`;
  if(pcTab === 'staff') h = `<h4>Your staff (paid every day) · ${bank}</h4><table>${S.staff.map(s => `<tr><td><b>${s.name}</b> · ${ROLES[s.role][0]}<br><small>${ROLES[s.role][1]} · skill ${'★'.repeat(s.skill)}${s.lazy ? ' · a bit lazy' : ''}</small></td><td>😊 ${Math.round(s.morale)}%</td><td>$${s.wage}/day</td><td><button class="w98" data-raise="${s.id}">Raise +$10</button> <button class="w98" data-fire="${s.id}">Fire</button></td></tr>`).join('') || '<tr><td>Nobody yet. It\'s just you.</td></tr>'}</table>
      <h4>Applicants this month</h4><table>${S.cands.map((s, i) => `<tr><td><b>${s.name}</b> · ${ROLES[s.role][0]}<br><small>${ROLES[s.role][1]} · skill ${'★'.repeat(s.skill)}</small></td><td>$${s.wage}/day</td><td><button class="w98" data-hire="${i}" ${s.role === 'tech' && !S.upg.repair ? 'disabled title="Needs the repair desk"' : ''}>Hire</button></td></tr>`).join('') || '<tr><td>No more applicants until next month.</td></tr>'}</table><p>Unhappy staff quit. Raises keep them around.</p>`;
  if(pcTab === 'ads') h = `<h4>Advertising (runs tomorrow) · ${bank}</h4><table>${ADS.map(([k, n, c, m]) => `<tr><td><b>${n}</b><br><small>+${Math.round((m - 1) * 100)}% shoppers${k === 'sale' ? ', but everything is 10% off' : ''}</small></td><td>$${c}</td><td>${S.ad === k ? '✅ Booked' : `<button class="w98" data-ad="${k}" ${cant(c)} ${S.ad ? 'disabled' : ''}>Book</button>`}</td></tr>`).join('')}</table>
      <h4>Store hours</h4><table>${Object.entries(HOURS).map(([k, [, , n, t, w]]) => `<tr><td><b>${n}</b><br><small>${Math.round(t * 100)}% shoppers · ${Math.round(w * 100)}% wages${k === 'late' ? ' · late-night crowd' : ''}</small></td><td>${S.hours === k ? '✅ Current' : `<button class="w98" data-hr="${k}">Switch</button>`}</td></tr>`).join('')}</table><p>Hours change from tomorrow. November is Black Friday, December is the holiday rush.</p>`;
  if(pcTab === 'upg') h = `<h4>Upgrades · ${bank}</h4><table>${UPG.map(([k, n, c, d]) => `<tr><td><b>${n}</b><br><small>${d}</small></td><td>$${c.toLocaleString()}</td><td>${S.upg[k] ? '✅ Owned' : `<button class="w98" data-up="${k}" ${cant(c)}>Buy</button>`}</td></tr>`).join('')}</table>
      <h4>Expand the store (+$150/day rent each)</h4><table>${EXP.map(([k, n, c, d]) => `<tr><td><b>${n}</b><br><small>${d}</small></td><td>$${c.toLocaleString()}</td><td>${S.upg[k] ? '✅ Built' : `<button class="w98" data-up="${k}" ${cant(c)}>Build</button>`}</td></tr>`).join('')}</table>`;
  if(pcTab === 'decor') h = `<h4>Make it yours · ${bank}</h4><p><b>Wall paint</b> ($300): ${Object.keys(PAINT).map(k => `<button class="w98" data-paint="${k}" style="background:${PAINT[k]}" ${S.decor.paint === k ? 'disabled' : cant(300)}>${k}</button>`).join(' ')}</p>
      <p><b>Floor</b> ($800): ${Object.entries(FLOORS).map(([k, n]) => `<button class="w98" data-floor="${k}" ${S.decor.floor === k ? 'disabled' : cant(800)}>${n}</button>`).join(' ')}</p>
      <p><b>Movie & band posters</b> ($200, rating grows a little faster): ${S.decor.posters ? '✅ Up' : `<button class="w98" data-post="1" ${cant(200)}>Put them up</button>`}</p><p>🎃 October and 🎄 December decorations go up by themselves.</p>`;
  if(pcTab === 'bank'){ const room = S.mode === 'sandbox' ? 1e9 : 60000 - S.debt; h = `<h4>First Belleville Bank · ${bank} · You owe $${Math.round(S.debt).toLocaleString()}</h4><p>Loans charge 2% interest every month. Pay them off whenever you like.</p>
      <p>${[5000, 15000, 40000].map(a => `<button class="w98" data-loan="${a}" ${a > room ? 'disabled' : ''}>Borrow $${a.toLocaleString()}</button>`).join(' ')}</p>
      <p>${S.debt ? [1000, 5000].map(a => `<button class="w98" data-pay="${a}" ${S.money < Math.min(a, S.debt) ? 'disabled' : ''}>Repay $${a.toLocaleString()}</button>`).join(' ') + ` <button class="w98" data-pay="all" ${S.money < S.debt ? 'disabled' : ''}>Repay all</button>` : ''}</p>`; }
  if(pcTab === 'stores') h = `<h4>More locations · ${bank}</h4><p>A manager runs each extra store. Pick how much stock they buy each month: more stock, more profit (if your rating is good).</p><table>${LOCS.map(([k, n, c]) => { const l = S.locs.find(x => x.id === k);
      return `<tr><td><b>${n}</b></td><td>${l ? ['Small', 'Medium', 'Big'].map((t, i) => `<button class="w98" data-lvl="${k}" data-v="${i}" ${(l.lvl || 0) === i ? 'disabled' : ''}>${t} ($${[1000, 2500, 5000][i]}/mo)</button>`).join(' ') : `$${c.toLocaleString()}`}</td><td>${l ? '✅ Open' : `<button class="w98" data-loc="${k}" ${cant(c)}>Open it</button>`}</td></tr>`; }).join('')}</table>`;
  if(pcTab === 'goals') h = `<h4>Goals · ${Object.keys(S.goals).length}/${GOALS.length}</h4><table>${GOALS.map(([id, t]) => `<tr><td>${S.goals[id] ? '✅' : '⬜'} ${t}</td></tr>`).join('')}</table>${CHAL[S.mode] ? `<p><b>Challenge:</b> ${MODES[S.mode][1]}</p>` : ''}`;
  if(pcTab === 'stats') h = `<h4>Store history · ${MODES[S.mode] ? MODES[S.mode][0] : ''}</h4><p>Open ${S.days} days (months) · ${S.sold} items sold · ${S.warr} warranties · ${S.caught} shoplifters caught · ${S.usedSold} used sold · ${S.fixed} repairs</p>
      <p>Rating: ${stars().toFixed(1)} ★ · Best bank balance: $${Math.round(S.best).toLocaleString()}${S.rival.on ? ` · 🥊 ZapCity Electronics is ${S.rival.hp > 60 ? 'strong' : S.rival.hp > 25 ? 'struggling' : 'nearly finished'}` : S.rival.gone ? ' · 🥊 ZapCity is closed for good' : ''}</p>
      <h4>Recent reviews</h4>${S.reviews.map(r => `<p>${'★'.repeat(r.n)}${'☆'.repeat(5 - r.n)} "${r.txt}" <small>${when(r.m)}</small></p>`).join('') || '<p>No reviews yet.</p>'}
      <p>Tip: tech changes fast. Watch for <span class="new">NEW!</span> products and dump fading ones before they rot on the shelf.</p><button class="w98" id="quitT">Save and quit to title</button>`;
  $('#pcBody').innerHTML = h;
  const on = (sel, fn) => $('#pcBody').querySelectorAll(sel).forEach(b => b.onclick = () => { fn(b); drawPC(); });
  $('#pcTabs').querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { pcTab = b.dataset.pt; drawPC(); });
  on('[data-ord]', b => { const p = byId(b.dataset.ord), n = +b.dataset.n, c = n === 4 ? costOf(p, S.m) * 4 : Math.round(costOf(p, S.m) * 12 * (S.deal === p.id ? .7 : .88)); if(S.money < c) return; S.money -= c; S.orders.push({ p:p.id, n }); S.yr.ordered[p.id] = (S.yr.ordered[p.id] || 0) + n; sfx(600, .04); });
  on('#liq', () => { let got = 0; S.pallet = S.pallet.filter(b => { const p = byId(b.p); if(S.m > p.fade){ got += Math.round(costOf(p, S.m) * .4 * b.n); return false; } return true; }); S.money += got; host.float(`🗑️ +$${got}`); });
  on('[data-liqs]', b => { const s = S.shelves[+b.dataset.liqs], p = byId(s.p); S.money += Math.round(costOf(p, S.m) * .4 * s.st); s.st = 0; s.p = null; s.mk = 1; });
  on('[data-mk]', b => { const s = S.shelves[+b.dataset.mk]; s.mk = clamp(Math.round((s.mk + +b.dataset.d) * 10) / 10, .5, 2); });
  on('[data-clr]', b => { const s = S.shelves[+b.dataset.clr]; if(s.st) S.pallet.push({ p:s.p, n:s.st }); s.p = null; s.st = 0; s.mk = 1; });
  on('[data-hire]', b => { const s = S.cands.splice(+b.dataset.hire, 1)[0]; S.staff.push(s); sfx(700, .05); });
  on('[data-fire]', b => { S.staff = S.staff.filter(s => s.id !== b.dataset.fire); });
  on('[data-raise]', b => { const s = S.staff.find(s => s.id === b.dataset.raise); s.wage += 10; s.morale = clamp(s.morale + 22, 0, 100); });
  on('[data-ad]', b => { const a = ADS.find(x => x[0] === b.dataset.ad); if(S.money < a[2]) return; S.money -= a[2]; S.ad = a[0]; });
  on('[data-hr]', b => { S.hours = b.dataset.hr; });
  on('[data-up]', b => { const u = UPG.concat(EXP).find(x => x[0] === b.dataset.up); if(S.money < u[2]) return; S.money -= u[2]; S.upg[u[0]] = true; ev('upgrades', 1); host.visuals(); music.update(); });
  on('[data-paint]', b => { if(S.money < 300) return; S.money -= 300; S.decor.paint = b.dataset.paint; host.visuals(); });
  on('[data-floor]', b => { if(S.money < 800) return; S.money -= 800; S.decor.floor = b.dataset.floor; host.visuals(); });
  on('[data-post]', () => { if(S.money < 200) return; S.money -= 200; S.decor.posters = true; host.visuals(); });
  on('[data-loan]', b => { const a = +b.dataset.loan; S.debt += a; S.money += a; S.hadLoan = true; });
  on('[data-pay]', b => { const a = b.dataset.pay === 'all' ? S.debt : Math.min(+b.dataset.pay, S.debt); if(S.money < a) return; S.money -= a; S.debt = Math.max(0, Math.round(S.debt - a)); if(!S.debt && S.hadLoan) S.loanPaid = true; });
  on('[data-loc]', b => { const l = LOCS.find(x => x[0] === b.dataset.loc); if(S.money < l[2]) return; S.money -= l[2]; S.locs.push({ id:l[0], lvl:0 }); ev('stores', 1); });
  on('[data-lvl]', b => { S.locs.find(x => x.id === b.dataset.lvl).lvl = +b.dataset.v; });
  const q = $('#quitT'); if(q) q.onclick = () => { save(); location.reload(); }; }

/* ---------- sound + original in-store radio (idea 20) ---------- */
let AC; const ac = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
export function sfx(f, d){ try{ const a = ac(), o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.value = .05; g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d + .1); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d + .12); }catch(e){} }
// three eras of original music: 1999–2001 pop-punk, 2002–2005 R&B groove, 2006+ electro
export const music = { timer:null, step:0,
  style(){ return S.m < 36 ? { bpm:168, lead:'square', bass:'sawtooth', prog:[0, 7, 9, 5], scale:[0, 2, 4, 7, 9] } : S.m < 84 ? { bpm:92, lead:'triangle', bass:'sine', prog:[0, 5, 3, 7], scale:[0, 3, 5, 7, 10] } : { bpm:126, lead:'sawtooth', bass:'square', prog:[0, 0, 8, 10], scale:[0, 3, 7, 10, 12] }; },
  update(){ const want = S && S.upg.music && S.music && running; if(want && !this.timer) this.start(); if(!want && this.timer){ clearInterval(this.timer); this.timer = null; } },
  start(){ const st = this.style(), a = ac(), beat = 60 / st.bpm / 2; let mel = 0; this.cur = st;
    this.timer = setInterval(() => { if(document.hidden) return; const s = this.step++, root = 48 + st.prog[Math.floor(s / 16) % 4], t = a.currentTime + .02;
      const note = (midi, type, vol, len) => { const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + len + .02); };
      if(s % 2 === 0) note(root - 12, st.bass, .035, beat * 1.8);
      if(s % 4 === 0 || (st.bpm < 100 && s % 8 === 6)){ const n = a.createBufferSource(), b = a.createBuffer(1, 2000, a.sampleRate), d = b.getChannelData(0); for(let i = 0; i < 2000; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 2000); n.buffer = b; const g = a.createGain(); g.gain.value = s % 8 === 4 ? .05 : .02; n.connect(g).connect(a.destination); n.start(t); }
      if(Math.random() < .55){ mel = clamp(mel + pick([-1, 1, 1, 2, -2]), 0, st.scale.length * 2 - 1); note(root + 12 + st.scale[mel % st.scale.length] + 12 * Math.floor(mel / st.scale.length), st.lead, .018, beat * .9); }
      if(S && this.cur !== this.style()){ const nx = this.style(); if(nx.bpm !== this.cur.bpm){ clearInterval(this.timer); this.timer = null; this.start(); } }
    }, beat * 1000); },
  toggle(){ S.music = !S.music; this.update(); host.float(S.music ? '🎵 Radio on' : '🔇 Radio off'); } };

/* ---------- shared UI (styles, HUD, PC window, title) ---------- */
export function mountUI(keysHTML){
  const css = document.createElement('style'); css.textContent = `
#hud{position:fixed;inset:0;pointer-events:none;display:none}
.pill{position:absolute;background:#0b1020cc;border:2px solid #ffd23f;border-radius:12px;padding:6px 12px;font-weight:800;text-shadow:0 1px 0 #000}
#clock{top:12px;left:12px;font-size:18px}#money{top:12px;right:12px;font-size:20px;color:#7CFC8A}
#rep{top:56px;right:12px;font-size:13px;color:#ffd23f}#carry{bottom:30px;left:50%;transform:translateX(-50%);display:none}
#prompt{position:absolute;top:58%;left:50%;transform:translateX(-50%);font-size:15px;background:#000a;border-radius:10px;padding:6px 12px;display:none}
#float{position:absolute;inset:0}.fl{position:absolute;font-weight:900;font-size:22px;color:#7CFC8A;text-shadow:0 2px 0 #000;animation:up 1.4s forwards;transform:translateX(-50%);white-space:nowrap}
@keyframes up{to{transform:translate(-50%,-60px);opacity:0}}
#ticker{position:absolute;bottom:0;left:0;right:0;background:#1a0f3a;border-top:2px solid #ff4fd8;font-size:13px;padding:4px 10px;white-space:nowrap;overflow:hidden}
#title{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%,#3b1a6b,#0a0520 70%);z-index:5;text-align:center;padding:20px;overflow:auto}
.logo{font:900 86px/0.9 "Arial Black",Arial;letter-spacing:-2px;background:linear-gradient(180deg,#fff 0 40%,#ff4fd8 60%,#7b2ff7);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 18px #ff4fd8aa);transform:skew(-8deg)}
.logo b{color:#ffd23f;-webkit-text-fill-color:#ffd23f}
.btn{font:800 17px "Trebuchet MS",Arial;padding:11px 22px;border-radius:12px;border:3px solid #ffd23f;background:#ff4fd8;color:#fff;cursor:pointer;margin:6px;box-shadow:0 5px 0 #7b2ff7}
.btn.g{background:#1d1140}.btn:hover{filter:brightness(1.1)}
.keys{opacity:.8;font-size:14px;line-height:1.6;margin-top:16px}
#pc{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:#0008;z-index:6}
.win{width:min(920px,96vw);max-height:90vh;background:#c3c3c3;color:#000;border:2px solid;border-color:#fff #404040 #404040 #fff;font:13px "MS Sans Serif",Tahoma,Arial;display:flex;flex-direction:column}
.tb{background:linear-gradient(90deg,#000080,#1084d0);color:#fff;font-weight:bold;padding:4px 6px;display:flex;justify-content:space-between;align-items:center}
.tb button,.w98{font:13px Tahoma,Arial;background:#c3c3c3;border:2px solid;border-color:#fff #404040 #404040 #fff;padding:3px 9px;cursor:pointer;color:#000}
.w98:active{border-color:#404040 #fff #fff #404040}.w98:disabled{color:#808080}
.tabs{display:flex;gap:2px;padding:6px 6px 0;flex-wrap:wrap}.tabs .w98.on{background:#fff;font-weight:bold}
.body{background:#fff;margin:0 6px 6px;border:2px solid;border-color:#404040 #fff #fff #404040;padding:10px;overflow:auto;flex:1}
.body table{width:100%;border-collapse:collapse}.body td,.body th{border-bottom:1px solid #ddd;padding:5px;text-align:left}.body h4{margin:4px 0 8px}
.new{background:#ffd23f;font-weight:bold;padding:0 4px;font-size:11px}
#sum{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:#000a;z-index:7}
.card{background:#1d1140;border:3px solid #ffd23f;border-radius:16px;padding:22px 28px;min-width:340px;max-width:92vw;max-height:90vh;overflow:auto}
.card h2{margin:0 0 8px;color:#ffd23f}.card p{margin:5px 0}
.modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;max-width:760px;margin:10px auto}.modes .btn{margin:0;text-align:left;font-size:15px}.modes small{display:block;font-weight:400;opacity:.85;margin-top:4px}`;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', `<div id="title"><a href="../index.html" style="position:absolute;top:14px;left:16px;color:#fff;opacity:.7">‹ GXY Arcade</a>
  <div class="logo">RETAIL<b>99</b></div><p style="max-width:580px;opacity:.9;line-height:1.5">It's January 1999. You just opened a tiny electronics store at the mall. Stock the shelves, help shoppers, catch shoplifters, haggle, and keep up as VCRs give way to DVDs, iPods, flat screens and smartphones.</p>
  <div id="tBtns"></div><div class="keys">${keysHTML}</div></div>
  <div id="hud"><div id="cross"></div><div id="clock" class="pill"></div><div id="money" class="pill"></div><div id="rep" class="pill"></div><div id="carry" class="pill"></div><div id="prompt"></div><div id="float"></div><div id="ticker"></div></div>
  <div id="pc"><div class="win"><div class="tb"><span>💾 STORE.EXE · Back Office</span><button id="pcX">✕</button></div><div class="tabs" id="pcTabs"></div><div class="body" id="pcBody"></div></div></div>
  <div id="sum"><div class="card" id="sumC"></div></div>`);
  $('#pcX').onclick = closePC;
  addEventListener('keydown', e => { if(e.code === 'KeyM' && S && running) music.toggle(); if(e.code === 'Escape' && $('#pc').style.display === 'flex') closePC(); }); }
export function floatAt(t, x = '50%', y = '44%'){ const d = document.createElement('div'); d.className = 'fl'; d.textContent = t; d.style.left = x; d.style.top = y; $('#float').appendChild(d); setTimeout(() => d.remove(), 1400); }
export function title(onGo){ const s = load();
  $('#tBtns').innerHTML = `${s ? `<button class="btn" id="cont">▶ Continue · ${when(s.m)}${s.mode !== 'career' ? ' · ' + MODES[s.mode][0] : ''}</button><p style="opacity:.7;font-size:13px">Your save is shared between the 3D and 2D versions.</p>` : ''}<p><b>New store</b></p><div class="modes">${Object.entries(MODES).map(([k, [n, d]]) => `<button class="btn ${k === 'career' ? '' : 'g'}" data-mode="${k}">${n}<small>${d}</small></button>`).join('')}</div>`;
  const go = st => { S = st; $('#title').style.display = 'none'; startDay(); onGo(); };
  if(s) $('#cont').onclick = () => go(s);
  $('#tBtns').querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if(s && !confirm('Start a new store? Your old save will be replaced.')) return; const f = fresh(b.dataset.mode); localStorage.setItem(KEY, JSON.stringify(f)); go(f); }); }
window.R99core = { get S(){ return S; }, CUST, queue, spawn, ring, get day(){ return day; }, endDay:() => endDay(), update, pl, GOALS };
