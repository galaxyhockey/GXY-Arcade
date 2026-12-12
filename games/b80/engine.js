// Back in the 80s: The Game — engine. Top-down 16px tile RPG (original art drawn in code).
// Missions (m01.js ... m14.js) are step lists: each step waits for a trigger, then plays its script.
// Canon text comes from the author's manuscript word for word; connective text is prefixed "GAME-ORIGINAL" in the source.
const TS = 16, VW = 15, VH = 10, cv = document.getElementById('c'), c = cv.getContext('2d');
const touch = matchMedia('(pointer:coarse)').matches; let S = 3, OX = 0, OY = 0;
function fit(){ const ph = touch ? 180 : 0, dpr = devicePixelRatio || 1; S = Math.max(1, Math.floor(Math.min(innerWidth / 240, (innerHeight - ph) / 160)));
  cv.width = innerWidth * dpr; cv.height = (innerHeight - ph) * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight - ph + 'px';
  OX = Math.floor((innerWidth - 240 * S) / 2); OY = Math.floor((innerHeight - ph - 160 * S) / 2); }
addEventListener('resize', fit); fit(); if(touch) document.getElementById('pad').style.display = 'block';
const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const FONT = n => n + "px 'Press Start 2P'";

// ---------- map helpers ----------
const M = {}, MISSIONS = [];
const grid = (w, h, ch) => Array.from({ length:h }, () => Array(w).fill(ch));
const fill = (g, x, y, w, h, ch) => { for(let j = y; j < y + h; j++) for(let i = x; i < x + w; i++) if(g[j] && i >= 0 && i < g[0].length) g[j][i] = ch; };
const put = (g, list) => list.forEach(([ch, x, y, w = 1, h = 1]) => fill(g, x, y, w, h, ch));
function room(w, h, floor, door){ const g = grid(w, h, floor); fill(g, 0, 0, w, 2, '#'); fill(g, 0, 0, 1, h, '#'); fill(g, w - 1, 0, 1, h, '#'); fill(g, 0, h - 1, w, 1, '#'); if(door != null) g[h - 1][door] = 'D'; return g; }
function outdoor(w, h, ground = '.'){ const g = grid(w, h, ground); fill(g, 0, 0, w, 1, 'T'); fill(g, 0, h - 1, w, 1, 'T'); fill(g, 0, 0, 1, h, 'T'); fill(g, w - 1, 0, 1, h, 'T'); return g; }
function bld(m, x, y, w, h, o){ fill(m.g, x, y, w, h, 'B'); const b = Object.assign({ x, y, w, h, wall:'#d9c7a3', roof:'#6b3b2a', doors:[] }, o); m.blds.push(b); b.doors.forEach(d => m.g[y + h - 1][x + d] = 'D'); return b; }
function defMap(id, o){ M[id] = Object.assign({ blds:[], warps:{}, signs:{}, wall:'#e8d9b4', name:id.toUpperCase() }, o); return M[id]; }
// door tiles warp you to the tile just inside/outside the other door, facing away from it
const inside = (m, x, y) => { const g = M[m].g; if(g[y][x] !== 'D') return [x, y, 'down']; return y === g.length - 1 || (g[y + 1] && SOLID.has(g[y + 1][x])) ? [x, y - 1, 'up'] : [x, y + 1, 'down']; };
const link = (a, ax, ay, b, bx, by) => { M[a].warps[ax + ',' + ay] = [b, ...inside(b, bx, by)]; M[b].warps[bx + ',' + by] = [a, ...inside(a, ax, ay)]; };
const SOLID = new Set('TYBfmGx#COKbuedSMQJVPwclAZFNUEnvXhR!'.split(''));
SOLID.delete('h'); SOLID.delete('R'); SOLID.add('D'); SOLID.add('^'); SOLID.add('%'); SOLID.add('&'); SOLID.add('$');

