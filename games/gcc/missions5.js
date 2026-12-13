// Gateway City Crime — Act V: The Last Crossing (M34–M40), Heist 3 and the ending router (A / B / C).
import { G, P, POI } from './core.js';
import { MISSIONS, LOOK } from './missions.js';
import { setHeat, heat } from './entities.js';
import { sfx } from './audio.js';

const L = { ...LOOK,
  leon: { shirt: 0x4a5a3a, pants: 0x2b2b2b, skin: 0x8d5524, hair: 0x111111 },
  rebecca: { shirt: 0x0f6c8c, pants: 0x1d1d25, skin: 0x8d5524, hair: 0x111111 },
  darius: { shirt: 0x1a2a4a, pants: 0x22222a, skin: 0x8d5524, hair: 0x111111 },
  hayes: { shirt: 0x3a3a48, pants: 0x22222a, skin: 0x8d5524, hair: 0x111111 },
  danny: { shirt: 0x8a6a3a, pants: 0x30343a, skin: 0xf1c27d, hair: 0x3b2414 },
  lauren: { shirt: 0x7a4a8c, pants: 0x2b2b38, skin: 0xf1c27d, hair: 0x6a4a2a },
};
const walk = (id, dx = 0) => ({ x: POI[id].x + dx, z: POI[id].z });
const lane = (id, dx = 0) => ({ x: POI[id].cx + dx, z: (POI[id].b[1] + 1) * P + 3.4 });
const F = () => G.save.flags;
const alive = () => ['ryan', 'matt', 'jessica'].filter(w => G.save.chars[w].unlocked);
const payAll = (m, n) => { for (const w of alive()) if (w !== G.save.active) m.payChar(w, n); };
const quiz = async (m, q, opts, right, miss = 'Not quite. Look again.') => { let ok = false; while (!ok) { ok = (await m.choice(q, opts)) === right; if (!ok) G.ui.toast(miss); } sfx('pickup'); };
const indep = () => !!(F().hayes_copy || F().independent_testimony_copy || F().external_archive);
const cohesion = () => ['ryan_leadership', 'matt_public_admission', 'matt_protects_crew', 'ryan_stands_with_crew'].filter(k => F()[k]).length;

