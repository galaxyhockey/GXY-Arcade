// M07 — Pretty Pretty Truck Truck (June 30, 1984). Narration and dialogue verbatim from the manuscript. Jacob rides along; he never drives.
{ const TRUCK = { col:'#5a5e68', bed:true, len:50 };
  MISSIONS.push({ id:'M07', title:'Pretty Pretty Truck Truck', date:'Week 4 - June 30th 1984', time:'night', start:['belle', 18, 9, 'down'],
  npcs:{ house:[['mom', 11, 4, 'down']], matthouse:[['matt', 6, 4, 'down'], ['guest1', 9, 4, 'left'], ['dad', 8, 4, 'right']] }, idle:{ dad:GO('Dad is admiring the truck.'), mom:GO('Mom is watching TV.') },
  lock: to => ['belle', 'house', 'room', 'basement', 'swansea', 'matthouse'].includes(to) ? null : GO('Not tonight.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { setLook({ shirt:'#d23a3a', trim:'#fff', pants:'#3a5a8a', cap:null, num:null }); st.flags.truck = false; M.belle.onEnter();
        await N('It seemed as if there was a Neon Moon outside as the moon was brighter than ever. I sit on the driveway, waiting for dad to get home.'); await showCard('9:30 PM', '', 1.4);
        st.flags.truck = true; M.belle.onEnter(); spawn('dad', 16, 10, 'right');
        await N('He eventually got home at half past nine. I noticed something different. A midnight gray Ford F-250. It glistened in the bright moonlight.'); } },
    { on:{ check:['belle', 17, 10, 19, 10] }, obj:'Check out the truck', npcs:{ belle:[['dad', 16, 10, 'right']] }, lock:{ house:GO('I want to see the truck!') }, run: async () => {
        await say('JACOB', '“Wow. It\'s beautiful dad." I say, gliding my hand across the side of the truck.'); await say('DAD', '“Its a used 1980 Ford F-250.” he said.');
        await say('JACOB', '“Can we drive around in it!” I exclaimed.'); await say('DAD', '“It\'s getting late but sure!” he says, as he hops into the truck.');
        await ride({ car:TRUCK, night:true, label:'1980 FORD F-250' }, async () => {
          await N('I climb into the back of the truck and sit on the leather seats. I look at the amazing dashboard. The last truck dad had was a 1974 Chevrolet C10 with spectacular red paint. That was back when he had the trans am also. We sold that when I was 7. This new truck had felt like a huge upgrade to me. I felt like we were rich.');
          await N('We drove around a bunch. “Old Time Rock & Roll” by Bob Seger was playing as we drove. It was a great night. Yet, I hadn\'t talked to my friends all day.');
          await say('JACOB', '“Can we stop by Matt’s house?” I said'); await say('DAD', '“Only if they are awake.” Dad said, I nodded and we headed down to Matt\'s house.');
          await N('He lived in this weird section of Belleville that is basically just a small township called Swansea but it\'s still Belleville. It had been a weird week, Wednesday we had some horrible storms with wicked winds. Thursday we had a really hot and humid day, It was 100 degrees and felt like 115 outside. Lastly, on Friday we had another really hot day when it felt like 110 outside.');
          await N('I grabbed a map out of my back pocket and opened it up. We eventually made it towards Matt’s house and arrived at his house.'); });
        await go('swansea', 14, 11, 'up'); await N('I stepped out of the truck and walked towards his front door. His house had Midnight Blue tiles with White accents.'); } },
    { on:{ check:['swansea', 14, 7] }, obj:'Knock on Matt’s front door', npcs:{ belle:[], swansea:[['dad', 12, 11, 'up']] }, run: async () => { await N('I walked towards his door and knocked on it. Matt showed up to the door.');
        await say('MATT', '“Hello Jacob!” Matt said'); await say('JACOB', '“Hello Matt, I was in the neighborhood and wanted to talk to you.” I said back slowly walking inside.'); await go('matthouse', 6, 6, 'up');
        await say('MATT', '“Oh yea, well thanks. I’ve been waiting to save up for a new baseball bat” Matt said, sitting down on his couch.');
        await N('I sat down next to him as my dad talked with his dad. We watched the football game that was on and we watched the late night news. My dad and I eventually left and went home.');
        await ride({ car:TRUCK, night:true, label:'HEADING HOME' }, () => wait(2)); await go('house', 10, 8, 'up');
        await N('I found mom laying down in my parents bedroom watching tv on the small crt tv in the corner. I decided to go upstairs to my bedroom.'); } },
    { on:{ check:['room', 7, 4, 7, 5] }, obj:'Go upstairs to bed', npcs:{ swansea:[], house:[] }, run: () => N('Today’s baseball practice went great! I decided tonight had been a good night and it was time to go to bed.') }
  ] }); }
