// Back in the 80s — maps. Book addresses are story cues, not a literal street map.
// Privacy: the Painter street shows as "Oakmont Drive" (same rule as Back in the 2000s).
const GO = s => 'GAME-ORIGINAL: ' + s;

// ===== Belleville hub: Oakmont Drive, Morgan Street, the park =====
{ const m = defMap('belle', { g:outdoor(48, 36), name:'BELLEVILLE', out:true, dashY:20, dashX:14 }), g = m.g;
  fill(g, 0, 19, 48, 1, '-'); fill(g, 0, 20, 48, 2, '='); fill(g, 0, 22, 48, 1, '-'); fill(g, 47, 19, 1, 4, '=');
  fill(g, 14, 0, 2, 19, '|'); fill(g, 13, 1, 1, 18, '-'); fill(g, 16, 1, 1, 18, '-');
  bld(m, 18, 3, 6, 5, { doors:[1, 4] });                                        // Painter house: front door, back door
  bld(m, 17, 11, 3, 3, { doors:[1], roof:'#5a3a2a' });                          // garage
  bld(m, 4, 3, 6, 5, { wall:'#a9c2d6', roof:'#3e4a5c', doors:[3] }); bld(m, 4, 11, 6, 5, { wall:'#e3d9b8', roof:'#5c4033', doors:[3] }); bld(m, 22, 14, 6, 4, { wall:'#c9b49a', roof:'#4a3b30', doors:[2] });
  bld(m, 31, 3, 6, 5, { wall:'#d8c8b8', roof:'#4a4a5a', doors:[2] }); bld(m, 31, 11, 6, 5, { wall:'#b8c8a8', roof:'#5a3a2a', doors:[3] });
  fill(g, 17, 10, 3, 1, 'p'); fill(g, 16, 14, 3, 1, 'p'); fill(g, 20, 8, 1, 6, 'f'); fill(g, 20, 13, 9, 1, 'f'); fill(g, 28, 7, 1, 7, 'f'); fill(g, 24, 7, 5, 1, 'f'); g[10][20] = 'g';
  fill(g, 21, 8, 3, 2, 'p'); g[9][25] = 'G'; g[9][17] = 'm'; fill(g, 7, 8, 1, 3, 'p'); fill(g, 7, 16, 1, 3, 'p'); fill(g, 24, 18, 1, 1, 'p'); fill(g, 33, 8, 1, 11, 'p'); fill(g, 34, 16, 1, 3, 'p');
  [[2, 9], [11, 2], [11, 9], [26, 2], [29, 16], [3, 17], [10, 17], [40, 4], [43, 10], [40, 15], [45, 3], [27, 3]].forEach(([x, y]) => g[y][x] = 'T');
  [[12, 18], [17, 18], [30, 18]].forEach(([x, y]) => g[y][x] = 'x'); [[22, 11], [26, 11], [9, 9], [2, 7], [38, 8]].forEach(([x, y]) => g[y][x] = ',');
  // the park, south of Morgan Street
  fill(g, 3, 24, 9, 5, 'p'); for(let x = 4; x <= 10; x += 2) for(const y of [25, 27]) g[y][x] = 'E'; g[25][11] = 'b'; g[26][11] = 'b';
  g[24][14] = '^'; g[24][15] = '^'; g[24][16] = '^';
  fill(g, 21, 26, 7, 7, 'k'); g[32][24] = '+'; g[29][27] = '+'; g[26][24] = '+'; g[29][21] = '+'; fill(g, 22, 34, 5, 1, 'f'); fill(g, 30, 29, 1, 4, 'n');
  fill(g, 34, 24, 11, 5, 'L'); g[26][37] = 'R'; g[25][41] = 'R'; fill(g, 34, 30, 11, 4, 'L'); g[31][36] = 'v'; g[31][39] = 'v'; g[32][42] = 'v'; fill(g, 7, 23, 1, 1, 'p'); fill(g, 38, 23, 1, 1, 'p');
  [[2, 31], [13, 32], [17, 28], [31, 25], [46, 30], [2, 25]].forEach(([x, y]) => g[y][x] = 'T');
  m.onEnter = () => fill(g, 17, 10, 3, 1, st.flags.truck ? '&' : 'p');
  m.props = [{ draw(){ if(st.flags.truck) vehicle(17 * TS, 10 * TS - 3, { col:'#5a5e68', bed:true, len:48 }); } }, { draw(){ const X = 3 * TS, Y = 24 * TS; R(X, Y - 6, 9 * TS, 5, '#8a3a2a'); R(X, Y - 2, 9 * TS, 2, '#6a2a1a'); [0, 8.6].forEach(i => { R(X + i * TS, Y, 2, 5 * TS, '#6a4a2a'); }); } }];
  m.signs = { '19,7':GO('The front door. Everybody uses the back.'), '17,9':GO('Our mailbox.'), '25,9':GO("Dad's grill."), '18,13':GO('The garage.'), '7,7':GO("The neighbors' house."), '7,15':GO("The neighbors' house."), '24,17':GO("The neighbors' house."), '33,7':GO("The neighbors' house."), '34,15':GO("The neighbors' house."),
    '11,25':GO('The food table.'), '15,24':GO('The swings.'), '37,26':GO('A bike ramp.'), '41,25':GO('A bike ramp.') };
}
// ===== Painter house =====
{ const g = room(14, 10, 'o', 3); g[9][10] = 'D'; put(g, [['C', 1, 2, 6], ['O', 2, 2], ['K', 5, 2], ['b', 3, 5, 2], ['#', 7, 2, 1, 2], ['V', 10, 2], ['u', 9, 6, 3], ['H', 12, 3], ['P', 8, 2], ['h', 12, 8]]);
  for(let x = 8; x < 13; x++) for(let y = 2; y < 9; y++) if(g[y][x] === 'o') g[y][x] = 'y'; fill(g, 9, 3, 3, 2, 'r');
  defMap('house', { g, name:'HOME', carpet:'#8a7a5a', floor:'o', signs:{ '2,2':GO('The oven.'), '5,2':GO('The kitchen sink.'), '8,2':GO('A houseplant.'), '10,2':GO('The TV.') } }); }
{ const g = room(10, 8, 'q'); put(g, [['w', 4, 1], ['c', 3, 1], ['l', 5, 1], ['S', 1, 2], ['S', 8, 2], ['e', 7, 4, 1, 2], ['d', 3, 2], ['h', 1, 6], ['F', 6, 1]]);
  defMap('room', { g, name:"JACOB'S ROOM", wall:'#8fb0d8', signs:{ '3,1':'A St Louis Cardinals banner.', '5,1':'A St Louis Blues banner.', '4,1':GO('My bedroom window.'), '1,2':GO('An alcove with baseball equipment and shelving.'), '8,2':GO('An alcove with baseball equipment and shelving.'), '3,2':GO('My dresser.'), '6,1':GO('My Cardinals poster of Ozzie Smith.') } }); }
{ const g = room(12, 9, 'y'); put(g, [['A', 2, 3, 4], ['d', 10, 7], ['b', 4, 6, 2], ['u', 8, 6, 3], ['V', 9, 2], ['H', 10, 3], ['J', 1, 7], ['S', 1, 3]]);
  defMap('basement', { g, name:'BASEMENT', carpet:'#6a5a4a', wall:'#c8b898', signs:{ '10,7':GO('The storage room.'), '2,3':GO('The bar.'), '9,2':GO('The basement TV.'), '1,7':GO('The stereo system and the record shelf.'), '1,3':GO('My hockey stick rack and the metal hockey net.') } }); }
