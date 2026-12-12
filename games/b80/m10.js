// M10 — The Mall (July 6, 1984). Narration and dialogue verbatim from the manuscript. Jacob says no; the scene never rewards the offer.
{ MISSIONS.push({ id:'M10', title:'The Mall', date:'Week 5 - July 6th 1984', time:'day', start:['malllot', 15, 12, 'up'],
  npcs:{ malllot:[['dad', 15, 13, 'up'], ['guest1', 8, 11, 'up', { wander:2 }]], mall:[['guest1', 9, 8, 'left', { wander:3 }], ['guest2', 21, 9, 'right', { wander:3 }]], goody:[['clerk', 9, 6, 'down', { still:1 }]] },
  idle:{ clerk:GO('“Let me know if you need help finding anything.”'), guest1:GO('They nod.'), guest2:GO('They nod.') },
  lock: to => ['malllot', 'mall', 'goody'].includes(to) ? null : GO('Not right now.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { setLook({ shirt:'#e86a3a', trim:'#fff', pants:'#3a5a8a', cap:null, num:null });
        await N('It is as if fate was on my side. These new friends I have are awesome so far. Yesterday, i got to check out Justin’s house and my god does this guy have all the vinyls i could ever want. I’ve gotten closer with them all and they all seem like very chill people.');
        await N('Jessica lives in Naples with her mom, she\'s into some pretty rad stuff like going to the mall. Justin is definitely not 100% on board with me yet but it\'s fine, he\'s been acting nice for now. He lives in Fort Myers with his dad and mom, how such nice people deal with such uhh interesting people is beyond me.');
        await N('Daniel is a BMX LEGEND i tell you, this guy did the craziest tricks yesterday. The fireworks were also very fun but enough about them. We are going to the local mall today to hang out.');
        await say('DAD', '“Have fun Jacob!” my dad says as he gestures as if he were pushing me out the door'); despawn('dad');
        await say('DAD', '“Thank goodness” my dad says as he drives away, but one thing is on my mind. Where the hell are these people at?'); } },
    { on:{ at:['malllot', 25, 8, 28, 14] }, obj:'Look for your friends around the side of the mall', lock:{ mall:GO('Where are they? Maybe around the side.') }, npcs:{ malllot:[['justin', 28, 9, 'left'], ['guest1', 8, 11, 'up', { wander:2 }]] }, run: async () => {
        await N('I round the mall to the opposite side when I see a shadow in this worker-like  area.'); await say('JUSTIN', '“What’s up Jacob, want a puff?” Justin says');
        await say('JACOB', '“What are you doing down here, and puff of what??” I am utterly confused at what he is asking me.'); await say('JUSTIN', '“It’s pot.” Justin says as i immediately shut him down');
        await say('JACOB', '“Absouletly not” I said, i thought this was a perfect group but I caught Justin outside smoking an illegal substance. Maybe these friends aren\'t as good as I thought.');
        await say('JACOB', '“Justin, where are the rest of them at?” I ask'); await say('JUSTIN', '“Inside. I’ll be in in a minute” Justin says as he gestures towards the door.'); } },
    { on:{ enter:'mall' }, obj:'Head inside the mall', npcs:{ mall:[['jessica', 14, 8, 'down'], ['daniel', 16, 8, 'down'], ['guest1', 9, 8, 'left', { wander:3 }], ['guest2', 21, 9, 'right', { wander:3 }]] }, run: async () => {
        await N('I walk inside and the mall is fantastic but I can\'t seem to get that off my mind. Would it make me uncool to not do what Justin does? I am starting to question a lot of things.'); } },
    { on:{ talk:['jessica', 'daniel'] }, obj:'Find Jessica and Daniel', npcs:{ malllot:[['guest1', 8, 11, 'up', { wander:2 }]] }, run: async () => {
        await say('JESSICA', '“What’s up Jacob!” Jessica says'); await say('JACOB', '“Hello.” I say, still considering what had just happened earlier'); await say('DANIEL', '“What’s wrong” Daniel says, Jessica’s face also is concerned.');
        await say('JACOB', '“Why is Justin doing what he is doing outside” i say, not trying to out Justin out loud in public as a narc.'); await say('JESSICA', '“I’ve been telling him to stop but he just won’t listen” Jessica says');
        await say('DANIEL', '“Its fine with me, he has already made plenty of terrible decisions” Daniel repeats');
        await say('JACOB', '“Alright then lets do something here then” I say, trying to push over the situation as I give it more thought. We walk around the mall as Daniel tells me more about himself.');
        await say('DANIEL', '“...I was born here in Fort Myers, and my parents love me or something” Daniel says before getting interrupted.'); await say('JESSICA', '“My parents love me, i’m a little baby” jessica says mocking daniel');
        await say('DANIEL', '“Shut up dude, i am trying to tell this new guy my sick ass backstory”'); await say('JESSICA', '“It’s not even that sick, should we tell him about the wedgies you got in 4th grade”'); await say('DANIEL', '“You’re so annoying”');
        await say('JACOB', '“Alright you two i think i get the point” I say putting my hand to my lips as to shush them.');
        await N('“Shut up Jacob!” they both say points towards me, that\'s the last time i say anything. We continue walking around until we walk into the Sam Goody store.'); } },
    { on:{ enter:'goody' }, obj:'Walk into Sam Goody', npcs:{ mall:[['guest1', 9, 8, 'left', { wander:3 }]], goody:[['jessica', 3, 7, 'up'], ['daniel', 7, 7, 'up'], ['clerk', 9, 6, 'down', { still:1 }]] }, run: async () => {
        spawn('justin', 5, 8, 'up'); await say('JUSTIN', '“They got the new Rush album!!” Justin says, showing up out of nowhere.');
        await N('It then causes my mind to go back to what I\'ve been putting away. I don’t ask any questions though, I just try to have fun.'); } },
    { on:{ check:['goody', 1, 3, 10, 5] }, obj:'Look at the album covers', run: async () => { await say('JACOB', '“That’s cool” I say, as we walk in we look at all the sick album covers and the music.');
        await go('mall', 5, 3, 'down'); await N('We exit and continue to look all around before Daniel says'); spawn('daniel', 6, 3, 'left'); spawn('jessica', 5, 4, 'up'); spawn('justin', 4, 4, 'up');
        await say('DANIEL', '“I am bored, wanna ditch this place” Daniel says'); await say('JACOB', '“For where?” I ask'); await say('JESSICA', '“Are you sure” Jessica says');
        await say('DANIEL', '“Yeah lets just head outside so we can talk for a bit” Daniel says'); await say('JACOB', '“Alright but I\'ll be a moment” I say, walking away towards a payphone.'); } },
    { on:{ check:['mall', 27, 9] }, obj:'Go to the payphone', npcs:{ goody:[['clerk', 9, 6, 'down', { still:1 }]], mall:[['daniel', 6, 3, 'left'], ['jessica', 5, 4, 'up'], ['justin', 4, 4, 'up']] }, run: async () => {
        await N('I reach into my pocket and grab 4 quarters and dial the condo phone number.'); await say('JACOB', '“Can you pick me up dad!” i say quickly'); await say('DAD', '“Sure, its only been 2 hours though” my dad says');
        await say('JACOB', '“That\'s fine, just come pick me up” I say as I hang up. I quickly walk outside to meet them and say'); await go('malllot', 15, 8, 'down'); } },
    { on:{ talk:['daniel', 'jessica', 'justin'] }, obj:'Meet your friends outside', npcs:{ mall:[], malllot:[['daniel', 14, 9, 'up'], ['jessica', 16, 9, 'up'], ['justin', 17, 8, 'left']] }, run: async () => {
        await say('JACOB', '“Hey, my dad is coming to pick me up, says we have some errands to run or something”.'); await say('DANIEL', '“Alright but its been only 2 hours” Daniel says');
        await say('JESSICA', '“Are you sure your okay, you’ve been acting weird today” Jessica says'); await say('JUSTIN', '“I think he\'s just a little uncomfortable with my smoking” Justin interjects “Jacob, you don’t have to do what I do, I just have problems man.”');
        await say('JACOB', '“Nothing about that but it\'s good to know Justin” I say.'); await N('It didn’t let them know this but it was kinda a relief hearing Justin say that.'); await showCard('AN HOUR LATER', '', 1.4);
        await ride({ car:{ col:'#c8c8c8', len:46 }, label:'HEADING HOME' }, () => N('I eventually get picked up (an hour late) by my dad and we head home. This was a good day but I am still a little on edge about Justin even though he seems more comfortable than me.')); } }
  ] }); }