// ---------- tiles (original pixel art) ----------
function tile(ch, x, y, m){ const X = x * TS, Y = y * TS, n = (x * 7 + y * 13) % 5;
  const grass = () => { R(X, Y, 16, 16, m.grass || '#5fae48'); R(X + n * 3, Y + (n * 5) % 13, 2, 1, 'rgba(0,0,0,.12)'); R(X + 11 - n, Y + 3 + n, 1, 2, 'rgba(255,255,255,.12)'); };
  const fl = () => tile(m.floor || 'q', x, y, m);
  switch(ch){
    case '.': case 'B': grass(); break;
    case ',': grass(); R(X + 4, Y + 5, 2, 2, '#f2d34a'); R(X + 10, Y + 9, 2, 2, '#e8656b'); R(X + 6, Y + 11, 2, 2, '#fff'); break;
    case 'T': grass(); R(X + 6, Y + 10, 4, 6, '#6b4a2a'); R(X + 1, Y + 1, 14, 10, '#2f7a34'); R(X, Y + 3, 16, 6, '#2f7a34'); R(X + 3, Y + 2, 6, 3, '#4c9a46'); break;
    case 'Y': R(X, Y, 16, 16, '#e8d49a'); R(X + 7, Y + 4, 2, 12, '#8a6a3a'); R(X + 1, Y + 1, 14, 3, '#3a8a3a'); R(X + 3, Y, 10, 6, '#3a8a3a'); break;
    case '=': R(X, Y, 16, 16, '#55565c'); if(m.dashY === y && x % 2) R(X + 2, Y + 15, 10, 2, '#e6c84a'); break;
    case '|': R(X, Y, 16, 16, '#55565c'); if(m.dashX === x && y % 2) R(X + 15, Y + 3, 2, 10, '#e6c84a'); break;
    case '-': R(X, Y, 16, 16, '#bdb6a6'); R(X, Y + 15, 16, 1, '#a39c8c'); R(X + 15, Y, 1, 16, '#a39c8c'); break;
    case '&': case 'p': R(X, Y, 16, 16, '#c7c0ae'); R(X + 3, Y + 6, 4, 1, '#b3ab98'); break;
    case 'L': R(X, Y, 16, 16, '#4a4b50'); if(y % 3 === 0) R(X + 1, Y, 1, 16, '#ddd'); break;
    case 'z': R(X, Y, 16, 16, '#ecd9a0'); R(X + n * 2 + 2, Y + n + 4, 1, 1, '#d8c080'); break;
    case 'W': R(X, Y, 16, 16, '#3a8ad8'); R(X + (n * 3 + (Date.now() / 300 | 0)) % 12, Y + 5 + n, 4, 1, '#8ac8f8'); break;
    case 'k': R(X, Y, 16, 16, '#c8925a'); R(X + n * 2, Y + n * 3, 1, 1, '#a87240'); break;
    case '+': R(X, Y, 16, 16, '#c8925a'); R(X + 4, Y + 4, 8, 8, '#fff'); break;
    case 'o': R(X, Y, 16, 16, (x + y) % 2 ? '#e9e4d4' : '#cfc6ae'); break;
    case 'q': R(X, Y, 16, 16, '#a6865c'); R(X, Y + 7, 16, 1, '#8e7048'); R(X + (y % 2) * 8, Y, 1, 7, '#8e7048'); break;
    case 'y': R(X, Y, 16, 16, m.carpet || '#7a6a8a'); R(X + n * 3, Y + n * 2, 1, 1, 'rgba(0,0,0,.15)'); break;
    case 'r': R(X, Y, 16, 16, '#8a3b3b'); R(X + 2, Y + 2, 12, 12, '#a14a46'); break;
    case 'g': grass(); R(X + 1, Y + 2, 14, 2, '#e9e2d0'); R(X + 1, Y + 10, 14, 2, '#e9e2d0'); break;
    case 'f': grass(); R(X + 2, Y, 2, 16, m.fence || '#e9e2d0'); R(X + 12, Y, 2, 16, m.fence || '#e9e2d0'); R(X, Y + 4, 16, 2, m.fence || '#d8d0bc'); R(X, Y + 11, 16, 2, m.fence || '#d8d0bc'); break;
    case 'G': R(X, Y, 16, 16, '#c7c0ae'); R(X + 3, Y + 4, 10, 8, '#222'); R(X + 4, Y + 5, 8, 2, '#c44'); R(X + 5, Y + 12, 1, 4, '#333'); R(X + 10, Y + 12, 1, 4, '#333'); break;
    case 'x': grass(); break;
    case '$': grass(); R(X + 7, Y + 4, 2, 12, '#777'); R(X + 1, Y + 1, 14, 5, '#1e6a3a'); R(X + 2, Y + 2, 12, 3, '#2a8a4a'); R(X + 3, Y + 3, 10, 1, '#fff'); break;
    case 'm': grass(); R(X + 7, Y + 7, 2, 9, '#4a3a2a'); R(X + 4, Y + 3, 8, 5, '#2c4b8a'); break;
    case 'n': R(X, Y, 16, 16, '#7a7a80'); for(let i = 0; i < 16; i += 4) R(X, Y + i, 16, 2, '#b8b8c0'); break;
    case 'v': R(X, Y, 16, 16, '#4a4b50'); R(X + 1, Y + 2, 14, 12, ['#8a2a2a', '#2a4a8a', '#d8d0b8', '#3a6a3a'][n % 4]); R(X + 3, Y + 4, 10, 3, '#9ab'); break;
    case 'X': R(X, Y, 16, 16, '#bdb6a6'); R(X + 4, Y, 8, 14, '#888'); R(X + 5, Y + 2, 6, 5, '#333'); R(X + 6, Y + 8, 4, 4, '#ccc'); break;
    case 'R': R(X, Y, 16, 16, '#55565c'); R(X + 1, Y + 3, 14, 10, '#9a7a4a'); R(X + 1, Y + 3, 14, 2, '#c8a870'); break;
    case 'j': grass(); R(X + 7, Y + 2, 2, 14, '#666'); R(X + 3, Y, 10, 6, '#fff'); R(X + 5, Y + 5, 6, 1, '#f60'); break;
    case 'D': fl(); break;
    case 'h': fl(); R(X, Y, 16, 16, '#5a4026'); for(let i = 0; i < 4; i++) R(X, Y + i * 4 + 2, 16, 2, '#7a5a3a'); break;
    case 'H': R(X, Y, 16, 16, '#7a5a3a'); for(let i = 0; i < 4; i++) R(X, Y + i * 4, 16, 2, '#9a7a52'); break;
    // interiors
    case '#': { const top = y === 0 || (m.g[y + 1] && m.g[y + 1][x] !== '#'); R(X, Y, 16, 16, m.wall);
      if(m.g[y + 1] && m.g[y + 1][x] !== '#' && y > 0) R(X, Y + 13, 16, 3, '#7a5a3a');
      if(y === 0 || y === m.g.length - 1 || x === 0 || x === m.g[0].length - 1) R(X, Y, 16, 16, '#3a2e26'); break; }
    case 'C': fl(); R(X, Y, 16, 12, '#7a5432'); R(X, Y, 16, 3, '#e8e0cc'); break;
    case 'A': fl(); R(X, Y, 16, 12, '#4a2a1a'); R(X, Y, 16, 3, '#c8a070'); R(X + 3, Y - 3, 2, 4, '#7ac'); R(X + 9, Y - 4, 3, 5, '#a63'); break;
    case 'O': fl(); R(X, Y, 16, 12, '#d8d8d0'); R(X + 3, Y + 4, 10, 6, '#333'); R(X + 4, Y + 5, 8, 2, '#f80'); break;
    case 'K': fl(); R(X, Y, 16, 12, '#7a5432'); R(X, Y, 16, 3, '#e8e0cc'); R(X + 3, Y + 1, 10, 4, '#9ab'); break;
    case 'b': fl(); R(X, Y + 2, 16, 10, '#8a6a42'); R(X, Y + 2, 16, 2, '#a5845a'); R(X, Y + 12, 2, 4, '#5a4026'); R(X + 14, Y + 12, 2, 4, '#5a4026'); break;
    case 'V': fl(); R(X + 1, Y + 1, 14, 13, '#5a3e24'); R(X + 3, Y + 3, 10, 8, '#2a3a4a'); R(X + 4, Y + 4, 6, 3, '#6fa8d0'); break;
    case 'u': fl(); R(X, Y + 2, 16, 13, '#6a7a3a'); R(X, Y + 9, 16, 6, '#58682e'); break;
    case 'P': fl(); R(X + 5, Y + 10, 6, 6, '#a0522d'); R(X + 3, Y + 1, 10, 10, '#3d8a3d'); break;
    case 'w': R(X, Y, 16, 16, m.wall); R(X + 2, Y + 1, 12, 12, '#fff'); R(X + 3, Y + 2, 10, 10, m.night ? '#1c2a5a' : '#9ad0f0'); break;
    case 'c': R(X, Y, 16, 16, m.wall); R(X + 2, Y + 1, 12, 13, '#c41e3a'); R(X + 3, Y + 6, 10, 2, '#fff'); break;
    case 'l': R(X, Y, 16, 16, m.wall); R(X + 2, Y + 1, 12, 13, '#0e3a8c'); R(X + 5, Y + 4, 6, 6, '#f2c12e'); break;
    case 'F': R(X, Y, 16, 16, m.wall); R(X + 3, Y + 2, 10, 10, '#6a4a2a'); R(X + 4, Y + 3, 8, 8, '#c8b088'); R(X + 7, Y + 5, 2, 4, '#5a4030'); break;
    case 'S': fl(); R(X + 1, Y, 14, 15, '#6a4a2a'); R(X + 2, Y + 4, 12, 1, '#4a3018'); R(X + 3, Y + 1, 2, 3, '#fff'); R(X + 7, Y + 6, 6, 5, '#8b5a2b'); R(X + 3, Y + 6, 1, 8, '#c8a060'); break;
    case 'M': fl(); R(X, Y, 16, 15, '#d8d8d8'); for(let i = 0; i < 3; i++) for(let j = 0; j < 4; j++) R(X + 1 + j * 4, Y + 1 + i * 5, 3, 4, ['#e33', '#39f', '#fc3', '#3c6', '#c3f'][(x + y + i + j) % 5]); break;
    case 'J': fl(); R(X + 1, Y + 4, 14, 11, '#5a3a22'); for(let i = 0; i < 5; i++) R(X + 2 + i * 3, Y + 1, 2, 8, ['#222', '#c33', '#36c', '#eee', '#c93'][(i + x) % 5]); break;
    case 'Q': fl(); R(X, Y, 16, 12, '#c83a3a'); R(X, Y, 16, 3, '#eee'); R(X + 4, Y - 3, 8, 5, '#333'); break;
    case 'e': fl(); R(X + 1, Y, 14, 16, '#2c4b8a'); if(!(m.g[y - 1] && m.g[y - 1][x] === 'e')) R(X + 3, Y + 1, 10, 5, '#f4f0e6'); break;
    case 'd': fl(); R(X + 1, Y, 14, 13, '#7a5432'); R(X + 3, Y + 3, 10, 1, '#5a3a20'); R(X + 3, Y + 8, 10, 1, '#5a3a20'); break;
    case 'Z': fl(); R(X + 2, Y, 12, 14, '#3a4a7a'); R(X + 2, Y, 12, 4, '#5a6a9a'); break;
    case 'N': fl(); R(X, Y, 16, 16, '#2e6a2e'); R(X, Y + 7, 16, 2, '#6a5a4a'); for(let i = 0; i < 16; i += 3) R(X + i, Y + 6, 1, 4, '#3a2a1a'); break;
    case 'U': fl(); R(X + 1, Y, 14, 15, '#5a6a7a'); R(X + 7, Y, 1, 15, '#3a4a5a'); R(X + 4, Y + 6, 1, 2, '#ddd'); R(X + 10, Y + 6, 1, 2, '#ddd'); break;
    case 'E': fl(); R(X, Y + 5, 16, 5, '#a5845a'); R(X + 1, Y + 10, 2, 4, '#5a4026'); R(X + 13, Y + 10, 2, 4, '#5a4026'); break;
    case '^': grass(); R(X, Y + 1, 2, 15, '#8a5a2a'); R(X + 14, Y + 1, 2, 15, '#8a5a2a'); R(X, Y + 1, 16, 2, '#8a5a2a'); R(X + 4, Y + 3, 1, 8, '#555'); R(X + 11, Y + 3, 1, 8, '#555'); R(X + 3, Y + 11, 9, 2, '#c33'); break;
    case '%': fl(); R(X + 1, Y + 6, 6, 9, '#3a7ad0'); R(X + 3, Y + 6, 2, 9, '#ffd23f'); R(X + 8, Y + 2, 7, 13, '#d23a3a'); R(X + 11, Y + 2, 1, 13, '#fff'); break;
    case '!': fl(); R(X + 2, Y + 3, 12, 10, '#c8b088'); R(X + 3, Y + 4, 10, 1, '#555'); R(X + 3, Y + 7, 8, 1, '#555'); break;
    default: R(X, Y, 16, 16, '#000');
  }
}
function building(b, m){ const X = b.x * TS, Y = b.y * TS, W = b.w * TS, H = b.h * TS, rh = b.flat ? 10 : 28;
  R(X, Y + rh, W, H - rh, b.wall); R(X, Y + H - 2, W, 2, 'rgba(0,0,0,.25)');
  R(X - 2, Y, W + 4, rh + 2, b.roof); if(!b.flat) for(let i = 4; i < rh; i += 5) R(X - 2, Y + i, W + 4, 1, 'rgba(0,0,0,.18)'); R(X - 2, Y + rh, W + 4, 3, 'rgba(0,0,0,.3)');
  if(b.sign){ c.font = FONT(b.signSize || 5); const tw = c.measureText(b.sign).width + 8; R(X + W / 2 - tw / 2, Y + rh + 3, tw, 11, b.signBg || '#fff'); c.fillStyle = b.signFg || '#c00'; c.textAlign = 'center'; c.fillText(b.sign, X + W / 2, Y + rh + 11.5); c.textAlign = 'left'; }
  const lit = m.night || st.time === 'night' || st.time === 'evening';
  for(let i = 0; i < b.w; i++){ if(b.doors.includes(i)){ R(X + i * 16 + 3, Y + H - 15, 10, 15, b.glass ? '#6a8aa8' : '#5a3a22'); R(X + i * 16 + 10, Y + H - 8, 1, 2, '#e6c84a'); continue; }
    if(b.sign && i > 0 && i < b.w - 1 && b.store) { R(X + i * 16 + 1, Y + H - 14, 14, 10, lit ? '#ffe9a8' : '#8fb7d8'); continue; }
    if(i % 2 === 0 || b.w < 5){ R(X + i * 16 + 3, Y + H - 26, 10, 9, '#fff'); R(X + i * 16 + 4, Y + H - 25, 8, 7, lit ? '#ffd970' : '#8fb7d8'); R(X + i * 16 + 7, Y + H - 25, 1, 7, '#fff'); } } }

