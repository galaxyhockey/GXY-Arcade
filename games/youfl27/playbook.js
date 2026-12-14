/* YOUFL '27 playbook: formations, 31 offensive plays, 9 defensive calls, team playbook styles, play-art diagrams and AI play-calling.
   Offsets are [back from the line (negative = backfield), sideline offset] in yards, before flipping for direction. */

export const FORMS = {
  'Singleback': { QB:[-1.2, 0], RB:[-6.5, 0], WR1:[-1, -20], WR2:[-1, 20], WR3:[-1.5, -11], TE:[-1, 6.4] },
  'Shotgun':    { QB:[-5, 0], RB:[-5, -2.2], WR1:[-1, -20], WR2:[-1, 20], WR3:[-1.5, -11], TE:[-1, 6.4] },
  'I-Form':     { QB:[-1.2, 0], RB:[-7.5, 0], TE:[-4.3, 0], WR1:[-1, -19], WR2:[-1, 19], WR3:[-1, 6.6] },
  'Trips':      { QB:[-5, 0], RB:[-5, -2.2], WR1:[-1, -20], WR2:[-1, 21], WR3:[-1.5, 15], TE:[-1.5, 9.5] },
  'Empty':      { QB:[-5, 0], RB:[-1.5, -13], WR1:[-1, -21], WR2:[-1, 21], WR3:[-1.5, 13], TE:[-1, 6.4] },
  'Pistol':     { QB:[-3.8, 0], RB:[-7, 0], WR1:[-1, -20], WR2:[-1, 20], WR3:[-1.5, 11], TE:[-1, -6.4] },
  'Goal Line':  { QB:[-1.2, 0], RB:[-6.5, 0], TE:[-1, 6.4], WR3:[-1, -6.6], WR1:[-4.3, -1.2], WR2:[-1, 12] },
};
// routes: [forward, inward] waypoints from the receiver's start (inward = toward the middle of the field)
export const ROUTES = {
  slant:[[3, 0], [14, 9]], go:[[45, 0]], seam:[[45, 0]], fade:[[40, -4]], curl:[[12, 0], [10, 1.5]], hitch:[[5, 0], [4, .5]], stick:[[6, 0], [5, 1.5]],
  out:[[7, 0], [7, -13]], deepout:[[13, 0], [13, -13]], comeback:[[15, 0], [12, -4]], in:[[6, 0], [6, 13]], dig:[[12, 0], [12, 15]],
  drag:[[3, 0], [6, 26]], cross:[[5, 0], [14, 28]], post:[[11, 0], [36, 12]], corner:[[11, 0], [30, -13]], flat:[[2, -11]],
  check:[[2, 0], [6, 5]], screen:[[-2, -6], [-1.5, -9]], bubble:[[-1, -4], [-1, -8]], wheel:[[1, -8], [25, -10]], sluggo:[[4, 0], [7, 5], [40, 3]],
  block:null };
export const ROUTE_CYCLE = ['go', 'slant', 'out', 'curl', 'in', 'post', 'corner', 'block'];

