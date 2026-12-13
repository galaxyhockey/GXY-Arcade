// Gateway City Crime — Act III: White Collars, Dirty Money (M16–M24). Jessica joins; Heist 1.
import { G, P, POI } from './core.js';
import { MISSIONS, LOOK, curb, road } from './missions.js';
import { route } from './world.js';
const walkPath = (ax, az, bx, bz) => route(ax, az, bx, bz).slice(0, -1).map(([x, z]) => [x + 8.5, z + 8.5]);
import { setHeat, heat } from './entities.js';
import { sfx } from './audio.js';

const L = { ...LOOK,
  hayes: { shirt: 0x3a3a48, pants: 0x22222a, skin: 0x8d5524, hair: 0x111111 },
  coworker: { shirt: 0xe8e2d0, pants: 0x2b2b38, skin: 0xf1c27d, hair: 0x9a7a4a },
  accountant: { shirt: 0x6a7a8a, pants: 0x30343a, skin: 0xffdbac, hair: 0x3b2414 },
  rebecca: { shirt: 0x0f6c8c, pants: 0x1d1d25, skin: 0x8d5524, hair: 0x111111 },
  david: { shirt: 0x1d1d25, pants: 0x1d1d25, skin: 0x8d5524, hair: 0x888888 },
  cross: { shirt: 0xe8e8ea, pants: 0x1a1a1a, skin: 0xf1c27d, hair: 0x6a4a2a },
  exec: { shirt: 0x24314a, pants: 0x1a1a1a },
};
const all = m => (n) => { for (const w of ['ryan', 'matt', 'jessica']) if (w !== G.save.active && G.save.chars[w].unlocked) m.payChar(w, n); };