// ---------- people (original sprites) ----------
function person(x, y, dir, fr, o){ x = Math.round(x); y = Math.round(y) - 9; const sm = o.small ? 2 : 0; y += sm;
  if(o.bike){ R(x + 1, y + 16, 5, 5, '#222'); R(x + 10, y + 16, 5, 5, '#222'); R(x + 2, y + 17, 3, 3, '#aaa'); R(x + 11, y + 17, 3, 3, '#aaa'); R(x + 4, y + 17, 8, 2, o.bikeCol || '#c33'); }
  R(x + 3, y + 22 - sm, 10, 2, 'rgba(0,0,0,.25)');
  const sk = o.skin || '#f0c8a0', hr = o.hair, sh = o.shirt, pa = o.pants || '#3a5a8a', a = fr % 2 ? 1 : 0, b = fr === 2 ? 1 : 0;
  if(dir === 'left' || dir === 'right'){ R(x + 6, y + 17 - a, 4, 5 - sm, pa); R(x + 6, y + 21 - sm, 4, 2, '#222'); }
  else { R(x + 5, y + 17, 3, 5 - a - sm, pa); R(x + 8, y + 17, 3, 5 - b - sm, pa); R(x + 5, y + 21 - a - sm, 3, 1, '#222'); R(x + 8, y + 21 - b - sm, 3, 1, '#222'); }
  R(x + 4, y + 10, 8, 8 - sm, sh); if(o.trim) R(x + 6, y + 10, 4, 1, o.trim); if(o.num && dir === 'up'){ c.font = FONT(4); c.fillStyle = o.trim || '#fff'; c.fillText(o.num, x + 4, y + 16); }
  if(dir === 'left' || dir === 'right') R(x + 7 + (fr ? (a ? 2 : -2) : 0), y + 11, 2, 5, sk);
  else { R(x + 2, y + 10, 2, 2, sh); R(x + 12, y + 10, 2, 2, sh); R(x + 2, y + 12, 2, 4, sk); R(x + 12, y + 12, 2, 4, sk); }
  if(o.apron) R(x + 5, y + 12, 6, 6, o.apron); if(o.hold) R(x + (dir === 'left' ? 1 : 12), y + 9, 3, 4, o.hold);
  R(x + 4, y + 2, 8, 8, sk); const big = o.perm ? 1 : 0, lng = o.long ? 3 : 0;
  if(dir === 'up') R(x + 3 - big, y - big, 10 + 2 * big, 9 + big + lng, hr);
  else { R(x + 3 - big, y - big, 10 + 2 * big, 4 + big, hr);
    if(dir === 'down'){ R(x + 3 - big, y + 3, 1 + big, 5 + big * 2 + lng, hr); R(x + 12, y + 3, 1 + big, 5 + big * 2 + lng, hr); R(x + 6, y + 6, 1, 2, '#222'); R(x + 9, y + 6, 1, 2, '#222'); if(o.stache) R(x + 6, y + 8, 4, 1, o.stache === true ? hr : o.stache); if(o.glasses){ R(x + 5, y + 5, 3, 3, 'rgba(0,0,0,.5)'); R(x + 8, y + 5, 3, 3, 'rgba(0,0,0,.5)'); } }
    else if(dir === 'left'){ R(x + 8, y + 3, 5 + big, 5 + big + lng, hr); R(x + 5, y + 6, 1, 2, '#222'); if(o.stache) R(x + 4, y + 8, 3, 1, o.stache === true ? hr : o.stache); }
    else { R(x + 3 - big, y + 3, 5 + big, 5 + big + lng, hr); R(x + 10, y + 6, 1, 2, '#222'); if(o.stache) R(x + 9, y + 8, 3, 1, o.stache === true ? hr : o.stache); } }
  if(o.cap){ R(x + 3, y - 1, 10, 3, o.cap); if(dir === 'down') R(x + 3, y + 2, 10, 1, o.cap); if(dir === 'left') R(x + 1, y + 1, 3, 1, o.cap); if(dir === 'right') R(x + 12, y + 1, 3, 1, o.cap); }
}
function dog(x, y, dir, fr, o){ x = Math.round(x); y = Math.round(y) - 2; R(x + 2, y + 14, 12, 2, 'rgba(0,0,0,.25)'); const L = dir === 'left', a = fr % 2;
  R(x + 3, y + 7, 10, 6, o.c); if(o.c2) R(x + 6, y + 8, 4, 4, o.c2); R(x + 3 + a, y + 12, 2, 3, o.c); R(x + 10 - a, y + 12, 2, 3, o.c);
  const hx = dir === 'right' ? 10 : dir === 'left' ? 0 : 5; R(x + hx, y + 3, 6, 6, o.c); R(x + hx + (L ? 0 : 4), y + 2, 2, 3, o.ear || o.c);
  if(dir !== 'up'){ R(x + hx + (L ? 1 : 3), y + 5, 1, 1, '#111'); R(x + hx + (L ? 0 : 5), y + 7, 1, 1, '#111'); } R(x + (dir === 'right' ? 1 : 13), y + 6 - a, 2, 3, o.c); }
