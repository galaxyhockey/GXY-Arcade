// M04 — Barring Fathers (June 17, 1984). Narration and dialogue verbatim from the manuscript.
// Privacy: the letter's real house number and street are replaced with "Oakmont Drive". Jacob is a server, never the bartender.
{ const dogs = [['rex', 5, 8, 'left', { wander:2 }], ['sadie', 7, 7, 'left', { wander:2 }]];
  const LETTER = ['Coach McLaughlin · Khoury League · 924 Lackly Road · Belleville, Illinois 62226', 'June 16th, 1984', 'The Painter Family · Oakmont Drive · Belleville, Illinois 62226',
    'Dear Painter Family,', 'Your son, Jacob Painter tried out for the Belleville Cardinals. I’m excited to tell you he has made the team. Practice is usually on Mondays and Wednesdays. Here is the schedule for the rest of this month attached below.',
    'June 19th, 1984 · 1st day of Practice · 11:00 AM to 1:00 PM · West End Khoury League Baseball Field', 'June 20th, 1984 · Practice Day · 11:00 AM to 3:00 PM · West End Khoury League Baseball Field',
    'June 25th, 1984 · Practice Day · 11:00 AM to 3:00 PM · West End Khoury League Baseball Field', 'June 27th, 1984 · Practice Day · 1:00 PM to 4:40 PM · West End Khoury League Baseball Field',
    'June 29th, 1984 · Practice Day · 1:00 PM to 3:55 PM · West End Khoury League Baseball Field'];
  const party = [['mom', 3, 2, 'down', { still:1 }], ['papa', 8, 4, 'up'], ['greg', 10, 4, 'up'], ['mike', 7, 5, 'up'], ['dad', 9, 5, 'up']];
  MISSIONS.push({ id:'M04', title:'Barring Fathers', date:'Week 3 - June 17th 1984', time:'day', start:['house', 4, 7, 'up'],
  npcs:{ house:[['dad', 4, 4, 'down'], ['mom', 3, 6, 'up'], ['nick', 5, 7, 'up']].concat(dogs), basement:[['dad', 9, 7, 'left']] },
  idle:{ dad:GO('Dad is setting up for the party.'), mom:GO('Mom smiles.'), nick:GO('Nick waves.') },
  lock: to => ['belle', 'house', 'room', 'basement'].includes(to) ? null : GO('Not today.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { await say('JACOB', '“Happy Father’s Day, Dad!” I say, the family sitting at the kitchen table.');
        await N('Every year we hold a fathers day hangout in the basement with all of dads friends and grandpa. They talk, play poker and watch the Fathers Day cardinals game which is only sometimes on father day. This year it is on Fathers Day. We eat breakfast and then give dad our fathers day cards. He loves them.'); } },
    { on:{ enter:'basement' }, obj:'Go down to the basement', lock:{ belle:GO('We have a party to set up.'), room:GO('We have a party to set up.') }, run: () => N('I go downstairs and we go to the storage room.') },
    { on:{ check:['basement', 10, 7] }, obj:'Go to the storage room', run: async () => { await N('We grab the card table and the chairs. We set them up by the stereo.');
        await say('JACOB', '“So how many are you expecting for the fathers day party.” I ask dad'); await say('DAD', '“About 15 people were going to have the bar open this year. Now that we finished remodeling it.” dad says');
        await say('JACOB', '“Well Great! Am I the bartender for this year?”'); await say('DAD', '“Well you\'re not 18 yet, you\'re only 15. I can only let you be a server again this year.”');
        await say('JACOB', '“Ok then, I\'m fine with that. Who\'s the bartender this year then?”'); await say('DAD', '“We haven\'t decided but it\'s probably going to be your mom. She knows how to flip a beverage!”');
        await say('JACOB', '“Yea, what do we have to do next” i say'); await say('DAD', '“Now we have to get extra chairs for the TV area,” he says.'); } },
    { on:{ check:['basement', 10, 7] }, obj:'Get extra chairs for the TV area', run: async () => {
        await N('We continue to set up the basement for the party as we get ready for the huge party. Our record invite amount for our party is 35. That was when I was 7 and that was in 1976. That was a great year and before you think we were rich. That was far from the truth. That doesn\'t matter though. As long as you are happy in life.');
        await N('After a few hours of setting up the basement, I go upstairs and then upstairs again to my bedroom. I took a 2 hour nap.'); await go('room', 6, 5, 'left'); await showCard('3:00 PM', '', 1.6);
        await N('I woke up at 3:00 pm to knock on our front door.'); } },
    { on:{ check:['house', 10, 9] }, obj:'Answer the front door', npcs:{ house:dogs, basement:[] }, run: async () => {
        await say('JACOB', 'I went down stairs and it was my friends Eric and Josh. “Hi Eric and Josh.” I say'); await say('ERIC', '“Hi Jacob” they both say'); await say('JACOB', '“Where were you at during tryouts? Josh” i say');
        await say('JOSH', '“I got sick” he says'); await say('JACOB', '“Oh, hope your feeling better” i say'); await say('ERIC', '“Check your mail, Jacob” Eric says');
        await say('JACOB', '“Okay” I say as I leave the house and I walk to the mailbox.'); await go('belle', 19, 8, 'left'); } },
    { on:{ check:['belle', 17, 9] }, obj:'Check the mailbox', npcs:{ belle:[['eric', 20, 8, 'left'], ['josh', 21, 9, 'left']] }, run: async () => {
        await N('I see a letter that states'); await N('Coach McLaughlin · Khoury League · 924 Lackly Road · Belleville, Illinois 62223 — The Painter Family · Oakmont Drive · Belleville, Illinois 62226 · United States');
        await say('JACOB', 'I yell “Dad, Mom Come here please!”'); await say('DAD', '“Coming!” dad yells back'); await say('MOM', '“On my way” says Mom');
        spawn('dad', 19, 8, 'down'); spawn('mom', 20, 9, 'left'); await say('JACOB', 'They come to me and I show them the letter. “I got a letter from the Khoury League!” i say excitedly'); await say('MOM', '“Open it, Open it!” Mom says');
        await N('I open the letter and the letter says.'); for(const l of LETTER) await say('LETTER', l);
        await N('I jump up and hug dad.'); await say('DAD', '“I’m proud of you son! Your 5th season in a row!” dad say'); await say('MOM', '“I’m so happy for you Jacob!” mom says');
        await say('ERIC', '“Congrats on making the team dude!” Eric says'); await say('JOSH', '“Congrats man!” Josh says'); await say('DAD', '“Well, we’ll let you go celebrate with your friends.” dad says');
        await say('JACOB', '“Thanks dad” I say, then I give dad a hug and then me and my friends off to the park.'); st.flags.team = 'Belleville Cardinals'; autosave();
        despawn('dad'); despawn('mom'); st.flags.bike = true; onBike = true; pl.look.bike = true; toast('PRESS B (OR BIKE) TO HOP ON / OFF', 2.5); } },
    { on:{ at:['belle', 1, 23, 46, 34] }, obj:'Bike to the park with Eric and Josh', npcs:{ belle:[['eric', 19, 23, 'down', { look:{ bike:true } }], ['josh', 20, 23, 'down', { look:{ bike:true } }]] }, run: async () => {
        setTime('rain'); await N('We bike for a few minutes before it starts to rain.'); await say('ERIC', '“Dang, do we have to bike back already?” Eric says'); await say('JOSH', '“Looks like it, it\'s getting dark north of us” Josh says');
        await say('JACOB', 'I pull out my radio and I say “Lemme change to the 107 FM”'); await say('RADIO', 'the radio says “...The national weather service has issued a flood warning for parts of Randolph county, Madison county, Monroe county and St Clair County…”');
        await N('Well it looks like it\'s gonna be bad, let\'s head home. We biked back home because of the rain.'); } },
    { on:{ enter:'house' }, obj:'Bike home in the rain', npcs:{ belle:[], house:[['mom', 6, 7, 'up']].concat(dogs) }, run: async () => { face('mom', 'down');
        await say('MOM', '“Thank god, you came home. There\'s a flood warning” mom says'); await say('JACOB', '“Yea we heard it on my radio” i say as i walk upstairs');
        await N('I take a nap again because I have nothing else to do and the TV is airing flood warnings and weather stuff.'); await go('room', 6, 5, 'left'); setTime('evening'); await showCard('6:00 PM', '', 1.6);
        await N('I wake up and it\'s 6:00 PM and the rain has passed and the sun sets as the clouds beam through. I get up quickly and get dressed in more formal-casual attire as the fathers day party starts at 6:30 PM and ends at 11:00 PM. The baseball game starts at 7:30 PM and should end around 10, 10:30ish.');
        setLook({ shirt:'#f4f4f4', trim:'#2a3a6a', pants:'#3a3a4a' }); await say('DAD', '“Jacob! Are you ready for the party!” dad yells');
        await say('JACOB', '“Yea! Coming down now!\'\' I yell back, I hustle down the stairs and again down stairs to the basement.'); await go('basement', 9, 3, 'left');
        await N('All the mothers are upstairs watching tv and having their own partyish thing together except mom since she\'s the bartender. I see grandpa, uncle greg and uncle mike downstairs. Mom is behind the bar and calls me over.'); } },
    { on:{ talk:'mom' }, obj:'Go see Mom behind the bar', npcs:{ basement:party, house:[['deanne', 9, 4, 'down'], ['guest1', 11, 4, 'down'], ['guest2', 10, 5, 'down']].concat(dogs) }, lock:{ belle:GO('The party is starting.'), room:GO('The party is starting.') },
      run: async () => { await say('MOM', '“Are you ready Jacob?” mom says'); await say('JACOB', '“Ready as I\'ll ever be!” I respond'); await say('MOM', '“Great, ask our guest what they’d like to drink” mom says');
        await say('JACOB', '“You got it mom!” I say as I walk back over to where the TV is.'); } },
    { on:{ talk:'papa' }, obj:'Take drink orders: Papa', run: async () => { await say('JACOB', '“Hi Papa! What would you like to drink!” I say'); await say('PAPA', '“Oh! Hi Jacob! I’ll have a diet Pepsi.” papa says'); } },
    { on:{ talk:'greg' }, obj:'Take drink orders: Uncle Greg', run: async () => { await say('JACOB', '“Hi Uncle Greg! What would you like to drink!” I say'); await say('GREG', '“Hi Jacob! I’ll have a miller light” uncle greg says'); } },
    { on:{ talk:'mike' }, obj:'Take drink orders: Uncle Mike', run: async () => { await say('JACOB', '“Hi Uncle Mike! What would you like to drink!” I say'); await say('MIKE', '“Well Hi Jacob! I’ll have a water for now with ice” uncle mike says');
        await say('JACOB', '“Okay!” I say to all three as I walk back over to the bar.'); } },
    { on:{ talk:'mom' }, obj:'Bring the orders back to Mom at the bar', run: async () => { await say('JACOB', '“Ok mom! I have a diet pepsi, a miller light and a water with ice” i say'); await say('MOM', '“Got it” mom says');
        spawn('guest1', 6, 7, 'up'); spawn('guest2', 7, 7, 'up'); spawn('guest3', 3, 6, 'right'); setTime('night');
        await N('The night continues with more and more guests arriving. People like Uncle Swen, Chuck, the other Greg and Grandpa Lee. The night ended with me slumping on my bed and going to sleep. It was an amazing fathers day.');
        await go('room', 7, 6, 'up'); } }
  ] }); }