M.house.warps['12,3'] = ['room', 2, 5, 'right']; M.room.warps['1,6'] = ['house', 12, 4, 'down'];
M.house.warps['12,8'] = ['basement', 9, 3, 'left']; M.basement.warps['10,3'] = ['house', 11, 8, 'left'];
link('belle', 22, 7, 'house', 3, 9); link('belle', 19, 7, 'house', 10, 9); delete M.belle.signs['19,7'];
M.belle.warps['14,0'] = M.belle.warps['15,0'] = ['fairview', 19, 22, 'up']; for(let y = 19; y <= 22; y++) M.belle.warps['47,' + y] = ['khoury', 1, 12, 'right'];

// ===== West End Khoury baseball fields =====
{ const m = defMap('khoury', { g:outdoor(36, 26), name:'WEST END KHOURY FIELD', out:true, fence:'#3a6a3a' }), g = m.g;
  fill(g, 0, 11, 7, 3, 'p'); fill(g, 0, 10, 1, 5, 'p'); fill(g, 1, 3, 6, 6, 'L'); g[4][2] = 'v'; g[6][4] = 'v'; g[4][5] = 'v';
  fill(g, 10, 2, 24, 1, 'f'); fill(g, 10, 2, 1, 21, 'f'); fill(g, 33, 2, 1, 21, 'f'); fill(g, 10, 22, 24, 1, 'f'); g[12][10] = 'g';
  fill(g, 17, 12, 9, 8, 'k'); g[19][21] = '+'; g[15][25] = '+'; g[12][21] = '+'; g[15][17] = '+'; fill(g, 20, 15, 3, 1, 'k');
  fill(g, 12, 18, 4, 1, 'E'); fill(g, 27, 18, 4, 1, 'E'); fill(g, 12, 21, 20, 1, 'n');
  bld(m, 1, 16, 6, 5, { wall:'#b8a890', roof:'#5a5a6a', doors:[3], flat:true, sign:'LOCKERS', signBg:'#2a3a6a', signFg:'#fff', store:true });
  m.signs = { '19,21':GO('The bleachers.'), '13,18':GO('The dugout bench.') }; }
