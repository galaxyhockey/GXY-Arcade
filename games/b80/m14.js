// M14 — A Competitive Fire Storm (July 19, 1984). Narration and dialogue verbatim from the manuscript. Canon win: 10-4 Cardinals.
{ const STAND = ['METRO-EAST DIVISION · GP W L GB GB/WC', 'Pelicans - X · 16 · 14 · 2 · 0.0 · –', 'Asteroids - W · 17 · 7 · 10 · 7.5 · 0.0', 'Cardinals · 14 · 4 · 10 · 9.0 · 1.5', 'Rams · 14 · 3 · 11 · 10.0 · 2.5', 'Jets · 15 · 1 · 14 · 12.5 · 5.0'];
  const CAL = ['CARDINALS 1984 SCHEDULE - JULY', '1 PEL vs CAR · 2 CARD vs AST · 3 CARD vs PEL · 5 RAMS vs CARD · 7 PEL vs CARD · 9 JETS vs CARD', '12 RAMS vs CARD · 13 PEL vs CARD · 14 CARD vs AST · 16 RAMS vs CARD · 17 JETS vs CARD · 18 CARD vs PEL',
    '19 AST vs CARD · 21 CARD vs RAMS · 23 JETS vs CARD · 25 CARD vs PEL · 27 AST vs CARD · 29 RAMS vs CARD · 31 CARD vs JETS'];
  const UNI = { shirt:LOOK.teamA.shirt, trim:LOOK.teamA.trim, pants:LOOK.teamA.pants, cap:LOOK.teamA.cap, num:'76' };
  const lockerTeam = [['eric', 3, 5, 'right'], ['joseph', 3, 6, 'right'], ['stan', 8, 5, 'left', { look:LOOK.teamA }], ['mike1', 9, 6, 'left', { look:LOOK.teamA }], ['chris', 8, 7, 'up', { look:LOOK.teamA }], ['justin1', 4, 7, 'up', { look:LOOK.teamA }], ['john', 6, 7, 'up', { look:LOOK.teamA }]];
  MISSIONS.push({ id:'M14', title:'A Competitive Fire Storm', date:'Week 7 - July 19th, 1984', time:'day', start:['house', 10, 7, 'up'],
  npcs:{ house:[['rex', 5, 7, 'left', { wander:2 }], ['sadie', 6, 6, 'left', { wander:2 }]] }, idle:{ eric:GO('Eric is crunching numbers.'), joseph:GO('Joseph is fired up.'), coach:GO('Coach M nods.') },
  lock: to => ['belle', 'house', 'room', 'basement', 'khoury', 'locker'].includes(to) ? null : GO('Not today. Big game tonight.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { setLook({ shirt:'#2a7ac0', trim:'#fff', pants:'#3a5a8a', cap:null, num:null });
        await N('It was a day like any other, except more boring than usual. It was that weird time in the afternoon between the morning time and baseball practice in the afternoon. It was as if I was being punished for wanting to play a sport. I heard a noise, then just realized the mail was here.'); } },
    { on:{ check:['belle', 17, 9] }, obj:'Get the mail', lock:{ khoury:GO('Mail first.') }, run: async () => {
        await N('I walked to pick up the mail, all it ended up being were bills, the Khoury League Bulletin and an offer for a credit card. I checked out the Khoury League Bulletin when I noticed something interesting…'); for(const l of STAND) await say('BULLETIN', l);
        await N('We might have a chance. We are only 1.5 games back from the Wild Card slot. I run to the house phone and dial Eric’s number, he\'s a wiz with these baseball stats and whatnot.'); } },
    { on:{ check:['house', 1, 2, 2, 2] }, obj:'Call Eric on the house phone', run: async () => { await say('JACOB', '“Is Eric home?”'); await say('ERIC’S HOUSE', '“Hold on.”');
        await N('I waited a couple of seconds for him to come on.'); await say('ERIC', '“Hello, this is Eric”'); await say('JACOB', '“Yo, Eric, what\'s going on”'); await say('ERIC', '“Nothin, whats going on with you Jacob”');
        await say('JACOB', '“I just found a crack in the pavement, the gold at the end of the rainbow, the castle in…”'); await say('ERIC', '“Get on with it” Eric interrupts');
        await say('JACOB', '“Alright. I read the Bulletin, and our Division SUCKS this year.”'); await say('ERIC', '“Wow, that’s kinda a shock, it was really good last year”'); await say('JACOB', '“We are only 1.5 GB from the Wild Card position with 3 games in hand”');
        await say('ERIC', '“THAT’S INCREDIBLE!”'); await say('JACOB', '“I know but when you get your bulletin today, I need you to crunch the numbers and see the best path to the playoffs”');
        await say('ERIC', '“Sounds good to me man, anything for a chance”'); await say('JACOB', '“Alright, see you at practice later”'); await say('ERIC', '“See ya” eric says as he hangs up');
        await N('I walk over to the kitchen and check the calendar. Can we win this thing?'); } },
    { on:{ check:['house', 7, 2, 7, 3] }, obj:'Check the calendar in the kitchen', run: async () => { for(const l of CAL) await say('CALENDAR', l);
        await N('Wow, we have a chance. We go against the Asteroids twice and go against teams mostly under .500 in Win Percentage. I can finally step up to bat and finally make the team like me again.');
        await showCard('11:00 AM', '', 1.2); await N('I waited anxiously for Eric to call back, it was 10 AM… then 11 then phone rings'); } },
    { on:{ check:['house', 1, 2, 2, 2] }, obj:'Answer the phone', run: async () => { await say('JACOB', '“ I GOT IT!!” i run through the house yelling as i pick up the phone'); await say('JACOB', '“Hello!” i say fast and out of breath');
        await say('CALLER', '“Is this Micheal?”'); await N('“No. Wrong Number "I say as I hang up the phone, feeling defeated. I walk away from the phone and into the living room when it rings again. I walk over to the phone and answer'); } },
    { on:{ check:['house', 1, 2, 2, 2] }, obj:'Answer the phone again', run: async () => { await say('JACOB', '“I am not Micheal, this is the wrong phone number”'); await say('ERIC', '“Jacob its me” Eric says');
        await say('JACOB', '“OH THANK GOODNESS” i yelled “So whats the 411 on the baseball situation”'); await say('ERIC', '“Alright, here\'s the situation, in short, we have a chance”'); await say('JACOB', '“YES” i interrupt');
        await say('ERIC', '“HOWEVER, it\'s gonna be hard. If we win 7 straight, we would be above .500 and at 11-10. We still need the asteroids to lose some games and fall out of the spot on their own.”'); await say('JACOB', '“Alright…” I say hesitantly');
        await say('ERIC', '“The must-win games are Tonight’s game against the Astroids, July 27th’s game against the Asteroids and July 25th’s game against the Pelicans”'); await say('JACOB', '“Thanks for the update, Eric, i appreciate it”');
        await say('ERIC', '“No problem man, that\'s what I am here for.” Eric says as he hangs up the phone.');
        await N('I gotta wait till 8:25 PM, the last game of the night for the league, before we see what Coach M has to say, he keeps track of these things, not as much as Eric but still. So for now, I will watch TV.'); } },
    { on:{ check:['house', 9, 6, 11, 6] }, obj:'Watch TV until game time', run: async () => { setTime('evening'); await showCard('8:25 PM', 'WEST END KHOURY FIELD', 1.6); setLook(UNI); await go('locker', 6, 7, 'up');
        await N('I walk to the locker room. Knowing I need to step up to the plate.. that was a good one. Anyways, tonight\'s the night. The Pelicans whooped the Rams sending us only 1 game back of the Wild Card spot. I sit down at my locker. Then I found out about the worst news.'); } },
    { on:{ auto:1 }, obj:'', npcs:{ house:[], locker:lockerTeam.concat([['coach', 6, 3, 'down']]) }, run: async () => {
        await say('COACH M', '“You boys need some FIRE” Coach M starts up “So if you play poorly tonight, you may be off the team, whether we win or lose. Someone\'s gonna get cut, we need to add players that want to win. With a chance at the playoffs, I can\'t have ya’ll messing around!”');
        await N('“Yes Coach M” everybody in the locker room says, sounding almost deflated before the game except me and Eric. We walk to the middle of the room.'); } },
    { on:{ talk:'eric' }, obj:'Rally the team with Eric', run: async () => { await say('ERIC', '“BOYS, we figured it out, we need you to all play your hearts out like it\'s your last game.” Eric says');
        await say('JACOB', 'I follow up with “We are only 1 GAME back of the Asteroids for the WC spot, if we want to make the playoffs for the 7th straight year, we need to win tonight”');
        await say('MIKE', '“Why should we listen to you?” Mike says'); await say('STAN', '“Yeah, you abandoned us” Stan yells from the back'); await say('JACOB', '“Yes, i realize, i haven’t been the best on the team” i say as i get interrupted');
        await say('CHRIS', '“You suck!” Chris shouts'); await say('JACOB', '“As team captain, I have failed you, but I want one last chance to prove that we have a fighting chance. Can you trust me” i say, almost in a pleading voice');
        await say('STAN', '“Fine” Stan says'); await say('JUSTIN', '“Alright, one final game.” Justin says'); await say('JOHN', '“Sounds good” John continues');
        await say('JACOB', '“LETS DO THIS BOYS” I say, as we head out of the locker room. I need to prove myself or else it\'s over. It\'s all or nothing.'); setTime('night'); await go('khoury', 21, 20, 'up');
        await showCard('TOP OF THE 1ST', 'TIE GAME', 1.6); await N('Top of the 1st is over, tie game.'); } },
    { on:{ at:['khoury', 20, 19, 22, 20] }, obj:'Lead off the bottom of the 1st', npcs:{ locker:[], khoury:[['eric', 12, 17, 'down', { look:LOOK.teamA }], ['joseph', 14, 17, 'down', { look:LOOK.teamA }], ['coach', 16, 17, 'left'], ['teamB1', 21, 15, 'down', { still:1 }], ['fan1', 18, 21, 'up'], ['fan2', 23, 21, 'up'], ['fan3', 20, 21, 'up']] }, run: async () => {
        await N('We head to the bottom of the 1st and I am the first at bat.'); await bat({ title:'BOTTOM 1ST', pitches:2, pitcher:'teamB', force:['MISS', 'HIT'] });
        await N('I swing, strike one. I focus up, knowing there is plenty of game to play. I swung again, and I hit one to left-center field! I run like my life depended on it. It’s a Double.');
        await N('I wait as my teammates try to kick on the energy. I want them to start up, so I do, I start going crazy, trying to hype up the team. Joseph walks up to the plate, and he smacks it out of the park.');
        await say('JACOB', '“LETS GO JOSEPH" I yell to him as he rounds the bases. “THATS WHAT I AM TALKING ABOUT”'); await N('That\'s all we got but a very good start to the game.');
        await showCard('TOP OF THE 2ND', 'CARDINALS 2 - 0', 1.4); await N('Top of the 2nd, 2 - 0 Cardinals. Our pitcher, Stan, lets up a home run, however, he pulls it together.');
        await showCard('BOTTOM OF THE 2ND', 'CARDINALS 2 - 1', 1.4); await N('Bottom of the 2nd, 2 - 1 Cardinals. I am on the bench watching for now, hoping the team pulls through. However Dan gets a single, so does Bobby, and so does Jason, so now Eric is up to bat, bases loaded.');
        await N('He is incredible… GRAND SLAM. 6 - 1 Cardinals. We rode off the energy the whole game.'); await showCard('TOP OF THE 4TH', 'CARDINALS 8 - 1', 1.4); await N('Top of the 4th, 8 - 1 Cardinals.');
        await bat({ title:'BOTTOM 6TH', pitches:1, pitcher:'teamB', force:['HOME RUN'] }); await showCard('BOTTOM OF THE 6TH', 'CARDINALS 10 - 4', 1.6);
        await N('Bottom of the 6th, 10 - 4 Cardinals, we let up some runs but i think we have this in the bag. I already have one HR, two doubles and a single. The team is energized. The crowd is pumping. It’s amazing. That\'s how the game ends.');
        await showCard('FINAL', 'CARDINALS 10 - ASTEROIDS 4', 2.2); await N('We all celebrate in the middle of the field and then head to the locker room. However the dark cloud looms..'); await go('locker', 6, 7, 'up'); } },
    { on:{ auto:1 }, obj:'', npcs:{ khoury:[], locker:lockerTeam.concat([['coach', 6, 3, 'down'], ['josh', 10, 4, 'left']]) }, run: async () => {
        await say('COACH M', '“I am proud of you boys” Coach M starts “YOU WON WHEN IT MATTERED MOST.”'); await N('We all start cheering.'); await say('COACH M', '“However, we are cutting someone..” Coach M says');
        await N('The cheering stops and it gets silent.'); await say('COACH M', '“Alright, we are cutting Josh. He is injured.” Coach M says'); await say('JACOB', '“Really?” i said, kind of anticlimactic if you ask me.');
        await N('Before I head home I talk to Eric and Joseph about where we are at in the standings.'); } },
    { on:{ talk:['eric', 'joseph'] }, obj:'Talk to Eric and Joseph about the standings', run: async () => { await say('ERIC', '“Still only 1 game back” Eric says “We just need to keep winning”');
        await say('JOSEPH', '“Sounds good to me!” Joseph says “Also, Jacob you were ELECTRIC tonight dude”');
        await say('JACOB', '“HELL YEAH” i said, i am gonna get this team a championship. It would be its first since 1977. I go home happy, happy for my team, and happy with my team.');
        await showCard('TO BE CONTINUED', 'BACK IN THE 80s', 3); } }
  ] }); }