function vehicle(x, y, o){ // top-down car/truck facing right, ~40x20
  x = Math.round(x); y = Math.round(y); const L = o.len || 40; R(x + 2, y + 18, L - 4, 3, 'rgba(0,0,0,.3)'); R(x, y + 2, L, 16, o.col); R(x + L * .3, y + 4, L * .35, 12, o.roof || 'rgba(0,0,0,.25)'); R(x + L * .65, y + 4, 5, 12, '#9ab'); R(x + L * .25, y + 4, 4, 12, '#9ab');
  if(o.wood) { R(x + 2, y + 2, L * .6, 2, '#8a5a2a'); R(x + 2, y + 16, L * .6, 2, '#8a5a2a'); } if(o.bed) R(x + 2, y + 4, L * .28, 12, 'rgba(0,0,0,.35)');
  R(x + L - 2, y + 3, 2, 3, '#ffe9a0'); R(x + L - 2, y + 14, 2, 3, '#ffe9a0'); R(x + 5, y, 7, 3, '#111'); R(x + L - 12, y, 7, 3, '#111'); R(x + 5, y + 17, 7, 3, '#111'); R(x + L - 12, y + 17, 7, 3, '#111'); if(o.bikeOnRoof) R(x + L * .35, y + 6, L * .3, 8, '#c33'); }

const DIR = { up:[0, -1], down:[0, 1], left:[-1, 0], right:[1, 0] }, OPP = { up:'down', down:'up', left:'right', right:'left' };
const LOOK = {
  jacob:{ hair:'#5a3a1e', shirt:'#d23a3a', trim:'#fff', pants:'#3a5a8a' },
  dad:{ hair:'#3a2a1a', shirt:'#4a6a3a', pants:'#5a4a3a', stache:true }, mom:{ hair:'#7a4a24', shirt:'#d88aa8', pants:'#4a4a6a', perm:true },
  nick:{ hair:'#6a4a26', shirt:'#3a7ad0', pants:'#3a4a6a', small:true },
  rex:{ dog:true, c:'#8a5a2a', ear:'#5a3a1a' }, sadie:{ dog:true, c:'#222', c2:'#f4f0e6' },
  matt:{ hair:'#c8a050', shirt:'#2a8a5a', pants:'#3a4a6a' }, joseph:{ hair:'#2a1a10', shirt:'#e8a020', pants:'#5a5a5a', skin:'#c89a70' },
  josh:{ hair:'#4a2a16', shirt:'#6a4ab0', pants:'#3a4a6a', glasses:true }, eric:{ hair:'#1a1a1a', shirt:'#d0d0d0', pants:'#2a3a5a' },
  papa:{ hair:'#c8c8c8', shirt:'#6a5a8a', pants:'#4a4a4a', glasses:true }, mama:{ hair:'#d8d8e0', shirt:'#8ab0d8', pants:'#6a5a7a', perm:true },
  deanne:{ hair:'#b06a2a', shirt:'#e0c040', pants:'#5a4a6a', perm:true }, mike:{ hair:'#2a1a10', shirt:'#a03a3a', pants:'#3a3a4a', stache:true },
  greg:{ hair:'#5a3a1e', shirt:'#3a5aa0', pants:'#3a3a4a', stache:true },
  coach:{ hair:'#3a3a3a', shirt:'#c41e3a', pants:'#eee', cap:'#c41e3a', stache:true },
  jessica:{ hair:'#e0c060', shirt:'#40c0c0', pants:'#e8d0a0', long:true }, daniel:{ hair:'#3a2210', shirt:'#f08040', pants:'#3a5a8a', skin:'#d8a878' },
  justin:{ hair:'#6a4a2a', shirt:'#2a2a2a', pants:'#4a4a6a', long:true },
  clerk:{ hair:'#4a3a2a', shirt:'#c33', pants:'#333' }, agent:{ hair:'#3a2a1a', shirt:'#d8d8e8', pants:'#2a3a6a', trim:'#c33' },
  attend:{ hair:'#c89040', shirt:'#3a4a8a', pants:'#3a4a8a', perm:true, trim:'#c33' }, fan:{ hair:'#5a3a2a', shirt:'#999', pants:'#445' },
  teamA:{ hair:'#4a3a2a', shirt:'#f4f4f4', trim:'#c41e3a', pants:'#eee', cap:'#c41e3a' }, teamB:{ hair:'#3a2a1a', shirt:'#2a3a7a', trim:'#fff', pants:'#ccc', cap:'#2a3a7a' },
  ump:{ hair:'#222', shirt:'#222', pants:'#666', cap:'#222' }, youngmatt:{ hair:'#3a2a1a', shirt:'#f4f4f4', trim:'#2a5a2a', pants:'#eee', cap:'#2a5a2a' }, bobby:{ hair:'#7a5a2a', shirt:'#f4f4f4', trim:'#2a5a2a', pants:'#eee', cap:'#2a5a2a' },
  guest:{ hair:'#6a4a2a', shirt:'#a8a070', pants:'#4a4a4a' }, kid:{ hair:'#7a5a3a', shirt:'#e86a3a', pants:'#3a4a6a', small:true } };

// ---------- state ----------
let cur = null, pl, npcs = [], cam = { x:0, y:0 }, mode = 'title', menuI = 0, st = {}, dlg = null, choice = null, fade = 0, fadeTo = null, banner = null, objective = '', busy = false, card = null, t = 0, pause = null, scene = null, toastT = null, onBike = false;
const SAVE = 'b80_save_v1';
const newState = () => ({ v:1, mission:0, step:0, map:null, x:0, y:0, dir:'down', time:'day', done:[], flags:{} });
function save(){ if(!pl) return; st.map = cur; st.x = pl.tx; st.y = pl.ty; st.dir = pl.dir; try{ localStorage.setItem(SAVE, JSON.stringify(st)); }catch(e){} }
function load(){ try{ const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.v === 1 ? s : null; }catch(e){ return null; } }
const ent = (id, x, y, dir, extra = {}) => { const { look, ...rest } = extra; return Object.assign({ id, tx:x, ty:y, px:x * TS, py:y * TS, dir:dir || 'down', fr:0, mv:0, look:Object.assign({}, LOOK[id.replace(/\d+$/, '')] || LOOK.guest, look) }, rest); };
const mission = () => MISSIONS[st.mission], stepDef = () => mission() && mission().steps[st.step];

// Persisting step state: npcs per map and time of day come from the latest step (or the mission) that sets them.
function inherited(key, sub){ const m = mission(); if(!m) return; for(let i = Math.min(st.step, m.steps.length - 1); i >= 0; i--){ const s = m.steps[i][key]; if(s !== undefined && (sub === undefined || s[sub] !== undefined)) return sub === undefined ? s : s[sub]; } return sub === undefined ? m[key] : m[key] && m[key][sub]; }
function castFor(map){ const list = inherited('npcs', map) || []; return list.map(([id, x, y, dir, o]) => ent(id, x, y, dir, o)); }
function refreshCast(){ npcs = castFor(cur); st.time = st.flags.time || inherited('time') || 'day'; }
function setupMap(name, x, y, dir){ cur = name; if(M[name].onEnter) M[name].onEnter(); pl = ent('jacob', x, y, dir); if(st.flags.look) Object.assign(pl.look, st.flags.look); if(!M[name].out) onBike = false; pl.look.bike = onBike; refreshCast(); banner = { text:M[name].name, t:2 }; }
function warpTo(w){ if(fadeTo) return; fadeTo = w; fade = .001; }
function go(map, x, y, dir = 'down'){ return new Promise(r => { warpTo([map, x, y, dir, null, r]); }); }