for(let y = 10; y <= 14; y++) M.khoury.warps['0,' + y] = ['belle', 46, 20, 'left'];
{ const g = room(12, 8, 'o', 6); put(g, [['U', 1, 2, 10], ['E', 2, 4, 3], ['E', 7, 4, 3]]); defMap('locker', { g, name:'LOCKER ROOM', wall:'#9aa8b8' }); }
link('khoury', 4, 20, 'locker', 6, 7, 'down', 'up');

// ===== Fairview Heights shopping district =====
{ const m = defMap('fairview', { g:outdoor(40, 24), name:'FAIRVIEW HEIGHTS', out:true, dashY:14 }), g = m.g;
  fill(g, 0, 13, 40, 1, '-'); fill(g, 0, 14, 40, 2, '='); fill(g, 0, 16, 40, 1, '-'); fill(g, 19, 17, 2, 7, '|'); fill(g, 18, 17, 1, 6, '-'); fill(g, 21, 17, 1, 6, '-');
  fill(g, 2, 9, 36, 4, 'L'); [[4, 10], [8, 11], [13, 10], [27, 11], [33, 10]].forEach(([x, y]) => g[y][x] = 'v');
  bld(m, 10, 2, 14, 7, { wall:'#e8e0d0', roof:'#c8102e', doors:[6, 7], flat:true, sign:'TARGET', signBg:'#fff', signFg:'#c8102e', signSize:7, glass:true, store:true });
  bld(m, 27, 3, 10, 6, { wall:'#c8c0b0', roof:'#5a5a5a', doors:[], flat:true });  bld(m, 2, 3, 6, 6, { wall:'#d8c8a8', roof:'#6a5a4a', doors:[], flat:true });
  [[2, 19], [9, 20], [26, 19], [33, 21], [37, 18]].forEach(([x, y]) => g[y][x] = 'T');
  m.signs = { '28,8':GO('A storefront.'), '4,8':GO('A storefront.') }; }