const P = (k, n, cat, f, r, x) => ({ k, n, cat, f, r, ...x });
export const PLAYS = [
  // runs: run kind decides the path (inside, outside, power, counter, draw, sneak, option)
  P('inside', 'Inside Zone', 'Run', 'Singleback', null, { run:'inside', d:'Steady run between the tackles' }),
  P('stretch', 'Outside Stretch', 'Run', 'Singleback', null, { run:'outside', d:'Race to the edge, boom or bust' }),
  P('power', 'Power O', 'Run', 'I-Form', null, { run:'power', d:'Fullback leads through the hole' }),
  P('counter', 'Counter', 'Run', 'Singleback', null, { run:'counter', d:'Step one way, cut back the other' }),
  P('draw', 'HB Draw', 'Run', 'Shotgun', null, { run:'draw', d:'Show pass, hand it off late' }),
  P('toss', 'Toss Sweep', 'Run', 'I-Form', null, { run:'outside', fast:true, d:'Pitch it wide and get to the corner' }),
  P('option', 'Read Option', 'Run', 'Pistol', null, { run:'option', d:'QB reads the end: keep or give' }),
  P('sneak', 'QB Sneak', 'Run', 'Goal Line', null, { run:'sneak', d:'Push forward for a yard' }),
  P('dive', 'Goal Line Dive', 'Run', 'Goal Line', null, { run:'power', d:'Everyone blocks, punch it in' }),
  // short passes
  P('slants', 'Slants', 'Short', 'Singleback', { WR1:'slant', WR2:'slant', WR3:'drag', TE:'flat', RB:'block' }, { d:'Quick throws over the middle' }),
  P('outs', 'Quick Outs', 'Short', 'Shotgun', { WR1:'out', WR2:'out', WR3:'hitch', TE:'stick', RB:'check' }, { d:'Get it out fast to the sideline' }),
  P('stick', 'Stick', 'Short', 'Trips', { WR1:'go', WR2:'flat', WR3:'stick', TE:'out', RB:'check' }, { d:'Triangle read on the trips side' }),
  P('mesh', 'Mesh', 'Short', 'Shotgun', { WR1:'go', WR2:'drag', WR3:'drag', TE:'curl', RB:'flat' }, { d:'Crossing drags rub off defenders' }),
  P('spacing', 'Spacing', 'Short', 'Empty', { WR1:'hitch', WR2:'hitch', WR3:'stick', TE:'curl', RB:'hitch' }, { d:'Five quick sit-downs across the field' }),
  P('screen', 'RB Screen', 'Short', 'Shotgun', { WR1:'go', WR2:'go', WR3:'curl', TE:'block', RB:'screen' }, { d:'Let them rush, dump it to the back' }),
  P('bubble', 'WR Bubble', 'Short', 'Trips', { WR1:'go', WR2:'block', WR3:'bubble', TE:'block', RB:'block' }, { d:'Throw it wide, blockers in front' }),
  // medium
  P('curl', 'Curl Flat', 'Medium', 'Singleback', { WR1:'curl', WR2:'curl', WR3:'out', TE:'seam', RB:'flat' }, { d:'Reliable mid-range sit-downs' }),
  P('smash', 'Smash', 'Medium', 'Shotgun', { WR1:'hitch', WR2:'hitch', WR3:'corner', TE:'corner', RB:'check' }, { d:'Hitch underneath, corner over the top' }),
  P('flood', 'Flood', 'Medium', 'Trips', { WR1:'post', WR2:'go', WR3:'deepout', TE:'flat', RB:'block' }, { d:'Three levels to one sideline' }),
  P('levels', 'Levels', 'Medium', 'Empty', { WR1:'dig', WR2:'in', WR3:'dig', TE:'in', RB:'out' }, { d:'In-routes stacked at 6 and 12' }),
  P('dagger', 'Dagger', 'Medium', 'Shotgun', { WR1:'dig', WR2:'go', WR3:'seam', TE:'check', RB:'flat' }, { d:'Clear the middle, dig behind it' }),
  P('ycross', 'Y-Cross', 'Medium', 'Singleback', { WR1:'go', WR2:'post', WR3:'curl', TE:'cross', RB:'check' }, { d:'Tight end crosses deep' }),
  P('comeback', 'Comebacks', 'Medium', 'Shotgun', { WR1:'comeback', WR2:'comeback', WR3:'seam', TE:'flat', RB:'check' }, { d:'Push deep, snap back to the sideline' }),
  // deep
  P('verts', 'Four Verticals', 'Deep', 'Shotgun', { WR1:'go', WR2:'go', WR3:'seam', TE:'seam', RB:'check' }, { d:'Everyone deep. Big-play shot' }),
  P('post', 'Post Corner', 'Deep', 'Singleback', { WR1:'post', WR2:'corner', WR3:'curl', TE:'out', RB:'flat' }, { d:'Attack the deep middle and sideline' }),
  P('sluggo', 'Slant & Go', 'Deep', 'Shotgun', { WR1:'sluggo', WR2:'sluggo', WR3:'drag', TE:'seam', RB:'check' }, { d:'Sell the slant, then go' }),
  P('hail', 'Hail Mary', 'Deep', 'Empty', { WR1:'go', WR2:'go', WR3:'go', TE:'go', RB:'go' }, { d:'Everybody to the end zone' }),
  // play action
  P('pa', 'PA Deep Shot', 'Play Action', 'Singleback', { WR1:'post', WR2:'go', WR3:'drag', TE:'block', RB:'block' }, { pa:true, d:'Fake the run, take a deep shot' }),
  P('boot', 'PA Boot', 'Play Action', 'I-Form', { WR1:'drag', WR2:'corner', WR3:'flat', TE:'flat', RB:'block' }, { pa:true, d:'Fake it and roll out' }),
  P('pacross', 'PA Crossers', 'Play Action', 'I-Form', { WR1:'cross', WR2:'dig', WR3:'seam', TE:'flat', RB:'block' }, { pa:true, d:'Freeze the linebackers, cross behind them' }),
  P('pafade', 'PA Fade', 'Play Action', 'Goal Line', { WR1:'flat', WR2:'fade', WR3:'flat', TE:'out', RB:'block' }, { pa:true, d:'Fake the dive, lob it to the corner' }),
];
export const DEFS = [
  { k:'cover1', n:'Cover 1 Man', cat:'Man', d:'Tight man coverage, one deep safety' },
  { k:'cover0', n:'Cover 0 Blitz', cat:'Pressure', d:'Everyone in man, six rushers. All or nothing' },
  { k:'cover2', n:'Cover 2', cat:'Zone', d:'Two deep halves, corners sit in the flats' },
  { k:'cover3', n:'Cover 3', cat:'Zone', d:'Three deep, four underneath' },
  { k:'cover4', n:'Cover 4', cat:'Zone', d:'Four deep quarters, takes away the long ball' },
  { k:'zblitz', n:'Zone Blitz', cat:'Pressure', d:'Linebackers rush, an end drops into coverage' },
  { k:'prevent', n:'Prevent', cat:'Zone', d:'Rush three, keep everything in front' },
  { k:'goalline', n:'Goal Line', cat:'Run', d:'Heavy front, tight man on the receivers' },
  { k:'runstop', n:'Run Stop', cat:'Run', d:'Load the box, stuff the run' },
];
// zones: [depth past the line, sideline offset]
export const ZONES = {
  cover2:{ CB1:[5, -18], CB2:[5, 18], FS:[20, -12], SS:[20, 12], OLB1:[9, -10], MLB:[11, 0], OLB2:[9, 10] },
  cover3:{ CB1:[22, -16], CB2:[22, 16], FS:[24, 0], SS:[9, 12], OLB1:[7, -13], MLB:[8, 0], OLB2:[7, 13] },
  cover4:{ CB1:[20, -18], CB2:[20, 18], FS:[19, -6], SS:[19, 6], OLB1:[8, -10], MLB:[9, 0], OLB2:[8, 10] },
  zblitz:{ CB1:[22, -16], CB2:[22, 16], FS:[24, 0], SS:[9, 12], LE:[6, -12], OLB2:[8, 8] },
  prevent:{ CB1:[28, -18], CB2:[28, 18], FS:[34, -8], SS:[34, 8], OLB1:[14, -12], MLB:[16, 0], OLB2:[14, 12], DT2:[8, 0] },
};
export const MAN = { CB1:'WR1', CB2:'WR2', SS:'WR3', OLB1:'TE', OLB2:'RB' };