// ---------- script API (used by missions) ----------
const wrapText = (txt, w) => { c.font = FONT(7); const out = []; let line = ''; for(const wd of txt.split(' ')){ const tl = line ? line + ' ' + wd : wd; if(c.measureText(tl).width > w && line){ out.push(line); line = wd; } else line = tl; } if(line) out.push(line); return out; };
function say(who, text){ return new Promise(res => { const lines = wrapText(text, 216), pages = []; for(let i = 0; i < lines.length; i += 3) pages.push(lines.slice(i, i + 3)); dlg = { who, pages, p:0, n:0, res }; }); }
const N = text => say('', text);
function ask(q, opts){ return new Promise(res => { choice = { q, opts, i:0, res }; }); }
function obj(text){ objective = text; if(text) banner = { text:'GOAL: ' + text, t:3.2 }; }
const wait = s => new Promise(r => setTimeout(r, window.__auto ? 5 : s * 1000));
const npc = id => npcs.find(n => n.id === id);
function spawn(id, x, y, dir, o){ const e = ent(id, x, y, dir, o); npcs.push(e); return e; }
const despawn = id => { npcs = npcs.filter(n => n.id !== id); };
async function walk(id, path){ const e = id === 'jacob' ? pl : npc(id); if(!e) return; for(const [x, y] of path){ while(e.tx !== x || e.ty !== y){ const dir = e.tx !== x ? (x > e.tx ? 'right' : 'left') : (y > e.ty ? 'down' : 'up'); const [dx, dy] = DIR[dir]; e.dir = dir; e.tx += dx; e.ty += dy; e.mv = 1; await new Promise(r => e.done = r); } } }
const face = (id, dir) => { const e = id === 'jacob' ? pl : npc(id); if(e) e.dir = dir; };
function showCard(a, b, s = 3){ card = { a, b, t:s }; return wait(s + .1); }
function toast(text, s = 2.4){ banner = { text, t:s }; }
function setTime(tm){ st.time = st.flags.time = tm; }
function setLook(o){ st.flags.look = Object.assign(st.flags.look || {}, o); Object.assign(pl.look, o); }
function autosave(){ save(); toast('AUTOSAVED', 1.2); }

// ---------- minigames / scenes ----------
// Batting: press A as the pitch crosses the plate. Book results are shown after; grades never change the story.
function bat(o = {}){ return new Promise(res => { if(window.__auto) return res(o.force || ['HIT']); const n = o.pitches || 5, out = []; let i = 0, ball = null, msg = 'PRESS A TO SWING', mt = 0, swing = 0, delay = 1.2;
  scene = { kind:'bat', update(dt){ if(mt > 0) mt -= dt; if(swing > 0) swing -= dt;
      if(!ball){ if((delay -= dt) <= 0){ if(i >= n){ scene = null; return res(out); } ball = { y:0, v:110 + Math.random() * 50 + (o.hard || 0) * 25, curve:(Math.random() - .5) * (o.hard ? 30 : 10), x:0 }; } return; }
      ball.y += ball.v * dt; ball.x = Math.sin(ball.y / 40) * ball.curve * .1;
      if(ball.y > 150){ out.push(o.force && o.force[i] === 'HOME RUN' ? 'MISS' : (o.force && o.force[i]) || 'MISS'); msg = 'STRIKE!'; mt = 1; ball = null; i++; delay = 1.1; } },
    press(k){ if(k !== 'a' || !ball || swing > 0) return; swing = .25; const err = Math.abs(ball.y - 118) / ball.v; let r = err < .03 ? 'HOME RUN' : err < .07 ? 'HIT' : err < .12 ? 'FOUL' : 'MISS'; if(o.force && o.force[i]) r = o.force[i];
      out.push(r); msg = r === 'MISS' ? 'SWING AND A MISS' : r + '!'; mt = 1; ball = null; i++; delay = 1.1; },
    draw(){ R(0, 0, 240, 160, '#3f8a3a'); R(70, 0, 100, 160, '#c8925a'); R(104, 20, 32, 12, '#b07a48'); R(112, 124, 16, 8, '#fff');
      person(112, 22, 'down', 0, LOOK[o.pitcher || 'teamB']); person(96, 116, 'right', swing > 0 ? 1 : 0, Object.assign({}, pl.look, { bike:false }));
      if(swing > 0) R(104, 112, 20, 3, '#c8a060'); else R(100, 100, 3, 14, '#c8a060');
      if(ball){ const s = 2 + ball.y / 60; R(118 + ball.x - s / 2, 28 + ball.y * .62 - s / 2, s, s, '#fff'); }
      c.font = FONT(6); c.fillStyle = '#fff'; c.fillText((o.title || 'AT BAT') + '  ' + Math.min(i + 1, n) + '/' + n, 6, 12); c.fillText(out.map(r => r[0]).join(' '), 6, 152);
      if(mt > 0 || !ball){ c.textAlign = 'center'; c.font = FONT(8); c.fillStyle = '#ffd23f'; c.fillText(msg, 120, 84); c.textAlign = 'left'; } } }; }); }
// Fielding: move left/right and get under the ball before it lands.
function field(o = {}){ return new Promise(res => { if(window.__auto) return res([true]); const n = o.balls || 4, out = []; let i = 0, gx = 120, ball = null, delay = 1, msg = 'MOVE TO THE BALL', mt = 2;
  scene = { kind:'field', update(dt){ if(mt > 0) mt -= dt; const sp = 110 * dt; if(held.left) gx -= sp; if(held.right) gx += sp; gx = Math.max(12, Math.min(228, gx));
      if(!ball){ if((delay -= dt) <= 0){ if(i >= n){ scene = null; return res(out); } ball = { tx:20 + Math.random() * 200, t:0, T:1.6 + Math.random() * .6 }; } return; }
      ball.t += dt; if(ball.t >= ball.T){ const ok = Math.abs(gx - ball.tx) < 14; out.push(ok); msg = ok ? 'CAUGHT IT!' : 'DROPPED'; mt = 1; ball = null; i++; delay = 1; } },
    press(){}, draw(){ R(0, 0, 240, 160, '#3f8a3a'); R(0, 120, 240, 40, '#c8925a'); person(gx - 8, 120, 'up', Math.floor(t * 8) % 4 * ((held.left || held.right) ? 1 : 0), pl.look);
      if(ball){ const p = ball.t / ball.T; R(ball.tx - 5, 128, 10, 3, 'rgba(0,0,0,.35)'); R(ball.tx - 2, 128 - Math.sin(p * Math.PI) * 100 - (1 - p) * 10, 4, 4, '#fff'); }
      c.font = FONT(6); c.fillStyle = '#fff'; c.fillText((o.title || 'FIELDING') + '  ' + Math.min(i + 1, n) + '/' + n, 6, 12);
      if(mt > 0){ c.textAlign = 'center'; c.font = FONT(8); c.fillStyle = '#ffd23f'; c.fillText(msg, 120, 70); c.textAlign = 'left'; } } }; }); }
// Bike tricks: press A at the top of the ramp; land clean to raise the bar.
function tricks(o = {}){ return new Promise(res => { if(window.__auto) return res(300); let i = 0, x = -20, air = 0, best = 0, msg = 'PRESS A AT THE RAMP', mt = 2, n = o.tries || 4, tr = null;
  scene = { kind:'tricks', update(dt){ if(mt > 0) mt -= dt; x += 120 * dt; if(air > 0){ air -= dt; if(air <= 0){ const ok = tr && tr.ok; msg = ok ? 'CLEAN LANDING! +' + tr.pts : 'SKETCHY LANDING'; if(ok) best += tr.pts; mt = 1; } }
      if(x > 260){ x = -20; tr = null; if(++i >= n){ scene = null; return res(best); } } },
    press(k){ if(k !== 'a' || air > 0 || tr) return; const d = Math.abs(x - 140); tr = { ok:d < 14, pts:d < 5 ? 300 : 150 }; air = .7; },
    draw(){ R(0, 0, 240, 160, st.time === 'evening' ? '#e8905a' : '#8ac8f0'); R(0, 110, 240, 50, '#55565c'); R(122, 92, 30, 18, '#9a7a4a'); R(122, 92, 30, 3, '#c8a870');
      const y = air > 0 ? 100 - Math.sin((1 - air / .7) * Math.PI) * 40 : 110; person(x, y, 'right', 0, Object.assign({}, pl.look, { bike:true }));
      c.font = FONT(6); c.fillStyle = '#fff'; c.fillText('BIKE RAMP  ' + (i + 1) + '/' + n + '  SCORE ' + best, 6, 12);
      if(mt > 0){ c.textAlign = 'center'; c.font = FONT(8); c.fillStyle = '#ffd23f'; c.fillText(msg, 120, 60); c.textAlign = 'left'; } } }; }); }
