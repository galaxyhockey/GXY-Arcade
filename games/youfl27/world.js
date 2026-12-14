/* YOUFL '27 — 3D world: field, stadium bowl, crowd, lights, goalposts, player models.
   Units: 1 = 1 yard. Field runs along X (-60..60 incl. end zones), width along Z (-26.65..26.65). */
import * as THREE from 'three';
import { TEAMS } from './teams.js';

export const FIELD = { half:50, ez:10, w:53.33 };

/* graphics quality: 'low' for Chromebooks / weak machines, auto-detected unless the player picks one */
const weak = /CrOS/.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
export const GFX = { pick:localStorage.y27_gfx || 'auto' }; GFX.low = GFX.pick === 'low' || (GFX.pick === 'auto' && weak);
GFX.ratio = GFX.low ? Math.min(devicePixelRatio, 1) * .8 : Math.min(devicePixelRatio, 2);
export function makeRenderer(mount){
  const r = new THREE.WebGLRenderer({ antialias:!GFX.low, powerPreference:'high-performance' });
  r.setPixelRatio(GFX.ratio); r.setSize(innerWidth, innerHeight);
  r.shadowMap.enabled = !GFX.low; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  mount.appendChild(r.domElement); return r;
}

export const LOGO = t => `../assets/logos/icons/${t.logo}.png`, LEAGUE = '../assets/logos/youfl.png';
const IMG = {}; export function img(u){ if(!IMG[u]){ IMG[u] = new Image(); IMG[u].src = u; } return IMG[u]; }
const onLoad = (ims, fn) => Promise.all(ims.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))).then(fn);
/* ---------- field texture (drawn once per game: end zones use the teams' colors) ---------- */
function fieldTexture(home, away, renderer){
  const W = 4096, H = 1820, px = W / 120, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  for(let i = 0; i < 24; i++){ g.fillStyle = i % 2 ? '#2f7a34' : '#357f39'; g.fillRect(i * 5 * px, 0, 5 * px + 1, H); }
  // grass noise
  const noise = g.getImageData(0, 0, W, H), d = noise.data;
  for(let i = 0; i < d.length; i += 4){ const n = (Math.random() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n * .6; }
  g.putImageData(noise, 0, 0);
  const ez = (x, t) => { g.fillStyle = t.color; g.globalAlpha = .92; g.fillRect(x, 0, 10 * px, H); g.globalAlpha = 1;
    g.save(); g.translate(x + 5 * px, H / 2); g.rotate(x < W / 2 ? -Math.PI / 2 : Math.PI / 2); g.fillStyle = t.color2 || '#fff'; g.font = `900 ${H * .16}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((t.name || t.city).toUpperCase(), 0, 0); g.restore(); };
  ez(0, away); ez(110 * px, home);
  g.strokeStyle = '#fff'; g.lineWidth = px * .22;
  for(let y = 0; y <= 100; y += 5){ const x = (10 + y) * px; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  g.lineWidth = px * .35; g.strokeRect(0, 0, W, H);
  g.fillStyle = '#fff';
  for(let y = 1; y < 100; y++){ if(y % 5 === 0) continue; const x = (10 + y) * px;
    for(const zz of [0, H - px, H / 2 - 3.08 * px - px * .5, H / 2 + 3.08 * px - px * .5]) g.fillRect(x - px * .08, zz, px * .16, px); }
  g.font = `bold ${px * 2}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for(let y = 10; y < 100; y += 10){ const n = y <= 50 ? y : 100 - y, x = (10 + y) * px;
    g.save(); g.translate(x, H * .16); g.rotate(Math.PI); g.fillText(String(n).split('').join(' '), 0, 0); g.restore(); g.fillText(String(n).split('').join(' '), x, H * .84); }
  // midfield logo
  g.globalAlpha = .85; g.fillStyle = home.color; g.beginPath(); g.arc(W / 2, H / 2, px * 5, 0, 7); g.fill(); g.globalAlpha = 1;
  g.fillStyle = home.color2 || '#fff'; g.font = `900 ${px * 3.4}px Arial Black, Arial`; g.fillText(home.abbr, W / 2, H / 2);
  const t = new THREE.CanvasTexture(c);
  // team logo at midfield, league logo at both 25s, small team logos in the end zones (drawn once the images load)
  const hl = img(LOGO(home)), al = img(LOGO(away)), lg = img(LEAGUE);
  onLoad([hl, al, lg], () => {
    const put = (im, x, y, w, rot) => { if(!im.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth; g.save(); g.translate(x, y); g.rotate(rot || 0); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
    g.fillStyle = '#357f39'; g.globalAlpha = 1; g.beginPath(); g.arc(W / 2, H / 2, px * 5.2, 0, 7); g.fillStyle = '#2f7a34'; g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = px * .22; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
    put(hl, W / 2, H / 2, px * 13);
    for(const y of [25, 75]) put(lg, (10 + y) * px, H / 2, px * 6, y < 50 ? -Math.PI / 2 : Math.PI / 2);
    for(const [im, x, r] of [[al, 5 * px, -Math.PI / 2], [hl, 115 * px, Math.PI / 2]]) for(const s of [-1, 1]) put(im, x, H / 2 + s * H * .36, px * 5.5, r);
    t.needsUpdate = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}

export function buildWorld(scene, renderer, home, away, env = {}){
  const st = env.st || { name:'Stadium', roof:'open', shape:'bowl' }, c = env.cond || { time:'night', weather:'clear' }, tm = c.time;
  const hor = new THREE.Color(), top = new THREE.Color();
  scene.fog = new THREE.Fog(hor.clone(), 160, 460);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, GFX.low ? 16 : 32, GFX.low ? 8 : 16), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false,
    uniforms:{ a:{ value:hor }, b:{ value:top } },
    vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 a;uniform vec3 b;varying vec3 v;void main(){float h=max(v.y,0.);gl_FragColor=vec4(mix(a,b,pow(h,.45)),1.);}' }));
  scene.add(sky);
  const hemi = new THREE.HemisphereLight('#dfe8ff', '#1b2a16', 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left:-75, right:75, top:45, bottom:-45, near:10, far:260 }); sun.shadow.mapSize.set(GFX.low ? 512 : 2048, GFX.low ? 512 : 2048); sun.shadow.bias = -.0005;
  scene.add(sun);
  const glows = [], towerPanels = [];
  let snowPlane = null, precip = null;
  /* sky, fog, lights, light towers and precipitation for a time of day + weather; called again when conditions change mid-game */
  function setLook(cc){
    const tm = cc.time, w = cc.weather, gray = w === 'rain' || w === 'snow' || w === 'fog';
    const SK = { day:['#5b8fd6', '#cfe3f5'], dusk:['#2a2452', '#f08a4b'], night:['#020409', '#171a2e'], indoor:['#111318', '#1d2029'] }[tm];
    top.set(SK[0]); hor.set(SK[1]); if(gray && tm !== 'night'){ top.lerp(new THREE.Color('#5d6470'), .7); hor.lerp(new THREE.Color('#9aa1ab'), .7); }
    scene.background = hor.clone(); scene.fog.color.copy(hor); scene.fog.near = w === 'fog' ? 40 : 160; scene.fog.far = w === 'fog' ? 190 : w === 'snow' || w === 'rain' ? 320 : 460;
    const L = { day:[1.0, 3.2, '#fff6e6', [-40, 110, 50]], dusk:[.55, 1.9, '#ffb07a', [-120, 30, 40]], night:[.4, .9, '#cfd8ff', [-40, 90, 50]], indoor:[.6, 1.2, '#ffffff', [0, 90, 20]] }[tm];
    hemi.intensity = L[0] * (gray ? .8 : 1) * (GFX.low && tm !== 'day' ? 1.8 : 1);
    sun.color.set(L[2]); sun.intensity = L[1] * (gray ? .55 : 1); sun.position.set(...L[3]);
    glows.forEach(g => g.intensity = tm === 'night' ? 340 : tm === 'dusk' ? 160 : 0);
    towerPanels.forEach(p => p.material.color.set(tm === 'day' ? '#c9ccd2' : '#fffbe8'));
    if(precip){ precip.set(w); }
  }
  setLook(c);
  // field + surrounding turf
  const turf = st.roof === 'dome' ? '#2f7a37' : '#2a6b2e';
  const surround = new THREE.Mesh(new THREE.PlaneGeometry(150, 80), new THREE.MeshStandardMaterial({ color:turf, roughness:1 }));
  surround.rotation.x = -Math.PI / 2; surround.position.y = -.02; surround.receiveShadow = true; scene.add(surround);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(120, FIELD.w), new THREE.MeshStandardMaterial({ map:fieldTexture(home, away, renderer), roughness:.92 }));
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  if(!c.indoor){ snowPlane = new THREE.Mesh(new THREE.PlaneGeometry(150, 80), new THREE.MeshStandardMaterial({ color:'#f4f7fb', transparent:true, opacity:c.weather === 'snow' ? .42 : 0, roughness:1, depthWrite:false }));
    snowPlane.rotation.x = -Math.PI / 2; snowPlane.position.y = .01; snowPlane.visible = c.weather === 'snow'; scene.add(snowPlane); }
  // seating bowl, shaped per stadium (horseshoe leaves one end open)
  const seat = new THREE.Color(home.color).lerp(new THREE.Color('#1c2028'), .55);
  const open = st.shape === 'horseshoe', gap = open ? .55 : 0, ph0 = Math.PI / 2 + gap, phL = Math.PI * 2 - gap * 2;
  const decks = st.shape === 'twodeck' ? [[0, .45, 0], [.55, 1, 5]] : st.shape === 'single' ? [[0, .7, 0]] : [[0, 1, 0]];
  const bowlMat = new THREE.MeshStandardMaterial({ color:seat, roughness:.9, side:THREE.DoubleSide });
  for(const [t0, t1, lift] of decks){ const prof = [];
    for(let i = 0; i <= 12; i++){ const t = t0 + (t1 - t0) * i / 12; prof.push(new THREE.Vector2(1.02 + t * .62 + (lift ? .04 : 0), 1.2 + t * 30 + lift)); }
    if(t0 === 0) prof.unshift(new THREE.Vector2(1.0, 0), new THREE.Vector2(1.02, 1.2));
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 96, ph0, phL), bowlMat); bowl.scale.set(80, 1, 46); bowl.receiveShadow = true; scene.add(bowl); }
  // crowd in home colors
  const tMax = decks[decks.length - 1][1], N = Math.round(9000 * (tMax < 1 ? .75 : 1) * (GFX.low ? .3 : 1)), fan = new THREE.BoxGeometry(.5, .9, .4), fm = new THREE.MeshLambertMaterial();
  const crowd = new THREE.InstancedMesh(fan, fm, N), m4 = new THREE.Matrix4(), col = new THREE.Color();
  const pal = [home.color, home.color, home.color, home.color2 || '#fff', home.accent || '#fff', away.color, '#222', '#ddd'];
  for(let i = 0; i < N; i++){
    let a, t; do { a = Math.random() * Math.PI * 2; t = Math.random() * tMax; } while((open && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < gap + .05) || (decks.length > 1 && t > .45 && t < .55));
    const lift = decks.length > 1 && t >= .55 ? 5 : 0, r = 1.06 + t * .56 + (lift ? .04 : 0), y = 1.6 + t * 30 + lift;
    m4.makeRotationY(-a + Math.PI / 2); m4.setPosition(Math.cos(a) * r * 80, y + .45, Math.sin(a) * r * 46); crowd.setMatrixAt(i, m4);
    crowd.setColorAt(i, col.set(pal[Math.floor(Math.random() * pal.length)]).offsetHSL(0, 0, (Math.random() - .5) * .2));
  }
  scene.add(crowd);
  // ribbon board with the stadium name
  const rc = document.createElement('canvas'); rc.width = 2048; rc.height = 64; const rg = rc.getContext('2d');
  rg.fillStyle = home.color; rg.fillRect(0, 0, 2048, 64); rg.fillStyle = '#fff'; rg.font = '900 40px Arial Black, Arial'; rg.textBaseline = 'middle';
  for(let x = 20; x < 2048; x += 1024){ rg.fillText(st.name.toUpperCase(), x, 34); rg.fillText(`${home.city.toUpperCase()} ${home.name.toUpperCase()}`, x + 560, 34); }
  const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace; rt.wrapS = THREE.RepeatWrapping; rt.repeat.x = 3;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.6, 96, 1, true, ph0, phL), new THREE.MeshBasicMaterial({ map:rt, side:THREE.DoubleSide, toneMapped:false }));
  const rr = decks.length > 1 ? 1.02 + .5 * .62 : 1.02 + tMax * .62 + .02, ry = decks.length > 1 ? 1.2 + .5 * 30 + 2 : 1.2 + tMax * 30 + 1;
  ribbon.scale.set(80 * rr, 1, 46 * rr); ribbon.position.y = ry; scene.add(ribbon);
  // roof for domes / closed retractables; light towers for open-air
  if(c.indoor){ const roof = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color:'#cfd4dc', roughness:.8, side:THREE.BackSide }));
    roof.scale.set(80 * 1.75, 26, 46 * 1.75); roof.position.y = 34; scene.add(roof);
    if(!GFX.low) for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2, gl = new THREE.PointLight('#fffaf0', 260, 200, 1.6); gl.position.set(Math.cos(a) * 55, 52, Math.sin(a) * 32); scene.add(gl); }
  } else {
    const towerMat = new THREE.MeshStandardMaterial({ color:'#666', metalness:.6, roughness:.4 }), panel = new THREE.MeshBasicMaterial({ color:c.time === 'day' ? '#c9ccd2' : '#fffbe8' });
    for(const [x, z] of [[-70, -48], [70, -48], [-70, 48], [70, 48]]){
      if(open && x > 0) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.6, .9, 55, 8), towerMat); pole.position.set(x * 1.15, 27, z * 1.15); scene.add(pole);
      const p = new THREE.Mesh(new THREE.BoxGeometry(12, 6, .6), panel); p.position.set(x * 1.15, 56, z * 1.15); p.lookAt(0, 0, 0); scene.add(p);
      towerPanels.push(p); if(!GFX.low){ const glow = new THREE.PointLight('#fff4d6', c.time === 'night' ? 340 : c.time === 'dusk' ? 160 : 0, 220, 1.6); glow.position.copy(p.position); scene.add(glow); glows.push(glow); }
    }
    if(open){ const hill = new THREE.Mesh(new THREE.CylinderGeometry(60, 80, 10, 24, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color:'#3d5a33', roughness:1 })); hill.position.set(150, -2, 0); hill.rotation.y = -Math.PI / 2; scene.add(hill); }
  }
  // precipitation: one particle system per open stadium, switched between rain, snow and off
  let wx = null;
  if(!c.indoor){
    const n = Math.round(9000 * (GFX.low ? .3 : 1)), pos = new Float32Array(n * 3);
    for(let i = 0; i < n; i++){ pos[i * 3] = (Math.random() - .5) * 160; pos[i * 3 + 1] = Math.random() * 60; pos[i * 3 + 2] = (Math.random() - .5) * 100; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color:'#fff', size:.2, transparent:true, opacity:.8, depthWrite:false }), pts = new THREE.Points(g, mat);
    scene.add(pts); let kind = null, fall = 0;
    precip = { set(w){ kind = w === 'rain' || w === 'snow' ? w : null; pts.visible = !!kind; if(!kind) return;
      mat.color.set(kind === 'rain' ? '#aab8cc' : '#ffffff'); mat.size = kind === 'rain' ? .12 : .28; mat.opacity = kind === 'rain' ? .55 : .9; fall = kind === 'rain' ? 34 : 4;
      g.setDrawRange(0, kind === 'rain' ? n : Math.round(n * 2 / 3)); } };
    precip.set(c.weather);
    wx = dt => { if(!kind) return; const drift = (c.wind || 0) * .25 * (c.windDir || 1), a = g.attributes.position.array;
      for(let i = 0; i < a.length; i += 3){ a[i + 1] -= fall * dt; a[i] += (drift + (kind === 'snow' ? Math.sin(a[i + 1] + i) * .6 : 0)) * dt;
      if(a[i + 1] < 0){ a[i + 1] = 60; a[i] = (Math.random() - .5) * 160; } } g.attributes.position.needsUpdate = true; };
  }
  // jumbotron
  const jc = document.createElement('canvas'); jc.width = 1024; jc.height = 512;
  const jt = new THREE.CanvasTexture(jc); jt.colorSpace = THREE.SRGBColorSpace;
  const jumbo = new THREE.Mesh(new THREE.PlaneGeometry(36, 18), new THREE.MeshBasicMaterial({ map:jt }));
  jumbo.position.set(0, 44, -66); scene.add(jumbo);
  const back = new THREE.Mesh(new THREE.BoxGeometry(38, 20, 1.5), new THREE.MeshStandardMaterial({ color:'#111' })); back.position.set(0, 44, -66.9); scene.add(back);
  // goalposts
  const ypm = new THREE.MeshStandardMaterial({ color:'#ffd400', roughness:.4, emissive:'#332800' });
  for(const s of [-1, 1]){
    const x = s * 60, g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 3.33, 8), ypm); base.position.set(x + s * 1.5, 1.66, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, 1.6, 8), ypm); arm.rotation.z = Math.PI / 2; arm.position.set(x + s * .7, 3.33, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 6.17, 8), ypm); bar.rotation.x = Math.PI / 2; bar.position.set(x, 3.33, 0);
    g.add(base, arm, bar);
    for(const z of [-3.08, 3.08]){ const u = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 10, 8), ypm); u.position.set(x, 3.33 + 5, z); g.add(u); }
    g.traverse(o => o.castShadow = true); scene.add(g);
  }
  // scrimmage + first-down lines (broadcast style)
  const lineGeo = new THREE.PlaneGeometry(.35, FIELD.w);
  const los = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ color:'#3b82f6', transparent:true, opacity:.85, depthWrite:false }));
  const fdl = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ color:'#facc15', transparent:true, opacity:.9, depthWrite:false }));
  for(const l of [los, fdl]){ l.rotation.x = -Math.PI / 2; l.position.y = .03; scene.add(l); }
  const snow = v => { if(!snowPlane) return; snowPlane.visible = v > 0; snowPlane.material.opacity = v; };
  return { los, fdl, jumbo:{ canvas:jc, tex:jt }, update:wx, setLook:cc => { Object.assign(c, cc); setLook(c); }, snow };
}

