// M11 — Missing the Airwaves (July 10, 1984). Narration and dialogue verbatim from the manuscript. Daniel's mom drives; Jacob is a passenger.
{ MISSIONS.push({ id:'M11', title:'Missing the Airwaves', date:'Week 6 - July 10th 1984', time:'day', start:['condo', 10, 5, 'left'],
  npcs:{ condo:[], daniel:[['daniel', 7, 6, 'left'], ['jessica', 3, 4, 'down']] }, idle:{ daniel:GO('“We got this, Jacob.”'), jessica:GO('“Breathe, Jacob.”'), justin:GO('“Sit down, man.”'), agent:GO('“Next, please.”') },
  lock: to => ['condo', 'beach', 'daniel', 'fmyers', 'lambert'].includes(to) ? null : GO('No time!'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { setLook({ shirt:'#40a0d0', trim:'#fff', pants:'#c8b080', cap:null, num:null }); await showCard('11:00 AM', '', 1.2);
        await N('I woke up at 11 AM to the phone ringing. I walk through the house and it’s unusually empty, go to the phone and answer it.'); } },
    { on:{ check:['condo', 6, 2] }, obj:'Answer the phone', lock:{ beach:GO('The phone is ringing.') }, run: async () => {
        await say('JOSEPH', '“Jacob! I have to make this quick, the charges on this month’s bill are high” Joseph says “So here\'s the thing, while you’ve been gone, the baseball team has been doing well, meh, and everyone is blaming you for some reason. We tried sticking up for you but everyone thinks it\'s your fault. Hopefully you can fix this when you get back today.” Then he pauses, “Wait, when is your flight leaving today?”');
        await N('then it dawns on me. The flight left 4 hours ago. I missed the flight and I am in a condo that\'s supposed to be having new visitors in an hour or two.');
        await say('JACOB', '“SORRY JOSEPH GOTTA GO!” I say with absolute panic.'); await N('I dial Jessica’s home phone and get no answer, then try Daniels.');
        await say('DANIEL', '“Hello?” Daniel says'); await say('JACOB', '“HEY, It’s me Jacob! We have a bit of an issue!” I am still panicking about how my family left me.');
        await say('DANIEL', '“Oh hey, it\'s Jacob.” Daniel says to other people in the house, “Why is Jacob calling” Jessica says, “I like that guy” Justin says.');
        await say('JACOB', '“I GOTTA GET HOME, HOW THE HELL AM I GONNA GET HOME” i say'); await say('DANIEL', '“Calm down Jacob, what is going on” Daniel says as he puts the phone on speakerphone for everyone to hear.');
        await say('JACOB', '“My flight left 4 hours ago and I missed it!” i say still internally panicking.');
        await say('DANIEL', '“Alright we can figure this out. Come over to my house, it\'s by Justin’s house just go down the end of the road and make a right” Daniel explains calmly.');
        await N('“Alright!!!” I say as I hang up. I grab everything that\'s mine and I dash from the house. I sprint with my suitcase like I am in an action movie. I get winded after awhile though so then i just walk.'); } },
    { on:{ check:['beach', 17, 7] }, obj:'Get to Daniel’s house and knock', npcs:{ beach:[['justin', 17, 8, 'down']] }, run: async () => {
        await N('I knock on the door and Justin answers.'); await say('JUSTIN', '“Alright lets get this together.” Justin gestured for me to walk inside.'); await go('daniel', 3, 6, 'right'); } },
    { on:{ check:['daniel', 2, 5, 4, 5] }, obj:'Sit on the couch', npcs:{ beach:[], daniel:[['daniel', 7, 6, 'left'], ['jessica', 6, 4, 'down'], ['justin', 8, 5, 'left']] }, run: async () => {
        await N('I sit on the couch and everyone obviously feels the tension and panic. I look psycho given I tried running multiple miles to Daniels house. After a couple second, Daniel interjects');
        await say('DANIEL', '“We came up with some ideas,”'); await say('JUSTIN', '“We could steal a car!!” Justin says');
        await say('JESSICA', '“Dumbass” Jessica says “We really like you Jacob, so we could all try and chip in to afford you a flight back, as long as you promise to come visit us”');
        await say('JACOB', '“Fine with me, you guys are awesome” I said, they may have their flaws but they are pretty awesome as a trio.'); spawn('guest1', 5, 8, 'up', { look:{ shirt:'#c86a8a', long:true, hair:'#6a4a2a' } }); await N('Daniels mom walks into the room');
        await say('DANIEL', '“Mom grab the keys, we are sending this man home packing!” Daniel says gesturing towards me');
        await say('DANIEL’S MOM', '“Thats fine, but on the car ride explain to me who this person is” Daniels mom says.');
        await ride({ car:{ col:'#3a6a9a', len:50 }, label:'TO THE AIRPORT' }, () => N('We pile into his moms van and we head on our way to the airport. The whole ride, I wondered how my parents would leave me.'));
        await go('fmyers', 16, 6, 'up'); await N('We get to the airport and Jessica and Daniel walk inside with me. We went to the ticket counter.'); } },
    { on:{ check:['fmyers', 14, 3, 19, 3] }, obj:'Go to the ticket counter', npcs:{ daniel:[], fmyers:[['daniel', 15, 6, 'up'], ['jessica', 17, 6, 'up'], ['agent', 16, 2, 'down', { still:1 }]] }, run: async () => {
        await say('DANIEL', '“We need one ticket to St Louis as fast as possible!” Daniel says'); await say('ATTENDANT', '“The next one is tonight at 6 PM i will arrive there at 7:45 PM and it is $600” the attendant says');
        await say('JESSICA', '“Alright, here you go” Jessica says and I was completely baffled.'); await say('JACOB', '“Really… you guys spent all your money on me?” I say, wanting to cry but also feeling too manly to do so.');
        await say('JESSICA', '“Yeah.. because you\'re a part of our friend group.” Jessica says'); await say('DANIEL', 'Daniel interjects “And we treat our friends right”.');
        await N('Flaws or not these are the nicest people but while i was feeling joy, i felt sadness having to leave.'); await say('JACOB', '“It’s time for me to go then” I say, saddened I have to leave behind such great friends.');
        await say('FRIENDS', '“Bye Jacob! Come visit us, you have our numbers!” they all say.'); } },
    { on:{ check:['fmyers', 4, 1] }, obj:'Head through security to the terminal', run: async () => { setTime('evening');
        await N('As I walk towards the security area. I then went to the terminal and waited.'); await say('PA', 'The pa announcer the goes on and says “TWA Flight to St Louis now boarding”, its time i finally head home.');
        await showCard('7:45 PM', 'LAMBERT INTL AIRPORT', 1.8); setTime('night'); await go('lambert', 20, 3, 'down'); await N('I finally arrived at Lambert airport to my parents scrambling to find me.'); } },
    { on:{ talk:'dad' }, obj:'Find Dad across the terminal', npcs:{ fmyers:[], lambert:[['dad', 6, 10, 'up'], ['mom', 8, 10, 'left'], ['nick', 9, 11, 'left'], ['guest1', 15, 10, 'left', { wander:2 }]] }, run: async () => {
        await say('JACOB', '“I AM OVER HERE DAD.” I yell at dad from across the terminal.'); await say('DAD', '“OH THANK GOD!!” my dad says before giving me a giant bear hug.');
        await ride({ car:{ col:'#8a2a2a', len:48 }, night:true, label:'HOME' }, () => N('We then drove home and the air was warm and quiet.')); await go('room', 7, 6, 'up');
        await N('I finally get to bed and I am exhausted. This bed feels a lot nicer because I have friends who helped me get here.'); } }
  ] }); }