// Model train: hold RIGHT to throttle, stop the engine inside each station.
function trains(){ return new Promise(res => { if(window.__auto) return res(true); let p = 0, v = 0, stops = 0, msg = 'HOLD RIGHT: THROTTLE. RELEASE TO BRAKE.', mt = 3, stn = [.25, .6, .9], wait2 = 0;
  scene = { kind:'train', update(dt){ if(mt > 0) mt -= dt; v += (held.right ? .08 : -.12) * dt; v = Math.max(0, Math.min(.12, v)); p = (p + v * dt) % 1;
      const s = stn[stops % 3]; if(v === 0 && wait2 <= 0){ const d = Math.abs(p - s); if(d < .03){ stops++; msg = 'STATION STOP ' + stops + '/3'; mt = 1.5; wait2 = 1; if(stops >= 3){ scene = null; return res(true); } } }
      if(wait2 > 0) wait2 -= dt; },
    press(){}, draw(){ R(0, 0, 240, 160, '#2e6a2e'); c.strokeStyle = '#6a5a4a'; c.lineWidth = 4; c.beginPath(); c.ellipse(120, 82, 90, 50, 0, 0, Math.PI * 2); c.stroke();
      stn.forEach((s, k) => { const a = s * Math.PI * 2; R(120 + Math.cos(a) * 90 - 6, 82 + Math.sin(a) * 50 - 6, 12, 12, k === stops % 3 ? '#ffd23f' : '#8a6a4a'); });
      const a = p * Math.PI * 2; R(120 + Math.cos(a) * 90 - 5, 82 + Math.sin(a) * 50 - 4, 10, 8, '#222'); R(120 + Math.cos(a) * 90 - 3, 82 + Math.sin(a) * 50 - 6, 3, 3, '#c33');
      R(100, 60, 20, 14, '#a33'); R(130, 90, 16, 12, '#ddd'); c.font = FONT(6); c.fillStyle = '#fff'; c.fillText("PAPA'S TRAIN BOARD  STOPS " + stops + '/3', 6, 12);
      if(mt > 0){ c.textAlign = 'center'; c.font = FONT(6); c.fillStyle = '#ffd23f'; c.fillText(msg, 120, 152); c.textAlign = 'left'; } } }; }); }
// Ride: side-scrolling road with the family car while dialogue plays over it.
async function ride(o, fn){ scene = { kind:'ride', ox:0, update(dt){ this.ox = (this.ox + dt * 90) % 64; }, press(){}, draw(){ const night = o.night;
    R(0, 0, 240, 160, night ? '#14183a' : '#7ab8e8'); if(night) for(let i = 0; i < 30; i++) R((i * 53) % 240, (i * 29) % 60, 1, 1, '#fff');
    for(let i = -1; i < 5; i++){ const bx = i * 64 - this.ox; R(bx, 50 + (i % 2) * 6, 40, 40 - (i % 2) * 6, night ? '#1a1a2a' : '#8a7a6a'); if(night) R(bx + 8, 60, 4, 4, '#ffd970'); }
    R(0, 90, 240, 70, '#55565c'); for(let i = 0; i < 5; i++) R(i * 64 - this.ox * 2 % 64, 124, 30, 3, '#e6c84a');
    vehicle(90, 100, o.car || { col:'#7a5a3a', wood:true }); if(o.label){ c.font = FONT(6); c.fillStyle = '#fff'; c.fillText(o.label, 6, 12); } } };
  await fn(); scene = null; }
function phone(){ toast('RING RING...', 1.2); return wait(1.2); }

// ---------- movement ----------
const tileAt = (x, y, m = M[cur]) => (m.g[y] && m.g[y][x]) || 'T';
const occ = (x, y) => npcs.find(n => n.tx === x && n.ty === y && !n.ghost);
const free = (x, y) => !SOLID.has(tileAt(x, y)) && !occ(x, y) && !(pl && pl.tx === x && pl.ty === y);
function step(e, dir){ const [dx, dy] = DIR[dir]; e.dir = dir; const nx = e.tx + dx, ny = e.ty + dy;
  if(!free(nx, ny)){ if(e === pl && tileAt(nx, ny) === 'D') tryWarp(nx, ny); return false; } e.tx = nx; e.ty = ny; e.mv = 1; return true; }
function lockMsg(to){ const s = stepDef(), l = (s && s.lock) || (mission() && mission().lock); if(!l) return; if(typeof l === 'function') return l(to); return l[to] || l['*']; }
function tryWarp(x, y){ const w = M[cur].warps[x + ',' + y]; if(!w){ const s = M[cur].signs[x + ',' + y]; if(s) run(() => N(s)); return; }
  const blk = lockMsg(w[0]); if(blk) return run(() => N(blk)); warpTo(w); }
function arrive(){ const w = M[cur].warps[pl.tx + ',' + pl.ty];
  if(w && tileAt(pl.tx, pl.ty) !== 'D'){ const blk = lockMsg(w[0]); if(blk){ run(() => N(blk)); const [dx, dy] = DIR[OPP[pl.dir]]; pl.tx += dx; pl.ty += dy; pl.px = pl.tx * TS; pl.py = pl.ty * TS; return; } return warpTo(w); }
  fire('at'); }
function interact(){ const [dx, dy] = DIR[pl.dir]; let x = pl.tx + dx, y = pl.ty + dy, n = occ(x, y);
  if(!n && 'CKQA'.includes(tileAt(x, y))) n = occ(x + dx, y + dy);
  if(n){ if(!n.look.dog && !n.still) n.dir = OPP[pl.dir]; if(fire('talk', n.id)) return; const idle = (stepDef() && stepDef().idle && stepDef().idle[n.id]) || (mission().idle && mission().idle[n.id]) || n.line; return run(() => N(idle || IDLE[n.id] || 'GAME-ORIGINAL: ...')); }
  if(fire('check', x, y)) return; if(tileAt(x, y) === 'D') return tryWarp(x, y); const s = M[cur].signs[x + ',' + y]; if(s) run(() => N(typeof s === 'function' ? s() : s)); }
const IDLE = { rex:"Rex is the older dog but he's the chill dog.", sadie:"Sadie is the younger dog but she's the fun and playful dog." };

// ---------- mission runner ----------
const inRect = (r, x, y) => x >= r[0] && y >= r[1] && x <= (r[2] ?? r[0]) && y <= (r[3] ?? r[1]);
function fire(kind, a, b){ if(busy || mode !== 'play') return false; const s = stepDef(); if(!s || !s.on) return false; const on = s.on;
  let hit = false;
  if(kind === 'at' && on.at && on.at[0] === cur && inRect(on.at.slice(1), pl.tx, pl.ty)) hit = true;
  if(kind === 'talk' && on.talk && [].concat(on.talk).includes(a)) hit = true;
  if(kind === 'check' && on.check && on.check[0] === cur && inRect(on.check.slice(1), a, b)) hit = true;
  if(kind === 'enter' && on.enter === cur) hit = true;
  if(kind === 'auto' && on.auto) hit = true;
  if(!hit) return false; runStep(s); return true; }
async function runStep(s){ busy = true; try{ if(s.run) await s.run(); } catch(e){ console.error(e); } busy = false; advance(); }
async function advance(){ const m = mission(); st.step++;
  if(st.step >= m.steps.length){ if(!st.done.includes(m.id)) st.done.push(m.id); st.mission++; st.step = 0; const nm = mission();
    if(!nm){ obj('Free roam. More chapters are coming in the next draft.'); save(); return; }
    busy = true; await showCard('END OF ' + m.id, 'NEXT: ' + nm.id + '  ' + nm.title.toUpperCase(), 2.4); busy = false; return startMission(); }
  refreshCast(); const s = stepDef(); obj(s.obj || objective); save(); if(s.on && s.on.auto) fire('auto'); else if(s.on && s.on.enter === cur) fire('enter'); }