/* ---------- player model ---------- */
const skin = ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#ffdbac', '#5c3a1e'];
const geo = {
  leg:new THREE.CapsuleGeometry(.13, .5, 4, 8), torso:new THREE.CapsuleGeometry(.3, .45, 4, 10), pads:new THREE.BoxGeometry(.85, .22, .45),
  arm:new THREE.CapsuleGeometry(.09, .42, 4, 8), helmet:new THREE.SphereGeometry(.21, 16, 12), decal:new THREE.PlaneGeometry(.26, .2), mask:new THREE.TorusGeometry(.13, .02, 6, 12, Math.PI),
  shoe:new THREE.BoxGeometry(.16, .1, .3), ball:new THREE.SphereGeometry(.14, 14, 10)
};
geo.ball.scale(1, 1, 1.7);
const DEC = {};
function decal(team){ const u = LOGO(team); if(!DEC[u]){ const tx = new THREE.TextureLoader().load(u); tx.colorSpace = THREE.SRGBColorSpace; DEC[u] = new THREE.MeshBasicMaterial({ map:tx, transparent:true, alphaTest:.3 }); } return DEC[u]; }
/* ---------- team uniforms ----------
   Every franchise gets its own kit: body design, sleeve pattern, collar, number font, helmet stripe, pants and socks
   are picked from the team's index with different strides, so no two teams match. Home = team color, away = white. */
