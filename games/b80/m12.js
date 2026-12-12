// M12 — A Struggling Baseball Team (July 14, 1984). Narration and dialogue verbatim from the manuscript. Canon loss: 10-0. The plate appearances are scripted to the book.
{ const team = [['eric', 3, 5, 'right'], ['joseph', 3, 6, 'right'], ['stan', 8, 5, 'left', { look:LOOK.teamA }]];
  const UNI = { shirt:LOOK.teamA.shirt, trim:LOOK.teamA.trim, pants:LOOK.teamA.pants, cap:LOOK.teamA.cap, num:'76' };
  MISSIONS.push({ id:'M12', title:'A Struggling Baseball Team', date:'Week 6 - July 14th 1984', time:'day', start:['locker', 6, 6, 'up'],
  npcs:{ locker:team }, idle:{ eric:GO('Eric is drawing plays on the floor.'), joseph:GO('Joseph is thinking.'), stan:GO('Stan stretches.'), coach:GO('Coach M glares at the scoreboard.') },
  lock: to => ['khoury', 'locker'].includes(to) ? null : GO('We have a game today.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { setLook(UNI);
        await say('ERIC', '“Dude our team stinks this year” Eric says with a Frenchman\'s wave. “Bottom of our division, 3-9, we are never getting to the summer playoffs.”');
        await say('JACOB', '“Relax, we still have 9 games left. We can easily go 12-9 and make a wild card” I say, still confident this team can do it. We always have, our friend group still remembers the comeback of ‘79 when our team went from dead last at 0-8 to 13-8 and we made it all the way to the Regional Finals before losing.');
        await say('JOSEPH', '“Well lets gameplan then” Joseph interjects'); await say('JACOB', '“Good with me” i say, we continue to deliberate for hours'); } },
    { on:{ talk:['eric', 'joseph'] }, obj:'Gameplan with Eric and Joseph', lock:{ khoury:GO('We’re still gameplanning.') }, run: async () => { await say('JACOB', '“What if we changed the batting order” i said');
        await say('ERIC', '“No they would see that coming, there shortstop and left fielder are weak” Eric says “Maybe we can exploit them there”'); await say('JACOB', '“Good idea” I say “BUT! What if they saw that coming”');
        await N('We spent the next couple hours arguing about the game plan before game time arrived.'); spawn('coach', 6, 3, 'down'); spawn('teamA1', 8, 6, 'left');
        await say('COACH M', '“Alright team! We may be 3-9 but nothing is out of the ordinary! Lets get out there and beat those irish!!” Coach M says before Daniel interjects');
        await say('DANIEL', '“Coach i dont think you can say that”'); await say('COACH M', '“Say what?”'); await say('DANIEL', '“That your going to beat the irish”');
        await say('COACH M', '“Shut the hell up and get out there and win” Coach M says, seemingly getting angry that Daniel interjected and we left the locker room for the field.'); await go('khoury', 21, 20, 'up'); } },
    { on:{ at:['khoury', 20, 19, 22, 20] }, obj:'Lead off in the bottom of the 1st', npcs:{ locker:[], khoury:[['eric', 12, 17, 'down', { look:LOOK.teamA }], ['joseph', 14, 17, 'down', { look:LOOK.teamA }], ['stan', 15, 17, 'down', { look:LOOK.teamA }], ['coach', 16, 17, 'left'], ['teamB1', 21, 15, 'down', { still:1 }], ['fan1', 18, 21, 'up'], ['fan2', 23, 21, 'up']] }, run: async () => {
        await N('I was first up to the plate in the bottom of the 1st.'); await bat({ title:'1ST INNING', pitches:3, pitcher:'teamB', hard:2, force:['MISS', 'MISS', 'MISS'] });
        await N('I immediately struck out, 2nd inning, stuck out again. I was starting to worry, what was happening to my mojo.'); await say('COACH M', '“Come on team, get some motion going on” Coach M screams out from the bench');
        await bat({ title:'4TH INNING', pitches:3, pitcher:'teamB', hard:2, force:['MISS', 'FOUL', 'POP UP'] }); await showCard('4TH INNING', 'IRISH 7 - CARDINALS 0', 1.8);
        await N('The 3rd inning comes along then the 4th, and we are done 7 - 0 and I have struck out almost all 4 times I\'ve been out, the one time I did hit the ball it was a popup fly ball and it ended the inning. By the 6th inning, the bench was turning nasty.');
        await say('ERIC', '“Jacob gets the hell in the game!” Eric says'); await say('JOSEPH', '“Yeah man, you\'re starting to ruin our mojo and our chances!” Joseph says');
        await say('STAN', '“Come on man, find your game” Stan says, and i am starting to break down mentally, i thought i was gonna save our team, help us out, but now the blame is falling on me despite our whole team failing.');
        await N('So i pulled up to bat, completely out of my game and I swung and I hit it out of the park, is what I would\'ve said if I hit it out of the park.'); await bat({ title:'6TH INNING', pitches:1, pitcher:'teamB', hard:2, force:['MISS'] });
        await N('I missed again, 8 innings 10-0. The end of the game came and went.'); await showCard('FINAL', 'IRISH 10 - CARDINALS 0', 2.2); await go('locker', 6, 6, 'up');
        await N('The locker room was very frustrating. We had dropped our 5th straight game and we were headed for a disaster season.'); } },
    { on:{ auto:1 }, obj:'', npcs:{ khoury:[], locker:team.concat([['josh', 9, 4, 'left']]) }, run: async () => {
        await say('ERIC', '“Why the hell do we keep losing” Eric said “We had a good gameplan, and Jacob screwed it up”'); await N('I wanted to speak up but honestly, I wasn\'t in a good mood.');
        await say('JOSEPH', '“I agree! Ever since he went to Florida and abandoned us for a week and a half we had to lose to the top 3 teams in the division.” Joseph said');
        await say('JOSH', '“He\'s trying his best,” Josh says, he hadn\'t played in today\'s game, still recovering from the injury. I was happy at least Josh was defending me');
        await say('ERIC', '“You didn\'t even play, you have no say” Eric says, while Joseph and Stan nod in agreement.');
        await N('I had no words honestly, all I could think is how they could be so mean to me despite being a losing team. I felt like the scapegoat. So I walked out as they continued to barrage me with insults.'); } },
    { on:{ enter:'khoury' }, obj:'Walk out', npcs:{ khoury:[['dad', 8, 12, 'right']] }, run: async () => {
        await N('As my dad picked me up, he tried to cheer me up but it didn\'t help much.'); await say('DAD', '“Well you didn\'t have the best game but, hey! At least you put the effort in”');
        await say('JACOB', '“Can we just go back to Florida” I said “I like it there more, the people treat me with respect unlike my so called friends”');
        await ride({ car:{ col:'#5a5e68', bed:true, len:50 }, label:'KSHE 95' }, () => N('my dad never responded. He just turned on KSHE 95 and listened to the radio on the way home.'));
        setTime('night'); setLook({ shirt:'#2a7ac0', trim:'#fff', pants:'#3a5a8a', cap:null, num:null }); await go('room', 7, 6, 'up');
        await N('When I got home, I ate dinner, laid down in bed and kinda just stared at the ceiling because I knew what I needed to do. I needed to get my competitive edge back and win us these games to prove my friends wrong.'); } }
  ] }); }