MISSIONS.push(
{
  id: 'M16', title: 'The Woman Who Knew Too Much', who: 'any', where: 'West End / Downtown · Morning', start: 'jessApt', pay: 350,
  async run(m) {
    const J = POI.jessApt;
    if (m.from === 0) {
      m.become('jessica'); m.tp('jessApt', Math.PI); m.time(9);
      m.flashback(true); G.ui.big('2024', 'Brightwater Compliance Group', 2.5);
      await m.say([['Jessica (2024)', 'The redevelopment contracts route through four shell companies. Every one ties back to the same holding firm.'], ['Supervisor', "Jessica. Stop. Close the file."], ['Supervisor', "Your badge, please. Legal will be in touch about the misconduct review."]]);
      m.flashback(false); G.ui.big('2026', "Jessica's apartment", 2);
      await m.say([['', '*A wall of photos, receipts and red string. Her phone buzzes: a photo of a black fleet sedan, sent by an old contact.*'], ['Jessica', 'Hello again.']]);
      G.ui.hint('Q — Precision Mode: highlights clues and collectibles on the map for 8 seconds');
      const files = [{ x: J.x - 3, z: J.z - 1 }, { x: J.x, z: J.z - 1.5 }, { x: J.x + 3, z: J.z - 1 }];
      const txt = ['Case file A: Riverfront parcel sales, 2020–2024. Buyer stamp: a silver "HS".', 'Case file B: Fleet invoices, Delvin Detail, 2023. Vehicle tag HS-0419.', 'Case file C: Gateway Renewal grant awards. Consultant: HS Holdings, LLC.'];
      for (let i = 0; i < 3; i++) { await m.marker(files[i], `Examine the case files (${i}/3)`, { foot: 1, press: 1, r: 1.8, color: 0x7cff6b }); G.ui.card('CASE FILE', txt[i]); await m.wait(.4); }
      let ok = false;
      while (!ok) { const c = await m.choice('Which symbol connects all three files?', ['A crown over a wheel', 'A silver "HS" mark', 'The Gateway Renewal logo']); ok = c === 1; if (!ok) G.ui.toast('Not in all three. Look again.'); }
      await m.marker('harbor', 'Meet your former coworker in the Harborstone lobby', { r: 5 });
      m.ped({ x: POI.harbor.x + 2, z: POI.harbor.z }, L.coworker, { h: Math.PI });
      await m.say([['Priya', "I shouldn't be talking to you. ...Here. Transfers from 2019 to 2021. I didn't give you this. I'm giving it to you."], ['Jessica', 'Thank you. Go back inside. Act normal.']]);
      m.flag('jessica_transaction'); G.save.evidence.jessica_transaction = true;
      m.checkpoint(1);
    } else { if (G.save.active !== 'jessica') m.become('jessica'); m.time(10); m.tp('harbor'); }
    await m.say([['', '*A man in a gray suit lowers his phone and starts walking toward her.*']]);
    const tail = m.rival('Chancellor', { x: POI.harbor.cx - 70, z: POI.harbor.cz + 40 }, Math.PI / 2);
    const car = G.player.lastCar && !G.player.lastCar.dead && Math.hypot(G.player.lastCar.x - G.player.x, G.player.lastCar.z - G.player.z) < 60 ? G.player.lastCar : m.car('Meridian', { x: POI.harbor.cx - 10, z: POI.harbor.cz + 22 }, Math.PI / 2, { paint: 0x1a1a1a });
    await m.enter(car, 'Get to your car');
    await m.marker('jessApt', 'Lose the tail and get home', { car: true, r: 8 });
    await m.lose([tail], 'Make sure nobody followed you', 120);
    G.save.chars.jessica.car = { model: car.model, paint: car.paintM.color.getHex() };
    await m.say([['Jessica (phone)', 'Mr. Schatterbrand. Your missing money didn\'t disappear. It bought the city a new face.']]);
  },
  after() { G.ui.big('JESSICA UNLOCKED', 'Tab switches between Ryan, Matt and Jessica', 4); },
},
{
  id: 'M17', title: 'Professional Courtesy', who: 'jessica', where: 'Downtown · Day', start: 'cafe', pay: 300,
  async run(m) {
    m.time(12);
    const C = POI.cafe;
    if (m.from === 0) {
      m.ped({ x: C.x + 2, z: C.z }, L.hayes, { h: Math.PI });
      await m.say([['Det. Hayes', "I'm off the clock and this is coffee. That's all this is."], ['Jessica', 'Harborstone. HS Holdings. Gateway Renewal.'], ['Det. Hayes', "I know the names. Suspicion isn't proof, Ms. Holmes. Bring me something a judge can hold."]]);
      const acct = m.ped({ x: POI.harbor.x - 4, z: POI.harbor.z }, L.accountant, { h: -Math.PI / 2 });
      acct.state = 'walk'; acct.speed = 1.9; acct.path = walkPath(acct.x, acct.z, POI.cafe.x, POI.cafe.z); acct.x = acct.path[0][0]; acct.z = acct.path[0][1]; acct.pi = 1; const last = acct.path.length - 1;
      const mk = await (async () => {
        G.ui.objective('Follow the accountant through Civic Plaza — keep your distance'); G.gps = acct;
        let lost = 0;
        await m.until(() => { const d = Math.hypot(G.player.x - acct.x, G.player.z - acct.z); G.ui.progress(Math.max(0, 1 - Math.abs(d - 18) / 20)); lost = d > 45 ? lost + G.dt : 0; if (lost > 6) m.fail('You lost the accountant.'); if (d < 4) m.fail('The accountant spotted you.'); return acct.pi === last && Math.hypot(acct.x - acct.path[last][0], acct.z - acct.path[last][1]) < 3; });
        G.gps = null; G.ui.progress(null);
      })();
      acct.state = 'idle';
      const clue = await m.choice('The accountant drops a receipt. What matches your files?', ['Parking validation — Civic Garage', 'Courier slip: "HS Holdings — quarterly reconciliation"', 'Lunch receipt — Villa Lucca']);
      await m.say(clue === 1 ? [['Jessica', 'There you are.']] : [['Jessica', "Hm. Not that. ...But the courier slip under it is."]]);
      await m.marker({ x: acct.x + 1.5, z: acct.z }, 'Talk to the accountant', { foot: 1, press: 1, r: 2.4 });
      await m.say([['Accountant', "You're Holmes. I read about you."], ['Jessica', "Then you know what they do to people who ask questions. I'm asking anyway."], ['Accountant', "...I keep a copy of everything. For me. Take it. I'm done being the only one who knows."]]);
      m.flag('accountant_record'); G.save.evidence.accountant_record = true;
      m.checkpoint(1);
    } else { m.time(14); m.tp('cafe'); }
    await m.marker('cafe', 'Meet Hayes back at the Civic Diner', { r: 5 });
    m.ped({ x: C.x + 2, z: C.z }, L.hayes, { h: Math.PI });
    const c = await m.choice('Give Detective Hayes a copy of the record?', ['Give Hayes a copy (official, slower)', 'Keep it — a private backup only']);
    m.flag('hayes_copy', c === 0);
    await m.say([['Det. Hayes', "If you want a conviction, build a case. If you want revenge, don't pretend it's my job."], ['', '*Jessica leaves without promising anything.*']]);
  },
},
{
  id: 'M18', title: "Three's a Crowd", who: 'jessica', where: 'Downtown · Evening', start: 'cafe', pay: 168,
  async run(m) {
    const C = POI.cafe; m.time(19);
    for (const w of ['ryan', 'matt']) G.save.chars[w].unlocked = true;
    if (m.from === 0) {
      m.ped({ x: C.x - 2, z: C.z - 1 }, LOOK.ryan, { h: Math.PI }); m.ped({ x: C.x + 2, z: C.z - 1 }, LOOK.matt, { h: Math.PI });
      await m.say([['Jessica', "Delvin Detail, March 2023. A service receipt for a fleet sedan, tag HS-0419. That's your signature, Ryan."], ['Ryan', 'I washed a lot of cars.'], ['Matt', "She's setting us up. That's what people like her do."], ['Jessica', "People like me lost everything to the same people you did, Mr. Schatterbrand."], ['', '*Tires squeal outside. A black SUV stops at the curb.*'], ['Matt', 'Out the back. Now.']]);
      await m.marker({ x: C.cx, z: C.cz - 30 }, 'Grab the records and get out the back door', { foot: 1, r: 3 });
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('ryan'); m.time(19, 10); m.tp({ x: C.cx - 20, z: C.cz - 34 }, Math.PI / 2);
      const car = m.car('Avenue', { x: C.cx - 14, z: C.cz - 34 }, Math.PI / 2, { paint: 0x24314a });
      await m.enter(car, 'Ryan: get to the car');
      const r = m.rival('Overland', { x: C.cx + 60, z: C.cz }, -Math.PI / 2);
      await m.marker('towyard', 'Ryan: drive to the tow yard', { car: true, r: 9 });
      if (!r.dead) { r.ctrl = null; r.driver = null; }
      m.checkpoint(2);
    }
    m.become('matt'); m.time(19, 30); m.tp({ x: POI.towyard.x, z: POI.towyard.z + 4 });
    await m.say([['Matt', "Two of them followed Ryan in. Fine. My yard, my rules."]]);
    const e = [m.enemy({ x: POI.towyard.x - 10, z: POI.towyard.z + 10 }), m.enemy({ x: POI.towyard.x + 10, z: POI.towyard.z + 12 })];
    await m.fight(e, 'Matt: defend the yard');
    m.ped({ x: POI.towyard.x - 2, z: POI.towyard.z }, LOOK.ryan, { h: Math.PI }); m.ped({ x: POI.towyard.x + 2, z: POI.towyard.z }, LOOK.jess, { h: Math.PI });
    await m.say([['Ryan', "So I washed a car and now I'm part of a conspiracy?"], ['Jessica', 'You were a footnote. They made you a problem.'], ['Matt', '...Harborstone. All three of us. Together. Once.']]);
    m.flag('ryan_service_link'); m.flag('heist_board'); all(m)(166);
  },
},
{
  id: 'M19', title: 'The Riverfront Job', who: 'any', where: 'Harborstone riverfront · Night · HEIST 1', start: 'towyard', pay: 1200,
  async run(m) {
    const H = POI.harbor, gate = { x: H.cx, z: H.cz + 30 };
    let approach = G.save.flags.heist1_route === 'distraction' ? 1 : 0;
    if (m.from === 0) {
      m.become('jessica'); m.time(20); m.tp('towyard');
      G.ui.card('HEIST BOARD — THE RIVERFRONT JOB', 'Target: Harborstone riverfront archive<br>Goal: the 2019–2025 transfer ledgers<br>Crew: Jessica (archive) · Matt (security) · Ryan (driver)');
      await m.say([['Jessica', "The archive is on the riverfront level. Paper records, because they don't trust their own servers."], ['Matt', "And the vault?"], ['Jessica', 'There is no vault, Matt. This is about the ledgers.'], ['Ryan', "I just want this to end with me driving away."]]);
      approach = await m.choice('Choose the approach', ['QUIET — slip past security on foot with a visibility meter', 'DISTRACTION — Ryan triggers a loud car alarm across the street, then a timed run']);
      m.flag('heist1_route', approach ? 'distraction' : 'quiet');
      await m.marker('depot', 'Prep 1: meet Darius for the delivery-door schedule', { r: 6 });
      await m.say([['Darius', 'Loading door opens at 11:40 for a laundry pickup. Ninety seconds. That is all I am giving you.']]);
      m.become('ryan'); m.tp({ x: POI.meet.cx, z: POI.meet.cz + 10 });
      const gc = m.car('Vortex', { x: POI.meet.cx - 6, z: 7 * P + 3.4 }, Math.PI / 2, { paint: 0x111214 });
      await m.enter(gc, 'Prep 2: test the getaway car');
      for (const [i, p] of [road(0, 7), road(0, 5), road(-2, 5)].entries()) await m.marker(p, `Getaway test run (${i + 1}/3)`, { car: gc, r: 12, timer: 30, timerFail: 'Too slow for a getaway car. Try again.' });
      await m.marker(curb(0, -2, 'w'), 'Park the getaway car near the riverfront', { car: gc, park: 1, r: 8 });
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('jessica'); m.time(23, 30); m.tp({ x: H.cx - 30, z: H.cz + 36 }, Math.PI / 2);
      if (approach === 0) {
        const guards = [m.patrol({ x: H.cx - 10, z: H.cz + 26 }, [[H.cx - 20, H.cz + 26], [H.cx + 20, H.cz + 26]]), m.patrol({ x: H.cx + 18, z: H.cz + 18 }, [[H.cx + 24, H.cz + 14], [H.cx + 24, H.cz + 30]]), m.patrol({ x: H.cx, z: H.cz + 34 }, [[H.cx - 26, H.cz + 34], [H.cx + 26, H.cz + 34]])];
        G.ui.hint('Stay behind the guards. Running (Shift) makes you easier to notice.');
        await m.stealth(guards, { x: H.cx + 2, z: H.cz + 9 }, 'Quiet: reach the loading door', { r: 2.5 });
      } else {
        await m.say([['Ryan (radio)', 'Car alarm in three... two...'], ['', '*WEE-OO WEE-OO — every guard on the lot turns toward the street.*']]);
        await m.marker({ x: H.cx + 2, z: H.cz + 9 }, 'Distraction: sprint to the loading door', { foot: 1, r: 2.5, timer: 25, timerFail: 'The door closed.' });
      }
      G.ui.card('ARCHIVE — RIVERFRONT LEVEL', 'Rows of boxes. You need the three ledgers that match the 2019 transfer ID.');
      const pickLedger = [['Ledger 2019-Q4: "Transfer 0419 — insurance settlement"', 'Ledger 2018: Office leases', 'Ledger 2019: Holiday party vendors'], ['Ledger 2021: Parking lot maintenance', 'Ledger 2020-Q2: "0419 funds — HS Holdings — parcel 7 deposit"', 'Ledger 2020: Coffee service'], ['Ledger 2025: Renewal grants — "0419 reserve applied"', 'Ledger 2024: Elevator repairs', 'Ledger 2023: Shredding service invoices']];
      const right = [0, 1, 0];
      for (let i = 0; i < 3; i++) { let ok = false; while (!ok) { const c = await m.choice(`Find ledger ${i + 1} of 3 (match "0419")`, pickLedger[i]); ok = c === right[i]; if (!ok) G.ui.toast("That's not it — look for 0419."); } sfx('pickup'); }
      m.flag('money_circulated'); G.save.evidence.harborstone_ledgers = true;
      m.checkpoint(2);
    }
    if (m.from <= 2) {
      m.become('matt'); m.time(23, 50); m.tp({ x: H.cx + 4, z: H.cz + 12 });
      await m.say([['Matt', 'Security woke up. Jess, stay behind me.']]);
      await m.fight([m.enemy({ x: H.cx - 12, z: H.cz + 24 }, LOOK.guard), m.enemy({ x: H.cx + 14, z: H.cz + 26 }, LOOK.guard), m.enemy({ x: H.cx, z: H.cz + 32 }, LOOK.guard, { hp: 90 })], 'Matt: clear a path to the car');
      m.checkpoint(3);
    }
    m.become('ryan'); m.time(23, 55); m.tp({ x: H.cx - 8, z: H.cz + 30 }, Math.PI / 2);
    const car = m.car('Vortex', { x: H.cx - 4, z: H.cz + 30 }, Math.PI / 2, { paint: 0x111214 }); m.watch(car, 'The getaway car was wrecked.');
    await m.enter(car, 'Ryan: get everyone in the car');
    m.passenger(car, LOOK.matt);
    setHeat(3);
    const rs = [m.rival('Ironclad', { x: H.cx + 70, z: H.cz }, -Math.PI / 2), m.rival('Overland', { x: H.cx, z: H.cz - 70 }, 0)];
    await m.marker({ x: 160, z: 240 }, 'Getaway: cross the south bridge', { car, r: 12 });
    await m.lose(rs, 'Shake the security cars', 150);
    if (heat.level) await m.loseHeat('Lose the police');
    await m.marker('towyard', 'Get back to the tow yard', { car, park: 1, r: 9 });
    await m.say([['Matt', "That's paper."], ['Jessica', "That's thirty-eight million dollars moving through six years of deals."], ['Ryan', "So we're broke with homework."]]);
    all(m)(1200);
  },
},
{
  id: 'M20', title: 'Bad Investments', who: 'jessica', where: 'West End / Civic Plaza · Evening', start: 'civic', pay: 500,
  async run(m) {
    const C = POI.civic; m.time(19);
    if (m.from === 0) {
      m.ped({ x: C.x + 2, z: C.z }, L.rebecca, { h: Math.PI });
      await m.say([['Rebecca', 'You owe me. Do you know what it took to get you on this list?'], ['Jessica', 'I know exactly what it took. Thank you, Becca.']]);
      m.checkpoint(1);
    } else { m.time(19, 20); m.tp('civic'); }
    const cross = m.ped({ x: C.cx, z: C.cz - 4 }, L.cross, { h: 0 });
    for (let i = 0; i < 6; i++) m.ped({ x: C.cx - 15 + i * 6, z: C.cz + 8 }, {}, { h: Math.PI });
    await m.say([['Evelyn Cross', "Gateway Renewal isn't about buildings. It's about who gets to stay in this city, and who gets to build it."], ['', '*Behind her, a property map glows. Whole neighborhoods are shaded "ACQUISITION PHASE 2".*']]);
    const ex = [{ x: C.cx - 12, z: C.cz + 4, name: 'Developer', t: 'Parcel 7? We closed on that in 2020. Cash deal. Very clean.' }, { x: C.cx + 12, z: C.cz + 4, name: 'Bank officer', t: 'HS Holdings has been a wonderful partner since late 2019.' }, { x: C.cx, z: C.cz + 14, name: 'Council aide', t: "The Renewal grant? Consultant fees went to... HS Holdings, I think. Is that important?" }];
    for (let i = 0; i < 3; i++) { const e = ex[i]; m.ped({ x: e.x, z: e.z }, L.exec, { h: Math.PI }); await m.marker({ x: e.x, z: e.z + 1.8 }, `Talk to the executives (${i}/3)`, { foot: 1, press: 1, r: 2.2 }); await m.say([[e.name, e.t]]); }
    const q = await m.choice('Ask Cross one question in front of everyone', ['"Why did HS Holdings pay cash for Parcel 7 three months after a $38 million robbery?"', '"Will residents get a vote on Phase 2?"', '"What does Renewal mean for small businesses?"']);
    await m.say(q === 0 ? [['', '*The room goes quiet.*'], ['Evelyn Cross', 'What a creative question. Enjoy the wine, Ms. Holmes.']] : [['Evelyn Cross', 'A thoughtful question. We value input.'], ['Jessica', '(Wrong question. Ask about the money.)'], ['Jessica', '"And why did HS Holdings pay cash for Parcel 7 in 2020?"'], ['Evelyn Cross', '...Enjoy the wine, Ms. Holmes.']]);
    await m.marker({ x: C.cx + 26, z: C.cz - 22 }, 'Follow Rebecca somewhere quiet', { foot: 1, r: 3 });
    m.ped({ x: C.cx + 27, z: C.cz - 23 }, L.rebecca, { h: Math.PI });
    G.ui.card('RENEWAL BROCHURE — BOARD OF ADVISORS', 'Final page, signature block:<br><b>David R. Holmes</b>, Advisory Partner');
    await m.say([['Rebecca', "Jess... that's Dad."], ['Evelyn Cross', '*from the doorway* Your father understands how this city works.'], ['Jessica', "I'm beginning to."]]);
    m.flag('david_signature'); G.save.evidence.david_signature = true; m.flag('cross_introduced');
  },
},
{
  id: 'M21', title: 'Full Throttle', who: 'ryan', where: 'Southside / highway · Afternoon', start: 'meet', pay: 900,
  async run(m) {
    m.time(15);
    let car;
    if (m.from === 0) {
      m.ped({ x: POI.meet.x + 2, z: POI.meet.z }, LOOK.diego, { h: Math.PI });
      await m.say([['Diego', 'Your crew needs a real car. Not a sedan with feelings.'], ['Matt (phone)', "An old contact has a recovery assignment. Vesper coupe, East lot. Paperwork's legit. I checked twice."], ['Diego', 'Bring it here and we race. Loser buys tacos.']]);
      car = m.car('Vesper', { x: POI.lotB.cx - 6, z: POI.lotB.cz + 4 }, Math.PI / 2, { paint: 0x0f6c8c });
      await m.enter(car, 'Recover the Vesper from the Eastside Lot');
      await m.marker('towyard', 'Bring it to the tow yard for a check-over', { car, park: 1, r: 8 });
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('matt'); m.tp({ x: POI.towyard.x, z: POI.towyard.z + 4 }); m.time(16);
      await m.say([['Man', 'That coupe is ours! The repo was a mistake!'], ['Matt', "Paper says otherwise. Read it."]]);
      const c = await m.choice('Handle the interruption', ['Show them the paperwork and call the lender on speaker', 'Throw them out of the yard']);
      if (c === 0) await m.say([['Lender (phone)', 'Confirmed. The recovery is authorized. Please leave the premises.'], ['Man', '...Whatever.']]);
      else await m.fight([m.enemy({ x: POI.towyard.x + 6, z: POI.towyard.z + 8 }), m.enemy({ x: POI.towyard.x - 6, z: POI.towyard.z + 8 })], 'Matt: clear the yard');
      m.checkpoint(2);
    }
    m.become('ryan'); m.time(17); m.tp({ x: POI.meet.cx, z: 7 * P - 10 });
    car = m.car('Vesper', { x: POI.meet.cx - 6, z: 7 * P + 3.4 }, Math.PI / 2, { paint: 0x0f6c8c }); m.watch(car, 'The Vesper was wrecked.');
    const rivals = [m.car('Tempest', { x: POI.meet.cx - 6, z: 7 * P - 3.4 }, Math.PI / 2, { paint: 0xd35400 }), m.car('Striker', { x: POI.meet.cx - 18, z: 7 * P + 3.4 }, Math.PI / 2, { paint: 0x111 })];
    for (const r of rivals) { r.driver = 'ai'; r.topMul = .8; m.passenger(r, LOOK.diego); }
    m.putInCar(car);
    G.ui.big('3', '', .8); await m.wait(1); G.ui.big('2', '', .8); await m.wait(1); G.ui.big('GO!', '', .8);
    const place = await m.race([road(0, 7), road(2, 7), road(4, 7), road(4, 3), road(1, 3), road(-1, 5)], 1, rivals);
    G.ui.big(place === 1 ? '1ST PLACE' : `FINISHED #${place}`, '', 2);
    setHeat(2); await m.loseHeat('Speeding past a patrol car — lose the police');
    await m.marker('towyard', 'Bring the Vesper home', { car, park: 1, r: 9 });
    if (car.hp > car.hpMax * .7) { G.ui.toast('Clean car — upgrade voucher earned'); m.flag('upgrade_voucher'); }
    m.ped({ x: POI.towyard.x + 2, z: POI.towyard.z }, LOOK.matt, { h: Math.PI });
    await m.say([['Matt', 'Look at you. Driving like me.'], ['Ryan', "That's exactly what I'm worried about."], ['', '*Matt laughs. Then he stops laughing.*']]);
    m.flag('ryan_independence_seed'); m.payChar('matt', 500);
    G.save.chars.ryan.car = { model: 'Vesper', paint: 0x0f6c8c }; G.player.ownCar('ryan', car); car.keep = true;
  },
},
{
  id: 'M22', title: 'Blood Is Thicker', who: 'jessica', where: 'Holmes residence · Night', start: 'holmes', pay: 0,
  async run(m) {
    const Hm = POI.holmes; m.time(20);
    m.ped({ x: Hm.x - 2, z: Hm.z - 1 }, L.rebecca, { h: Math.PI }); m.ped({ x: Hm.x + 2, z: Hm.z - 1 }, L.david, { h: Math.PI });
    await m.say([['Rebecca', "Dinner. Just dinner. Can we do one normal thing?"], ['David', 'Jessica. You look well.'], ['', '*Jessica sets the signed page on the table.*'], ['David', '...Not at dinner.'], ['Jessica', "Then where, Dad? You've had two years to pick a place."]]);
    m.checkpoint(1);
    await m.marker({ x: Hm.x + 7, z: Hm.z - 2 }, "Look around David's study (E)", { foot: 1, press: 1, r: 2.4, color: 0x7cff6b });
    G.ui.card("DAVID'S STUDY", 'A Renewal advisory contract, signed 2021.<br>An email from 2024: <i>"The Holmes girl\'s report must not reach the board. — E.C."</i><br>His reply: <i>"Understood."</i>');
    const c = await m.choice('How do you confront him?', ['Press him at the table, in front of Rebecca', 'Ask Rebecca to give you a minute alone with him']);
    m.flag('rebecca_trust', c === 1);
    await m.say(c === 0 ? [['Rebecca', "Dad? Is that true?"], ['David', "..."]] : [['Rebecca', "...Okay. I'll be in the kitchen."]]);
    await m.say([['David', "I suspected something was wrong. I chose silence."], ['Jessica', 'I spent two years thinking I had ruined my career. You knew.'], ['David', 'I thought I was protecting us.'], ['', '*Jessica leaves.*']]);
    m.flag('david_suspected');
  },
},
{
  id: 'M23', title: 'No Safe Bet', who: 'any', where: 'Entertainment district / freight terminal · Night', start: 'depot', pay: 800,
  async run(m) {
    m.time(21);
    if (m.from === 0) {
      m.become('jessica'); m.tp('depot');
      m.ped({ x: POI.depot.x + 2, z: POI.depot.z }, LOOK.darius ?? { shirt: 0x1a2a4a }, { h: Math.PI });
      await m.say([['Darius', 'Shipping code on your ledger: KF-77. That is one of mine. Same code is on a delivery tonight.'], ['Ryan (phone)', 'Maybe it finally leads to the money.'], ['Jessica', "Or it proves there never was a robbery to begin with."]]);
      await m.marker('arcade', 'Jessica: meet the manifest broker at the Switchback Arcade', { r: 5 });
      const c = await m.choice('The broker slides two manifests across. Which code matches the archive?', ['KF-71 — 12 crates — Oct 2019', 'KF-77 — 3 crates — booked Sept 2, 2019', 'KF-77 — 3 crates — booked Nov 20, 2019']);
      await m.say(c === 1 ? [['Jessica', 'Booked in September. Two months BEFORE the robbery.']] : [['Broker', "Wrong one. Here's the September booking."], ['Jessica', 'Two months before the robbery.']]);
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('ryan'); m.time(21, 30); m.tp({ x: POI.arcade.cx, z: POI.arcade.cz + 37 });
      const car = m.car('Redline', { x: POI.arcade.cx + 6, z: POI.arcade.cz + 43.4 }, Math.PI / 2, { paint: 0x9a1b1b });
      await m.enter(car, 'Ryan: get in');
      const van = m.car('CargoMax', { x: car.x + 18, z: car.z }, Math.PI / 2, { paint: 0x3a3f47 });
      await m.convoy(van, road(-4, -3), 'Ryan: follow the KF-77 van to the terminal');
      m.checkpoint(2);
    }
    m.become('matt'); m.time(22); m.tp({ x: POI.depot.x, z: POI.depot.z + 4 });
    await m.marker({ x: POI.depot.x - 2, z: POI.depot.z - 1 }, 'Matt: collect the duplicate paperwork from Darius', { foot: 1, r: 3 });
    await m.say([['Darius', 'Duplicates. Stamped, dated. My father kept everything. So do I.'], ['', '*Three men climb out of a sedan by the fence.*']]);
    await m.fight([m.enemy({ x: POI.depot.x - 12, z: POI.depot.z + 10 }), m.enemy({ x: POI.depot.x + 12, z: POI.depot.z + 10 }), m.enemy({ x: POI.depot.x, z: POI.depot.z + 16 }, LOOK.thug, { hp: 100, dmg: 9 })], 'Matt: deal with the rival crew');
    await m.marker('towyard', 'Bring everything back to the tow yard', { r: 8 });
    G.ui.card('SIDE BY SIDE', 'KF-77 transfer booked: <b>Sept 2, 2019</b><br>"Robbery" of transfer 0419: <b>Nov 21, 2019</b>');
    await m.say([['Jessica', 'The transfer was already booked before the robbery. The truck was a decoy.'], ['Matt', '*sits down* Danny died for nothing.'], ['Ryan', 'No. Somebody got rich.']]);
    m.flag('decoy_proof'); G.save.evidence.decoy_proof = true; all(m)(800);
  },
},
{
  id: 'M24', title: 'The Price of Truth', who: 'any', where: 'Shuttered financial center · Night', start: 'towyard', pay: 1000,
  async run(m) {
    const F = POI.fincenter; m.time(22);
    if (m.from === 0) {
      m.become('ryan'); m.tp('towyard');
      await m.say([['Jessica', 'A source will meet us at the old Gateway Financial Center. Midnight. He says he can connect Cross and Moretti on paper.'], ['Caleb (text)', 'yo where u at tonight? worried about u man'], ['Ryan (text)', 'old financial center downtown. dont worry'], ['', '*Jessica sees the text. She says nothing.*']]);
      m.become('jessica'); m.tp({ x: F.x, z: F.z + 2 }); m.time(23, 50);
      await m.marker({ x: F.cx - 10, z: F.cz + 12 }, 'Search the abandoned trading floor (E)', { foot: 1, press: 1, r: 2.4, color: 0x7cff6b });
      G.ui.card('CORPORATE DIAGRAM — TORN', 'Boxes: Harborstone · HS Holdings · Gateway Renewal · Moretti Logistics · Cross Strategies');
      const links = [['Who controls HS Holdings?', ['Moretti Logistics', 'Cross Strategies', 'Harborstone'], 1], ['Who moved the cash in 2019?', ['Moretti Logistics', 'Gateway Renewal', 'Harborstone'], 0], ['Where did the money end up?', ['Moretti Logistics', 'Cross Strategies', 'Gateway Renewal parcels via Harborstone'], 2]];
      for (const [q, o, r] of links) { let ok = false; while (!ok) { const c = await m.choice('Rebuild the diagram: ' + q, o); ok = c === r; if (!ok) G.ui.toast('The paperwork says otherwise.'); } }
      await m.marker({ x: F.cx + 10, z: F.cz + 12 }, 'Open the safe in the corner office (E)', { foot: 1, press: 1, r: 2.4, color: 0x7cff6b });
      G.ui.card('EXHIBIT', 'A 2019 letter on Cross Strategies letterhead:<br><i>"Vincent — the crew takes the fall. The ledger moves on the 2nd. — E."</i><br>Countersigned: <b>V. Moretti</b>');
      m.flag('partners_proven'); G.save.evidence.cross_moretti_letter = true;
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('matt'); m.time(23, 58); m.tp({ x: F.x, z: F.z + 4 });
      await m.say([['', '*Doors bang open downstairs.*'], ['Matt', "They knew we'd be here. Exactly here."]]);
      await m.fight([m.enemy({ x: F.x - 10, z: F.z + 12 }), m.enemy({ x: F.x + 10, z: F.z + 12 }), m.enemy({ x: F.x - 4, z: F.z + 18 }), m.enemy({ x: F.x + 4, z: F.z + 20 }, LOOK.thug, { hp: 110, dmg: 10 })], 'Matt: hold them off');
      m.checkpoint(2);
    }
    m.become('ryan'); m.time(0, 5); m.tp({ x: F.cx - 10, z: F.cz + 30 }, Math.PI / 2);
    const car = m.car('Ridgeline', { x: F.cx - 4, z: F.cz + 30 }, Math.PI / 2, { paint: 0x2d5a3a }); m.watch(car, 'The car was wrecked.');
    await m.enter(car, 'Ryan: get everyone out');
    const rs = [m.rival('Breaker', { x: F.cx + 70, z: F.cz }, -Math.PI / 2), m.rival('Ironclad', { x: F.cx - 60, z: F.cz - 50 }, 0)];
    await m.lose(rs, 'Ryan: lose the attackers', 160);
    await m.marker('towyard', 'Get back to the tow yard', { car, park: 1, r: 9 });
    await m.say([['Jessica', '*holds up her phone* The attackers had a message: "Holmes, Delvin, Schatterbrand — financial center, midnight." Sent from this number.'], ['Ryan', "...That's Caleb's number."], ['Ryan (phone)', 'Caleb. Caleb, pick up. ...Caleb.'], ['', '*Silence.*'], ['Matt', "I'll find him."], ['Jessica', 'We need him to testify, Matt. Not to disappear.'], ['Ryan', "Neither of you decides what happens to Caleb. Neither of you."], ['', '*They leave separately.*']]);
    m.flag('caleb_exposed'); all(m)(1000);
  },
  after() { G.ui.big('ACT III COMPLETE', 'White Collars, Dirty Money · Next: Act IV — Everybody Has a Price', 5); },
},
);