const lum = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
const near = (a, b) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.abs((x >> 16) - (y >> 16)) + Math.abs((x >> 8 & 255) - (y >> 8 & 255)) + Math.abs((x & 255) - (y & 255)) < 90; };
const FONTS = [['900', 'Arial Black, Arial', 0], ['400', 'Impact, Haettenschweiler, sans-serif', 0], ['900', 'Georgia, serif', 0], ['900', 'Trebuchet MS, Arial', -.18]];
export const KITS = [['home', 'Home'], ['away', 'Away'], ['alt', 'Alternate'], ['throw', 'Throwback'], ['rush', 'Color Rush'], ['rift', 'Nexus Rift']];
const mix = (a, b, t) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = s => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t); return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };
export function uniform(t, home){
  const set = home === true ? 'home' : home === false ? 'away' : home || 'home', U = baseUniform(t, set !== 'away'), c = t.color, c2 = t.color2 || '#ffffff', i = U.i;
  if(set === 'alt'){ const dark = lum(c) < .25 ? mix(c2, '#000000', .55) : mix(c, '#000000', .5); Object.assign(U, { base:dark, main:near(c2, dark) ? '#ffffff' : c2, second:c, helmet:lum(c) > .35 ? '#151515' : mix(c2, '#000000', .15),
    pantsColor:dark, mask:'#151515', body:(i + 2) % 5, hStripe:(i + 1) % 5, sleeve:(i + 3) % 6 }); }
  if(set === 'throw'){ const old = mix(c, '#c9b48a', .28); Object.assign(U, { base:old, main:'#f3ead2', second:mix(c2, '#c9b48a', .3), helmet:mix(c2 === '#ffffff' ? c : c2, '#c9b48a', .25),
    pantsColor:'#e6dcc2', mask:'#8f8f8f', font:FONTS[2], body:0, sleeve:1, collar:0, hStripe:1, socks:2, pants:2 }); }
  if(set === 'rush'){ Object.assign(U, { base:c, main:near(c2, c) ? '#ffffff' : c2, second:near(c2, c) ? '#ffffff' : c2, helmet:c, pantsColor:c, mask:near(c2, c) ? '#ffffff' : c2, body:4, collar:1, socks:0 }); }
  if(set === 'rift'){ Object.assign(U, { base:'#14092b', main:'#c084fc', second:'#22d3ee', helmet:'#1b0f3a', pantsColor:'#14092b', mask:'#22d3ee', body:(i + 1) % 5, hStripe:3, sleeve:2 }); }
  U.set = set; return U;
}
function baseUniform(t, home){
  const i = Math.max(0, TEAMS.findIndex(x => x.abbr === t.abbr)), c = t.color, c2 = t.color2 || '#ffffff';
  const base = home ? c : '#f5f5f2', main = home ? (near(c2, c) ? '#ffffff' : c2) : c;
  const pick = [t.accent, c2, home ? '#ffffff' : '#111111', '#111111', '#ffffff'].find(x => x && !near(x, base) && !near(x, main)) || '#111111';
  return { i, base, main, second:pick, helmet:c, team:t,
    body:i % 5, sleeve:(i * 7 + 1) % 6, collar:(i * 5 + 2) % 3, font:FONTS[(i * 3 + 1) % 4], hStripe:(i * 3 + 2) % 5, pants:(i * 5 + 3) % 4, socks:(i * 7) % 3,
    pantsColor:home ? (lum(c2) > .55 ? c2 : (i % 2 ? '#d9d4c7' : c2)) : (i % 3 === 0 ? '#f5f5f2' : c),
    mask:[lum(c) > .5 ? '#1f1f1f' : '#d4d4d4', c2, '#1f1f1f', '#9ca3af'][i % 4] };
}
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
function numText(g, n, x, y, h, U, wide){
  const [wt, fam, sk] = U.font; g.save(); g.translate(x, y); g.transform(1, 0, sk, 1, 0, 0); g.scale(wide || 1, 1);
  g.font = `${wt} ${h}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = h * .2; g.strokeStyle = U.second; g.strokeText(n, 0, 0);          // outer outline
  g.lineWidth = h * .09; g.strokeStyle = U.base === U.main ? U.second : U.base; g.strokeText(n, 0, 0);   // gap ring
  g.fillStyle = U.main; g.fillText(n, 0, 0); g.restore();
}
/* jersey wraps the torso: canvas x = around the body (front center 256, back center 768, sides 0/512), canvas top = shoulders */
export function jerseyCanvas(U, num, name){
  const [c, g] = cv(1024, 512), W = 1024, H = 512, M = U.main, S2 = U.second;
  g.fillStyle = U.base; g.fillRect(0, 0, W, H);
  // subtle mesh texture
  g.globalAlpha = .06; g.fillStyle = '#000'; for(let y = 0; y < H; y += 6) for(let x = (y / 6 % 2) * 3; x < W; x += 6) g.fillRect(x, y, 2, 2); g.globalAlpha = 1;
  if(U.body === 1) for(const x of [0, 512, 1024]){ g.fillStyle = M; g.fillRect(x - 46, 40, 92, H); g.fillStyle = S2; g.fillRect(x - 52, 40, 6, H); g.fillRect(x + 46, 40, 6, H); }   // side panels
  if(U.body === 2){ g.fillStyle = M; g.fillRect(0, 0, W, 78); g.fillStyle = S2; g.fillRect(0, 78, W, 8); }                                                  // shoulder yoke
  if(U.body === 3){ g.fillStyle = M; for(const x of [0, 512, 1024]){ g.beginPath(); g.ellipse(x, 0, 130, 70, 0, 0, 7); g.fill(); } g.strokeStyle = S2; g.lineWidth = 6; for(const x of [0, 512, 1024]){ g.beginPath(); g.ellipse(x, 0, 134, 74, 0, 0, Math.PI); g.stroke(); } }  // shoulder caps
  if(U.body === 4){ const gr = g.createLinearGradient(0, H * .55, 0, H); gr.addColorStop(0, U.base); gr.addColorStop(1, M); g.fillStyle = gr; g.fillRect(0, H * .55, W, H * .45);   // fade + chest stripe
    g.fillStyle = S2; g.fillRect(0, 150, W, 10); g.fillStyle = M; g.fillRect(0, 162, W, 5); }
  // collar
  g.fillStyle = M; g.fillRect(0, 0, W, 12); g.fillStyle = S2; g.fillRect(0, 12, W, 4);
  g.fillStyle = M; g.beginPath();
  if(U.collar === 0){ g.moveTo(196, 0); g.lineTo(316, 0); g.lineTo(256, 92); }                         // V-neck
  else if(U.collar === 1){ g.ellipse(256, 0, 66, 44, 0, 0, Math.PI); }                                  // crew neck
  else { g.moveTo(206, 0); g.lineTo(306, 0); g.lineTo(272, 70); g.lineTo(256, 58); g.lineTo(240, 70); }  // notched V
  g.fill(); g.fillStyle = S2; g.beginPath();
  if(U.collar === 0){ g.moveTo(212, 0); g.lineTo(300, 0); g.lineTo(256, 70); } else if(U.collar === 1) g.ellipse(256, 0, 54, 34, 0, 0, Math.PI); else { g.moveTo(220, 0); g.lineTo(292, 0); g.lineTo(264, 52); g.lineTo(256, 44); g.lineTo(248, 52); }
  g.fill(); g.fillStyle = U.base; g.beginPath();
  if(U.collar === 0){ g.moveTo(224, 0); g.lineTo(288, 0); g.lineTo(256, 52); } else if(U.collar === 1) g.ellipse(256, 0, 44, 26, 0, 0, Math.PI); else { g.moveTo(230, 0); g.lineTo(282, 0); g.lineTo(256, 34); }
  g.fill();
  // league shield under the collar
  g.save(); g.translate(256, U.collar === 1 ? 62 : 108); g.fillStyle = '#0b1f4d'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-13, -14); g.lineTo(13, -14); g.lineTo(13, 2); g.quadraticCurveTo(13, 12, 0, 18); g.quadraticCurveTo(-13, 12, -13, 2); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#c8102e'; g.fillRect(-13, -14, 26, 7); g.fillStyle = '#fff'; g.font = '900 8px Arial'; g.textAlign = 'center'; g.fillText('YOUFL', 0, 4); g.restore();
  // back: nameplate + number; front: number
  const nm = (name || '').split(' ').pop().toUpperCase();
  g.font = `800 40px ${U.font[1]}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = M; g.fillText(nm, 768, 74);
  numText(g, String(num), 256, 290, 220, U, num > 9 ? .78 : 1); numText(g, String(num), 768, 300, 240, U, num > 9 ? .8 : 1);
  return c;
}
function sleeveCanvas(U, num){
  const [c, g] = cv(256, 128), M = U.main, S2 = U.second; g.fillStyle = U.base; g.fillRect(0, 0, 256, 128);
  const band = (y, h, col) => { g.fillStyle = col; g.fillRect(0, y, 256, h); };
  if(U.sleeve === 0){ band(86, 9, M); band(98, 7, S2); band(108, 9, M); }                 // three stripes
  if(U.sleeve === 1){ band(78, 16, M); band(100, 16, M); }                                // two thick
  if(U.sleeve === 2){ band(100, 28, M); band(96, 4, S2); }                                // cuff band
  if(U.sleeve === 3){ g.strokeStyle = M; g.lineWidth = 9; for(const y of [80, 100]){ g.beginPath(); for(let x = 0; x <= 256; x += 32) g.lineTo(x, y + (x / 32 % 2 ? 14 : 0)); g.stroke(); } }  // chevrons
  if(U.sleeve === 4){ band(84, 26, M); band(80, 4, S2); band(110, 4, S2); }              // wide band with piping
  if(U.sleeve === 5){ band(0, 30, M); band(30, 5, S2); band(108, 8, S2); }               // shoulder cap + thin cuff
  // TV numbers on the outer side of each arm (u = 0 and u = 0.5)
  const U2 = { ...U, font:U.font }; for(const x of [0, 128, 256]) numText(g, String(num), x, U.sleeve === 5 ? 64 : 44, 40, U2, num > 9 ? .7 : 1);
  return c;
}
function helmetCanvas(U){
  const [c, g] = cv(512, 256), M = U.main === U.helmet ? U.second : (near(U.team.color2 || '#fff', U.helmet) ? U.second : (U.team.color2 || '#fff')), S2 = U.second;
  g.fillStyle = U.helmet; g.fillRect(0, 0, 512, 256);
  const stripe = (w, col, off) => { g.fillStyle = col; for(const x of [256, 0, 512]) for(const o of off) g.fillRect(x + o - w / 2, 0, w, 150); };
  if(U.hStripe === 1) stripe(22, M, [0]);
  if(U.hStripe === 2){ stripe(14, M, [0]); stripe(7, S2, [-16, 16]); }
  if(U.hStripe === 3) stripe(10, M, [-12, 12]);
  if(U.hStripe === 4){ stripe(40, M, [0]); stripe(6, S2, [-23, 23]); }
  return c;
}
/* full uniform illustration (helmet, jersey, pants, socks, cleats) for menus, drawn from the same kit spec as the 3D players */
let PV = 0;
export function kitPreview(t, home, num, name){
  const U = uniform(t, home), id = 'k' + (PV++), M = U.main, S2 = U.second, B = U.base;
  const [fw, ff, fsk] = U.font, n = String(num), nx = n.length > 1 ? .82 : 1;
  const body = 'M78 34 C96 46 144 46 162 34 L206 50 Q222 56 228 72 L240 124 L200 136 L194 112 L196 262 Q120 274 44 262 L46 112 L40 136 L0 124 L12 72 Q18 56 34 50 Z';
  const sleeves = 'M46 112 L40 136 L0 124 L12 72 Q18 56 34 50 L50 46 L52 100 Z M194 112 L200 136 L240 124 L228 72 Q222 56 206 50 L190 46 L188 100 Z';
  // sleeve stripes run parallel to the cuff (cuff edges: (0,124)-(40,136) and (200,136)-(240,124))
  const cuff = (d, w, c) => `<path d="M${-2} ${124 - d} L${42} ${136 - d}" stroke="${c}" stroke-width="${w}"/><path d="M${198} ${136 - d} L${242} ${124 - d}" stroke="${c}" stroke-width="${w}"/>`;
  const sl = [
    cuff(14, 5, M) + cuff(21, 4, S2) + cuff(28, 5, M),
    cuff(12, 8, M) + cuff(26, 8, M),
    cuff(5, 12, M) + cuff(13, 3, S2),
    `<path d="M4 98 L22 110 L42 100 M4 84 L22 96 L42 86" fill="none" stroke="${M}" stroke-width="6"/><path d="M236 98 L218 110 L198 100 M236 84 L218 96 L198 86" fill="none" stroke="${M}" stroke-width="6"/>`,
    cuff(14, 14, M) + cuff(6, 3, S2) + cuff(22, 3, S2),
    `<path d="M12 72 Q18 56 34 50 L50 46 L52 76 Z M228 72 Q222 56 206 50 L190 46 L188 76 Z" fill="${M}"/><path d="M12 74 L52 78 M228 74 L188 78" stroke="${S2}" stroke-width="3"/>` + cuff(6, 4, S2)][U.sleeve];
  const bd = [
    '',
    `<path d="M46 112 L62 112 L64 262 L44 262 Z M194 112 L178 112 L176 262 L196 262 Z" fill="${M}"/><path d="M62 112 L64 262 M178 112 L176 262" stroke="${S2}" stroke-width="3"/>`,
    `<path d="M0 30 L240 30 L240 92 Q120 104 0 92 Z" fill="${M}"/><path d="M0 92 Q120 104 240 92" fill="none" stroke="${S2}" stroke-width="4"/>`,
    `<path d="M34 50 L78 34 C70 60 60 80 52 96 L14 74 Z M206 50 L162 34 C170 60 180 80 188 96 L226 74 Z" fill="${M}"/><path d="M78 34 C70 60 60 80 52 96 M162 34 C170 60 180 80 188 96" fill="none" stroke="${S2}" stroke-width="3"/>`,
    `<rect x="0" y="182" width="240" height="90" fill="url(#${id}f)"/><path d="M40 92 L200 92" stroke="${S2}" stroke-width="5"/><path d="M40 99 L200 99" stroke="${M}" stroke-width="3"/>`][U.body];
  const col = [
    `<path d="M78 34 C96 46 144 46 162 34 L120 92 Z" fill="${M}"/><path d="M90 38 L120 78 L150 38" fill="none" stroke="${S2}" stroke-width="4"/><path d="M98 40 L120 68 L142 40 Z" fill="${B}"/>`,
    `<path d="M80 34 C92 62 148 62 160 34" fill="none" stroke="${M}" stroke-width="10"/><path d="M80 34 C92 62 148 62 160 34" fill="none" stroke="${S2}" stroke-width="3"/>`,
    `<path d="M80 34 C96 46 144 46 160 34 L134 78 L120 70 L106 78 Z" fill="${M}"/><path d="M94 38 L110 70 L120 64 L130 70 L146 38" fill="none" stroke="${S2}" stroke-width="3.5"/><path d="M102 40 L120 58 L138 40 Z" fill="${B}"/>`][U.collar];
  const numT = (y, size) => `<g transform="translate(120 ${y}) skewX(${fsk * -57}) scale(${nx} 1)"><text text-anchor="middle" dominant-baseline="central" font-family="${ff}" font-weight="${fw}" font-size="${size}" fill="${M}" stroke="${S2}" stroke-width="${size * .16}" paint-order="stroke" stroke-linejoin="round">${n}</text>
    <text text-anchor="middle" dominant-baseline="central" font-family="${ff}" font-weight="${fw}" font-size="${size}" fill="${M}" stroke="${B === M ? S2 : B}" stroke-width="${size * .06}" paint-order="stroke" stroke-linejoin="round">${n}</text></g>`;
  const shade = `<path d="${body}" fill="url(#${id}s)"/><path d="M70 150 Q84 200 72 252 M170 150 Q158 196 168 250 M104 230 Q120 240 136 230" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/>
    <path d="M52 100 L50 50 M188 100 L190 50" stroke="#000" stroke-opacity=".18" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  const shield = `<g transform="translate(120 ${U.collar === 1 ? 70 : 100})"><path d="M-8 -9 L8 -9 L8 1 Q8 8 0 11 Q-8 8 -8 1Z" fill="#0b1f4d" stroke="#fff" stroke-width="1.5"/><rect x="-8" y="-9" width="16" height="4" fill="#c8102e"/></g>`;
  const jersey = (back) => `<svg viewBox="-4 20 248 260" class="jy"><defs><clipPath id="${id}c${back}"><path d="${body}"/></clipPath>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
      <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M}" stop-opacity="0"/><stop offset="1" stop-color="${M}"/></linearGradient></defs>
    <g clip-path="url(#${id}c${back})"><path d="${body}" fill="${B}"/>${bd}<path d="${sleeves}" fill="none"/>${sl}
      ${back ? `<path d="M80 34 C96 42 144 42 160 34" fill="none" stroke="${M}" stroke-width="8"/><text x="120" y="74" text-anchor="middle" font-family="${ff}" font-weight="800" font-size="18" fill="${M}" letter-spacing="1.5">${(name || '').split(' ').pop().toUpperCase()}</text>${numT(168, 104)}`
        : `${col}${shield}${numT(172, 96)}`}
      <g transform="translate(20 96) rotate(16)"><text text-anchor="middle" font-family="${ff}" font-weight="${fw}" font-size="20" fill="${M}" stroke="${S2}" stroke-width="3" paint-order="stroke">${n}</text></g>
      <g transform="translate(220 96) rotate(-16)"><text text-anchor="middle" font-family="${ff}" font-weight="${fw}" font-size="20" fill="${M}" stroke="${S2}" stroke-width="3" paint-order="stroke">${n}</text></g>
      ${shade}</g><path d="${body}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="2.5"/></svg>`;
  const hs = [[], [[0, 16, M]], [[0, 10, M], [-13, 5, S2], [13, 5, S2]], [[-9, 8, M], [9, 8, M]], [[0, 26, M], [-15, 4, S2], [15, 4, S2]]][U.hStripe];
  const shell = 'M30 116 C18 52 68 14 128 14 C178 16 208 50 208 94 C208 108 200 116 188 116 L166 116 L158 106 L148 112 L150 142 C150 152 142 158 132 158 L94 158 C74 158 62 150 56 138 Z';
  const helmet = `<svg viewBox="0 0 240 175" class="hm"><defs><clipPath id="${id}h"><path d="${shell}"/></clipPath>
      <radialGradient id="${id}hg" cx=".38" cy=".25" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
    <g clip-path="url(#${id}h)"><rect width="240" height="175" fill="${U.helmet}"/>${hs.map(([o, w, c]) => `<path d="M14 ${84 + o} C50 ${14 + o} 150 ${-6 + o} 214 ${58 + o}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('')}
      <image href="${LOGO(t)}" x="44" y="46" width="88" height="68" preserveAspectRatio="xMidYMid meet"/>
      <path d="M56 138 C80 128 130 128 150 132" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2"/><rect width="240" height="175" fill="url(#${id}hg)"/></g>
    <path d="${shell}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="2.5"/>
    <ellipse cx="124" cy="108" rx="8" ry="10" fill="#1f2937" stroke="#9ca3af" stroke-width="2"/>
    <path d="M150 142 L182 160" stroke="#e5e7eb" stroke-width="5" stroke-linecap="round"/><rect x="176" y="152" width="22" height="14" rx="6" fill="#f5f5f5" stroke="#000" stroke-opacity=".4"/>
    <g fill="none" stroke="${U.mask}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><path d="M166 74 C216 76 230 100 228 128 C226 152 208 166 176 166"/><path d="M178 100 L230 102"/><path d="M170 126 L228 128"/><path d="M204 98 C206 120 206 140 202 162"/><path d="M166 74 L166 116"/></g>
    <g fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.5"><path d="M166 74 C216 76 230 100 228 128 C226 152 208 166 176 166"/></g></svg>`;
  const P = U.pantsColor, ps = [[], [[-7, 4, M], [0, 3, S2], [7, 4, M]], [[-5, 6, M], [5, 6, M]], [[0, 9, S2]]][U.pants].map(([o, w, c]) => [o, w, c === P ? S2 : c]);
  const sockC = U.pants % 2 ? M : B === '#f5f5f2' ? U.helmet : B, sb = U.socks === 0 ? S2 : M;
  const lower = `<svg viewBox="0 0 200 250" class="lw"><defs><linearGradient id="${id}p" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
    <path d="M30 8 L170 8 L176 120 L112 126 L100 52 L88 126 L24 120 Z" fill="${P}"/>${ps.map(([o, w, c]) => `<path d="M${30 + o} 10 L${26 + o} 118 M${170 - o} 10 L${174 - o} 118" stroke="${c}" stroke-width="${w}"/>`).join('')}
    <rect x="30" y="8" width="140" height="11" fill="${U.i % 2 ? '#111' : M}"/><rect x="92" y="9" width="16" height="9" rx="2" fill="#d4d4d4" stroke="#000" stroke-opacity=".4"/><path d="M50 96 Q60 104 74 100 M126 100 Q140 104 150 96" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2"/><path d="M30 8 L170 8 L176 120 L112 126 L100 52 L88 126 L24 120 Z" fill="url(#${id}p)" stroke="#000" stroke-opacity=".5" stroke-width="2.5"/>
    ${[[30, 86], [114, 170]].map(([a, b]) => `<path d="M${a} 128 L${b} 128 L${b - 6} 214 L${a + 6} 214 Z" fill="${sockC}" stroke="#000" stroke-opacity=".4" stroke-width="2"/><rect x="${a + 2}" y="${U.socks === 2 ? 146 : 152}" width="${b - a - 4}" height="7" fill="${sb}"/>${U.socks === 2 ? `<rect x="${a + 3}" y="162" width="${b - a - 6}" height="7" fill="${sb}"/>` : ''}
      <path d="M${a + 2} 214 L${b + 8} 214 Q${b + 14} 234 ${b + 4} 240 L${a} 240 Q${a - 6} 226 ${a + 2} 214Z" fill="${U.i % 3 ? '#111' : '#f5f5f2'}" stroke="#000" stroke-opacity=".6" stroke-width="2"/>`).join('')}</svg>`;
  return `<div class="kit">${helmet}${jersey(0)}${lower}</div><div class="kit back">${jersey(1)}</div>`;
}
const ugeo = { torso:new THREE.CylinderGeometry(.33, .27, .72, 20), sleeve:new THREE.CylinderGeometry(.135, .118, .3, 14), hStripe:null,
  pStripe:new THREE.BoxGeometry(.03, .52, .02), sock:new THREE.CylinderGeometry(.115, .1, .26, 10), sockBand:new THREE.CylinderGeometry(.118, .118, .035, 10) };