MISSIONS.push(
{
  id: 'M34', title: 'Loose Ends', who: 'any', where: 'Citywide · Thursday', start: 'towyard', pay: 0,
  async run(m) {
    m.time(10);
    G.save.m34_backup = JSON.stringify({ flags: G.save.flags, evidence: G.save.evidence });
    if (m.from === 0) {
      m.become('ryan'); m.tp(walk('grocery', -4));
      m.ped(walk('grocery', 2), LOOK.denise, { h: Math.PI });
      await m.marker(walk('grocery', 1), 'Ryan: check in with Denise', { foot: 1, r: 2.4 });
      await m.say([['Denise', "Ethan wants to know if you're coming to his game Saturday."]]);
      const k = await m.choice('Ryan', ["\"I'm leaning on Matt and Jess for this one. We share it.\"", '"I\'ve got it handled. All of it. Alone."']);
      m.flag('ryan_leadership', k === 0);
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('matt'); m.time(13); m.tp(walk('rec', -4));
      m.ped(walk('rec', 2), L.leon, { h: Math.PI });
      await m.marker(walk('rec', 1), "Matt: meet Leon at Danny's memorial bench", { foot: 1, r: 2.4 });
      const k = await m.choice('Leon is waiting for you to say something', ['"I\'m sorry. I left him."', '"There was nothing I could do."']);
      m.flag('matt_memorial_apology', k === 0);
      await m.say(k === 0 ? [['Leon', '...Keep saying it until you believe it.']] : [['Leon', "There's always something, Matt."]]);
      m.checkpoint(2);
    }
    m.become('jessica'); m.time(16); m.tp(walk('studio', -4));
    m.ped(walk('studio', 2), L.rebecca, { h: Math.PI });
    await m.marker(walk('studio', 1), 'Jessica: meet Rebecca at RiverBeat Studio', { foot: 1, r: 2.4 });
    const k = await m.choice('The external archive', ['Release a sealed independent copy to a journalist you trust', 'Keep sole control of every copy']);
    m.flag('external_archive', k === 0);
    await m.say([['Rebecca', "Whatever happens tomorrow, call me after."], ['', '*Group call.*'], ['Ryan', "Tomorrow we finish it. After that, I'm making my own plans."]]);
  },
},
{
  id: 'M35', title: 'The Man Behind the Wheel', who: 'matt', where: 'Former facility · Dusk / 2019', start: 'owen', pay: 0,
  async run(m) {
    m.time(18, 30);
    if (m.from === 0) {
      m.ped(walk('owen', 2), L.leon, { h: Math.PI });
      await m.say([['Leon', "I'll listen. I'm not handing out forgiveness because you asked for it."]]);
      const mem = ['The fence where the truck idled.', 'The loading bay where Danny waited.', 'The gate Matt drove through, alone.'];
      for (let i = 0; i < 3; i++) { await m.marker(walk('owen', -8 + i * 8), `Remember (${i}/3)`, { foot: 1, press: 1, r: 2.2, color: 0x7cff6b }); G.ui.card('MEMORY', mem[i]); }
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.flashback(true); m.time(23, 40); G.ui.big('2019', 'November 21', 2.5);
      const car = m.car('CargoMax', lane('owen', -6), Math.PI / 2, { paint: 0x3a3f47 });
      m.ped(walk('owen', 4), L.danny, { h: Math.PI });
      await m.say([['Danny (2019)', "Matt! The back's jammed — give me a minute!"], ['Radio (2019)', 'Cops in sixty seconds. Go. GO.']]);
      await m.enter(car, '2019: get in the truck');
      await m.say([['', '*Matt looks at the mirror. Danny is still at the bay door.*'], ['', '*He drives.*']]);
      await m.marker(lane('rec'), '2019: drive', { car, r: 10 });
      m.flashback(false); m.time(19);
      m.checkpoint(2);
    }
    m.tp(walk('owen'));
    G.ui.card("DANNY'S FINAL RECORDING", '<i>"If you\'re hearing this, they set the whole thing up. The truck was a decoy. Matt didn\'t know. Tell him... tell him I don\'t blame him for running."</i>');
    m.flag('danny_final_recording'); G.save.evidence.danny_final_recording = true;
    const k = await m.choice('Release your own admission alongside the recording?', ['Yes — the full truth, including what I did', 'No — just the recording']);
    m.flag('matt_public_admission', k === 0);
    await m.say([['Matt', 'I left him. I knew he was there.'], ['Leon', "That's the first time you said it without an excuse."]]);
  },
},
{
  id: 'M36', title: 'Gateway Under Glass', who: 'any', where: 'Cross headquarters · Friday evening · HEIST 3', start: 'towyard', pay: 0,
  async run(m) {
    const H = POI.harbor; let bold = F().heist3_route === 'bold' ? 1 : 0;
    if (m.from === 0) {
      m.become('jessica'); m.time(17); m.tp('towyard');
      G.ui.card('HEIST BOARD — GATEWAY UNDER GLASS', 'Target: Cross headquarters, during the Phase 2 launch broadcast<br>Goal: the final asset consolidation records<br>Crew: Jessica (records) · Matt (obstacles) · Ryan (vehicles)');
      bold = await m.choice('Choose the approach', ['QUIET — observation, low visibility', 'BOLD — action, timed objectives']);
      m.flag('heist3_route', bold ? 'bold' : 'quiet');
      const sup = await m.choice('Choose a support contact', ["Darius's neutral driver (backup car at extraction)", 'Diego (fast car, louder)']);
      m.flag('support_contact', sup ? 'diego' : 'darius');
      await m.marker(walk('towyard', 4), 'Prep: pack the equipment (E)', { foot: 1, press: 1, r: 2.2 });
      await m.timing('Prep: rehearse the timing', 3);
      m.checkpoint(1);
    }
    if (m.from <= 1) {
      m.become('jessica'); m.time(19); m.tp({ x: H.x - 30, z: H.z + 4 });
      if (!bold) { const g = [m.patrol({ x: H.x - 10, z: H.z + 3 }, [[H.x - 20, H.z + 3], [H.x + 20, H.z + 3]]), m.patrol({ x: H.x + 12, z: H.z + 6 }, [[H.x + 4, H.z + 6], [H.x + 24, H.z + 6]])]; await m.stealth(g, { x: H.x + 1, z: H.z - 1 }, 'Quiet: slip into the tower', { r: 2.5 }); }
      else await m.marker({ x: H.x + 1, z: H.z }, 'Bold: get inside before the broadcast ends', { foot: 1, r: 2.5, timer: 30, timerFail: 'The broadcast ended. Security is back.' });
      G.ui.card('PRIVATE OFFICE', 'Consolidation schedule: every Renewal parcel, HS Holdings account and Moretti payment, rolled into one trust at 9 PM tonight.');
      await quiz(m, 'Which entry is the final transfer?', ['Trust #1 — HS Holdings → Gateway Renewal Trust — $38.0M — 21:00 tonight', 'Trust #2 — Catering — $4,200', 'Trust #3 — Parking validation — $180'], 0);
      m.flag('final_assets'); m.flag('final_evidence'); G.save.evidence.final_evidence = true;
      m.checkpoint(2);
    }
    if (m.from <= 2) {
      m.become('matt'); m.time(20, 30); m.tp({ x: H.x, z: H.z + 4 });
      await m.fight([m.enemy({ x: H.x - 8, z: H.z + 8 }, LOOK.guard), m.enemy({ x: H.x + 8, z: H.z + 8 }, LOOK.guard), m.enemy({ x: H.x, z: H.z + 14 }, LOOK.guard, { hp: 100 })], 'Matt: clear the obstacles');
      m.checkpoint(3);
    }
    m.become('ryan'); m.time(20, 45); m.tp(lane('harbor', -10));
    const car = m.car(F().support_contact === 'diego' ? 'Tempest' : 'Avenue', lane('harbor', -4), Math.PI / 2, { paint: 0x111214 }); m.watch(car, 'The getaway car was wrecked.');
    await m.enter(car, 'Ryan: extraction — get in');
    m.passenger(car, LOOK.jess);
    setHeat(bold ? 3 : 2);
    await m.loseHeat('Ryan: lose the police');
    await m.say([['Evelyn Cross (phone)', "You're not the only one who knows how to use information, Ms. Holmes."]]);
  },
},
{
  id: 'M37', title: "The River Doesn't Forget", who: 'any', where: 'River / industrial · Night', start: 'towyard', pay: 0,
  async run(m) {
    m.time(22);
    if (m.from === 0) {
      m.become('ryan'); m.tp(lane('towyard', -10));
      await m.say([['Moretti (phone)', 'The assets. Tonight. Or I take them off you at the river.'], ['Ryan', "We get everybody out. That's the job. Not revenge."]]);
      const car = m.car('Vortex', lane('towyard', -4), Math.PI / 2, { paint: 0x111214 }); m.watch(car, 'Your car was wrecked.');
      await m.enter(car, 'Ryan: get in');
      m.passenger(car, LOOK.jess);
      const stages = [[{ x: 160, z: 240 }, 'Stage 1: run for the south bridge'], [{ x: 300, z: 240 }, 'Stage 2: cross the river'], [{ x: 330, z: -160 }, 'Stage 3: north along the east bank']];
      for (const [i, [p, label]] of stages.entries()) {
        const r = m.rival('Breaker', { x: p.x - 60, z: p.z + 20 }, 0);
        await m.marker(p, label, { car, r: 14, timer: 60, timerFail: 'They boxed you in.' });
        r.x += 400; r.sync?.();
        if (i < 2) m.checkpoint(i + 1);
      }
      m.checkpoint(3);
    }
    if (m.from <= 3) {
      m.become('matt'); m.tp({ x: 320, z: -150 });
      await m.fight([m.enemy({ x: 330, z: -140 }), m.enemy({ x: 310, z: -140 }), m.enemy({ x: 320, z: -132 }, LOOK.thug, { hp: 110, dmg: 9 })], "Matt: hold off Moretti's crew");
      m.checkpoint(4);
    }
    const k = await m.choice("Moretti is running for his car. Ryan and Jess are exposed by the water.", ['PROTECT CREW — go back for Ryan and Jessica', 'PURSUE REVENGE — go after Moretti']);
    m.flag('matt_protects_crew', k === 0);
    if (k === 1) {
      m.flag('crew_exposed');
      await m.fight([m.enemy({ x: 345, z: -150 }, LOOK.thug, { hp: 140, dmg: 10 })], 'Matt: corner Moretti');
      await m.say([['', '*Moretti escapes into the dark.*'], ['Jessica (radio)', 'Would Danny have wanted this, Matt?'], ['', '*Matt does not answer.*']]);
    } else await m.say([['Ryan', 'You came back.'], ['Matt', 'I owed somebody a ride.']]);
  },
},
{
  id: 'M38', title: 'Everybody Owes Somebody', who: 'any', where: 'Downtown / safehouse · Night', start: 'safehouse', pay: 0,
  async run(m) {
    m.time(23);
    if (m.from === 0) {
      m.become('jessica'); m.tp(walk('safehouse'));
      await m.say([['Evelyn Cross (phone)', 'Your career back. A seat at the table. A fortune. Someone else takes the blame. Think about it.'], ['Ryan', '...Are you seriously thinking about it?']]);
      await m.marker(walk('safehouse', 4), 'Jessica: set up the evidence hub (E)', { foot: 1, press: 1, r: 2.2 });
      await quiz(m, 'Integrity check: which file was altered?', ['ledger_0419.pdf — hash matches archive', 'cross_letter.jpg — modified 2 hours ago', 'danny_recording.m4a — hash matches archive'], 1, 'That one checks out.');
      G.ui.toast('Altered copy discarded — originals verified.');
      m.checkpoint(1);
    }
    if (!indep()) {
      const b = await m.choice('WARNING: no independent copy of the evidence exists. A public release will not hold up without one.', ['Make a final backup now (costs $5,000 of the clean-ending payout)', 'Continue without one']);
      if (b === 0) { m.flag('external_archive'); m.flag('late_backup'); }
    }
    G.ui.card('BEFORE YOU CHOOSE', `Independent evidence: <b>${indep() ? 'READY' : 'MISSING'}</b><br>Crew cohesion: <b>${cohesion()}/4</b> (need 2 for a clean exposure)<br>RELEASE keeps the "expose the conspiracy" door open. RETAIN opens the "take the assets" door.`);
    const k = await m.choice('Jessica: the evidence', ['RELEASE — give it to the public and the courts', 'RETAIN — keep control, use it as leverage']);
    m.flag('jessica_release', k === 0);
    m.checkpoint(2);
    m.become('ryan'); m.tp(lane('overlook', -10));
    const car = m.car('Vesper', lane('overlook', -4), Math.PI / 2, { paint: 0x0f6c8c });
    await m.enter(car, 'Ryan: get in');
    await m.marker(lane('overlook', 20), 'Drive to the rendezvous at the Eastbank Overlook', { car, park: 1, r: 9 });
    if (cohesion() < 2) G.ui.toast('Crew cohesion is low. Standing with the crew now can repair it.');
    const r = await m.choice('Ryan', ['STAND WITH THE CREW', 'PRIORITIZE YOURSELF — take your cut and go']);
    m.flag('ryan_stands_with_crew', r === 0);
    await m.say([['Jessica', 'I spent years wanting my name back.'], ['Ryan', 'What do you want it to mean?']]);
  },
},
{
  id: 'M39', title: 'The Final Call', who: 'any', where: 'Riverfront meeting point · Night', start: 'overlook', pay: 0,
  async run(m) {
    m.time(23, 50); m.flag('loss_variant', null);
    G.save.m39_backup = JSON.stringify({ flags: G.save.flags, evidence: G.save.evidence, chars: G.save.chars });
    const okA = F().jessica_release && indep() && cohesion() >= 2;
    const opts = [], ids = [];
    if (F().jessica_release) { opts.push(okA ? 'EXPOSE THE CONSPIRACY — public release, Hayes gets a case' : 'EXPOSE THE CONSPIRACY — WARNING: evidence or crew cohesion is insufficient; this will break the alliance'); ids.push(okA ? 'A' : 'C'); }
    else { opts.push('TAKE THE ASSETS — the money and the power, and what comes with them'); ids.push('B'); }
    opts.push('WALK AWAY — break the alliance'); ids.push('C');
    G.ui.card('THE FINAL CALL', 'Cross wants the originals buried. Moretti wants control. Hayes needs a case she can use.<br>Your earlier choices decide which doors are open. This choice cannot be undone in this save.');
    const end = ids[await m.choice('Final commitment', opts)];
    m.flag('ending_id', end);
    if (end === 'A') {
      m.become('jessica'); m.tp(walk('studio', -4));
      await m.marker(walk('studio'), 'Deliver the independent evidence to RiverBeat Studio', { foot: 1, r: 3 });
      m.become('matt'); m.tp(walk('studio', 6));
      await m.fight([m.enemy(walk('studio', 14)), m.enemy(walk('studio', -14))], 'Matt: protect the witness');
      await m.say([['Radio', 'Breaking: documents released tonight allege Gateway Renewal was funded with money from the 2019 armored truck robbery...'], ['Ryan', 'All three of us. Still standing.']]);
    } else if (end === 'B') {
      m.become('matt'); m.tp(walk('depot'));
      await m.fight([m.enemy(walk('depot', -10)), m.enemy(walk('depot', 10)), m.enemy(walk('depot', 16), LOOK.thug, { hp: 130, dmg: 9 })], "Matt: break Moretti's crew");
      await m.say([['', "*Cross's old office. Three chairs. Nobody is celebrating.*"], ['Jessica', 'We own it now.'], ['Matt', 'Then why does it feel like it owns us?']]);
    } else {
      const v = await m.choice('The exchange is falling apart. Who do you save? (The others are lost in this save.)', ['Save Ryan and Jessica — Matt stays behind and surrenders', 'Save Ryan and Matt — Jessica leaves the region for good', 'Save Matt and Jessica — Ryan does not make it']);
      const loss = ['matt_arrested', 'jessica_exiled', 'ryan_dead'][v]; m.flag('loss_variant', loss);
      const lost = { matt_arrested: 'matt', jessica_exiled: 'jessica', ryan_dead: 'ryan' }[loss];
      const pick = ['ryan', 'matt', 'jessica'].find(w => w !== lost);
      m.become(pick); m.tp(lane('overlook', -10));
      const car = m.car('Avenue', lane('overlook', -4), Math.PI / 2, { paint: 0x24314a });
      await m.enter(car, 'Escape — get in');
      setHeat(3); await m.loseHeat('Escape — lose the police');
      G.save.chars[lost].unlocked = false;
      await m.say([['', loss === 'ryan_dead' ? '*Ryan collapses by the car. The others get him to the clinic. It is too late.*' : loss === 'matt_arrested' ? '*In the mirror: Matt, hands raised, walking toward the lights.*' : '*Jessica\'s message: "Don\'t look for me."*']]);
    }
  },
},
{
  id: 'M40', title: 'Gateway City', who: 'any', where: 'Citywide · Weeks later', start: 'overlook', pay: 0,
  async run(m) {
    const end = F().ending_id || 'C';
    m.time(17); G.ui.big('WEEKS LATER', '', 2.5);
    const pay = end === 'A' ? 20000 - (F().late_backup ? 5000 : 0) : end === 'B' ? 150000 : 5000;
    const scenes = {
      A: [['ryan', 'delvin', 'Ryan: open the doors on the new detailing shop', [['Ryan', 'Small. Mine. Legit.']]], ['matt', 'rec', 'Matt: visit Lauren, Maddie and Leon', [['Lauren', F().matt_honest_to_lauren ? 'Sundays. Start with Sundays.' : "Supervised. For now."]]], ['jessica', 'cafe', 'Jessica: meet Hayes', [['Det. Hayes', "Reinstated. Cross and Moretti are charged. Nothing's promised in court."]]]],
      B: [['ryan', 'riverline', 'Ryan: inspect the garage you bought', [['Tiana', 'Nice place. Who paid for it?']]], ['matt', 'towyard', 'Matt: take the call', [['Matt (phone)', "No. We're not doing that. Not anymore."]]], ['jessica', 'harbor', 'Jessica: oversee the new company', [['Jessica', 'Same tower. Different name on the door.']]]],
      C: [['ryan', 'ryanApt', 'Visit the empty apartment', [['', '*Quiet. A key on the counter.*']]], ['matt', 'rec', "Visit Danny's memorial", [['', '*A new name beside his, or an empty chair at the garage.*']]], ['jessica', 'jessApt', 'Hand over the safehouse', [['', '*Unanswered calls.*']]]],
    }[end].filter(([w]) => G.save.chars[w].unlocked);
    for (const [i, [who, poi, label, lines]] of scenes.entries()) {
      if (i < m.from) continue;
      m.become(who); m.tp(walk(poi, -6));
      await m.marker(walk(poi), label, { foot: 1, r: 3 });
      await m.say(lines); m.checkpoint(i + 1);
    }
    payAll(m, pay); m.payChar(G.save.active, pay);
    m.flag('campaign_complete');
    G.ui.card(end === 'A' ? 'ENDING A — EXPOSED' : end === 'B' ? 'ENDING B — THE NEW OWNERS' : 'ENDING C — THE BROKEN CREW', 'Everybody Owes Somebody.<br><br>GATEWAY CITY CRIME<br>Written and built for GXY Arcade · Music: original procedural score<br>Textures: Poly Haven (CC0)<br><br>Free roam continues.');
    G.ui.big('GATEWAY CITY', 'Everybody Owes Somebody', 6);
  },
},
);