for(const x of [19, 20]) M.fairview.warps[x + ',23'] = ['belle', 14, 1, 'down'];
{ const g = room(18, 12, 'o', 8); g[11][9] = 'D'; put(g, [['M', 2, 3, 4], ['M', 2, 6, 4], ['M', 12, 3, 4], ['J', 8, 3, 3], ['J', 8, 6, 3], ['M', 12, 6, 4], ['Q', 3, 9, 3], ['Q', 12, 9, 3]]);
  defMap('target', { g, name:'TARGET', wall:'#e8e0d8', signs:{ '8,3':GO('The music aisle. Records and tapes.'), '9,3':GO('The music aisle. Records and tapes.'), '10,3':GO('The music aisle. Records and tapes.'), '12,6':GO('Movies on VHS and Betamax.'), '2,3':GO('Housewares.') } }); }
link('fairview', 16, 8, 'target', 8, 11, 'down', 'up'); link('fairview', 17, 8, 'target', 9, 11, 'down', 'up');

// ===== Swansea: Matt's street =====
{ const m = defMap('swansea', { g:outdoor(30, 18), name:'SWANSEA', out:true, dashY:11 }), g = m.g;
  fill(g, 0, 10, 30, 1, '-'); fill(g, 0, 11, 30, 2, '='); fill(g, 0, 13, 30, 1, '-');
  bld(m, 11, 3, 7, 5, { wall:'#23305e', roof:'#e8e8f0', doors:[3] }); bld(m, 3, 3, 6, 5, { wall:'#c8b8a0', roof:'#6a3a2a', doors:[] }); bld(m, 21, 3, 6, 5, { wall:'#b0c0d0', roof:'#4a3a3a', doors:[] });
  fill(g, 14, 8, 1, 2, 'p'); fill(g, 13, 8, 1, 2, 'p'); [[2, 15], [10, 16], [24, 15], [28, 8]].forEach(([x, y]) => g[y][x] = 'T'); }
{ const g = room(12, 9, 'y', 5); put(g, [['V', 6, 2], ['u', 5, 5, 3], ['C', 1, 2, 3], ['P', 10, 2]]); defMap('matthouse', { g, name:"MATT'S HOUSE", carpet:'#6a7a8a', wall:'#d8c8a8' }); }
link('swansea', 14, 7, 'matthouse', 5, 8, 'down', 'up');

// ===== Lambert airport, the plane, Fort Myers airport =====
{ const g = room(24, 14, 'o', 11); put(g, [['Q', 3, 3, 6], ['E', 12, 6, 5], ['E', 12, 9, 5], ['E', 18, 6, 4], ['E', 18, 9, 4], ['P', 22, 2], ['P', 1, 12]]); g[1][20] = 'D';
  defMap('lambert', { g, name:'LAMBERT AIRPORT', wall:'#c8d0d8', floor:'o', signs:{ '20,1':GO('Gate. TWA Flight 178.') } });
  M.lambert.props = [{ draw(){ c.font = FONT(5); R(3 * TS, 2 * TS + 2, 6 * TS, 10, '#c8102e'); c.fillStyle = '#fff'; c.fillText('TWA', 3 * TS + 40, 2 * TS + 10); } }]; }
{ const g = room(9, 18, 'y'); for(let y = 3; y < 16; y += 2){ put(g, [['Z', 1, y, 3], ['Z', 5, y, 3]]); } g[17][4] = 'D'; defMap('plane', { g, name:'TWA FLIGHT 178', carpet:'#5a5a7a', wall:'#d8d8e0' }); }
{ const g = room(22, 12, 'o', 10); put(g, [['Q', 14, 3, 6], ['!', 3, 3], ['E', 3, 7, 6], ['P', 20, 2], ['P', 1, 10]]); g[1][4] = 'D';
  defMap('fmyers', { g, name:'FORT MYERS AIRPORT', wall:'#e8d8c0', signs:{ '3,3':GO('A rack of local magazines.') } });
  M.fmyers.props = [{ draw(){ c.font = FONT(5); R(14 * TS, 2 * TS + 2, 6 * TS, 10, '#ffd200'); c.fillStyle = '#000'; c.fillText('HERTZ', 14 * TS + 34, 2 * TS + 10); } }]; }

