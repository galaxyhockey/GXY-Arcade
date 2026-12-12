// M08 — First Day in Florida (July 2, 1984). Narration, dialogue and the magazine article verbatim from the manuscript.
{ const ARTICLE = ['Dave’s Seafood Shack: A Delectable Oceanic Delight Comes to Fort Myers!',
    'Fort Myers, June 25th, 1984 - The Fort Myers dining scene is about to experience a tidal wave of flavor as Pinchers Seafood Shack sets sail in our beloved city. This nautically-themed eatery promises to be the latest sensation, offering a seafood experience like no other.',
    'Located on the picturesque waterfront at 5324 Oceanview Drive, Dave’s Seafood Shack is not just a restaurant; it\'s a journey into the heart of the sea. Fort Myers locals and visitors alike are in for a treat as this maritime marvel officially opens its doors on July 3rd..',
    'A Feast from the Sea: What truly sets Dave’s Seafood Shack apart is its mouthwatering menu. Freshness and quality are at the forefront of every dish. Seafood lovers will be delighted by the selection of delectable options that include:',
    'Captain\'s Catch: A platter of the day\'s freshest catches, grilled to perfection and served with a medley of seasoned vegetables.',
    'Seafood Paella: A Spanish-inspired treasure trove of shrimp, mussels, clams, and more, seasoned with saffron and served with fluffy saffron-infused rice.',
    'Crabby Cakes: Succulent lump crab meat mixed with secret spices, lightly breaded, and pan-fried to golden perfection.',
    'Lobster Bisque: A creamy, rich soup bursting with the flavors of Maine lobster and aromatic herbs.',
    'Fresh Oysters: Served on the half-shell, these gems from the sea are shucked to order and served with zesty cocktail sauce and fresh lemon.',
    'Seafarer\'s Platter: A hearty feast of fried shrimp, scallops, and crispy fish, accompanied by hand-cut fries and coleslaw.',
    'Sip & Savor: To complement these incredible dishes, Dave’s Seafood Shack offers an array of classic cocktails, wines, and draft beers. Sip on a frosty margarita or indulge in a glass of chilled chardonnay as you soak in the panoramic views of the Caloosahatchee River.',
    'The Journey Begins: The owners of Dave’s Seafood Shack have invested their hearts and souls into creating a dining experience that not only satisfies your taste buds but also transports you to the shores of far-off fishing villages. "We wanted to bring the essence of the sea to Fort Myers," says Dave Fullerton, one of the owners. "We\'re committed to delivering the freshest seafood, a friendly atmosphere, and an unforgettable dining adventure."',
    'Join the Voyage: Don\'t miss the grand opening of Dave’s Seafood Shack on July 3rd, 1984, at 5:00 PM. Bring your appetite and a sense of adventure as you embark on a culinary journey that promises to be the talk of the town.',
    'Reservations are recommended for the opening night, so call (813) 555-1234 to secure your spot and experience seafood like never before. Dave’s Seafood Shack will be open daily from 11:00 AM to 10:00 PM, so you can indulge in oceanic delights whenever the craving strikes.',
    'Set your course for Dave’s Seafood Shack, where the sea meets the plate, and every bite is a taste of the ocean\'s bounty. Fort Myers, get ready to savor the flavors of the sea like never before!'];
  const fam = [['dad', 13, 11, 'up'], ['mom', 14, 11, 'up'], ['nick', 12, 11, 'up']];
  MISSIONS.push({ id:'M08', title:'First Day in Florida', date:'Week 5 - July 2nd 1984', time:'night', start:['room', 6, 5, 'left'],
  npcs:{ house:[['dad', 3, 4, 'down'], ['mom', 2, 4, 'right'], ['nick', 5, 4, 'left']], lambert:fam.concat([['agent', 5, 2, 'down', { still:1 }], ['fan1', 13, 5, 'down'], ['fan2', 19, 8, 'down'], ['guest1', 15, 10, 'left', { wander:2 }]]),
    plane:[['dad', 3, 9, 'right', { still:1 }], ['mom', 5, 13, 'left', { still:1 }], ['nick', 6, 13, 'left', { still:1 }], ['fan1', 2, 5, 'right', { still:1 }], ['guest1', 6, 7, 'left', { still:1 }]],
    fmyers:[['dad', 15, 4, 'up'], ['mom', 17, 4, 'up'], ['nick', 9, 7, 'down', { wander:2 }], ['agent1', 16, 2, 'down', { still:1, look:{ shirt:'#ffd200', trim:'#000' } }], ['guest1', 6, 9, 'up', { wander:2 }]] },
  idle:{ dad:GO('Dad checks the tickets again.'), mom:GO('Mom smiles.'), nick:GO('Nick yawns.'), agent:GO('“Next, please.”') },
  lock: to => ['house', 'room', 'lambert', 'plane', 'fmyers'].includes(to) ? null : GO('We have a flight to catch.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { await N('*Alarm Clock Beeps* I roll over on my side as normal and hit the button to turn it off. I read the time. It is 4:30 AM.');
        await say('DAD', 'Dad comes upstairs and tells me “It’s time to get ready, our flight is at 6:30 AM”');
        await say('JACOB', '“Okay dad” I say, walking toward my indent closet and grabbing my clothes. I was very tired and heading to the hottest place in the United States right now. Florida. I was heading to Florida from July 2nd to July 6th. It\'s going to feel as hot as 125 degrees on July 3rd. Thank goodness it\'s going back into the 90s on July 4th.');
        setLook({ shirt:'#f0e060', trim:'#fff', pants:'#c8b080', cap:null, num:null }); await go('house', 4, 6, 'up'); await N('I head downstairs to see Nick, mom and dad at the kitchen table.'); } },
    { on:{ talk:['mom', 'nick', 'dad'] }, obj:'Join your family for breakfast', lock:{ belle:GO('Breakfast first.') }, run: async () => { await say('MOM', '“Hi Jacob” mom says'); await say('NICK', '“Hi Jake!” Nick says');
        await say('JACOB', '“Hello guys, what\'s for breakfast?” I say, sitting down.'); await say('MOM', '“I made eggs, bacon and hashbrowns for breakfast” mom said “Sit down, ill got your plate”');
        await ride({ car:{ col:'#8a2a2a', len:48 }, night:true, label:'TO LAMBERT INTL AIRPORT' }, () => N('I ate my breakfast and it was good. We loaded all of our luggage in the ‘79 oldsmobile and headed to Lambert Intl Airport. I watched the landscape change as we then got downtown. We then went north and arrived at Lambert.'));
        await go('lambert', 11, 12, 'up'); await N('We walked into Terminal A. We were taking TWA Airlines.'); } },
    { on:{ check:['lambert', 3, 3, 8, 3] }, obj:'Check in at the TWA counter', run: async () => { await N('We walked to the airline counter and gave them our luggage. We went through the airport security area.');
        await say('DAD', '“Jacob, are you excited?” dad asks, as he combs through his wallet.'); await say('JACOB', '“Of course I am!” I say as we pass the millions of gates, it felt like 10 hours but it was only 10 minutes.'); } },
    { on:{ at:['lambert', 18, 2, 22, 4] }, obj:'Walk to the gate', npcs:{ lambert:[['dad', 18, 4, 'up'], ['mom', 19, 5, 'up'], ['nick', 21, 5, 'up'], ['agent', 5, 2, 'down', { still:1 }], ['fan1', 13, 5, 'down'], ['guest1', 15, 10, 'left', { wander:2 }]] }, run: async () => {
        await N('We eventually got to our gate. I looked to the right of me and noticed that the time was 5:50 AM. Our flight leaves at 6:30 AM so I decided to go walk around and use the bathroom. I got back to our seats and we were boarding to go to Fort Myers, Florida.'); } },
    { on:{ check:['lambert', 20, 1] }, obj:'Board TWA Flight 178', run: async () => { await go('plane', 4, 9, 'left'); setTime('day');
        await N('I sat down and got ready for the exciting trip we were going to have.'); await say('CAPTAIN', '“Welcome aboard TWA Airlines flight 178, we are going to Fort Myers Florida and we will arrive there at 9:30 AM Eastern Standard Time” the captain said over the intercom.');
        await N('We took off and headed towards the amazing destination of Fort Myers, Florida. I decided to take a nap to pass the time.'); await showCard('...', '', 1.4);
        await say('JACOB', 'I woke up from my neck pillow, I checked my watch and it said it was 5:30 AM. I nudged dad and asked “What time is it, are we still on Central Time”');
        await say('DAD', '“No, we are not sons. It is 7:45 AM” dad said, grabbing wrist to change the time to eastern time.'); toast('WATCH SET TO EASTERN TIME: 7:45 AM', 2.4);
        spawn('attend', 4, 3, 'down'); await walk('attend', [[4, 8]]); await N('A flight attendant walked past asking us if we wanted a snack or drink.');
        await say('ATTENDANT', '“Would you like some snacks or a drink guys!” the flight attendant said glaring at both me and dad.'); await say('DAD', '“Sure, Can I have two sprites please” dad said, as she made them and gave one to each of us.');
        await walk('attend', [[4, 3]]); despawn('attend'); await N('She walked by and then I decided to go use the bathroom. When I finished using the bathroom, I went to see mom.'); } },
    { on:{ talk:'mom' }, obj:'Go see Mom a few rows back', run: async () => { await N('She was happy I went to see her, then I went back to my seat and fell asleep again.'); await showCard('...', '', 1.2);
        await N('I woke up again and we were on our descent into Fort Myers airport. We had a bumpy landing but there was lightning nearby so we were stuck on the tarmac until the lightning nearby cleared. We waited and waited and waited but we finally got to the gate 30 minutes later.');
        await go('fmyers', 4, 2, 'down'); await N('It was 10 AM now and we got off the plane and into the Terminal building. The Fort Myers airport was beautiful and I felt like I was walking in a mall. All the shops were amazing but it was time to leave outside Florida.');
        await N('We walked outside the airport and it was very HOT. I could feel the heat of the morning radiating on my skin as we walked to the rental car place. We walked into the building nearby, walking under the huge Hertz sign.'); } },
    { on:{ at:['fmyers', 13, 4, 20, 6] }, obj:'Go to the Hertz counter', run: () => N('Dad and Mom talked to the hertz car guy as me and Nick walked around.') },
    { on:{ check:['fmyers', 3, 3] }, obj:'Grab a local magazine from the rack', run: async () => { await N('I decided to grab a local magazine titled “Around Fort Myers”. I looked at it and read the articles'); for(const p of ARTICLE) await say('AROUND FORT MYERS', p);
        await N('I noticed the enticing food options this new place had and decided to go up to dad and tell him'); } },
    { on:{ talk:'dad' }, obj:'Tell Dad about the new restaurant', run: async () => { await say('JACOB', '“We should go to this new restaurant called Dave’s Seafood Shack on July 3rd.”');
        await say('DAD', '“We will think about it, Jacob” dad says, going back to talking with the enterprise guy.'); } }
  ] }); }