const KIT = {};
function kit(team, isHome){
  const k = team.abbr + isHome; if(KIT[k]) return KIT[k];
  const U = uniform(team, isHome), m = c => new THREE.MeshStandardMaterial({ color:c, roughness:.65 });
  const helmTex = tex(helmetCanvas(U));
  return KIT[k] = { U, base:m(U.base), pants:m(U.pantsColor), socks:m(U.pants % 2 ? U.main : U.base === '#f5f5f2' ? U.helmet : U.base), sockBand:m(U.socks === 0 ? U.second : U.main),
    helmet:new THREE.MeshStandardMaterial({ map:helmTex, roughness:[.2, .5, .25, .3, .55][U.i % 5], metalness:[.35, .05, .3, .5, .05][U.i % 5] }), mask:m(U.mask), shoe:m(U.i % 3 ? '#111111' : '#f5f5f2'),
    pStripes:[[], [U.main, U.second, U.main], [U.main, U.main], [U.second]][U.pants].map(c => m(c === U.pantsColor ? U.second : c)), mats:{} };
}
const NUMMAT = {};
export function makePlayer(team, num, isHome, name){
  const K = kit(team, isHome), U = K.U;
  const G = new THREE.Group(), sk = new THREE.MeshStandardMaterial({ color:skin[Math.floor(Math.random() * skin.length)], roughness:.6 });
  const key = team.abbr + isHome + num + (name || '');
  const jm = NUMMAT[key] || (NUMMAT[key] = new THREE.MeshStandardMaterial({ map:tex(jerseyCanvas(U, num, name)), roughness:.7 }));
  const sm = NUMMAT[key + 's'] || (NUMMAT[key + 's'] = new THREE.MeshStandardMaterial({ map:tex(sleeveCanvas(U, num)), roughness:.7 }));
  const glove = K.glove || (K.glove = new THREE.MeshStandardMaterial({ color:U.i % 2 ? U.main : '#161616', roughness:.5 }));
  const legs = [], knees = [], arms = [], elbows = [];
  const body = new THREE.Group(); body.position.y = .95; G.add(body);
  const pelvis = new THREE.Mesh(g2.pelvis, K.pants); pelvis.position.y = .02; pelvis.scale.set(1, .7, 1.25); body.add(pelvis);
  for(const s of [-1, 1]){
    const hip = new THREE.Group(); hip.position.set(0, .95, s * .14);
    const thigh = new THREE.Mesh(g2.thigh, K.pants); thigh.position.y = -.22; hip.add(thigh);
    K.pStripes.forEach((mt, i, a) => { const st = new THREE.Mesh(ugeo.pStripe, mt); st.position.set((i - (a.length - 1) / 2) * .034, -.22, s * .14); st.scale.set(a.length === 1 ? 1.8 : 1, .8, 1); hip.add(st); });
    const knee = new THREE.Group(); knee.position.y = -.45; hip.add(knee);
    const kp = new THREE.Mesh(g2.kneePad, K.pants); kp.position.set(.05, 0, 0); knee.add(kp);
    const shin = new THREE.Mesh(g2.shin, K.socks); shin.position.y = -.21; knee.add(shin);
    for(let b = 0; b <= (U.socks === 2 ? 1 : 0); b++){ const sb = new THREE.Mesh(ugeo.sockBand, K.sockBand); sb.position.y = -.1 - b * .05; knee.add(sb); }
    const shoe = new THREE.Mesh(geo.shoe, K.shoe); shoe.position.set(.06, -.44, 0); knee.add(shoe);
    G.add(hip); legs.push(hip); knees.push(knee);
    const sh = new THREE.Group(); sh.position.set(0, .6, s * .4);
    const cap = new THREE.Mesh(g2.padCap, K.base); cap.position.y = .02; cap.scale.set(1, .7, 1); sh.add(cap);
    const up = new THREE.Mesh(g2.upper, sk); up.position.y = -.17; sh.add(up);
    const sl = new THREE.Mesh(ugeo.sleeve, sm); sl.position.y = -.09; sl.rotation.y = s > 0 ? 0 : Math.PI; sh.add(sl);
    const el = new THREE.Group(); el.position.y = -.34; sh.add(el);
    const fo = new THREE.Mesh(g2.fore, sk); fo.position.y = -.14; el.add(fo);
    const hand = new THREE.Mesh(g2.hand, glove); hand.position.y = -.31; hand.scale.set(1, 1.2, .8); el.add(hand);
    body.add(sh); arms.push(sh); elbows.push(el);
  }
  const torso = new THREE.Mesh(ugeo.torso, jm); torso.position.y = .35; body.add(torso);
  const pads = new THREE.Mesh(geo.pads, K.base); pads.position.y = .67; pads.rotation.y = Math.PI / 2; pads.scale.set(.95, .8, .95); body.add(pads);
  const neck = new THREE.Mesh(g2.neck, sk); neck.position.y = .82; body.add(neck);
  const head = new THREE.Group(); head.position.y = .98; body.add(head);
  const face = new THREE.Mesh(g2.face, sk); face.position.set(.06, -.03, 0); head.add(face);
  const helmet = new THREE.Mesh(geo.helmet, K.helmet); head.add(helmet);
  const dm = decal(team);
  for(const s of [-1, 1]){ const d = new THREE.Mesh(geo.decal, dm); d.position.set(-.02, .02, s * .215); d.rotation.y = s > 0 ? 0 : Math.PI; head.add(d); }
  const mask = new THREE.Mesh(geo.mask, K.mask); mask.position.set(.17, -.05, 0); mask.rotation.set(0, Math.PI / 2, Math.PI / 2); head.add(mask);
  const bar = new THREE.Mesh(g2.bar, K.mask); bar.position.set(.2, -.02, 0); bar.rotation.x = Math.PI / 2; head.add(bar);
  G.traverse(o => { if(o.isMesh) o.castShadow = true; });
  G.userData = { legs, knees, arms, elbows, body, head, phase:Math.random() * 6, pt:0, pose:'run' };
  G.scale.setScalar(.92);
  return G;
}
const g2 = { thigh:new THREE.CapsuleGeometry(.145, .28, 4, 10), shin:new THREE.CapsuleGeometry(.105, .28, 4, 8), kneePad:new THREE.SphereGeometry(.12, 10, 8),
  upper:new THREE.CapsuleGeometry(.1, .2, 4, 8), fore:new THREE.CapsuleGeometry(.085, .2, 4, 8), hand:new THREE.SphereGeometry(.075, 8, 6),
  neck:new THREE.CylinderGeometry(.1, .13, .16, 10), face:new THREE.SphereGeometry(.15, 12, 10), padCap:new THREE.SphereGeometry(.19, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  pelvis:new THREE.SphereGeometry(.26, 12, 8), bar:new THREE.CylinderGeometry(.015, .015, .3, 6) };
/* poses: run, carry, stance, throw, catch, dive, down, celebrate */
export function animatePlayer(G, speed, dt, pose = 'run'){
  const u = G.userData; if(!u.knees) return;
  if(u.pose !== pose){ u.pose = pose; u.pt = 0; } else u.pt += dt;
  u.phase += dt * (4 + speed * 1.25);
  const a = Math.min(1, speed / 6.5), s = Math.sin(u.phase) * a, c = Math.cos(u.phase), t = u.pt;
  let lean = .12 + a * .28, legs = [s * .95, -s * .95], knees = [.15 + Math.max(0, c) * 1.3 * a, .15 + Math.max(0, -c) * 1.3 * a],
    arms = [-s * .9, s * .9], elb = [.5 + a * .9, .5 + a * .9], y = Math.abs(c) * .06 * a, head = -lean * .6;
  switch(pose){
    case 'carry': arms[1] = .35; elb[1] = 2.1; break;                                   // ball tucked high and tight
    case 'stance': lean = 1.05; legs = [.85, .55]; knees = [1.3, 1.1]; arms = [1.2, .3]; elb = [.2, .5]; y = -.3; head = -.9; break;
    case 'throw': { const k = t < .18 ? 0 : Math.min(1, (t - .18) / .14); arms[1] = -2.5 + k * 3.7; elb[1] = 1.4 - k * 1.2; arms[0] = .9 - k * .6; elb[0] = .9; lean = .05 + k * .35; legs = [.35, -.25]; knees = [.3, .2]; break; }
    case 'catch': arms = [2.55, 2.55]; elb = [.35, .35]; lean = .05; head = .35; y += .08; break;
    case 'dive': lean = 1.35; arms = [2.7, 2.7]; elb = [.1, .1]; legs = [-.6, -.9]; knees = [.3, .2]; y = .25; head = .9; break;
    case 'down': arms = [2.3, 2.0]; elb = [.6, .9]; legs = [-.1, .2]; knees = [.4, .7]; lean = 0; head = .4; y = 0; break;
    case 'celebrate': { const j = Math.abs(Math.sin(t * 7)); arms = [2.9 + Math.sin(t * 14) * .2, 2.9 - Math.sin(t * 14) * .2]; elb = [.2, .2]; lean = -.1; y = j * .35; legs = [.2 * j, -.2 * j]; knees = [.5 * j, .5 * j]; head = .3; break; }
  }
  const k = Math.min(1, dt * (pose === 'run' || pose === 'carry' ? 22 : 14)), L = (o, v) => o + (v - o) * k;
  for(let i = 0; i < 2; i++){ u.legs[i].rotation.z = L(u.legs[i].rotation.z, legs[i]); u.knees[i].rotation.z = L(u.knees[i].rotation.z, -knees[i]);
    u.arms[i].rotation.z = L(u.arms[i].rotation.z, arms[i]); u.elbows[i].rotation.z = L(u.elbows[i].rotation.z, elb[i]); }
  u.body.rotation.z = L(u.body.rotation.z, -lean); u.head.rotation.z = L(u.head.rotation.z, -head * .5);
  G.position.y = (pose === 'stance' ? Math.min(0, y) * .3 : y);
}
export function makeBall(){ const b = new THREE.Mesh(geo.ball, new THREE.MeshStandardMaterial({ color:'#7a3b16', roughness:.7 })); b.castShadow = true; return b; }
export function drawJumbo(j, lines, logos){
  const g = j.canvas.getContext('2d'); g.fillStyle = '#050810'; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#facc15'; g.font = '900 54px Arial Black, Arial'; g.textAlign = 'center'; g.fillText("YOUFL '27", 512, 80);
  g.fillStyle = '#fff'; g.font = '800 72px Arial Black, Arial'; lines.forEach((l, i) => g.fillText(l, 512, 200 + i * 110));
  (logos || []).forEach((u, i) => { const im = img(u); if(im.naturalWidth){ const w = 150, h = w * im.naturalHeight / im.naturalWidth; g.drawImage(im, i ? 1024 - 20 - w : 20, 330 - h / 2, w, h); } else im.addEventListener('load', () => drawJumbo(j, lines, logos), { once:true }); });
  j.tex.needsUpdate = true;
}
