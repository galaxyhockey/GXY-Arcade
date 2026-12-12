// M05 — Baseball Hay Days (June 19, 1984). Narration and dialogue verbatim from the manuscript.
{ const dogs = [['rex', 9, 7, 'left', { wander:2 }], ['sadie', 11, 7, 'left', { wander:2 }]];
  const teamA = [['matt', 12, 17, 'down', { look:LOOK.teamA }], ['joseph', 14, 17, 'down', { look:LOOK.teamA }], ['eric', 15, 17, 'down', { look:LOOK.teamA }], ['teamB1', 28, 17, 'down'], ['teamB2', 29, 17, 'down'], ['teamB3', 30, 17, 'down'], ['coach', 16, 17, 'left']];
  MISSIONS.push({ id:'M05', title:'Baseball Hay Days', date:'Week 3 - June 19th 1984', time:'day', start:['room', 6, 5, 'left'],
  npcs:{ house:[['mom', 3, 4, 'down']].concat(dogs) }, idle:{ dad:GO('Dad is all smiles today.'), mom:GO('Mom is reading the paper.'), nick:GO('Nick is eating cereal.'), coach:GO('Coach M checks his clipboard.') },
  lock: to => ['belle', 'house', 'room', 'basement', 'khoury', 'locker'].includes(to) ? null : GO('Not today. Practice!'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { await N('I woke up at 6:30 AM on the dot. Today’s the first day of baseball practice.'); await go('house', 11, 4, 'left'); await N('I go down stairs and I see Mom reading the paper.'); } },
    { on:{ talk:'mom' }, obj:'Talk to Mom', lock:{ belle:GO('Not yet.'), room:GO('Not yet.') }, run: async () => { await say('JACOB', '“Can you pass the front page real quick mom” i say'); await say('MOM', '“Mhmm” mom says');
        await say('JACOB', 'She passes the paper to me. I look at the paper. “ A fugitive was nabbed in a heist, you say, thank the lord.” i say “We need no more criminal scum”'); await say('MOM', '“Exactly” mom responds');
        await N('I hear dad open the door quickly. He walks into the living room triumphantly.'); spawn('dad', 10, 8, 'up'); await walk('dad', [[10, 5], [7, 5]]); face('dad', 'left');
        await say('DAD', '“I got a raise!” dad proudly shows us'); await say('JACOB', '“Congrats dad” i say'); await say('MOM', '“Thank the lord” mom says'); await N('I get up and give dad a hug, then I leave the room and head for the kitchen.'); } },
    { on:{ check:['house', 1, 2, 4, 2] }, obj:'Grab some cereal from the kitchen', npcs:{ house:[['mom', 3, 4, 'down'], ['dad', 11, 4, 'down']].concat(dogs) }, run: async () => {
        await say('DAD', '“Jacob!” dad yells'); await say('JACOB', '“Yea” i yell back while grabbing some cereal from the cabinet'); await say('DAD', '“Can you give Rex and Sadie some food and water!” dad responds');
        await say('JACOB', '“Okay!” I again yelled back “Rex, Sadie come hereeeeeeee!”'); await N('I grab the bag of dog food as the dogs run into the kitchen. I pour the dog food into the dog bowls and I grab their water bowl.');
        const r = npc('rex'), s = npc('sadie'); if(r){ r.wander = 0; await walk('rex', [[6, 7], [6, 4]]); } if(s){ s.wander = 0; await walk('sadie', [[6, 6], [5, 6]]); } } },
    { on:{ check:['house', 5, 2] }, obj:'Refill the water bowl at the sink', run: () => N('Their water bowl is really just an old pot we had. They drink a lot though, so maybe they need the water. I refill the water bowl and set it down. I head downstairs to the tv.') },
    { on:{ check:['basement', 9, 2] }, obj:'Turn on the TV in the basement', npcs:{ house:[['mom', 3, 4, 'down'], ['dad', 11, 4, 'down'], ['rex', 6, 4, 'down'], ['sadie', 5, 6, 'up']] }, run: async () => {
        await N('I push the button on the tv and it flickers on with light. I grab the tv remote. The channel turns to one I know very well. KTVI ABC 2 News. I flip through the tv and watch the local news for the next 2 hours.'); await showCard('8:00 AM', '', 1.6);
        await go('house', 11, 8, 'left'); await N('It\'s now 8:00 AM and I walk back upstairs to see Nick in the kitchen.'); } },
    { on:{ talk:'nick' }, obj:'Say hi to Nick', npcs:{ house:[['nick', 4, 4, 'down']].concat(dogs) }, run: async () => { await say('NICK', '“Hi Jacob!” nick says');
        await say('JACOB', '“Hi Nick!\'\' I say walking back to my parents bedroom. Their bedroom has no television, though they wish they could afford another one.');
        await N('Time flies by and then it\'s already 10:25 AM. I’m sitting in my bedroom when I hear.'); await go('room', 6, 5, 'left'); await showCard('10:25 AM', '', 1.4); await say('DAD', '“C’mon lets get a move on!” dad yells upstairs'); } },
    { on:{ check:['room', 1, 2, 8, 2] }, obj:'Grab your baseball gear', npcs:{ house:[['mom', 9, 8, 'up'], ['dad', 10, 7, 'up']].concat(dogs), khoury:teamA }, run: async () => {
        await N('I walk downstairs with my baseball gear and mom and dad stand there ready.');
        await ride({ car:{ col:'#7a5a3a', wood:true, len:46 }, label:'TO KHOURY FIELD' }, () => N('We pile into the station wagon again and head to the West End Khoury League Baseball Field.'));
        await go('khoury', 8, 12, 'right'); await N('We arrive and it is as bright and sunny as it ever could be. It\'s a sweltering hot 90 degree summer day. I thank god everyday that I don\'t live in Texas.');
        await N('I see Eric, Joseph and Matt there in their baseball gear. My number is 76, Matt’s is 47, Joseph\'s is 23 and Eric’s is 75.'); await say('COACH M', '“Okay, Everybody! Come down to the dugout here!” Coach Mclaughlin or Coach M yells to us.'); } },
    { on:{ at:['khoury', 11, 16, 16, 17] }, obj:'Run to the dugout', run: async () => { await N('I run over with my equipment and sit on the dugout bench.');
        await say('COACH M', '“Okay people! Today we are doing a baseball practice game.” says Coach M “I am going to split you guys up. Jacob, Matt, Joseph, Eric, Stan, Mike, Chris and David you guys are on Team A. You’ll be wearing our home jerseys. Dan, Robert, John, Jason, Justin, Andrew, Ryan and Bryan you guys are on Team B. You’ll be wearing our away jerseys. Ok you guys, change into your team uniforms.”'); } },
    { on:{ enter:'locker' }, obj:'Change into your home uniform in the locker room', run: async () => { setLook({ shirt:LOOK.teamA.shirt, trim:LOOK.teamA.trim, pants:LOOK.teamA.pants, cap:LOOK.teamA.cap, num:'76' });
        await N('I change into my home uniform while everybody else changes into their team uniform. After a while everybodys changed into their uniforms.'); await go('khoury', 21, 20, 'up'); await say('COACH M', '“Okay! Team A is up to bat first, Jacob will start.”'); } },
    { on:{ at:['khoury', 20, 19, 22, 20] }, obj:'Head up to the batting plate', npcs:{ khoury:teamA.concat([['teamB4', 21, 15, 'down', { still:1 }]]) }, run: async () => {
        await N('I head up to the batting plate. I watch as Dan throws a curveball and I swing! But I miss it. I get ready again.'); await bat({ title:'PRACTICE GAME', pitches:3, pitcher:'teamB', hard:1 });
        await N('I swing! And I hit it out of the park! I run and I run and I run around all 3 bases for a home run. My practice team A is up 1 - 0.'); await showCard('PRACTICE GAME', 'TEAM A 1 - TEAM B 0', 2);
        await N('At the end of the day, I had 3 home runs and my friends had an overall of six. Today was a great day of practice.'); } }
  ] }); }
