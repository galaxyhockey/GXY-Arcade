/* Brand Clicker '27 — Dec 2026 drop: Streaming Box, Mystery Box, Retro Rewind event. */
window.BC_NEWBRANDS = [ // id, name, logo slug, rarity, eth
  [250, 'Prime Video', 'primevideo', 'Uncommon', 300], [251, 'Paramount+', 'paramountplus', 'Rare', 700],
  [252, 'YouTube TV', 'youtubetv', 'Rare', 800], [253, 'Max', 'max', 'Epic', 1500], [254, 'Apple TV', 'appletv', 'Legendary', 4000]
];
window.BC_NEWBOXES = [
  { k:'stream', name:'Streaming Box', desc:'Netflix, Hulu, Prime Video, Max, Apple TV…', price:1500, emoji:'📺', bg:'linear-gradient(135deg,#e50914,#1a1a2e)',
    w:{ 16:14, 18:16, 50:12, 250:20, 251:12, 252:12, 253:6, 254:3 } },
  { k:'mystery', mystery:true, name:'Mystery Box', desc:'Any brand from any box — and a tiny shot at a 3D edition', price:5000, emoji:'❓', bg:'linear-gradient(135deg,#222,#7c4dff,#00e5ff)' }
];
BC_EVENTS.push({ k:'retro', name:'Retro Rewind Week', emoji:'📼', bg:'linear-gradient(135deg,#ff2e88,#3a0ca3,#00f5d4)',
  brands:[[228, 'Nokia', 'nokia'], [229, 'Kodak', 'kodak'], [255, 'Blockbuster', 'blockbuster']], extra:[40, 41, 42, 43, 44] });

/* ---------- Jan 2027 release: everyday Commons/Uncommons, Snack Box, Everyday Box, Kickoff event ---------- */
BC_NEWBRANDS.push(
  // Commons
  [260, 'UPS', 'ups', 'Common', 60], [261, 'FedEx', 'fedex', 'Common', 60], [262, 'DHL', 'dhl', 'Common', 60], [263, 'Lyft', 'lyft', 'Common', 70],
  [264, 'Etsy', 'etsy', 'Common', 60], [265, 'Pinterest', 'pinterest', 'Common', 70], [266, 'WhatsApp', 'whatsapp', 'Common', 80], [267, 'Messenger', 'messenger', 'Common', 60],
  [268, 'Zoom', 'zoom', 'Common', 70], [269, 'Wikipedia', 'wikipedia', 'Common', 60], [270, 'Shazam', 'shazam', 'Common', 70], [271, 'Dropbox', 'dropbox', 'Common', 70],
  [272, 'Shell', 'shell', 'Common', 80], [273, 'Lidl', 'lidl', 'Common', 60], [274, 'Zara', 'zara', 'Common', 70], [275, 'Uniqlo', 'uniqlo', 'Common', 70],
  [276, 'Verizon', 'verizon', 'Common', 80], [277, 'T-Mobile', 'tmobile', 'Common', 80],
  // Uncommons
  [278, 'Uber', 'uber', 'Uncommon', 250], [279, 'DoorDash', 'doordash', 'Uncommon', 250], [280, 'Airbnb', 'airbnb', 'Uncommon', 250], [281, 'Reddit', 'reddit', 'Uncommon', 300],
  [282, 'Facebook', 'facebook', 'Uncommon', 300], [283, 'Duolingo', 'duolingo', 'Uncommon', 300], [284, 'Canva', 'canva', 'Uncommon', 250], [285, 'Pepsi', 'pepsi', 'Uncommon', 300],
  [286, 'Xbox', 'xbox', 'Uncommon', 400], [287, 'Steam Deck', 'steamdeck', 'Uncommon', 400], [288, 'Reebok', 'reebok', 'Uncommon', 250],
  // Snacks (logos: .png)
  [290, 'Doritos', 'doritos.png', 'Common', 80], [291, "Lay's", 'lays.png', 'Common', 80], [292, "Hershey's Kisses", 'hersheyskisses.png', 'Common', 80],
  [293, 'Pringles', 'pringles.png', 'Uncommon', 300], [294, 'Skittles', 'skittles.png', 'Uncommon', 300], [295, 'Cheetos', 'cheetos.png', 'Uncommon', 300],
  // Kickoff event brands
  [296, 'NFL', 'nfl', 'Event', 2500], [297, 'ESPN', 'espn', 'Event', 2000], [298, 'Wilson', 'wilson', 'Event', 2000]
);
BC_NEWBOXES.unshift(
  { k:'everyday', name:'Everyday Box', desc:'Apps, shipping, phones and shops you use every day — cheap and full of Commons', price:60, emoji:'📱', bg:'linear-gradient(135deg,#26c6da,#3949ab)',
    w:{ 260:30, 261:30, 262:30, 263:30, 264:30, 265:30, 266:30, 267:30, 268:30, 269:30, 270:30, 271:30, 272:30, 273:30, 274:30, 275:30, 276:30, 277:30,
        278:12, 279:12, 280:12, 281:12, 282:12, 283:12, 284:12, 285:12, 288:12 } },
  { k:'snack', name:'Snack Box', desc:"Doritos, Lay's, Pringles, Cheetos, Skittles, Hershey's… and a shot at Oreo", price:350, emoji:'🍿', bg:'linear-gradient(135deg,#ffb300,#e53935)',
    w:{ 290:30, 291:30, 292:30, 293:16, 294:16, 295:16, 2:16, 285:12, 26:1 } }
);
// themed boxes also get the new everyday brands
window.BC_BOXADD = { tech:{ 268:30, 271:30, 269:30, 270:30, 265:30, 266:30, 267:30, 276:30, 277:30, 281:12, 282:12, 283:12, 284:12 },
  game:{ 286:14, 287:14 }, sport:{ 288:14 }, food:{ 279:14, 285:14, 290:20, 291:20 }, car:{ 278:14, 263:30, 272:30 } };
// Kickoff: auto-starts the Monday after NFL Week 18 (Jan 10, 2027) and runs through Super Bowl LXI (Feb 14, 2027).
// Playoff teams stay hidden until the bracket is set — fill `teams` with [id, name, logo] (ids 300-313) and they appear in the box.
window.BC_KICKOFF = { start:Date.UTC(2027, 0, 11, 8), end:Date.UTC(2027, 1, 16, 8), teams:[],
  ev:{ k:'kickoff', name:'Playoff Kickoff', emoji:'🏈', bg:'linear-gradient(135deg,#013369,#d50a0a)', brands:[[296, 'NFL', 'nfl'], [297, 'ESPN', 'espn'], [298, 'Wilson', 'wilson']], extra:[4, 3, 55] } };