/* team playbook styles: offense flavor + defensive personality + signature plays */
export const STYLES = [
  { k:'air', n:'Air Raid', pass:.68, deep:.4, sig:['verts', 'mesh', 'levels', 'spacing'], def:'cover4' },
  { k:'ground', n:'Ground & Pound', pass:.38, deep:.25, sig:['power', 'toss', 'boot', 'dive'], def:'runstop' },
  { k:'west', n:'West Coast', pass:.58, deep:.18, sig:['slants', 'stick', 'ycross', 'screen'], def:'cover2' },
  { k:'spread', n:'Spread Option', pass:.52, deep:.3, sig:['option', 'bubble', 'smash', 'draw'], def:'cover3' },
  { k:'vert', n:'Vertical Attack', pass:.6, deep:.55, sig:['post', 'sluggo', 'pa', 'dagger'], def:'cover1' },
  { k:'pro', n:'Pro Balanced', pass:.5, deep:.3, sig:['inside', 'curl', 'pacross', 'flood'], def:'zblitz' },
];
export const styleOf = (TEAMS, t) => STYLES[Math.max(0, TEAMS.findIndex(x => x.abbr === t.abbr)) % STYLES.length];

/* play-art: small top-down diagram (offense going up) */
export function playArt(p){
  const F = FORMS[p.f], W = 150, H = 92, sx = z => W / 2 + z * 2.9, sy = f => 64 - f * 2.1;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="art"><rect width="${W}" height="${H}" rx="6" fill="#0d2a17"/><line x1="0" y1="64" x2="${W}" y2="64" stroke="#ffffff55" stroke-width="1"/>`;
  for(const z of [-4.4, -2.2, 0, 2.2, 4.4]) s += `<rect x="${sx(z) - 2.6}" y="${sy(-.9) - 2.6}" width="5.2" height="5.2" fill="#cbd5e1"/>`;
  const col = { WR1:'#ef4444', WR2:'#3b82f6', WR3:'#22c55e', TE:'#eab308', RB:'#a855f7' };
  for(const role of ['WR1', 'WR2', 'WR3', 'TE', 'RB']){
    const [f0, z0] = F[role], rt = p.r ? p.r[role] : null, inward = z0 === 0 ? 1 : -Math.sign(z0);
    if(rt && ROUTES[rt]){ let d = `M${sx(z0)} ${sy(f0)}`; for(const [f, i] of ROUTES[rt]) d += ` L${sx(z0 + inward * i)} ${Math.max(4, sy(f0 + f * .6))}`;
      s += `<path d="${d}" fill="none" stroke="${col[role]}" stroke-width="2" marker-end="url(#ah)"/>`; }
    else if(rt === 'block' || (p.run && role !== 'RB')) s += `<path d="M${sx(z0)} ${sy(f0)} l0 -6 m-3 0 l6 0" stroke="#94a3b8" stroke-width="1.6"/>`;
    s += `<circle cx="${sx(z0)}" cy="${sy(f0)}" r="3.4" fill="${col[role]}"/>`;
  }
  const [qf, qz] = F.QB; s += `<circle cx="${sx(qz)}" cy="${sy(qf)}" r="3.4" fill="#fff"/>`;
  if(p.run){ const [rf, rz] = F.RB, side = { outside:16, counter:-6, power:3, inside:1.5, draw:1, option:-12, sneak:0 }[p.run] ?? 2;
    const from = p.run === 'sneak' || p.run === 'option' ? [qf, qz] : [rf, rz];
    s += `<path d="M${sx(from[1])} ${sy(from[0])} Q${sx(side * .4)} ${sy(-1)} ${sx(side)} ${sy(9)}" fill="none" stroke="#f97316" stroke-width="2.4" marker-end="url(#ah)"/>`; }
  if(p.pa) s += `<text x="${W - 6}" y="12" text-anchor="end" font-size="9" font-weight="800" fill="#facc15">PA</text>`;
  return s.replace('<rect', '<defs><marker id="ah" viewBox="0 0 6 6" refX="4" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6z" fill="#fff"/></marker></defs><rect') + '</svg>';
}

/* AI offense: situation + team style */
export function aiOffCall(S, style){
  const y = S.yard, togo = S.togo, down = S.down, late = (S.q >= 4 || S.ot) && S.clock < 150, lead = S.score[S.poss] - S.score[1 - S.poss];
  const by = cats => PLAYS.filter(p => cats.includes(p.cat) && (y > 90 || p.f !== 'Goal Line') && !(p.k === 'hail' && !(late && y < 60)));
  if(late && lead > 0 && S.clock < 100) return pick(by(['Run']).filter(p => p.run !== 'option'));
  if(late && lead < 0 && S.clock < 40 && y < 60) return PLAYS.find(p => p.k === 'hail');
  if(y >= 97) return pick(PLAYS.filter(p => ['sneak', 'dive', 'pafade', 'slants'].includes(p.k)));
  if(togo <= 1) return pick(PLAYS.filter(p => ['sneak', 'power', 'inside', 'dive'].includes(p.k)));
  let pass = style.pass + (down === 3 && togo >= 5 ? .35 : 0) + (late && lead < 0 ? .3 : 0) - (late && lead > 0 ? .3 : 0) + (down === 1 ? -.06 : 0);
  if(Math.random() < .3){ const sig = PLAYS.filter(p => style.sig.includes(p.k) && (p.run ? Math.random() > pass : Math.random() < pass)); if(sig.length) return pick(sig); }
  if(Math.random() > pass) return pick(by(['Run', 'Play Action']).filter(p => p.run || Math.random() < .3).filter(p => p.run !== 'sneak'));
  const deep = style.deep + (togo >= 15 ? .3 : 0);
  return pick(by(Math.random() < deep ? ['Deep', 'Play Action'] : togo <= 6 ? ['Short', 'Medium'] : ['Medium', 'Short', 'Deep']));
}
export function aiDefCall(S, style){
  const togo = S.togo, y = S.yard, late = (S.q >= 4 || S.ot) && S.clock < 120, lead = S.score[1 - S.poss] - S.score[S.poss];
  if(y >= 95) return 'goalline';
  if(late && lead > 0 && lead <= 8 && togo >= 8) return pick(['prevent', 'cover4', 'cover3']);
  if(Math.random() < .3) return style.def;
  if(togo <= 2) return pick(['runstop', 'cover0', 'cover1', 'goalline']);
  if(togo >= 9) return pick(['cover3', 'cover4', 'cover2', 'zblitz', 'cover1']);
  return pick(['cover1', 'cover2', 'cover3', 'zblitz', 'runstop', 'cover0']);
}
const pick = a => a[Math.floor(Math.random() * a.length)];
