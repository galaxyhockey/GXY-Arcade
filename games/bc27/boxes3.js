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
