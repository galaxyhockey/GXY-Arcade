/* YOUFL '27 Game Day part 3: press conferences, locker room (morale + player mood) and rivalries.
   Used by franchise.js. League fields: L.morale (0-100), L.hype (0-100), L.presser, L.room, L.rv {opp:{w,l}}; players: p.mood (-3..3). */
import { TEAMS } from './teams.js';

const pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const div = i => Math.floor(i / 4);
export const archRival = t => t ^ 1;                       // fixed division partner
export const isRival = (a, b) => div(a) === div(b);
export const rivalTag = (a, b) => archRival(a) === b ? '🔥 ARCH RIVAL' : isRival(a, b) ? '⚔️ DIVISION RIVAL' : '';
export const moraleBonus = L => L ? Math.round(((L.morale ?? 50) - 50) / 12) : 0;
export const moodTxt = m => m >= 2 ? '😄 Fired up' : m >= 1 ? '🙂 Happy' : m <= -2 ? '😠 Unhappy' : m <= -1 ? '😕 Frustrated' : '😐 Steady';

function bump(L, m = 0, h = 0){ L.morale = clamp((L.morale ?? 50) + m, 0, 100); L.hype = clamp((L.hype ?? 50) + h, 0, 100); }
function mood(p, d){ if(p) p.mood = clamp((p.mood || 0) + d, -3, 3); }

/* ---------- rivalries ---------- */
export function rivalResult(L, opp, won, addNews){
  if(!isRival(L.me, opp)) return;
  L.rv = L.rv || {}; const r = L.rv[opp] = L.rv[opp] || { w:0, l:0 };
  won ? r.w++ : r.l++;
  const arch = archRival(L.me) === opp;
  bump(L, (won ? 6 : -6) * (arch ? 1.5 : 1), (won ? 8 : -5) * (arch ? 1.5 : 1));
  addNews(L, `${arch ? '🔥' : '⚔️'} ${won ? 'Bragging rights' : 'A bitter loss'} against the ${TEAMS[opp].name}. All-time with you in charge: ${r.w}-${r.l}.`);
}

/* ---------- press conference after your game ---------- */
export function makePresser(L, opp, us, them, players){
  const won = us > them, m = us - them, star = players.slice().sort((a, b) => b.ovr - a.ovr)[0], qb = players.find(p => p.pos === 'QB');
  const hurt = players.filter(p => p.inj).sort((a, b) => b.ovr - a.ovr)[0], rv = rivalTag(L.me, opp), oname = TEAMS[opp].name;
  const Q = [];
  Q.push(won ? { q:`Coach, ${m >= 17 ? 'a blowout' : m <= 3 ? 'a nail-biter' : 'a solid win'} over the ${oname}. What clicked today?`,
      a:[['😎 Confident', 'We expected this. We are the best team in this league.', 4, 6], ['🙏 Humble', 'Credit to the guys. We still have a lot to clean up.', 3, 1], ['🔥 Fiery', `${oname} talked all week. We answered on the field.`, 5, 8, 'rv']] }
    : { q:`A ${m <= -17 ? 'rough' : 'tough'} ${-m}-point loss to the ${oname}. What went wrong?`,
      a:[['🧱 Own it', 'That is on me. I have to put my guys in better spots.', 4, -1], ['📢 Call them out', 'Some guys did not show up today. That has to change.', -4, 2, 'blame'], ['🫡 Stay positive', 'Long season. We will learn from it and bounce back.', 2, -2]] });
  if(qb) Q.push({ q:`How do you feel about ${qb.n} at quarterback right now?`,
    a:[['💪 Full support', `${qb.n.split(' ')[0]} is our guy. Period.`, 2, 1, 'qb+'], ['🤔 Evaluating', 'Every position is earned, every week.', -1, 0, 'qb-'], ['🎯 Push him', 'He knows he can play better, and he will.', 1, 2, 'qb0']] });
  if(rv) Q.push({ q:`Next time you see the ${TEAMS[archRival(L.me)].name}, anything to say to them?`,
    a:[['🔥 Trash talk', 'Circle the date. We are coming.', 3, 10, 'rv'], ['🤐 No comment', 'We respect every opponent.', 0, -2], ['😏 Subtle jab', 'Tell them to enjoy the view from second place.', 2, 6, 'rv']] });
  else if(hurt) Q.push({ q:`Any update on ${hurt.n}?`,
    a:[['🩹 Honest', `${hurt.inj.k}. We will not rush him back.`, 2, 0, 'hurt+'], ['🙈 Deflect', 'No injury talk today.', 0, -1], ['⏱️ Optimistic', 'He will be back sooner than you think.', 1, 2, 'hurt0']] });
  else if(star) Q.push({ q:`${star.n} has been the talk of the league. Is he the best ${star.pos} in football?`,
    a:[['🏆 No doubt', 'Best in the league, and it is not close.', 2, 4, 'star+'], ['📊 Team first', 'Nobody here is bigger than the team.', 2, 0, 'star-'], ['😂 Joke', 'Ask me again after he buys the team dinner.', 3, 2]] });
  L.presser = { opp, won, rv:!!rv, qs:Q.slice(0, 3), i:0, star:star && star.id, qb:qb && qb.id, hurt:hurt && hurt.id };
}
export function answerPresser(L, k, addNews){
  const P = L.presser, q = P.qs[P.i], [, line, dm, dh, tag] = q.a[k], ps = id => L.players[id];
  bump(L, dm, dh);
  if(tag === 'qb+') mood(ps(P.qb), 2); if(tag === 'qb-') mood(ps(P.qb), -2); if(tag === 'qb0') mood(ps(P.qb), 0);
  if(tag === 'star+') mood(ps(P.star), 1); if(tag === 'star-') mood(ps(P.star), -1);
  if(tag === 'hurt+') mood(ps(P.hurt), 1);
  if(tag === 'blame') Object.values(L.players).filter(p => p.t === L.me && p.ovr >= 80).forEach(p => mood(p, -1));
  if(tag === 'rv'){ L.rvHeat = (L.rvHeat || 0) + 1; }
  if(P.i === 0) addNews(L, `🎤 Coach: "${line}"`);
  P.i++; if(P.i >= P.qs.length) L.presser = null;
}

