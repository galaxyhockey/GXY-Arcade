// Gateway City Crime — Act IV: Everybody Has a Price (M25–M33). Heist 2.
import { G, P, POI } from './core.js';
import { MISSIONS, LOOK, road } from './missions.js';
import { setHeat, heat } from './entities.js';
import { sfx } from './audio.js';

const L = { ...LOOK,
  lauren: { shirt: 0x7a4a8c, pants: 0x2b2b38, skin: 0xf1c27d, hair: 0x6a4a2a },
  maddie: { shirt: 0xffb6c1, pants: 0x3a5a8a, skin: 0xf1c27d, hair: 0x9a7a4a },
  moretti: { shirt: 0x1a1a1a, pants: 0x1a1a1a, skin: 0xe0ac69, hair: 0x666666 },
  darius: { shirt: 0x1a2a4a, pants: 0x22222a, skin: 0x8d5524, hair: 0x111111 },
  hayes: { shirt: 0x3a3a48, pants: 0x22222a, skin: 0x8d5524, hair: 0x111111 },
  rebecca: { shirt: 0x0f6c8c, pants: 0x1d1d25, skin: 0x8d5524, hair: 0x111111 },
  david: { shirt: 0x1d1d25, pants: 0x1d1d25, skin: 0x8d5524, hair: 0x888888 },
  cross: { shirt: 0xe8e8ea, pants: 0x1a1a1a, skin: 0xf1c27d, hair: 0x6a4a2a },
  accountant: { shirt: 0x6a7a8a, pants: 0x30343a, skin: 0xffdbac, hair: 0x3b2414 },
  worker: { shirt: 0xd8a02a, pants: 0x30343a },
};
// South-sidewalk spot of a POI, offset along the street; and a lane on the road in front of it.
const walk = (id, dx = 0) => ({ x: POI[id].x + dx, z: POI[id].z });
const lane = (id, dx = 0) => ({ x: POI[id].cx + dx, z: (POI[id].b[1] + 1) * P + 3.4 });
const all = m => n => { for (const w of ['ryan', 'matt', 'jessica']) if (w !== G.save.active && G.save.chars[w].unlocked) m.payChar(w, n); };
const quiz = async (m, q, opts, right, miss = 'Not quite. Look again.') => { let ok = false; while (!ok) { ok = (await m.choice(q, opts)) === right; if (!ok) G.ui.toast(miss); } sfx('pickup'); };

