// Gateway City Crime — Act II: The Ghosts of 2019 (M09–M15), Matt's chapter
import { G, P, POI } from './core.js';
import { MISSIONS, LOOK, curb, road, setMarker, clearMarker } from './missions.js';
import { setHeat, heat } from './entities.js';
import { sfx } from './audio.js';

const L = { ...LOOK,
  danny: { shirt: 0x3a5a7a, pants: 0x2a2a2a, skin: 0xe0ac69, hair: 0x6a4a2a },
  leon: { shirt: 0x2a3a2a, pants: 0x222222, skin: 0xe0ac69, hair: 0x555555 },
  lauren: { shirt: 0x8a3a5a, pants: 0x2b2b38, skin: 0xf1c27d, hair: 0x6a4a2a },
  maddie: { shirt: 0xffb000, pants: 0x3a5a9a, skin: 0xf1c27d, hair: 0x6a4a2a },
  darius: { shirt: 0x1a2a4a, pants: 0x1a1a1a, skin: 0x5c3a21, hair: 0x111111 },
  owen: { shirt: 0x5a5a5a, pants: 0x2a2a2a, skin: 0xffdbac, hair: 0xcccccc },
};
const kid = q => { q.mesh.scale.setScalar(.62); return q; };

MISSIONS.push(
{
  id: 'M09', title: 'The Good Old Days', who: 'ryan', where: '2019 flashback / tow yard', start: 'towyard', pay: 250,
  async run(m) {
    if (m.from === 0) {
      m.become('matt'); m.time(23, 40); m.flashback(true);
      G.ui.big('2019', 'Illinois side of the Mississippi', 3);
      const car = m.car('Forge', road(5, -4, .2, 0), Math.PI / 2, { paint: 0x1a1a1a });
      car.z += 3.4; m.putInCar(car); m.watch(car, 'The getaway car was wrecked.');
      m.passenger(car, L.danny);
      await m.say([['Danny', "Ten years from now, we're on a porch somewhere. No radios. No jobs."], ['Matt (2019)', "Ten years from now you'll still be talking."],
        ['Radio', '...unit two, the transfer is NOT on route six, repeat, not on six...'], ['Danny', "That's not what they told us. Matt — that's not the plan."]]);
      for (const [i, p] of [road(6, -4), road(6, -2), road(5, -2)].entries()) await m.marker(p, `Follow the route (${i + 1}/3)`, { car, r: 12 });
      await m.say([['Danny', "Matt, something's wrong, we have to go back for the—"], ['', '— the memory breaks apart —']]);
      m.flashback(false); m.time(9);
      G.ui.big('2026', 'Schatterbrand Towing', 2.5);
      m.tp('towyard', Math.PI);
      m.checkpoint(1);
    } else { if (G.save.active !== 'matt') m.become('matt'); m.time(9); m.tp('towyard', Math.PI); }
    const Y = POI.towyard;
    const tow = m.car('Towmaster', { x: Y.cx + 12, z: Y.cz + 10 }, Math.PI, { paint: 0xd35400 }); m.watch(tow, 'The tow truck was wrecked.');
    await m.enter(tow, 'Get in your tow truck');
    const job = m.car('Sparrow', curb(1, 4, 'w'), 0, { paint: 0x2d5a3a });
    await m.marker({ x: job.x - job.fx * 6, z: job.z - job.fz * 6 }, 'Routine call: tow the stalled compact', { car: tow, park: 1, r: 6 });
    G.ui.prompt('Press E to hook up'); await m.until(() => G.actE); G.ui.prompt(null); G.hook(tow, job);
    await m.say([['Leon (phone)', "Matt. It's Leon. Danny's brother, in case you forgot."], ['Matt', "I didn't forget."], ['Leon', 'We need to talk about that night.'], ['Customer (radio)', 'Hey, tow guy! You missed my exit!']]);
    await m.marker({ x: Y.cx - 10, z: Y.cz + 12 }, 'Drop the car at the yard', { car: tow, park: 1, r: 6 });
    G.unhook(tow);
    await m.marker({ x: Y.x - 4, z: Y.z + 2 }, 'Step out to the yard', { foot: 1, r: 3 });
    G.ui.hint("Q — Adrenaline Rush: Matt takes less damage and hits harder for 6 seconds");
    await m.say([['Yard worker', "Boss, show us that thing you do. Sparring, two on one, no hard feelings."]]);
    const sp = [m.enemy({ x: Y.x - 8, z: Y.z + 4 }, { shirt: 0xd35400, pants: 0x333333 }, { hp: 50, dmg: 3 }), m.enemy({ x: Y.x + 2, z: Y.z + 7 }, { shirt: 0xd35400, pants: 0x333333 }, { hp: 50, dmg: 3 })];
    G.ui.hint('Click to punch · Q for Adrenaline Rush');
    await m.fight(sp, 'Sparring practice — knock them down');
    await m.say([['Yard worker', 'Okay! Okay. Uncle.'], ['', "*Later, Matt stares at an old photo of Danny. A message from Leon: \"We need to talk about that night.\" Matt types a reply. Deletes it.*"]]);
    m.flag('flashback_partial');
  },
  after() { G.ui.big('MATT UNLOCKED', 'Press Tab to switch between Ryan and Matt', 4); },
},
{
  id: 'M10', title: 'Domestic Disturbance', who: 'matt', where: 'Southside · Afternoon', start: 'southgate', pay: 200,
  async run(m) {
    m.time(15);
    const car = m.car('Towmaster', { x: POI.southgate.cx - 10, z: POI.southgate.cz + 14 }, Math.PI / 2, { paint: 0xd35400 });
    let maddie;
    if (m.from === 0) {
      await m.say([['Lauren (phone)', "Southgate Diner, three o'clock. You said you'd take her to the rec center. You said it, Matt."], ['Matt', "I'll be there. I'm there. I'm literally parking."]]);
      const lauren = m.ped({ x: POI.southgate.x - 1.5, z: POI.southgate.z }, L.lauren, { h: Math.PI });
      maddie = kid(m.ped({ x: POI.southgate.x + 1, z: POI.southgate.z }, L.maddie, { h: Math.PI }));
      await m.say([['Maddie', 'Dad! I drew us fixing a car. See? That\'s you with the wrench.'], ['Matt', 'That wrench is huge.'], ['Maddie', "It's a big car."], ['Lauren', 'Have her back by six.']]);
      maddie.remove();
      await m.enter(car, 'Get in with Maddie');
      m.passenger(car, L.maddie);
      await m.marker('rec', 'Drive Maddie to the Southside Rec Center', { car: true, park: 1, r: 7 });
      await m.timing('Basketball: shoot hoops with Maddie', 3);
      await m.say([['Maddie', 'Three in a row! You never miss!'], ['Matt', 'I miss all the time. Just not today.'], ['Yard (phone)', "Matt! Some guy's at the yard yelling about a towed car. He's not leaving."]]);
      const c = await m.choice('The call from the yard', ['Finish the outing first. The yard can wait an hour.', 'Call Lauren to pick Maddie up early and go now.']);
      m.flag('matt_showed_up', c === 0);
      if (c === 0) await m.say([['Matt', "Can't right now. I'm with my kid."], ['Maddie', 'One more game?'], ['Matt', 'One more game.']]);
      else await m.say([['Lauren (phone)', "...I'll come get her."], ['Maddie', 'You said the whole afternoon.']]);
      await m.marker('southgate', 'Bring Maddie back to Lauren safely', { car: true, park: 1, r: 7 });
      m.checkpoint(1);
    } else { m.time(17); m.tp('southgate'); }
    await m.marker('towyard', 'Get to the tow yard', { car: true, r: 8 });
    const angry = m.enemy({ x: POI.towyard.x + 4, z: POI.towyard.z + 3 }, { shirt: 0x7a1f2b }, { hp: 60, dmg: 5 });
    angry.state = 'idle';
    await m.say([['Customer', "You towed my car from my own driveway! I want it back, and I want it back free!"]]);
    const c2 = await m.choice('Handle it', ['Talk him down: show him the signed request from his landlord', 'Square up']);
    if (c2 === 0) { await m.say([['Matt', "Your landlord signed for it. Here's the paper. I'll waive the storage fee. Today only."], ['Customer', '...Fine. Fine.']]); m.flag('matt_family_restraint_10'); }
    else await m.fight([angry], 'Settle it');
    await m.say([['Lauren (phone)', "She remembers what you promise. You need to start remembering too."]]);
  },
},
{
  id: 'M11', title: 'Old Dogs', who: 'matt', where: 'Industrial district · Night', start: 'lotC', pay: 350,
  async run(m) {
    const C = POI.lotC;
    m.time(22, 30);
    const leon = m.follower({ x: C.x + 2, z: C.z }, L.leon, 'Leon');
    if (m.from === 0) {
      await m.say([['Leon', "You look old."], ['Matt', 'I am old.'], ['Leon', "Danny's things are in a container out back. I kept them. I'm not giving them to you. I'm letting you look."]]);
      const spots = [{ x: C.cx - 20, z: C.cz + 26 }, { x: C.cx - 6, z: C.cz + 26 }, { x: C.cx + 10, z: C.cz + 26 }];
      const found = ['A crew photo from 2019: Matt, Danny, Leon and two others in front of a gray van.', 'A cracked handheld recorder. The tape is half there.', "Danny's work gloves. Still stiff with grease."];
      for (let i = 0; i < 3; i++) { await m.marker(spots[i], `Search the containers (${i}/3)`, { foot: 1, press: 1, r: 2.2, color: 0x7cff6b }); sfx('pickup'); G.ui.card('FOUND', found[i]); await m.wait(.5); }
      await m.say([['Recorder (static)', '"...Matt, if you hear this... it isn\'t the... they set the..." *hiss*'], ['Leon', "That's all that's left on it."]]);
      m.flag('danny_recorder_fragment'); G.save.evidence.danny_recorder_fragment = true;
      m.checkpoint(1);
    } else { m.time(23); m.tp({ x: C.x, z: C.z + 6 }); }
    await m.say([['', '*Headlights. Three men with crowbars step out of a sedan.*'], ['Thug', 'Mr. Moretti says the old box stays closed.']]);
    const e = [m.enemy({ x: C.cx - 18, z: C.cz - 4 }), m.enemy({ x: C.cx - 10, z: C.cz - 8 }), m.enemy({ x: C.cx + 4, z: C.cz - 6 }, L.thug, { hp: 90, dmg: 9 })];
    await m.fight(e, 'Protect Leon — take them down');
    await m.marker('depot', 'Get Leon somewhere safe (King Freight)', { r: 8 });
    leon.state = 'idle';
    const c = await m.choice('Leon is waiting for you to say something', ['Apologize: "I should have gone back for him."', 'Deflect: "It was a bad job. Everybody made choices."']);
    m.flag('matt_apology_leon', c === 0);
    await m.say(c === 0 ? [['Leon', '...Yeah. You should have.']] : [['Leon', 'Everybody. Sure.']]);
    await m.say([['Matt', 'I tried. I wanted to turn back.'], ['Leon', 'You keep saying you tried. I keep visiting a grave.']]);
  },
},
{
  id: 'M12', title: 'The Eastside Connection', who: 'matt', where: 'Metro East freight district · Day', start: 'depot', pay: 750,
  async run(m) {
    const Dp = POI.depot;
    m.time(11);
    const truck = m.car('CargoMax', { x: Dp.cx + 12, z: Dp.cz + 14 }, Math.PI / 2, { paint: 0xe8e8ea });
    m.watch(truck, 'The cargo was destroyed.');
    if (m.from === 0) {
      m.ped({ x: Dp.x + 2, z: Dp.z }, L.darius, { h: Math.PI });
      await m.say([['Darius', "Matt Schatterbrand. You want to talk about 2019? My drivers are a man short and this load is late."], ['Darius', "Deliver it clean, then we talk. Not before. And I don't do business with Moretti anymore, so don't ask."]]);
      await m.enter(truck, 'Get in the loaned truck');
      G.ui.hint('Cargo condition = truck health. Drive smooth.');
      await m.marker(road(1, -4), 'Deliver the freight — head east', { car: truck, r: 12 });
      await m.marker({ x: 330, z: -160 }, 'Cross the river on the north bridge', { car: truck, r: 12 });
      m.checkpoint(1);
    } else { m.time(12); m.tp({ x: 340, z: -156 }, Math.PI / 2); m.putInCar(truck); truck.h = Math.PI / 2; }
    await m.say([['Dispatcher (radio)', "Rail crossing on Seventh is blocked. Freight train. Take the alternate — I'm sending it to your map."]]);
    await m.marker(road(5, -4), 'Take the alternate route', { car: truck, r: 12 });
    await m.marker(curb(6, -3, 'n'), 'Back up to the loading dock', { car: truck, park: 1, r: 7 });
    if (G.player.car) G.player.exitCar();
    await m.timing('Unload the pallets', 3);
    const clean = truck.hp > truck.hpMax * .75; if (clean) { m.cash(250); G.ui.toast('Clean cargo bonus · +$250'); }
    await m.marker('depot', 'Return to Darius', { r: 6 });
    m.ped({ x: Dp.x + 2, z: Dp.z }, L.darius, { h: Math.PI });
    G.ui.card('2019 MANIFEST — TRANSFER #0419', 'Declared value: $38,000,000<br>Loaded at origin: <b>$4,100,000</b><br>Variance routed to: <b>HS Holdings, LLC</b>');
    await m.say([['Darius', "You were chasing a number on paper. Most of that money never got near the truck."], ['Matt', "...Then what were we stealing?"], ['Darius', "An alibi. Yours."]]);
    m.flag('money_not_all_on_truck'); G.save.evidence.manifest_0419 = true;
  },
},
{
  id: 'M13', title: 'Father of the Year', who: 'matt', where: 'School / Southside · Day', start: 'school', pay: 100,
  async run(m) {
    const S = POI.school;
    m.time(13);
    if (m.from === 0) {
      m.ped({ x: S.x - 3, z: S.z - 1 }, L.lauren, { h: Math.PI });
      const md = kid(m.ped({ x: S.x + 2, z: S.z - 2 }, L.maddie, { h: Math.PI }));
      for (let i = 0; i < 4; i++) m.ped({ x: S.x - 8 + i * 4, z: S.z - 6 }, {}, { h: Math.PI });
      await m.say([['Parent', "Isn't that the tow truck guy? He towed my sister."], ['Matt', '*tugs at the uniform* Good afternoon.'], ['Maddie', 'Dad! Our class made a bridge out of popsicle sticks. It holds a whole textbook!']]);
      await m.marker({ x: S.x + 2, z: S.z + 1 }, 'Take a photo of Maddie with her bridge (E)', { foot: 1, press: 1, r: 2.5 });
      sfx('cash'); G.ui.card('📸 PHOTO SAVED', 'Maddie, grinning, next to a bridge that holds a whole textbook.');
      const c = await m.choice('What do you tell her?', ['"That bridge is better than the real ones. Proud of you."', '"Engineers make good money. Keep at it."']);
      await m.say(c === 0 ? [['Maddie', "Really? Better than the real ones?"], ['Matt', 'Way better. The real ones have potholes.']] : [['Maddie', '...Okay.']]);
      await m.say([['Lauren', "We're going. Thanks for coming, Matt. Really."], ['Ryan (phone)', "Matt — there's a gray car parked across from the yard. Same one, three days running."]]);
      md.remove();
      m.checkpoint(1);
    } else { m.time(14); m.tp('school'); }
    const Y = POI.towyard;
    const obs = [{ x: Y.cx + 40, z: Y.cz + 38 }, { x: Y.cx - 38, z: Y.cz + 36 }, { x: Y.cx + 34, z: Y.cz - 36 }];
    m.car('Avenue', { x: obs[0].x + 3, z: obs[0].z }, 0, { paint: 0x8c9096 });
    const notes = ['Gray sedan, engine warm. Rental tag. Coffee cups for two.', 'Fresh cigarette butts by the fence. Someone stood here for hours.', 'A camera on a tripod in an upstairs window across the street, pointed at the yard.'];
    for (let i = 0; i < 3; i++) { await m.marker(obs[i], `Check the suspicious spots around the yard (${i}/3)`, { foot: 1, press: 1, r: 2.6, color: 0x38e8ff }); G.ui.card('OBSERVATION', notes[i]); await m.wait(.5); }
    await m.say([['Matt (phone)', 'Ryan. They are watching the yard. Pros, not kids.']]);
    const c2 = await m.choice('A blocked number calls. Same people, probably.', ['Reassure Lauren first: tell her to keep Maddie close this week', 'Threaten the caller: "Come near my family and you\'ll find out."']);
    m.flag('matt_family_restraint', c2 === 0);
    if (c2 === 1) await m.say([['Caller', '*click*'], ['Lauren (text)', "Ryan called me. What did you DO, Matt?"]]);
    else await m.say([['Lauren (phone)', "...Okay. Thank you for telling me. Actually telling me."]]);
    await m.say([['Ryan', "You can't scare everybody into leaving you alone."], ['Matt', 'Worked for a while.'], ['Ryan', 'Did it?'], ['', '*Matt does not answer.*']]);
  },
},
{
  id: 'M14', title: 'Burning Bridges', who: 'matt', where: 'Riverfront · Night', start: 'depot', pay: 800,
  async run(m) {
    m.time(22);
    const car = m.car('Workhorse', { x: POI.depot.cx - 10, z: POI.depot.cz + 14 }, Math.PI / 2, { paint: 0x3a3f47 });
    if (m.from === 0) {
      m.ped({ x: POI.depot.x + 2, z: POI.depot.z }, L.darius, { h: Math.PI });
      await m.say([['Darius', "Somebody's clearing out a dead warehouse by the river tonight. Old job records."], ['Leon (phone)', "The label on Danny's recorder — RVF-7. That's the same warehouse."]]);
      const convoy = m.car('CargoMax', road(-4, -4, .3, 0), Math.PI / 2, { paint: 0x111214 }); convoy.z += 3.4;
      await m.enter(car, 'Get in your truck');
      await m.convoy(convoy, road(1, -3), 'Tail the van — stay in range, not too close');
      await m.marker({ x: POI.harbor.cx + 20, z: POI.harbor.cz + 20 }, 'Slip into the warehouse lot on foot', { foot: 1, r: 4 });
      await m.marker({ x: POI.harbor.cx + 26, z: POI.harbor.cz + 24 }, 'Search the abandoned records crate (E)', { foot: 1, press: 1, r: 2.4, color: 0x7cff6b });
      G.ui.card('DISPATCH LOG — WATER DAMAGED', 'The pages are out of order. Put the night of the transfer back together.');
      const order = [['23:10 — Crew briefed: Route 6 clear', '23:40 — Transfer rerouted, crew not informed', '23:52 — "Response unit staged at Route 6"'], [], []];
      const steps = ['23:10 — Crew briefed: "Route 6 is clear."', '23:40 — Transfer vehicle rerouted. Crew NOT informed.', '23:52 — Response unit staged at Route 6.'];
      const pool = [...steps];
      for (let i = 0; i < 3; i++) {
        let ok = false;
        while (!ok) { const shuffled = [...pool].sort(); const c = await m.choice(`Rebuild the log — entry ${i + 1} of 3`, shuffled); ok = shuffled[c] === steps[i]; if (!ok) G.ui.toast('That time stamp doesn\'t fit there.'); }
        pool.splice(pool.indexOf(steps[i]), 1);
      }
      G.ui.card('LOG RESTORED', 'Two route orders, same night. One for the crew. One for everyone else.');
      m.flag('dual_dispatch_log'); G.save.evidence.dual_dispatch_log = true;
      m.checkpoint(1);
    } else { m.time(22, 40); m.tp({ x: POI.harbor.cx + 24, z: POI.harbor.cz + 30 }); }
    await m.say([['', '*Flashlights. Shouting.*'], ['Matt', 'Time to go.']]);
    const getaway = G.player.lastCar && !G.player.lastCar.dead ? G.player.lastCar : m.car('Workhorse', { x: POI.harbor.cx + 18, z: POI.harbor.cz + 34 }, Math.PI / 2, { paint: 0x3a3f47 });
    await m.enter(getaway, 'Get to a vehicle');
    const r = [m.rival('Ironclad', { x: POI.harbor.cx - 60, z: POI.harbor.cz }, Math.PI / 2), m.rival('Overland', { x: POI.harbor.cx + 60, z: POI.harbor.cz - 40 }, -Math.PI / 2)];
    await m.marker('overlook', "Get to Leon's meeting point at the Eastbank Overlook", { car: true, r: 10 });
    await m.lose(r, 'Shake the pursuit', 120);
    m.ped({ x: POI.overlook.x + 2, z: POI.overlook.z }, L.leon, { h: Math.PI });
    await m.say([['', '*Matt lays the two route orders side by side.*'], ['Matt', 'They told us the road was clear.'], ['Leon', 'They told Danny something else.']]);
  },
},
{
  id: 'M15', title: 'A Debt to the Dead', who: 'matt', where: 'Southside / memorial · Dusk', start: 'pool', pay: 400,
  async run(m) {
    m.time(18, 30);
    if (m.from === 0) {
      m.ped({ x: POI.pool.x + 2, z: POI.pool.z }, { shirt: 0x444444 }, { h: Math.PI, name: 'Bartender' });
      await m.say([['Leon (phone)', "Owen Pike drove the second car in 2019. He hasn't said a word since Moretti paid him a visit."], ['Bartender', "Owen? Haven't seen him. Ask at the Southgate. He eats there."]]);
      await m.marker('southgate', 'Ask around at the Southgate Diner', { r: 5 });
      m.ped({ x: POI.southgate.x + 2, z: POI.southgate.z }, { shirt: 0xe8e2d0 }, { h: Math.PI });
      await m.say([['Waitress', "Owen? Works late at his machine shop. Pike Machine Works. Don't tell him I told you."]]);
      await m.marker('owen', 'Find Owen at Pike Machine Works', { r: 5 });
      m.checkpoint(1);
    } else { m.time(19); m.tp('owen'); }
    m.ped({ x: POI.owen.x + 2, z: POI.owen.z - 1 }, L.owen, { h: Math.PI });
    await m.say([['Owen', "...Matt. You shouldn't be here."]]);
    const c = await m.choice('How do you talk to Owen?', ['Patient: "I\'m not here to blame you. I\'m here for Danny."', 'Angry: "Seven years, Owen. You knew."']);
    await m.say(c === 0 ? [['Owen', "*long breath* He left something with me. Said if anything happened, give it to you."]] : [['Owen', "Yell all you want. I've been yelling at myself since 2019. Here. He wanted you to have it."]]);
    G.ui.card("DANNY'S NOTE", '"Matt — the route is wrong on purpose. They want us there. If I\'m not out, don\'t wait. Tell Leon I\'m sorry. — D"');
    await m.wait(.5);
    m.flashback(true);
    await m.say([['', '— 2019. The van is burning. Danny is pinned behind the door. —'], ['Danny', 'MATT!'], ['', '— Matt looks at the door. Then at the road. He puts the car in gear. —']]);
    m.flashback(false);
    await m.say([['Owen', 'He was trying to tell you the job was a setup.'], ['Matt', 'I know. I know now.'], ['Jessica (text)', 'Mr. Schatterbrand. I can prove where the money went. — J. Holmes'], ['Matt (phone)', "Ryan. We need to meet somebody."]]);
    m.flag('danny_warning'); m.flag('matt_choice_player_knows'); G.save.evidence.danny_note = true;
  },
  after() { G.ui.big('ACT II COMPLETE', 'The Ghosts of 2019 · Next: Act III — White Collars, Dirty Money', 5); },
},
);
