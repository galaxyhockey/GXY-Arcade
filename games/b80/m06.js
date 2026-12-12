// M06 — Biking Circles (June 26, 1984). Narration and dialogue verbatim from the manuscript. An ordinary day: no invented drama.
{ const dogs = [['rex', 5, 7, 'left', { wander:2 }], ['sadie', 6, 6, 'left', { wander:2 }]];
  MISSIONS.push({ id:'M06', title:'Biking Circles', date:'Week 4 - June 26th 1984', time:'day', start:['house', 10, 7, 'up'],
  npcs:{ house:[['mom', 2, 4, 'down'], ['dad', 4, 7, 'up'], ['nick', 12, 5, 'left']].concat(dogs), target:[['clerk1', 4, 8, 'down'], ['clerk2', 13, 8, 'down'], ['guest1', 6, 5, 'up', { wander:2 }], ['guest2', 14, 4, 'left', { wander:2 }]] },
  idle:{ dad:GO('Dad is fighting with the dryer.'), mom:GO('Mom is not happy with the dryer.'), nick:GO('Nick shrugs.'), clerk1:GO('“Welcome to Target.”'), clerk2:GO('“Welcome to Target.”') },
  lock: to => ['belle', 'house', 'room', 'basement', 'fairview', 'target'].includes(to) ? null : GO('Not today.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { setLook({ shirt:'#2a7ac0', trim:'#fff', pants:'#3a5a8a', cap:null, num:null }); await say('MOM', '“Gosh dang it Matt, the dryer is broken again!” mom yells'); await say('DAD', '“I know honey!” dad yells back');
        await N('I sit in the living room as the family scrambles while I watch television.'); } },
    { on:{ check:['house', 9, 6, 11, 6] }, obj:'Watch TV on the couch', lock:{ belle:GO('I want to catch the weather first.') }, run: async () => {
        await say('NEWS', 'I listen to the upcoming weather report “...Today’s weather will be nice. We will have about 5 mph winds so it will be a bit windy today! Our high for today is 95 degrees and our low is 69 degrees. Here\'s our upcoming 3 day forecast. It will be stormy on Wednesday with a high of 85 and a low 65. The rain will start around 8:00 AM and can be severe in some areas. We can see some isolated tornadoes too. The rain will continue until Thursday morning. Thursday, a warm front and rain showers are going to move in during the morning and the rain will disperse by the evening, the high will be 100 and the low will be 79. Thursday will be our first 100 degree day of the season. Lastly on Friday it will be sunny with a high of 99 and a low of 81…”');
        await N('the tv continues in the background as I walk and go upstairs. I walk around the house as I get ready to go outside and ride my bike.'); } },
    { on:{ check:['belle', 18, 13] }, obj:'Get your bike from the garage', run: async () => { st.flags.bike = true; onBike = true; pl.look.bike = true; toast('RIDE NORTH UP OAKMONT DRIVE', 3); } },
    { on:{ enter:'fairview' }, obj:'Ride north up Oakmont Drive', run: async () => { await N('I rode my bike and without knowing it\'s been two hours and I biked my way up to Fairview Heights.');
        await N('I noticed a Welcome to Fairview Heights sign. I walk into the nearby big box store which is Target.'); } },
    { on:{ enter:'target' }, obj:'Walk into Target', run: () => N('I walk into the Target and the song “I want to dance with somebody” plays on the in store speakers. I see the neon signage on the wall that wraps around the store.') },
    { on:{ check:['target', 8, 3, 10, 6] }, obj:'Check out the music and movies section', run: () => N('I loved the music and movies section. Looking at all the TV overhead playing movies and music videos was awesome. It’s the only Target in our area other than in Missouri. The first Walmart opened in East Belleville a couple years ago too.') },
    { on:{ check:['belle', 18, 13] }, obj:'Bike home and put your bike in the garage', npcs:{ house:[['mom', 2, 4, 'down'], ['dad', 3, 4, 'down'], ['nick', 4, 4, 'down']].concat(dogs) }, run: async () => {
        await N('I walk around the store and I leave and bike on my way home. I arrive home by 3:00 pm and then I take a nap.'); onBike = false; await go('room', 6, 5, 'left'); setTime('evening'); await showCard('6:00 PM', '', 1.4);
        await N('I wake up and it is 6:00 PM, I go downstairs and I eat dinner. Tonight I ended up going to bed early. I had an easy day. Summer is almost a month in.'); } }
  ] }); }