MISSIONS.push(
{
  id: 'M25', title: 'The Price of Friendship', who: 'ryan', where: 'Belleville · Evening', start: 'parts', pay: 0,
  async run(m) {
    m.time(18, 30);
    if (m.from === 0) {
      m.ped(walk('parts', 2), LOOK.ethan, { h: Math.PI });
      await m.marker(walk('parts', 1), 'Ask around about Caleb at Metro Auto Parts', { foot: 1, press: 1, r: 2.4 });
      await m.say([['Counter guy', "Caleb? Came in last week buying nothing. Kept looking out the window."]]);
      m.ped(walk('coffee', 2), {}, { h: Math.PI });
      await m.marker(walk('coffee', 1), 'Check with the regulars at Eastbank Coffee', { foot: 1, press: 1, r: 2.4 });
      await m.say([['Regular', "He sits in the lot by your old shop most nights. Just sits there."]]);
      m.checkpoint(1);
    }
    const c = m.ped(walk('delvin', -4), LOOK.caleb, { h: Math.PI });
    await m.marker(walk('delvin', -2), 'Find Caleb outside the old detailing shop', { r: 3 });
    await m.say([['Caleb', "Ryan! Heh. You look terrible, man."], ['Ryan', 'The financial center, Caleb.'], ['Caleb', "...Moretti paid me for little stuff at first. Where you were. Who you talked to. Then he stopped paying and started threatening."]]);
    const k = await m.choice('What do you want from Caleb?', ['Ask him to be a witness — tell the truth on the record', 'Cut him off — tell him to stay away from you']);
    m.flag(k === 0 ? 'caleb_cooperates' : 'caleb_severed');
    await m.say(k === 0 ? [['Caleb', "...Okay. Okay. I'll say it. All of it."]] : [['Ryan', "Stay away from me, Caleb. Stay away from my family."], ['Caleb', '...Yeah. Fair.']]);
    G.ui.card("CALEB'S PHONE", 'Saved messages from an unlisted number, Feb–Nov 2026.<br><i>"Where is Delvin tonight."</i> <i>"Financial center. Good."</i>');
    m.flag('caleb_messages'); G.save.evidence.caleb_messages = true;
    await m.say([['Caleb', 'At first I thought I was keeping you alive.'], ['Ryan', 'At what point did the money become the important part?'], ['', '*Caleb does not answer.*']]);
    c.state = 'walk';
  },
},
{
  id: 'M26', title: 'Broken Homes', who: 'matt', where: 'Tow yard / Southside · Afternoon', start: 'towyard', pay: 600,
  async run(m) {
    const T = POI.towyard; m.time(15);
    if (m.from === 0) {
      await m.say([['Lauren (phone)', 'Somebody left a note on your gate, Matt. With Maddie\'s name on it.'], ['Lauren (phone)', "I don't want you to fix it. I want a plan. A safe one."]]);
      const staff = [m.ped(walk('towyard', -6), L.worker, { h: 0 }), m.ped(walk('towyard', 6), L.worker, { h: 0 })];
      await m.marker(walk('towyard', -5), 'Tell the yard staff to head to the safe zone', { foot: 1, press: 1, r: 2.4 });
      for (const s of staff) { s.state = 'walk'; s.path = [[POI.rec.x, POI.rec.z]]; s.speed = 2.2; }
      await m.say([['Matt', 'Rec center. Stay inside until I call. Go.']]);
      await m.marker(walk('towyard', 3), 'Repair the gate motor', { foot: 1, r: 2.4 });
      await m.timing('Gate motor: tighten the bolts', 3);
      m.flag('yard_repaired');
      const car = m.car('Ridgeline', lane('towyard', -8), Math.PI / 2, { paint: 0x2b2b2b });
      await m.enter(car, 'Get in the truck');
      await m.marker(lane('southgate'), 'Pick up Lauren and Maddie at the Southgate Diner', { car, r: 8 });
      m.passenger(car, L.lauren);
      await m.marker(lane('rec'), 'Drop them at the Rec Center (public, staffed, safe)', { car, park: 1, r: 8 });
      m.checkpoint(1);
    }
    m.ped(walk('rec', 2), L.lauren, { h: Math.PI }); m.ped(walk('rec', 3.2), L.maddie, { h: Math.PI });
    const k = await m.choice('Lauren asks what really happened in 2019', ['Tell her the truth — the truck, Danny, all of it', '"It\'s handled. Don\'t worry about it."']);
    m.flag('matt_honest_to_lauren', k === 0);
    await m.say(k === 0 ? [['Lauren', '...Thank you for finally saying it out loud.']] : [['Lauren', "That's what you said in 2019."]]);
    await m.marker('arcade', 'Head to the Switchback Arcade', { r: 6 });
    await m.say([['Thug', "Message was for you, Schatterbrand. Not the kid."]]);
    await m.fight([m.enemy(walk('arcade', -8)), m.enemy(walk('arcade', 8))], 'Matt: deal with the men who left the note');
    await m.say([['Lauren (phone)', "I don't need another version of the story. I need you to stop making new ones."], ['Matt', "I'm going to finish this. Then no more stories."]]);
  },
},
{
  id: 'M27', title: 'The Holmes Affair', who: 'jessica', where: 'Downtown corporate event · Night', start: 'hotel', pay: 700,
  async run(m) {
    m.time(20, 30);
    if (m.from === 0) {
      m.ped(walk('hotel', 3), L.rebecca, { h: Math.PI });
      await m.say([['Rebecca', "Please don't turn tonight into a show, Jess."], ['Jessica', "I'm just here for the canapés."]]);
      const ex = [['Investor', 'Cross says the Phase 2 ceremony is Friday. Biggest ribbon in city history.'], ['Board member', "The consolidation closes the same day. Very tidy."]];
      for (let i = 0; i < 2; i++) { m.ped(walk('hotel', -8 + i * 16), { shirt: 0x24314a, pants: 0x1a1a1a }, { h: Math.PI }); await m.marker(walk('hotel', -8 + i * 16 + 1.5), `Mingle with the guests (${i}/2)`, { foot: 1, press: 1, r: 2.4 }); await m.say([ex[i]]); }
      await m.marker(walk('hotel', 12), 'Pick up the public event program (E)', { foot: 1, press: 1, r: 2.2, color: 0x7cff6b });
      G.ui.card('EVENT PROGRAM', 'Friday, 7 PM — Gateway Renewal Phase 2 Ceremony<br>Remarks: Evelyn Cross · Special thanks: David R. Holmes');
      m.checkpoint(1);
    }
    m.ped(walk('hotel', -14), L.david, { h: Math.PI });
    await m.marker(walk('hotel', -12.5), 'Meet your father on the terrace', { foot: 1, r: 2.4 });
    await m.say([['David', 'I brought you something. Emails. My own.']]);
    await quiz(m, 'Which excerpt shows who ordered your report buried?', ['"Lunch Thursday? — E."', '"The Holmes report must not reach the board. — E.C."  /  "Understood. — D.H."', '"Q3 numbers attached."'], 1);
    await m.say([['David', 'I let them end your career. I was protecting the firm.'], ['Jessica', 'You were protecting yourself.'], ['Evelyn Cross', "*arriving* There's a seat on my team for someone with your eye, Ms. Holmes."], ['Jessica', 'Not tonight.']]);
    const k = await m.choice('What do you tell Rebecca?', ['The truth about Dad, right now', 'Nothing yet — protect her until this is over']);
    m.flag('rebecca_informed', k === 0); m.flag('david_complicity'); G.save.evidence.david_emails = true;
  },
},
{
  id: 'M28', title: 'Operation Midnight', who: 'any', where: 'Freight corridor · Night · HEIST 2', start: 'depot', pay: 3000,
  async run(m) {
    let ap = G.save.flags.heist2_route === 'direct' ? 1 : 0;
    if (m.from === 0) {
      m.become('jessica'); m.time(21); m.tp('depot');
      G.ui.card('HEIST BOARD — OPERATION MIDNIGHT', 'Target: the master ledger, moving by rail tonight<br>Deadline: before the corporate transfer<br>Crew: Ryan (moving set piece) · Matt (security) · Jessica (ledger)');
      await m.say([['Matt', 'Last time we did this, somebody died.'], ['Jessica', 'Last time nobody planned it but Moretti.'], ['Ryan', "Can we argue in the car?"]]);
      ap = await m.choice('Choose the approach', ['DIVERSION — timing and avoidance', 'DIRECT — hit the train crew head-on']);
      m.flag('heist2_route', ap ? 'direct' : 'diversion');
      await m.say([['Jessica', "Rehearsal. Ryan drives, Matt boards, I crack the case. Say it back."]]);
      await m.timing('Crew rehearsal: call your cue', 3);
      m.become('ryan'); m.tp(lane('depot', -12));
      const car = m.car('Ironclad', lane('depot', -6), Math.PI / 2, { paint: 0x202428 });
      await m.enter(car, 'Prep: vehicle condition check — get in');
      for (const [i, p] of [road(-4, -2), road(-2, -2), road(-2, -4)].entries()) await m.marker(p, `Condition check run (${i + 1}/3)`, { car, r: 12, timer: 28, timerFail: 'Brakes need work. Try again.' });
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('ryan'); m.time(23, 30); m.tp(lane('depot', -12));
      const car = m.car('Ironclad', lane('depot', -6), Math.PI / 2, { paint: 0x202428 }); m.watch(car, 'The truck was wrecked.');
      await m.enter(car, 'Ryan: get in');
      m.passenger(car, LOOK.matt);
      const train = m.car('CargoMax', { x: car.x + 18, z: car.z }, Math.PI / 2, { paint: 0x4a4f57 });
      await m.convoy(train, road(-8, -4), ap ? 'Ryan: run down the ledger truck' : 'Ryan: shadow the ledger truck — stay unseen', 8, 70);
      m.checkpoint(2);
    }
    if (m.from <= 2) {
      m.become('matt'); m.time(23, 45); m.tp(road(-8, -4, .5));
      const at = G.player;
      if (ap) await m.fight([m.enemy({ x: at.x + 8, z: at.z + 6 }, LOOK.guard), m.enemy({ x: at.x - 8, z: at.z + 6 }, LOOK.guard), m.enemy({ x: at.x, z: at.z + 12 }, LOOK.guard, { hp: 100 })], 'Matt: take down the truck crew');
      else { const g = [m.patrol({ x: at.x + 10, z: at.z + 4 }, [[at.x + 14, at.z + 4], [at.x - 14, at.z + 4]])]; await m.stealth(g, { x: at.x, z: at.z + 9 }, 'Matt: slip past the guard to the truck', { r: 2.5 }); }
      m.become('jessica'); m.tp({ x: at.x, z: at.z + 8 });
      G.ui.card('LEDGER CASE', 'A four-digit lock. Sticky note inside the lid: "same as the transfer."');
      await quiz(m, 'Enter the code', ['1121', '0902', '0419'], 2, 'Wrong. Think: which transfer?');
      await m.timing('Pattern lock: hold steady', 3);
      m.flag('master_ledger'); G.save.evidence.master_ledger = true;
    }
    await m.marker('safehouse', 'Get the ledger to the safehouse', { r: 8 });
    await m.say([['Jessica', 'Pending consolidation — closes Friday at the Phase 2 ceremony.'], ['Matt', "Where's my money, Jess?"], ['Jessica', 'Still attached to the city.'], ['Ryan', "Then let's stop pretending this is just a paycheck."]]);
    all(m)(3000);
  },
},
{
  id: 'M29', title: 'Fire at Riverline', who: 'ryan', where: 'Metro East · Night', start: 'riverline', pay: 600,
  async run(m) {
    m.time(22);
    if (m.from === 0) {
      await m.say([['Tiana (phone)', 'Ryan — they hit the garage. There is smoke everywhere. Please.']]);
      await m.marker(lane('riverline', -10), 'Get to Riverline Garage', { r: 9 });
      const st = [m.ped(walk('riverline', -6), L.worker), m.ped(walk('riverline', 6), L.worker)];
      for (let i = 0; i < 2; i++) { await m.marker(walk('riverline', i ? 5 : -5), `Guide the workers out (${i}/2)`, { foot: 1, press: 1, r: 2.4 }); st[i].state = 'walk'; st[i].path = [[POI.riverline.x + (i ? 30 : -30), POI.riverline.z + 6]]; }
      await m.marker(walk('riverline', 10), 'Hit the emergency shutoff (E)', { foot: 1, press: 1, r: 2.2, color: 0xff7a2a });
      m.ped(walk('riverline', 1), LOOK.tiana, { h: Math.PI });
      await m.say([['', '*Tiana is hurt — a cut on her arm, and she is coughing hard.*'], ['Paramedic', "We've got her. Back up, please."]]);
      m.flag('tiana_injured');
      m.checkpoint(1);
    }
    const k = await m.choice('The attackers are getting away', ['Matt stays to protect the staff; Ryan chases alone', 'Wait for responders, then both chase']);
    m.flag('riverline_protection', k === 0);
    const car = m.car('Redline', lane('riverline', -6), Math.PI / 2, { paint: 0x9a1b1b }); m.watch(car, 'Your car was wrecked.');
    await m.enter(car, 'Ryan: get in');
    if (k === 1) m.passenger(car, LOOK.matt);
    const r = m.rival('Breaker', lane('riverline', 60), Math.PI / 2);
    await m.lose([r], 'Shake the attackers — make them quit', 140);
    await m.marker(lane('riverline'), 'Go back to Riverline', { car, r: 9 });
    await m.say([['Tiana', "Don't you dare make this a reason to hurt somebody, Ryan."], ['Ryan', '...'], ['Matt', '*quietly* I know that look. I wore it for six years.']]);
    all(m)(600);
  },
},
{
  id: 'M30', title: 'Enemy of My Enemy', who: 'jessica', where: 'Industrial office · Evening', start: 'depot', pay: 1000,
  async run(m) {
    m.time(19);
    if (m.from === 0) {
      m.ped(walk('depot', -2), L.darius, { h: Math.PI }); m.ped(walk('depot', 3), L.moretti, { h: Math.PI });
      await m.say([['Darius', 'Neutral ground. Nobody touches anybody.'], ['Moretti', "Cross is cutting me out. She'll hang 2019 on me alone. I have a record that says otherwise."], ['Moretti', 'You protect my people, you get a copy.']]);
      const k = await m.choice("Moretti's terms", ['Accept limited cooperation — no violence, paperwork only', 'Reject his terms']);
      m.flag('moretti_deal', k === 0 ? 'limited' : 'rejected');
      await m.say(k === 0 ? [['Moretti', 'Paperwork only. Fine.']] : [['Moretti', 'Then enjoy your walk home.'], ['Darius', '*slides an envelope to Jessica* My copy. Not his.']]);
      G.ui.card('CROSS ↔ MORETTI', 'A 2026 memo from Cross Strategies: "Moretti Logistics to be removed from Phase 2 after Friday."');
      m.flag('cross_rivalry_proof'); G.save.evidence.cross_rivalry = true;
      m.checkpoint(1);
    }
    await m.say([['', "*Headlights. Cross's men.*"], ['Darius', 'Back way. Go!']]);
    await m.marker(walk('depot', -24), 'Jessica: get out the back with the papers', { foot: 1, r: 3, timer: 25, timerFail: 'They cornered you.' });
    m.become('matt'); m.tp(walk('depot', 6));
    await m.fight([m.enemy(walk('depot', 14)), m.enemy(walk('depot', 18)), m.enemy(walk('depot', -10))], 'Matt: cover her escape');
    m.ped(walk('depot', 2), L.moretti, { h: Math.PI });
    await m.say([['Moretti', "I'm not the reason this city is for sale."], ['Jessica (radio)', "No. You're just one of the buyers."], ['Matt', 'Why did Danny have to die?'], ['Moretti', 'Collateral.'], ['', '*Moretti leaves.*']]);
    all(m)(1000);
  },
},
{
  id: 'M31', title: 'No More Favors', who: 'ryan', where: 'Belleville · Day', start: 'delvin', pay: 0,
  async run(m) {
    m.time(11);
    if (m.from === 0) {
      m.ped(walk('delvin', 2), LOOK.denise, { h: Math.PI }); m.ped(walk('delvin', 3.4), LOOK.ethan, { h: Math.PI });
      await m.say([['Denise', 'Somebody slashed my tires, Ryan. In my driveway.'], ['Ethan', "Let me help! I can—"], ['Ryan', "No. Not this. You're out of it, E."]]);
      for (let i = 0; i < 3; i++) await m.marker(walk('delvin', -6 + i * 5), `Load the family's things (${i}/3)`, { foot: 1, press: 1, r: 2.2 });
      const car = m.car('Ridgeline', lane('delvin', -6), Math.PI / 2, { paint: 0x5a5a5a }); m.watch(car, 'The truck was wrecked.');
      await m.enter(car, 'Get in the truck');
      m.passenger(car, LOOK.denise);
      await m.marker(lane('grocery', -10), "Drive them to the cousin's place by the grocery", { car, park: 1, r: 8 });
      m.checkpoint(1);
    }
    await m.marker('ryanApt', 'Go back to your apartment for the last things', { r: 5 });
    await m.marker(walk('ryanApt', 2), 'Grab the box from the closet (E)', { foot: 1, press: 1, r: 2.2, color: 0x7cff6b });
    G.ui.card('OLD BOX', 'Photos. A Delvin Detail key on a lanyard. A business card he printed in 2023 and never handed out.');
    m.ped(walk('ryanApt', -2), LOOK.denise, { h: Math.PI });
    const k = await m.choice('Denise is waiting', ['Apologize. No excuses.', 'Hand her money for the tires and the move']);
    m.flag('ryan_family_accountability', k === 0);
    await m.say(k === 0 ? [['Denise', "...That's the first time you didn't explain."]] : [['Denise', 'You can pay for the car. You cannot pay me to trust you.']]);
    await m.say([['', '*Ryan turns the old shop key over in his hand.*'], ['Ryan', 'Different life. After this.']]);
  },
},
{
  id: 'M32', title: 'The Last Honest Man', who: 'jessica', where: 'Downtown · Day', start: 'cafe', pay: 500,
  async run(m) {
    m.time(13);
    if (m.from === 0) {
      m.ped(walk('cafe', 2), L.hayes, { h: Math.PI });
      await m.say([['Det. Hayes', "My accountant can corroborate the ledger. Public places only. Cross has friends."]]);
      const w = m.follower(walk('cafe', -2), L.accountant, 'Witness');
      for (const id of ['studio', 'civic']) { await m.marker(walk(id), `Escort the witness to ${POI[id].name}`, { foot: 1, r: 4 }); if (Math.hypot(w.x - G.player.x, w.z - G.player.z) > 15) { w.x = G.player.x - 2; w.z = G.player.z; } }
      m.checkpoint(1);
    }
    await m.say([['Witness', 'Transfer 0419. I booked it in September 2019 on instructions from Cross Strategies. I have the original memo.']]);
    m.flag('witness_testimony'); G.save.evidence.witness_testimony = true;
    await m.say([['', '*A man in a hoodie grabs for the witness\'s bag.*']]);
    await m.fight([m.enemy(walk('civic', 8))], 'Stop the grab');
    await quiz(m, 'The recorder glitched. Rebuild the backup — which file is the full testimony?', ['testimony_0419_partial.m4a (0:42)', 'testimony_0419_full.m4a (11:08)', 'voice_memo_lunch.m4a (1:15)'], 1);
    const k = await m.choice('Hayes asks for an independent copy', ['Authorize an independent copy for the investigator', 'Keep exclusive control yourself']);
    m.flag('independent_testimony_copy', k === 0);
    m.ped(walk('civic', -3), L.hayes, { h: Math.PI });
    await m.say([['Det. Hayes', "*reads her phone* ...I'm under internal review. Off the case, effective now."], ['Jessica', 'So what now?'], ['Det. Hayes', 'Now you decide whether this was ever about the truth.']]);
    m.flag('hayes_suspended');
  },
},
{
  id: 'M33', title: 'City of Wolves', who: 'any', where: 'Citywide / tow yard · Night', start: 'towyard', pay: 1200,
  async run(m) {
    m.time(22);
    const ally = G.save.flags.caleb_cooperates ? 'Caleb' : 'a Darius Freight driver';
    if (m.from === 0) {
      m.become('ryan'); m.tp(lane('delvin', -12));
      await m.say([['Radio', 'Reports of break-ins and fires across the metro tonight—'], ['Ryan (phone)', `${ally} is pinned down at the Eastside Lot. I'm going.`]]);
      const car = m.car('Vesper', lane('delvin', -6), Math.PI / 2, { paint: 0x0f6c8c }); m.watch(car, 'Your car was wrecked.');
      await m.enter(car, 'Ryan: get in');
      await m.marker(lane('lotB'), `Rescue ${ally} at the Eastside Lot`, { car, r: 9, timer: 75, timerFail: 'Too late.' });
      m.passenger(car, G.save.flags.caleb_cooperates ? LOOK.caleb : L.worker);
      await m.lose([m.rival('Breaker', lane('lotB', 70), -Math.PI / 2)], 'Shake the attackers', 150);
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('matt'); m.time(22, 30); m.tp(walk('towyard'));
      await m.fight([m.enemy(walk('towyard', -10)), m.enemy(walk('towyard', 10)), m.enemy(walk('towyard', 16), LOOK.thug, { hp: 100, dmg: 8 })], 'Matt: protect the yard staff');
      m.checkpoint(2);
    }
    if (m.from <= 2) {
      m.become('jessica'); m.time(22, 50); m.tp(walk('jessApt'));
      await m.marker(walk('jessApt', 4), 'Jessica: lock the archive in the floor safe (E)', { foot: 1, press: 1, r: 2.2, color: 0x7cff6b });
      await m.say([['Jessica (phone)', 'Everybody. Tow yard. Now.']]);
      m.checkpoint(3);
    }
    m.tp(walk('towyard'));
    m.ped(walk('towyard', -2), LOOK.ryan, { h: Math.PI }); m.ped(walk('towyard', 2), LOOK.matt, { h: Math.PI });
    await m.say([['Matt', "Stay here tonight, kid."], ['Ryan', "I'm not a kid, Matt."], ['Jessica', "Friday. The ceremony. Cross closes the consolidation on stage. After that, the money's gone for good."], ['Matt', 'One more job.'], ['Ryan', "One. Not a promise to each other forever."], ['Jessica', "Agreed."]]);
    m.flag('crew_reunited'); for (const w of ['ryan', 'matt', 'jessica']) G.save.chars[w].unlocked = true; all(m)(1200);
  },
  after() { G.ui.big('ACT IV COMPLETE', 'Everybody Has a Price · Next: Act V — The Last Crossing', 5); },
},
);