/* ---------- locker room events ---------- */
const EVENTS = [
  { need:p => p.ovr >= 80 && ['WR', 'RB', 'TE'].includes(p.pos), t:p => `${p.n} says he needs more touches to help this team win.`,
    a:[['🤝 Promise more', 'He will get his touches.', 0, p => mood(p, 2)], ['📋 Team plan', 'We spread it around. That is the plan.', 2, p => mood(p, -2)]] },
  { need:(p, L) => (L.morale ?? 50) < 45, t:() => 'The veterans want a players-only meeting after the rough stretch.',
    a:[['👍 Let them', 'Leaders lead.', 8], ['🚫 Shut it down', 'Meetings go through the coaches.', -5]] },
  { need:p => p.age <= 23, t:p => `Rookie ${p.n} was late to the team meeting.`,
    a:[['💸 Fine him', 'Rules are rules.', 3, p => mood(p, -1)], ['😌 Let it slide', 'Rookie mistake.', -3, p => mood(p, 1)]] },
  { need:() => true, t:() => 'The players are asking for a day off after a brutal week of practice.',
    a:[['🛋️ Day off', 'Rest up.', 6], ['🏋️ Practice anyway', 'Champions are made on days like this. (+15 XP for everyone)', -4, null, 'xp']] },
  { need:p => p.ovr >= 78, t:(p, L) => `${p.n} posted a hot take about the ${TEAMS[archRival(L.me)].name} online. It is going viral.`,
    a:[['📣 Back him', 'He is not wrong.', 2, p => mood(p, 1), 'hype'], ['🧯 Make him delete it', 'Not the time.', 1, p => mood(p, -2)]] },
  { need:p => p.age >= 31 && p.ovr >= 75, t:p => `Veteran ${p.n} asks to give the pregame speech this week.`,
    a:[['🎙️ Floor is his', 'Let the vet talk.', 5, p => mood(p, 2)], ['🙅 Not this week', 'Coach handles the speech.', -2, p => mood(p, -1)]] } ];
export function rollRoom(L, players){
  if(L.room || Math.random() > .35) return;
  const order = EVENTS.slice().sort(() => Math.random() - .5);
  for(const [i, e] of order.entries()){ const cands = players.filter(p => !p.inj && e.need(p, L)); if(!cands.length) continue;
    const p = pick(cands); L.room = { e:EVENTS.indexOf(e), p:p.id, txt:e.t(p, L) }; return; }
}
export function roomOptions(L){ return L.room ? EVENTS[L.room.e].a : []; }
export function answerRoom(L, k, players, addNews){
  const R = L.room, [lab, , dm, f, extra] = EVENTS[R.e].a[k], p = L.players[R.p];
  bump(L, dm, extra === 'hype' ? 6 : 0); if(f && p) f(p);
  if(extra === 'xp') players.forEach(q => q.xp = (q.xp || 0) + 15);
  addNews(L, `🚪 Locker room: ${R.txt} You chose: ${lab.replace(/^\S+ /, '')}.`);
  L.room = null;
}