// ===== Fort Myers: condo, beach, Justin's street =====
{ const g = room(12, 9, 'o', 5); put(g, [['u', 2, 5, 3], ['V', 3, 2], ['C', 8, 2, 3], ['b', 8, 5, 2], ['e', 10, 5, 1, 2], ['!', 6, 2]]);
  defMap('condo', { g, name:'THE CONDO', wall:'#f0e0c8', signs:{ '6,2':GO('The phone.') } }); }
{ const m = defMap('beach', { g:outdoor(44, 26, 'z'), name:'FORT MYERS BEACH', out:true, grass:'#7ab85a' }), g = m.g;
  fill(g, 32, 1, 11, 24, 'W'); fill(g, 0, 0, 44, 1, 'Y'); fill(g, 0, 25, 44, 1, 'Y'); fill(g, 0, 0, 1, 26, 'Y');
  fill(g, 1, 1, 20, 24, '.'); fill(g, 1, 12, 31, 2, '='); fill(g, 1, 11, 31, 1, '-'); fill(g, 1, 14, 31, 1, '-'); fill(g, 10, 1, 2, 10, '|'); fill(g, 9, 1, 1, 10, '-'); fill(g, 12, 1, 1, 10, '-');
  bld(m, 2, 15, 7, 5, { wall:'#f0d8c0', roof:'#d87a5a', doors:[3], flat:true, sign:'CONDOS', signBg:'#2a7a8a', signFg:'#fff' });
  bld(m, 14, 15, 6, 5, { wall:'#f8f0d0', roof:'#3a9aa8', doors:[3], flat:true, sign:'BEACH SHOP', signBg:'#f8c040', signFg:'#333', store:true });
  bld(m, 2, 3, 6, 5, { wall:'#e8c8a0', roof:'#8a5a3a', doors:[3] }); bld(m, 14, 3, 6, 5, { wall:'#c8d8e8', roof:'#4a5a7a', doors:[3] });
  fill(g, 5, 8, 1, 3, 'p'); fill(g, 17, 8, 1, 3, 'p'); fill(g, 5, 20, 1, 4, 'p'); fill(g, 17, 20, 1, 4, 'p');
  [[22, 3], [24, 8], [23, 18], [26, 22], [28, 5], [21, 23]].forEach(([x, y]) => g[y][x] = 'Y'); fill(g, 26, 16, 4, 3, 'p'); g[17][27] = 'n';
  g[10][13] = '$'; g[9][8] = '$'; m.signs = { '13,10':'Manuel Drive', '8,9':'Rediron Street', '5,7':GO("Justin's house."), '17,7':GO("Daniel's house."), '27,17':GO('The fireworks launch area.') }; }
{ const g = room(10, 8, 'o', 4); put(g, [['M', 1, 2, 3], ['M', 6, 2, 3], ['Q', 6, 5, 3]]); defMap('beachshop', { g, name:'BEACH SHOP', wall:'#f8f0d0' }); }
{ const g = room(12, 9, 'y', 5); put(g, [['u', 2, 5, 3], ['V', 3, 2], ['b', 7, 4, 2], ['C', 9, 2, 2], ['!', 6, 2]]); defMap('daniel', { g, name:"DANIEL'S HOUSE", carpet:'#8a9aa8', wall:'#e8e0c8', signs:{ '6,2':GO('The phone.') } }); }
link('beach', 5, 19, 'condo', 5, 8, 'down', 'up'); link('beach', 17, 19, 'beachshop', 4, 7, 'down', 'up'); link('beach', 17, 7, 'daniel', 5, 8, 'down', 'up');
M.beach.signs['5,7'] = GO("Justin's house.");

