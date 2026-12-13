/* YOUFL '27 — 3D world: field, stadium bowl, crowd, lights, goalposts, player models.
   Units: 1 = 1 yard. Field runs along X (-60..60 incl. end zones), width along Z (-26.65..26.65). */
import * as THREE from 'three';

export const FIELD = { half:50, ez:10, w:53.33 };

export function makeRenderer(mount){
  const r = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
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

export function buildWorld(scene, renderer, home, away){
  scene.background = new THREE.Color('#05070d'); scene.fog = new THREE.Fog('#05070d', 160, 420);
  // sky dome with a faint gradient
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false,
    vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 v;void main(){float h=max(v.y,0.);gl_FragColor=vec4(mix(vec3(.09,.1,.18),vec3(.01,.015,.04),pow(h,.5)),1.);}' }));
  scene.add(sky);
  // lights
  scene.add(new THREE.HemisphereLight('#dfe8ff', '#1b2a16', .55));
  const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(-40, 90, 50); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left:-75, right:75, top:45, bottom:-45, near:10, far:220 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005;
  scene.add(sun);
  // field + surrounding turf
  const surround = new THREE.Mesh(new THREE.PlaneGeometry(150, 80), new THREE.MeshStandardMaterial({ color:'#2a6b2e', roughness:1 }));
  surround.rotation.x = -Math.PI / 2; surround.position.y = -.02; surround.receiveShadow = true; scene.add(surround);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(120, FIELD.w), new THREE.MeshStandardMaterial({ map:fieldTexture(home, away, renderer), roughness:.92 }));
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  // bowl
  const prof = []; for(let i = 0; i <= 16; i++){ const t = i / 16; prof.push(new THREE.Vector2(1.02 + t * .62, 1.2 + t * 30 + (i > 8 ? 4 : 0))); }
  prof.unshift(new THREE.Vector2(1.0, 0), new THREE.Vector2(1.02, 1.2));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), new THREE.MeshStandardMaterial({ color:'#2a2f3a', roughness:.9, side:THREE.DoubleSide }));
  bowl.scale.set(80, 1, 46); bowl.receiveShadow = true; scene.add(bowl);
  // crowd: instanced fans on the bowl
  const N = 9000, fan = new THREE.BoxGeometry(.5, .9, .4), fm = new THREE.MeshLambertMaterial();
  const crowd = new THREE.InstancedMesh(fan, fm, N), m4 = new THREE.Matrix4(), col = new THREE.Color();
  const pal = [home.color, home.color, home.color2 || '#fff', away.color, '#222', '#ddd', '#c33', '#335'];
  for(let i = 0; i < N; i++){
    const a = Math.random() * Math.PI * 2, t = Math.random(), r = 1.06 + t * .56, y = 1.6 + t * 30 + (t > .5 ? 4 : 0);
    m4.makeRotationY(-a + Math.PI / 2); m4.setPosition(Math.cos(a) * r * 80, y + .45, Math.sin(a) * r * 46); crowd.setMatrixAt(i, m4);
    crowd.setColorAt(i, col.set(pal[Math.floor(Math.random() * pal.length)]).offsetHSL(0, 0, (Math.random() - .5) * .2));
  }
  scene.add(crowd);
  // light towers
  const towerMat = new THREE.MeshStandardMaterial({ color:'#666', metalness:.6, roughness:.4 }), panel = new THREE.MeshBasicMaterial({ color:'#fffbe8' });
  for(const [x, z] of [[-70, -48], [70, -48], [-70, 48], [70, 48]]){
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.6, .9, 55, 8), towerMat); pole.position.set(x * 1.15, 27, z * 1.15); scene.add(pole);
    const p = new THREE.Mesh(new THREE.BoxGeometry(12, 6, .6), panel); p.position.set(x * 1.15, 56, z * 1.15); p.lookAt(0, 0, 0); scene.add(p);
    const glow = new THREE.PointLight('#fff4d6', 300, 220, 1.6); glow.position.copy(p.position); scene.add(glow);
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
  return { los, fdl, jumbo:{ canvas:jc, tex:jt } };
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
/* team uniforms: home = team color jersey, away = white jersey; both built from color, color2 and accent */
const lum = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
export function uniform(t, home){
  const c = t.color, c2 = t.color2 || '#ffffff', ac = t.accent || c2;
  const trim = ac.toLowerCase() === c.toLowerCase() ? c2 : ac;
  return home
    ? { jersey:c, num:c2, outline:trim, sleeve:[c2, trim], pants:lum(c2) > .55 ? c2 : '#d9d4c7', pStripe:[c, trim], helmet:c, hStripe:c2, mask:lum(c) > .5 ? '#222222' : '#d4d4d4', socks:c, sockBand:c2 }
    : { jersey:'#f4f4f4', num:c, outline:trim.toLowerCase() === '#ffffff' ? c2 : trim, sleeve:[c, trim], pants:c, pStripe:[c2, trim], helmet:c, hStripe:c2, mask:lum(c) > .5 ? '#222222' : '#d4d4d4', socks:c, sockBand:'#f4f4f4' };
}
export function numberTex(num, fg, bg, outline){
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.font = '900 86px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if(outline && outline.toLowerCase() !== bg.toLowerCase()){ g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = outline; g.strokeText(num, 64, 70); }
  g.fillStyle = fg; g.fillText(num, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ugeo = { sleeve:new THREE.CylinderGeometry(.13, .12, .24, 10), band:new THREE.CylinderGeometry(.132, .132, .035, 10), hStripe:new THREE.TorusGeometry(.214, .022, 4, 20, Math.PI),
  pStripe:new THREE.BoxGeometry(.03, .5, .02), sock:new THREE.CylinderGeometry(.115, .1, .26, 8), sockBand:new THREE.CylinderGeometry(.118, .118, .04, 8) };
export function makePlayer(team, num, isHome){
  const U = uniform(team, isHome);
  const G = new THREE.Group(), MC = {}, m = c => MC[c] || (MC[c] = new THREE.MeshStandardMaterial({ color:c, roughness:.6 }));
  const pants = m(U.pants), jm = m(U.jersey), sk = new THREE.MeshStandardMaterial({ color:skin[Math.floor(Math.random() * skin.length)], roughness:.6 });
  const legs = [], arms = [];
  for(const s of [-1, 1]){
    const hip = new THREE.Group(); hip.position.set(0, .95, s * .14);
    const leg = new THREE.Mesh(geo.leg, pants); leg.position.y = -.3; leg.scale.y = .72; hip.add(leg);
    U.pStripe.forEach((c, i) => { const st = new THREE.Mesh(ugeo.pStripe, m(c)); st.position.set(i ? .028 : -.028, -.28, s * .128); hip.add(st); });
    const sock = new THREE.Mesh(ugeo.sock, m(U.socks)); sock.position.y = -.6; hip.add(sock);
    const sb = new THREE.Mesh(ugeo.sockBand, m(U.sockBand)); sb.position.y = -.53; hip.add(sb);
    const shoe = new THREE.Mesh(geo.shoe, m('#111')); shoe.position.set(.06, -.72, 0); hip.add(shoe);
    G.add(hip); legs.push(hip);
    const sh = new THREE.Group(); sh.position.set(0, 1.55, s * .42);
    const arm = new THREE.Mesh(geo.arm, sk); arm.position.y = -.28; sh.add(arm);
    const sl = new THREE.Mesh(ugeo.sleeve, jm); sl.position.y = -.1; sh.add(sl);
    U.sleeve.forEach((c, i) => { const b = new THREE.Mesh(ugeo.band, m(c)); b.position.y = -.17 + i * .045; sh.add(b); });
    G.add(sh); arms.push(sh);
  }
  const torso = new THREE.Mesh(geo.torso, jm); torso.position.y = 1.32; G.add(torso);
  const pads = new THREE.Mesh(geo.pads, jm); pads.position.y = 1.6; pads.rotation.y = Math.PI / 2; G.add(pads);
  const nm = new THREE.MeshBasicMaterial({ map:numberTex(num, U.num, U.jersey, U.outline) });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42), nm); back.position.set(-.31, 1.38, 0); back.rotation.y = -Math.PI / 2; G.add(back);
  const front = back.clone(); front.position.x = .31; front.rotation.y = Math.PI / 2; G.add(front);
  const helmet = new THREE.Mesh(geo.helmet, new THREE.MeshStandardMaterial({ color:U.helmet, roughness:.25, metalness:.3 })); helmet.position.y = 1.93; G.add(helmet);
  const hs = new THREE.Mesh(ugeo.hStripe, m(U.hStripe)); hs.position.y = 1.93; G.add(hs);
  const dm = decal(team);
  for(const s of [-1, 1]){ const d = new THREE.Mesh(geo.decal, dm); d.position.set(-.02, 1.95, s * .215); d.rotation.y = s > 0 ? 0 : Math.PI; G.add(d); }
  const mask = new THREE.Mesh(geo.mask, m(U.mask)); mask.position.set(.17, 1.88, 0); mask.rotation.set(0, Math.PI / 2, Math.PI / 2); G.add(mask);
  G.traverse(o => { if(o.isMesh) o.castShadow = true; });
  G.userData = { legs, arms, phase:Math.random() * 6 };
  G.scale.setScalar(.92);
  return G;
}
export function animatePlayer(G, speed, dt, crouch){
  const u = G.userData; u.phase += dt * (4 + speed * 1.2);
  const a = Math.min(1, speed / 6) * .9, s = Math.sin(u.phase) * a;
  u.legs[0].rotation.z = s; u.legs[1].rotation.z = -s; u.arms[0].rotation.z = -s * .8; u.arms[1].rotation.z = s * .8;
  G.position.y = crouch ? -.25 : Math.abs(Math.cos(u.phase)) * .05 * a;
}
export function makeBall(){ const b = new THREE.Mesh(geo.ball, new THREE.MeshStandardMaterial({ color:'#7a3b16', roughness:.7 })); b.castShadow = true; return b; }
export function drawJumbo(j, lines, logos){
  const g = j.canvas.getContext('2d'); g.fillStyle = '#050810'; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#facc15'; g.font = '900 54px Arial Black, Arial'; g.textAlign = 'center'; g.fillText("YOUFL '27", 512, 80);
  g.fillStyle = '#fff'; g.font = '800 72px Arial Black, Arial'; lines.forEach((l, i) => g.fillText(l, 512, 200 + i * 110));
  (logos || []).forEach((u, i) => { const im = img(u); if(im.naturalWidth){ const w = 150, h = w * im.naturalHeight / im.naturalWidth; g.drawImage(im, i ? 1024 - 20 - w : 20, 330 - h / 2, w, h); } else im.addEventListener('load', () => drawJumbo(j, lines, logos), { once:true }); });
  j.tex.needsUpdate = true;
}
