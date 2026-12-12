// M03 — Trying Out Cardinals (June 13, 1984). Narration and dialogue verbatim from the manuscript.
{ const dogs = [['rex', 5, 7, 'left', { wander:2 }], ['sadie', 6, 3, 'left', { wander:2 }]];
  MISSIONS.push({ id:'M03', title:'Trying Out Cardinals', date:'Week 2 - June 13th 1984', time:'day', start:['room', 6, 5, 'left'],
  npcs:{ house:[['dad', 3, 3, 'up']].concat(dogs) }, idle:{ dad:GO('Dad is drumming along to the radio.'), mom:GO('Mom smiles.'), nick:GO('Nick is eating.') },
  lock: to => ['belle', 'house', 'room', 'basement', 'khoury', 'locker'].includes(to) ? null : GO('Not today. Tryouts!'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { await N('Today I woke up to KSHE 95 playing in the kitchen on dads radio. The smell of my dads amazing breakfast burrito rises through the house. I throw some clothes on and walk down stairs in a daze.');
        await go('house', 11, 4, 'left'); await N('I see dad down stairs banging his “air drums”.'); } },
    { on:{ talk:'dad' }, obj:'Say good morning to Dad', lock:{ belle:GO('Breakfast first.'), room:GO('Breakfast first.') }, run: async () => { await say('JACOB', '“Good morning dad!” I say'); await say('DAD', '“Morning son, how you feeling” dad says');
        await say('JACOB', '“I\'m feeling good dad” I say, I then walk into the living room and I sit on the couch.'); } },
    { on:{ check:['house', 9, 6, 11, 6] }, obj:'Sit on the couch', lock:{ belle:GO('Breakfast first.') }, run: async () => { await say('NEWS', 'ABC 2 News was on the tv, “...Well it is currently 9:00 AM and 84 degrees outside…\'\'');
        await N('The TV continues playing in the background as I hear a knock on the door.'); } },
    { on:{ check:['house', 10, 9] }, obj:'Answer the front door', npcs:{ house:[['dad', 3, 3, 'up'], ['matt', 9, 9, 'up', { ghost:1, hidden:1 }]].concat(dogs) }, lock:{ belle:GO('Breakfast first.') }, run: async () => {
        await say('JACOB', 'I open the door to see Matt and Joseph on their bikes. “Hi Matt, Hi Joseph!” I say'); await say('MATT', '“Hi Jacob” Matt and Joseph both say'); await say('JOSEPH', '“You ready for the baseball tryouts, Jacob!” Joseph says');
        await say('JACOB', '“I sure am!” I say, “It\'s gonna be 94 degrees today, it\'s gonna be nice and warm”'); await say('MATT', '“Ok, see you at tryouts!” Matt says');
        await N('“Bye \'\' We all say, I close the door and sit back down on the couch. The TV continues in the background as I head to the basement.'); } },
    { on:{ enter:'basement' }, obj:'Head down to the basement', lock:{ belle:GO('Breakfast first.') }, run: () => N('We have another TV, a music system and a bar. I head to the back left corner where the stereo system is.') },
    { on:{ check:['basement', 1, 7] }, obj:'Go to the stereo in the back left corner', run: () => N('I go over to the shelf and I grab Pink Floyd’s Dark Side of the Moon album. I place it on the record player and the song “Money” blares through the stereo speakers. I sit through the song and then I remove the record from the record player.') },
    { on:{ check:['basement', 1, 3] }, obj:'Go to your hockey stick rack', run: () => N('I get up and then I go over to my hockey stick rack. I grab a street hockey stick and I start shooting pucks at my metal hockey net as i mentally prepare for tryouts. I then go upstairs and I sit down at the dinner table.') },
    { on:{ check:['house', 3, 5, 4, 5] }, obj:'Sit down at the dinner table', npcs:{ house:[['dad', 3, 4, 'down'], ['mom', 2, 6, 'up'], ['nick', 5, 6, 'up']].concat(dogs) }, lock:{ belle:GO('Breakfast first.') }, run: async () => {
        await say('DAD', '“I made my old-fashioned chicken breakfast burritos” dad says'); await say('MOM', '“Sounds great” says Mom'); await say('NICK', '“Sounds like a great meal to me” says Nick');
        await say('JACOB', '“I love your burritos!” I say, I walk over to the table and I sit down and we eat breakfast.'); await say('DAD', '“Ok, Jacob. It’s time we head to the baseball field” dad says');
        await say('JACOB', '“About time.” I say going upstairs to my bedroom.'); await go('room', 2, 5, 'right'); } },
    { on:{ check:['room', 6, 1] }, obj:'Look at your Ozzie Smith poster', lock:{ house:GO('I need my baseball equipment.') }, run: () => N('I look at my cardinals poster of Ozzie Smith. I continue to look at the poster as I sit on my bed. I wait a minute, dreaming of being a Cardinals player like Ozzie Smith.') },
    { on:{ check:['room', 1, 2, 8, 2] }, obj:'Grab your baseball equipment from an alcove', npcs:{ khoury:[['matt', 13, 17, 'down'], ['joseph', 14, 17, 'down'], ['eric', 15, 17, 'down'], ['kid1', 28, 17, 'down'], ['kid2', 29, 17, 'down'], ['teamA', 21, 13, 'down', { still:1 }]] },
      run: async () => { await N('I grab my baseball equipment and head down stairs to see my family calling me'); await go('house', 11, 4, 'left'); await say('MOM', '“C’mon Jacob! Lets get a roll on!” says Mom');
        await ride({ car:{ col:'#7a5a3a', wood:true, len:46 }, label:'MAIN ST.' }, async () => { await say('JACOB', '“I\'m on my way!” I say, The family piles into the station wagon and we get onto the road. I roll down my window, I can smell the fresh air of Belleville, Illinois.');
          await N('We drive down Main St. and we make our way over to the West End Khoury League baseball fields.'); });
        await go('khoury', 8, 12, 'right'); await N('As they hold tryouts for the Khoury League. I see Matt, Joseph and Eric. For some reason, Josh isn\'t present.'); } },
    { on:{ at:['khoury', 18, 19, 24, 20] }, obj:'Get in the tryout line at home plate', run: async () => {
        await N('I’m third in the tryout line. I play first baseman and hitter. Eric is up to bat first. He swings and doesn\'t make it. He goes 3/5 which is okay. Joseph is then next he swings and he hits it. It goes out of the park, he went 3/5 and he had 1 home run. I was up next. I walked nervously up to bat and I got ready to swing.');
        await bat({ title:'TRYOUTS: BATTING', pitches:5, pitcher:'teamA' }); await N('I swung and I knocked the ball out of the park. I went 4/5 and had 2 home runs.'); await showCard('BOOK RESULT', '4 FOR 5 · 2 HOME RUNS', 2.2);
        await N('Time flies by and we go to the 2nd part of the tryouts. The outfield tryouts. I head to first base, Eric heads to second and Joseph heads to third.'); } },
    { on:{ at:['khoury', 24, 14, 26, 16] }, obj:'Head to first base', npcs:{ khoury:[['eric', 21, 12, 'down'], ['joseph', 17, 14, 'right'], ['matt', 13, 17, 'down'], ['teamA', 21, 17, 'up', { still:1 }]] }, run: async () => {
        await field({ title:'TRYOUTS: FIELDING', balls:4 }); await N('We do great. The tryouts end after 6 hours. It was a very fun experience. Me, Eric, Joseph and Matt meet up.'); setTime('evening'); } },
    { on:{ talk:['eric', 'joseph', 'matt'] }, obj:'Meet up with Eric, Joseph and Matt', npcs:{ khoury:[['eric', 13, 19, 'right'], ['joseph', 14, 20, 'up'], ['matt', 15, 19, 'left']] }, run: async () => {
        await say('JACOB', '“What a day!” I say'); await say('ERIC', '“You’re sure right!” Eric says'); await say('JOSEPH', '“I hope I made the team” Joseph says'); await say('JACOB', '“Of course you’ll make the team” I say');
        await say('JOSEPH', '“Yea i know” Joseph says “You did really well Jacob, you might be doing a career best.”'); await say('JACOB', '“I think i did good, i mean i did get 2 home runs\'\' i say');
        await say('JACOB', '“You also got a home run too Joseph.” “Well it\'s about time for me to head home. It\'s 5:00 pm, I have to get ready for supper.”'); await say('JOSEPH', '“Okay, see ya” says Joseph and Eric');
        st.flags.bike = true; onBike = true; pl.look.bike = true; toast('BIKE HOME (EXIT WEST, B TO HOP ON / OFF)', 3); } },
    { on:{ check:['belle', 18, 13] }, obj:'Bike home and put your bike in the garage', npcs:{ house:[['dad', 9, 8, 'down']].concat(dogs) }, run: async () => {
        await N('I got on my bike and I biked home. The air was getting cooler and winder. The air flew through my hair as I drove up my driveway. I opened the garage and set my bike inside. I open the door and see dad');
        onBike = false; await go('house', 10, 7, 'down'); face('dad', 'up'); await say('JACOB', '“Hi dad!” i say'); await say('DAD', '“Hi son, you came at the right time, suppers are almost finished!” dad said');
        await say('JACOB', '“Okay, I\'ll head there now!” I say as I walk into the kitchen. We eat dinner and then I go to bed. Hopefully, I make the team.'); } }
  ] }); }