async function startMission(){ const m = mission(); st.step = 0; st.flags.time = null; st.time = m.time || 'day'; busy = true; await showCard(m.date.toUpperCase(), m.id + '  ' + m.title.toUpperCase(), 3); busy = false;
  const [map, x, y, dir] = m.start; onBike = false; setupMap(map, x, y, dir); save(); const s = stepDef(); obj(s.obj || ''); if(s.on && s.on.auto) fire('auto'); }
async function run(fn){ busy = true; try{ await fn(); } finally { busy = false; } }

// ---------- input ----------
const held = {}, KEYS = { ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down', ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', KeyE:'a', Enter:'a', Space:'a', KeyZ:'a', ShiftLeft:'run', ShiftRight:'run', Escape:'menu', KeyB:'bike', KeyX:'b' };
addEventListener('keydown', e => { const k = KEYS[e.code]; if(!k) return; e.preventDefault(); if(!held[k]) press(k); held[k] = true; });
addEventListener('keyup', e => { const k = KEYS[e.code]; if(k) held[k] = false; });
document.querySelectorAll('.tb').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); press(k); held[k] = true; }); for(const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => held[k] = false); });
cv.addEventListener('pointerdown', () => { if(mode === 'title' || dlg || (scene && scene.kind === 'bat') || (scene && scene.kind === 'tricks')) press('a'); });
function press(k){
  if(mode === 'title'){ const opts = titleOpts(); if(k === 'up' || k === 'down') menuI = (menuI + (k === 'up' ? opts.length - 1 : 1)) % opts.length; if(k === 'a') opts[menuI][1](); return; }
  if(dlg){ if(k === 'a' || k === 'b'){ const pg = dlg.pages[dlg.p], len = pg.join(' ').length; if(dlg.n < len) dlg.n = len; else if(++dlg.p >= dlg.pages.length){ const r = dlg.res; dlg = null; r(); } else dlg.n = 0; } return; }
  if(choice){ if(k === 'up' || k === 'down') choice.i = (choice.i + (k === 'up' ? choice.opts.length - 1 : 1)) % choice.opts.length; if(k === 'a'){ const r = choice.res, i = choice.i; choice = null; r(i); } return; }
  if(scene){ scene.press(k); return; }
  if(pause){ const o = pause.list || PAUSE(); if(k === 'up' || k === 'down') pause.i = (pause.i + (k === 'up' ? o.length - 1 : 1)) % o.length; if(k === 'a') o[pause.i][1](); if(k === 'menu' || k === 'b') pause = pause.list ? { i:0 } : null; return; }
  if(k === 'menu' && !busy && !fade) pause = { i:0 };
  else if(k === 'bike' && !busy && M[cur].out && st.flags.bike){ onBike = !onBike; pl.look.bike = onBike; toast(onBike ? 'ON THE BIKE' : 'WALKING', 1); }
  else if(k === 'a' && !busy && !fade && !pl.mv) interact(); }
const titleOpts = () => { const s = load(); return [...(s ? [['CONTINUE', () => begin(s)]] : []), ['NEW GAME', () => { if(s && !confirm('Start over? This replaces your save.')) return; begin(null); }]]; };
const PAUSE = () => [['RESUME', () => pause = null], ['JOURNAL', () => pause = { i:0, list:[['BACK', () => pause = { i:0 }]], journal:true }], ['SAVE', () => { save(); pause = null; toast('GAME SAVED', 1.6); }],
  ['CHAPTERS', () => pause = { i:0, list:[...MISSIONS.map((m, i) => [m.id + ' ' + m.title.toUpperCase().slice(0, 18), () => { pause = null; st.mission = i; st.step = 0; startMission(); }]), ['BACK', () => pause = { i:0 }]] }], ['QUIT TO TITLE', () => { save(); pause = null; mode = 'title'; menuI = 0; }]];
function begin(s){ st = s || newState(); mode = 'play'; if(!s) return startMission(); setupMap(st.map, st.x, st.y, st.dir); onBike = false; const d = stepDef(); objective = d ? d.obj || '' : 'Free roam.'; toast('GOAL: ' + objective, 3);
  if(d && d.on && d.on.auto){ st.step = Math.max(0, st.step); fire('auto'); } }

// ---------- update ----------
let wtimer = 0;
function update(dt){ t += dt; if(banner && (banner.t -= dt) <= 0) banner = null; if(card && (card.t -= dt) <= 0) card = null;
  if(fade){ fade += dt * 4; if(fadeTo && fade >= 1){ const [m, x, y, d, , cb] = fadeTo; fadeTo = null; setupMap(m, x, y, d); if(cb) cb(); else fire('enter'); } if(!fadeTo && fade >= 2) fade = 0; }
  if(dlg){ dlg.n += dt * 45 * (+localStorage.b80_speed || 1); }
  if(scene){ scene.update(dt); }
  if(mode !== 'play' || !pl) return;
  const sp = (onBike ? 9 : held.run ? 7 : 4.5) * TS * dt;
  for(const e of [pl, ...npcs]){ if(!e.mv) continue; const tx = e.tx * TS, ty = e.ty * TS, v = e === pl ? sp : 3.5 * TS * dt;
    e.px += Math.sign(tx - e.px) * Math.min(Math.abs(tx - e.px), v); e.py += Math.sign(ty - e.py) * Math.min(Math.abs(ty - e.py), v); e.fr = Math.floor(t * 8) % 4;
    if(e.px === tx && e.py === ty){ e.mv = 0; e.fr = 0; if(e.done){ const d = e.done; e.done = null; d(); } else if(e === pl) arrive(); } }
  if(!busy && !fade && !pause && !pl.mv && !card && !dlg && !scene && !choice){ const d = ['up', 'down', 'left', 'right'].find(k => held[k]); if(d) step(pl, d); }
  if((wtimer -= dt) <= 0){ wtimer = .6; if(!busy) for(const n of npcs) if(n.wander && !n.mv && Math.random() < .3){ const d = ['up', 'down', 'left', 'right'][Math.random() * 4 | 0], [dx, dy] = DIR[d], hx = n.home ? n.home[0] : n.tx, hy = n.home ? n.home[1] : n.ty; if(!n.home) n.home = [n.tx, n.ty]; if(Math.abs(n.tx + dx - n.home[0]) + Math.abs(n.ty + dy - n.home[1]) <= (n.wander > 1 ? n.wander : 2)) step(n, d); } } }

// ---------- draw ----------
function draw(){ const dpr = devicePixelRatio || 1; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = false; R(0, 0, cv.width, cv.height, '#0b0a14');
  c.setTransform(S * dpr, 0, 0, S * dpr, OX * dpr, OY * dpr); c.save(); c.beginPath(); c.rect(0, 0, 240, 160); c.clip();
  if(mode === 'title') drawTitle(); else { if(scene) scene.draw(); else drawWorld(); drawUI(); }
  c.restore(); }
