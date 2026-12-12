// M13 — A Trip to the Grandparents Home (July 17, 1984). Narration and dialogue verbatim from the manuscript.
// Flashbacks are sepia and played as young Matt. The umpire punch is told, not animated: no reward, it cost Matt his season.
{ let keep = null; const asMatt = () => { if(!keep) keep = st.flags.look; st.flags.look = Object.assign({ num:null, stache:false, glasses:false }, LOOK.youngmatt); Object.assign(pl.look, st.flags.look); },
    asJacob = () => { if(keep){ st.flags.look = keep; pl.look = Object.assign({}, LOOK.jacob, keep); } keep = null; };
  const home = [['papa', 7, 4, 'down'], ['mama', 3, 3, 'down']];
  MISSIONS.push({ id:'M13', title:'A Trip to the Grandparents Home', date:'Week 7 - July 17th, 1984', time:'day', start:['grands', 7, 8, 'up'],
  npcs:{ grands:home }, idle:{ papa:GO('Papa grins.'), mama:GO('Mama is busy in the kitchen.'), bobby:GO('Bobby tosses the ball.') },
  lock: to => ['grands', 'gbase', 'flashfield', 'flashroom'].includes(to) ? null : GO('We’re at Mama and Papa’s.'),
  steps:[
    { on:{ auto:1 }, obj:'', run: async () => { setLook({ shirt:'#2a7ac0', trim:'#fff', pants:'#3a5a8a', cap:null, num:null }); despawn('papa');
        await say('DAD', '“Are you ready for a fun day!” My dad says while pointing at me'); await say('JACOB', '“I do love a fun day with papa and mama”'); await say('DAD', '“Well make sure to treat them well”');
        await say('JACOB', '“I will!” I say as I get out of the car.'); await N('Mama and papa\'s house was always fun, fun day trips, papa\'s train set in the basement has always been my favorite, 15 or not trains are pretty cool.');
        spawn('papa', 7, 7, 'down'); await say('PAPA', '“Well hellooo Jacob!” Papa says as he opens the door “We are always happy to have you here”'); await say('MAMA', '“Is that Jacob” mama asked papa from the kitchen');
        await say('PAPA', '“Yes” papa replies'); await say('MAMA', '“Ask him if he wants anything for lunch”'); await say('JACOB', '“No, I am a good mama, ” I tell her from across the room.');
        await N('I walk into their house, the smell of food fills the air.'); await walk('papa', [[7, 4]]); face('papa', 'down'); } },
    { on:{ talk:'papa' }, obj:'Talk to Papa', lock:{ gbase:GO('Papa wants to hear about baseball first.') }, run: async () => {
        await say('PAPA', '“So how\'s baseball been bigshot” papa asks, he\'s not ready for what i am going to tell him.'); await say('JACOB', '“Ive been practicing solo. Trying to get my mind off things”');
        await say('PAPA', '“Whats got you frustrated? Bad season?”'); await say('JACOB', '“Yeah, Coach M is getting very frustrated at as we lost 6 straight games after last night\'s loss”');
        await say('PAPA', '“Well, don\'t worry about others, the best person to build yourself up is you”'); await say('JACOB', '“Thanks papa”'); await say('PAPA', '“Don\'t punch anybody though”');
        await say('JACOB', '“I understand haha” I say laughing, papa then hands me the Khoury League weekly bulletin, which he only ever reads when I am home and I notice something interesting.');
        await N('We may have a shot. Only 4 games back of the last wild card slot, however we have to win every game.');
        await N('I decided I had enough of looking at baseball and I walked down the hallway, pictures of mama, papa, dad, and my family were everywhere. I noticed a picture of my dad holding a baseball bat.'); } },
    { on:{ check:['grands', 11, 1, 13, 1] }, obj:'Look at the pictures in the hallway', lock:{ gbase:GO('Those pictures...') }, run: async () => {
        await say('JACOB', '“Papa, what is this?” I said pointing at the picture.'); await say('PAPA', '“This picture has a good story that you will like”'); await say('JACOB', '“Is it long"');
        await say('PAPA', '“You\'ll find out” papa says as I groan a little bit.'); await say('PAPA', '“When your father was 14…” papa starts');
        asMatt(); await go('flashfield', 10, 15, 'up'); await showCard('YEARS AGO', '', 1.4); spawn('bobby', 11, 15, 'left');
        await say('MATT', '“They say i am the best hitter around” Matt said pointing towards the baseball sheet bobby is holding');
        await say('BOBBY', 'Bobby points at the stats sheet “You’re acting like a bogart, this sheet says you only hit a .145” bobby continues "That\'s still the best on the team but we are 1-15; the freshman team sucks this year”');
        await say('MATT', '“Alright fine, i concede that” Matt says, they start walking towards the baseball field practice.'); await walk('bobby', [[11, 14], [13, 14], [13, 8]]); face('bobby', 'down'); } },
    { on:{ at:['flashfield', 12, 12, 14, 13] }, obj:'Walk to the plate (you are young Matt)', run: async () => {
        await say('MATT', '“Throw me a couple of balls” Matt says gesturing towards the ball'); await bat({ title:'PRACTICE', pitches:2, pitcher:'bobby', force:['MISS', 'MISS'] });
        await N('Bobby winds up his pitch and Matt misses, not once but twice. Bobby then throws a crazy pitch, hitting Matt in the elbow as he throws out a yelp in absolute pain and misery.');
        await say('MATT', '“GOD DAMN IT” Matt yelps out'); await walk('bobby', [[13, 11]]); await say('BOBBY', '“ARE YOU OKAY” Bobby says, helping Matt off the ground.');
        await say('MATT', '“I THINK I INJURED MY ELBOW” Matt says'); await say('BOBBY', '“Alright lets get you to the hospital”'); spawn('papa', 5, 13, 'right', { look:{ hair:'#5a3a1a' } }); spawn('mama', 5, 14, 'right', { look:{ hair:'#4a2a1a' } });
        await say('MATT', '“Fine but lets do it fast” Matt says as he hobbles over to Dad “Dad, I think my broke my arm or something, it hurts really bad”'); await say('MOM', '“MY GOODNESS” mom said');
        await say('DAD', '“Alright kid, lets get you to the hospital quick to get this checked out”'); asJacob(); await go('grands', 12, 2, 'down');
        await say('JACOB', '“Hold on papa” i said'); await say('PAPA', '“What?”'); await say('JACOB', '“What happened after he got injured and was his injury that bad?”'); await say('PAPA', '“It sat him out until the spring season however…” papa continues');
        asMatt(); await go('flashroom', 6, 5, 'left'); await N('If i am not the best, i wont feel the best, i must be the best. My life is baseball. I heard a knock on the door that interrupted my thoughts.');
        spawn('papa', 4, 6, 'right', { look:{ hair:'#5a3a1a' } }); await say('DAD', '“Hey slugger”'); await say('MATT', '“Hi dad”'); await say('DAD', '“Are you recovering okay”'); await say('MATT', '“Yeah, just studying”');
        await say('DAD', '“Studying for school?”'); await say('MATT', '“No, baseball, for next season, my season.” Matt said'); await say('DAD', '“Alright well make sure to get some sleep at 10 PM and a school night”, dad said as he closed the door.'); despawn('papa');
        await N('I spent all night, reviewing the best form, the all time greats like Babe Ruth. When I finally get this arm out of my cast I can finally…'); asJacob(); await go('grands', 12, 2, 'down');
        await say('MAMA', '“Lunch is ready!!” mama calls from the kitchen'); await say('PAPA', '“We’ll be there in a moment Therese” papa says'); await say('MAMA', '“Alright then, be fast, I don\'t want your food to get cold” mama says');
        await say('JACOB', '“Alright papa so then what happened after when he got out of his cast and he started playing again.” I said, honestly all in for this cool story');
        await say('PAPA', '“Well, his first baseball game back was interesting…” papa starts up again'); asMatt(); await go('flashfield', 12, 13, 'up'); } },
    { on:{ auto:1 }, obj:'', npcs:{ grands:[], flashfield:[['bobby', 6, 11, 'right'], ['ump', 13, 13, 'up', { still:1 }], ['teamB1', 13, 8, 'down', { still:1 }], ['fan1', 9, 16, 'up'], ['fan2', 16, 16, 'up']] }, run: async () => {
        await N('I was first up to the plate against Alton, they were rivals, home crowd and everything.'); await bat({ title:'VS ALTON', pitches:1, pitcher:'teamB', force:['HOME RUN'] });
        await N('I swung and I slammed it for a home run. It felt amazing, but I wanted more. We got to the third inning and I was up to bat, and I struck out. I was frustrated, visibly and not.');
        await say('BOBBY', '“You got this Matt! 1 Home run down you can hit many more” Bobby told me in the dugout.'); await N('I sure hope so. When I was up to bat again in the 6th inning, things went south.');
        await bat({ title:'6TH INNING', pitches:3, pitcher:'teamB', hard:1, force:['MISS', 'MISS', 'FOUL'] }); await N('Strike one, strike two, then we hit ball one. However, I had the cheapest strike ever.');
        await say('UMPIRE', '“STRIKE! You are out!” the umpire said'); await say('MATT', '“THAT WAS A BALL. IT WAS OUTSIDE THE BOX ARE YOU BLIND.” I yelled back'); await say('UMPIRE', '“DONT MAKE ME EJECT YOU” the umpire yelled back');
        await say('MATT', '“YOU NEED TO GET YOUR EYES CHECKED”'); await say('UMPIRE', '“I WILL GIVE YOU ONE LAST CHANCE”'); await say('MATT', '“I HAVE SOME SPARE GLASSES FOR YOU”'); await say('UMPIRE', '“YOU ARE OUT OF HERE”');
        await say('MATT', '“THAT\'S ITS” I said as I opened the umpire\'s mask and I punched him in his fat face.'); asJacob(); await go('grands', 12, 2, 'down');
        await say('JACOB', '“Hold the heck on. Dad punched the umpire… IN HIS FACE??” i said, stoked that my dad would do such a crazy thing'); await say('PAPA', '“Oh yeah, ruined his season and his so-called competitive edge.” papa said');
        await say('MAMA', '“Come on boys!” mama said'); await say('PAPA', '“Alright!” papa gestured to me to head to the kitchen.'); await say('PAPA', '“He still thinks it was a ball to this day”'); await say('JACOB', '“Well was it”');
        await say('PAPA', '“Not… at… all” papa said with a grin.'); await N('We headed to the kitchen to eat lunch. Afterwards me and papa headed to the basement.'); } },
    { on:{ at:['grands', 13, 7, 14, 8] }, obj:'Head to the basement with Papa', npcs:{ flashfield:[], grands:[['papa', 13, 6, 'down'], ['mama', 4, 7, 'up']] }, run: async () => {
        await say('JACOB', '“Wow, this place is old” i said'); await say('PAPA', '“I am not that old haha” papa said with a chuckle'); await say('JACOB', '“I meant the basement goofball”');
        await say('PAPA', '“Alright fine, have it your way” papa said continuing to chuckle.'); await go('gbase', 9, 2, 'left'); await N('We headed down the stairs to find my and papa favorite activity, the train board.'); } },
    { on:{ check:['gbase', 3, 3, 8, 5] }, obj:'Play with the train board', npcs:{ grands:[['mama', 4, 7, 'up']], gbase:[['papa', 6, 6, 'up']] }, run: async () => {
        await say('JACOB', '“Wait what\'s back there?”'); await say('PAPA', '“Just a bunch of old things”');
        await say('JACOB', '“Alright”, I want to check out what\'s behind those stairs some day. Anyways, I went to the train board with Papa and we played for hours and hours. Then, it was time to go home.'); st.flags.stairsMystery = true;
        await trains(); spawn('dad', 9, 3, 'left'); await say('DAD', '“Alright Jacob, lets head home for the night” Dad said'); await say('JACOB', '“Sounds good dad” i said back');
        setTime('evening'); await ride({ car:{ col:'#5a5e68', bed:true, len:50 }, label:'HEADING HOME' }, () => say('PAPA & MAMA', '“Thanks for dropping by Jacob!!” papa and mama said while we drove off. Grandma and Grandpa are awesome.')); } }
  ] }); }