// ===== Fort Myers mall =====
{ const m = defMap('malllot', { g:outdoor(30, 16, 'L'), name:'MALL PARKING LOT', out:true }), g = m.g; fill(g, 1, 1, 28, 6, 'B');
  bld(m, 2, 1, 26, 6, { wall:'#e8d8c8', roof:'#8a7a6a', doors:[12, 13], flat:true, sign:'MALL', signBg:'#2a5a8a', signFg:'#fff', glass:true, store:true }); fill(g, 1, 7, 28, 1, '-'); g[7][20] = 'X';
  [[5, 10], [9, 12], [16, 10], [22, 13], [25, 10]].forEach(([x, y]) => g[y][x] = 'v'); m.signs = { '20,7':GO('A payphone.') }; }
{ const g = room(30, 12, 'o'); g[11][14] = 'D'; g[11][15] = 'D'; put(g, [['P', 7, 5], ['P', 22, 5], ['E', 11, 6, 3], ['E', 17, 6, 3], ['X', 27, 9]]);
  const m = defMap('mall', { g, name:'THE MALL', wall:'#d8c8b8', signs:{ '27,9':GO('A payphone.') } });
  m.props = [{ draw(){ const shops = [['SAM GOODY', 2, '#c8102e'], ['SHOES', 9, '#3a6a9a'], ['ARCADE', 16, '#6a2a9a'], ['GIFTS', 23, '#2a8a5a']];
    c.font = FONT(4); shops.forEach(([n, x, col]) => { R(x * TS, 1 * TS + 2, 5 * TS, 10, col); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(n, x * TS + 40, 1 * TS + 9); }); c.textAlign = 'left'; } }];
  for(const [x, n] of [[4, 'goody'], [11, 'shoes'], [18, 'arcade'], [25, 'gifts']]) g[1][x] = 'D'; }
{ const g = room(12, 9, 'o', 5); put(g, [['J', 1, 3, 4], ['J', 1, 5, 4], ['J', 7, 3, 4], ['M', 7, 5, 4], ['Q', 8, 7, 3]]); defMap('goody', { g, name:'SAM GOODY', wall:'#e0d0d0' }); }
link('malllot', 14, 6, 'mall', 14, 11, 'down', 'up'); link('malllot', 15, 6, 'mall', 15, 11, 'down', 'up'); link('mall', 4, 1, 'goody', 5, 8);
for(const x of [11, 18, 25]) M.mall.signs[x + ',1'] = GO('Just browsing.');

// ===== Grandparents' house (Mama and Papa) =====
{ const g = room(16, 10, 'y', 3); put(g, [['u', 2, 5, 3], ['V', 3, 2], ['P', 7, 2], ['b', 5, 7, 2], ['#', 9, 2, 1, 5], ['F', 11, 1], ['F', 13, 1], ['h', 14, 8], ['!', 1, 2]]);
  defMap('grands', { g, name:"MAMA AND PAPA'S HOUSE", carpet:'#9a7a5a', wall:'#e0d0a8', signs:{ '1,2':GO('The newspaper. Baseball standings.') } }); }
{ const g = room(12, 9, 'y'); put(g, [['N', 3, 3, 6, 3], ['H', 10, 2], ['b', 1, 6, 2]]); defMap('gbase', { g, name:"PAPA'S BASEMENT", carpet:'#5a5a4a', wall:'#c8b898' }); }
M.grands.warps['14,8'] = ['gbase', 9, 2, 'left']; M.gbase.warps['10,2'] = ['grands', 13, 8, 'left'];
{ const m = defMap('flashfield', { g:outdoor(26, 18), name:'YEARS AGO', out:true, sepia:true }), g = m.g;
  fill(g, 8, 4, 10, 10, 'k'); g[12][13] = '+'; g[8][17] = '+'; g[4][13] = '+'; g[8][8] = '+'; fill(g, 3, 15, 20, 1, 'n'); fill(g, 4, 11, 3, 1, 'E'); }
{ const g = room(10, 8, 'q'); put(g, [['e', 7, 3, 1, 2], ['d', 2, 2], ['S', 5, 2], ['w', 4, 1]]); defMap('flashroom', { g, name:'YEARS AGO', wall:'#a8b8c8', sepia:true }); }