function drawWorld(){ const m = M[cur], mw = m.g[0].length * TS, mh = m.g.length * TS;
  cam.x = mw <= 240 ? (mw - 240) / 2 : Math.max(0, Math.min(mw - 240, pl.px + 8 - 120)); cam.y = mh <= 160 ? (mh - 160) / 2 : Math.max(0, Math.min(mh - 160, pl.py + 8 - 80));
  cam.x = Math.round(cam.x * S) / S; cam.y = Math.round(cam.y * S) / S; R(0, 0, 240, 160, '#111'); c.save(); c.translate(-cam.x, -cam.y);
  const x0 = Math.max(0, Math.floor(cam.x / TS)), y0 = Math.max(0, Math.floor(cam.y / TS)), x1 = Math.min(m.g[0].length - 1, x0 + VW + 1), y1 = Math.min(m.g.length - 1, y0 + VH + 1);
  for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++) tile(m.g[y][x], x, y, m);
  m.blds.forEach(b => building(b, m)); if(m.props) m.props.forEach(p => p.draw && p.draw());
  for(const e of [pl, ...npcs].sort((a, b) => a.py - b.py)) if(!e.hidden) e.look.dog ? dog(e.px, e.py, e.dir, e.fr, e.look) : person(e.px, e.py, e.dir, e.fr, e.look);
  for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++) if(m.g[y][x] === 'x'){ R(x * TS + 7, y * TS - 6, 2, 22, '#3a3a40'); R(x * TS + 4, y * TS - 9, 8, 3, '#ffe9a0'); }
  const tm = m.out ? st.time : (m.night ? 'night' : 'day');
  if(m.out && (tm === 'evening' || tm === 'night' || tm === 'rain')){ c.fillStyle = tm === 'evening' ? 'rgba(120,50,60,.28)' : tm === 'rain' ? 'rgba(40,50,70,.4)' : 'rgba(20,24,70,.45)'; c.fillRect(cam.x, cam.y, 240, 160);
    if(tm !== 'rain'){ c.globalCompositeOperation = 'lighter'; for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++) if(m.g[y][x] === 'x'){ const g = c.createRadialGradient(x * TS + 8, y * TS - 4, 2, x * TS + 8, y * TS - 4, 34); g.addColorStop(0, 'rgba(255,220,140,.35)'); g.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = g; c.fillRect(x * TS - 30, y * TS - 40, 76, 76); } c.globalCompositeOperation = 'source-over'; } }
  c.restore();
  if(st.time === 'rain' && m.out){ c.strokeStyle = 'rgba(200,220,255,.55)'; c.lineWidth = 1; c.beginPath(); for(let i = 0; i < 70; i++){ const rx = (i * 37 + t * 220) % 260 - 10, ry = (i * 53 + t * 380) % 170 - 10; c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 8); } c.stroke(); }
  if(m.sepia){ c.globalCompositeOperation = 'color'; c.fillStyle = '#a07a48'; c.fillRect(0, 0, 240, 160); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(255,230,190,.12)'; c.fillRect(0, 0, 240, 160); } }
function drawUI(){
  if(banner){ c.font = FONT(6); const w = c.measureText(banner.text).width + 12; R(4, 4, w, 16, 'rgba(10,12,30,.85)'); R(4, 19, w, 1, '#ffd23f'); c.fillStyle = '#fff'; c.fillText(banner.text, 10, 15); }
  if(dlg) drawDlg(); if(choice) drawChoice(); if(pause) drawPause();
  if(card){ R(0, 0, 240, 160, 'rgba(0,0,0,' + Math.min(1, card.t * 2) + ')'); c.textAlign = 'center'; c.fillStyle = '#ffd23f'; c.font = FONT(8); c.fillText(card.a, 120, 72); c.fillStyle = '#fff'; c.font = FONT(6); c.fillText(card.b, 120, 92); c.textAlign = 'left'; }
  if(fade) R(0, 0, 240, 160, 'rgba(0,0,0,' + (fade < 1 ? fade : 2 - fade) + ')'); }
function drawDlg(){ const pg = dlg.pages[dlg.p]; R(4, 110, 232, 46, '#f8f4e8'); R(4, 110, 232, 2, '#2c3a6a'); R(4, 154, 232, 2, '#2c3a6a'); R(4, 110, 2, 46, '#2c3a6a'); R(234, 110, 2, 46, '#2c3a6a');
  if(dlg.who){ c.font = FONT(6); const w = c.measureText(dlg.who).width + 10; R(8, 101, w, 11, '#2c3a6a'); c.fillStyle = '#ffd23f'; c.fillText(dlg.who, 13, 109); }
  c.font = FONT(7); c.fillStyle = dlg.who ? '#222' : '#2c3a6a'; let left = Math.floor(dlg.n);
  pg.forEach((ln, i) => { c.fillText(ln.slice(0, Math.max(0, left)), 11, 123 + i * 12); left -= ln.length + 1; });
  if(dlg.n >= pg.join(' ').length && Math.floor(t * 3) % 2){ c.fillStyle = '#d23a3a'; c.fillText('▼', 224, 152); } }
function drawChoice(){ c.font = FONT(6); const w = Math.max(...choice.opts.map(o => c.measureText(o).width)) + 22, h = choice.opts.length * 12 + 8, x = 236 - w, y = 108 - h;
  R(x, y, w, h, '#f8f4e8'); R(x, y, w, 2, '#2c3a6a'); choice.opts.forEach((o, i) => { c.fillStyle = '#222'; c.fillText((i === choice.i ? '▶ ' : '  ') + o, x + 6, y + 14 + i * 12); });
  if(choice.q){ R(4, 110, 232, 46, '#f8f4e8'); R(4, 110, 232, 2, '#2c3a6a'); c.font = FONT(7); c.fillStyle = '#2c3a6a'; wrapText(choice.q, 216).slice(0, 3).forEach((l, i) => c.fillText(l, 11, 123 + i * 12)); } }
function drawPause(){ const list = pause.list || PAUSE(); c.font = FONT(6); const w = 140, h = Math.min(150, list.length * 12 + 10), off = Math.max(0, pause.i - 10);
  R(236 - w, 4, w, h, '#f8f4e8'); R(236 - w, 4, w, 2, '#2c3a6a'); list.slice(off, off + 11).forEach(([l], i) => { c.fillStyle = '#222'; c.fillText((i + off === pause.i ? '▶' : ' ') + l, 236 - w + 6, 18 + i * 12); });
  if(pause.journal || !pause.list){ const m = mission(); R(4, 100, 232, 56, 'rgba(10,12,30,.9)'); c.fillStyle = '#ffd23f'; c.fillText('JOURNAL  ' + (m ? m.id + ' · ' + m.title.toUpperCase() : 'FREE ROAM'), 10, 112); c.fillStyle = '#fff'; wrapText(objective, 210).slice(0, 2).forEach((l, i) => c.fillText(l, 10, 126 + i * 11)); c.fillStyle = '#aaa'; c.fillText('DONE: ' + (st.done.join(' ') || '—'), 10, 150); } }
function drawTitle(){ const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#1a1440'); g.addColorStop(.6, '#7a2a4a'); g.addColorStop(1, '#f08a3a'); c.fillStyle = g; c.fillRect(0, 0, 240, 160);
  c.fillStyle = 'rgba(255,210,63,.8)'; c.beginPath(); c.arc(180, 92, 22, 0, Math.PI * 2); c.fill(); R(0, 112, 240, 48, '#151020');
  for(let i = 0; i < 12; i++){ const x = i * 22 + 4, h = 10 + (i * 7) % 18; R(x, 112 - h, 18, h, '#151020'); R(x + 3, 112 - h + 3, 10, 4, '#3a2a40'); R(x + 5, 112 - h + 4, 3, 2, i % 3 ? '#ffd970' : '#151020'); }
  c.textAlign = 'center'; c.font = FONT(14); c.fillStyle = '#000'; c.fillText('BACK IN', 121, 31); c.fillText('THE 80s', 121, 51); c.fillStyle = '#fff'; c.fillText('BACK IN', 120, 30); c.fillText('THE 80s', 120, 50);
  c.font = FONT(7); c.fillStyle = '#ffd23f'; c.fillText('THE GAME', 120, 64); c.font = FONT(5); c.fillStyle = '#fff'; c.fillText('BELLEVILLE, ILLINOIS · SUMMER 1984', 120, 76);
  titleOpts().forEach(([l], i) => { c.font = FONT(7); c.fillStyle = i === menuI ? '#ffd23f' : '#fff'; c.fillText((i === menuI ? '▶ ' : '') + l, 120, 128 + i * 12); });
  c.font = FONT(4); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText('DRAFT #1 · EXPERIMENTAL · M01–M14', 120, 156); c.textAlign = 'left'; }

let last = performance.now();
function frame(now){ const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); draw(); requestAnimationFrame(frame); }
function boot(){ document.fonts.load(FONT(8)).finally(() => requestAnimationFrame(frame)); }
