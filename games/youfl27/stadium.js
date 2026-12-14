/* YOUFL '27 home stadiums (original names) + game-day conditions. Order matches TEAMS. */
// [name, roof, shape, climate]  roof: open | dome | retract   shape: bowl | horseshoe | twodeck | single
const ST = [
  ['Glacier Ridge Field', 'open', 'single', 'cold'], ['Timberline Stadium', 'open', 'horseshoe', 'wet'], ['Summit Mile Stadium', 'open', 'bowl', 'cold'], ['Northwoods Dome', 'dome', 'bowl', 'cold'],
  ['Empire Harbor Stadium', 'open', 'twodeck', 'cold'], ['Lakeshore Field', 'open', 'single', 'cold'], ['Capitol Grounds Stadium', 'open', 'bowl', 'mild'], ['Crown Park', 'open', 'horseshoe', 'mild'],
  ['Coral Bay Stadium', 'open', 'bowl', 'warm'], ['Gulfstream Park', 'open', 'single', 'warm'], ['Delta Dome', 'dome', 'twodeck', 'warm'], ['River Bend Stadium', 'open', 'twodeck', 'mild'],
  ['Sunrise Canyon Dome', 'retract', 'bowl', 'desert'], ['Neon Mesa Dome', 'dome', 'bowl', 'desert'], ['Pacific Bluffs Stadium', 'open', 'horseshoe', 'warm'], ['Orchard Valley Stadium', 'open', 'single', 'warm'],
  ['Assembly Line Dome', 'dome', 'twodeck', 'cold'], ['Lakefront Fortress', 'open', 'twodeck', 'cold'], ['Cream City Field', 'open', 'single', 'cold'], ['Iron Harbor Stadium', 'open', 'bowl', 'cold'],
  ['Badlands Field', 'open', 'single', 'cold'], ['Skyline Hangar', 'dome', 'single', 'cold'], ['Riverboat Stadium', 'open', 'bowl', 'mild'], ['Atomic Mesa Stadium', 'open', 'horseshoe', 'desert'],
  ['Bayou City Dome', 'retract', 'twodeck', 'warm'], ['Sun City Coliseum', 'open', 'bowl', 'desert'], ['Lonestar Ranch Stadium', 'open', 'twodeck', 'warm'], ['Big Sky Dome', 'retract', 'bowl', 'warm'],
  ['Golden Coast Coliseum', 'open', 'bowl', 'warm'], ['Wasatch Peak Stadium', 'open', 'horseshoe', 'cold'], ['Central Valley Field', 'open', 'single', 'warm'], ['Riverfront Dome', 'dome', 'twodeck', 'mild'],
];
export function stadiumOf(TEAMS, t){
  const i = Math.max(0, TEAMS.findIndex(x => x.abbr === t.abbr)), [name, roof, shape, climate] = ST[i];
  return { name, roof, shape, climate, cap:62000 + (i * 7919 % 19) * 1000 };
}
const W = { cold:[['clear', 4], ['snow', 3], ['wind', 2], ['rain', 1]], wet:[['rain', 5], ['clear', 3], ['fog', 2]], mild:[['clear', 6], ['rain', 2], ['wind', 1], ['fog', 1]],
  warm:[['clear', 8], ['rain', 2]], desert:[['clear', 8], ['wind', 2]] };
const roll = list => { let r = Math.random() * list.reduce((s, x) => s + x[1], 0); for(const [k, w] of list) if((r -= w) < 0) return k; return list[0][0]; };
/* time: day | dusk | night | auto; weather: auto | clear | rain | snow | wind | fog */
export function conditions(st, time = 'auto', weather = 'auto'){
  const t = time === 'auto' ? ['day', 'day', 'dusk', 'night'][Math.floor(Math.random() * 4)] : time;
  let w = weather === 'auto' ? roll(W[st.climate]) : weather;
  const indoor = st.roof === 'dome' || (st.roof === 'retract' && w !== 'clear');
  if(indoor) w = 'clear';
  const temp = { cold:28, wet:46, mild:58, warm:76, desert:84 }[st.climate] + Math.round(Math.random() * 14 - 7) - (w === 'snow' ? 12 : 0) - (t === 'night' ? 6 : 0);
  return { time:indoor ? 'indoor' : t, weather:w, indoor, temp:indoor ? 72 : temp, wind:w === 'wind' ? 14 + Math.round(Math.random() * 12) : Math.round(Math.random() * 7), windDir:Math.random() < .5 ? -1 : 1 };
}
export function wxText(c){
  if(c.indoor) return 'Indoors, 72°';
  return `${{ clear:{ day:'Sunny', dusk:'Clear at dusk', night:'Clear night' }[c.time], rain:'Rain', snow:'Snow', wind:'Windy', fog:'Fog' }[c.weather] || 'Clear'}, ${c.temp}°${c.wind >= 10 ? ` · wind ${c.wind} mph` : ''}`;
}
