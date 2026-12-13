// Gateway City Crime — city generation (roads, blocks, buildings, river, arch, props) + collision grid
import { THREE, G, P, ROAD, RIVER, BRIDGES, XR, ZR, region, rng, POI, POI_BLOCKS, vRoadExists, hSegExists } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TEX = './gcc/tex/';
export const W = { mats: {}, nightMats: [], wetMats: [], lamps: null, glow: null, nodes: [], edges: [], water: null };

// ---------- collision grid ----------
const CELL = 40, grid = new Map();
const ck = (cx, cz) => cx * 10007 + cz;
export function addBox(x0, z0, x1, z1, h = 30, tag) {
  const b = { x0, z0, x1, z1, h, tag };
  for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++)
    for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
      const k = ck(cx, cz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
    }
  return b;
}
export function boxesNear(x, z) { return grid.get(ck(Math.floor(x / CELL), Math.floor(z / CELL))) || []; }
// push circle out of boxes; returns normal of hit or null
export function collideCircle(pos, r) {
  let hitN = null;
  for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
    const list = grid.get(ck(Math.floor(pos.x / CELL) + ox, Math.floor(pos.z / CELL) + oz)); if (!list) continue;
    for (const b of list) {
      const nx = Math.max(b.x0, Math.min(pos.x, b.x1)), nz = Math.max(b.z0, Math.min(pos.z, b.z1));
      const dx = pos.x - nx, dz = pos.z - nz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = nx + dx / d * r; pos.z = nz + dz / d * r; hitN = { x: dx / d, z: dz / d }; }
        else { // centre inside: push out the shortest way
          const pen = [pos.x - b.x0, b.x1 - pos.x, pos.z - b.z0, b.z1 - pos.z], m = Math.min(...pen), i = pen.indexOf(m);
          if (i === 0) { pos.x = b.x0 - r; hitN = { x: -1, z: 0 }; } else if (i === 1) { pos.x = b.x1 + r; hitN = { x: 1, z: 0 }; }
          else if (i === 2) { pos.z = b.z0 - r; hitN = { x: 0, z: -1 }; } else { pos.z = b.z1 + r; hitN = { x: 0, z: 1 }; }
        }
      }
    }
  }
  return hitN;
}
export function inWater(x, z) {
  if (x < RIVER[0] - 1 || x > RIVER[1] + 1) return false;
  return !BRIDGES.some(bz => Math.abs(z - bz) < ROAD / 2 + 1);
}
// line of sight on the ground plane, coarse
export function los(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 8);
  for (let i = 1; i < n; i++) {
    const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
    for (const b of boxesNear(x, z)) if (b.h > 3 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false;
  }
  return true;
}

// ---------- facade textures ----------
function facadeTex(img, opts) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = e.height = S; const ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  if (img) { g.drawImage(img, 0, 0, S, S); g.fillStyle = opts.tint || 'rgba(0,0,0,0)'; g.fillRect(0, 0, S, S); }
  else { g.fillStyle = opts.wall; g.fillRect(0, 0, S, S); }
  const n = 4, cw = S / n, r = rng(opts.seed || 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (opts.glass) {
      const gr = g.createLinearGradient(x * cw, y * cw, x * cw + cw, y * cw + cw);
      gr.addColorStop(0, opts.glassA); gr.addColorStop(1, opts.glassB);
      g.fillStyle = gr; g.fillRect(x * cw + 2, y * cw + 6, cw - 4, cw - 10);
      g.fillStyle = opts.mullion; g.fillRect(x * cw, y * cw, cw, 6); g.fillRect(x * cw, y * cw, 3, cw);
      if (r() < .3) { const warm = r() < .6; ge.fillStyle = warm ? `hsl(${36 + r() * 12},${50 + r() * 30}%,${30 + r() * 25}%)` : `hsl(${195 + r() * 20},${20 + r() * 30}%,${35 + r() * 25}%)`; const sub = r() < .5; ge.fillRect(x * cw + 4 + (sub ? cw * .5 : 0), y * cw + 10, sub ? cw * .45 : cw - 8, cw - 20); }
    } else {
      const wx = x * cw + cw * .22, wy = y * cw + cw * .2, ww = cw * .56, wh = cw * .55;
      if (x === 0 && y === 0) continue; // keep a plain corner for roof UVs
      g.fillStyle = opts.frame; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, '#3a4a5a'); gr.addColorStop(1, '#10161e');
      g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(wx, wy, ww * .45, wh);
      if (r() < .35) { ge.fillStyle = `hsl(${30 + r() * 20},${60 + r() * 25}%,${30 + r() * 25}%)`; ge.fillRect(wx, wy, ww, wh); }
    }
  }
  if (opts.glass) { g.fillStyle = opts.mullion; g.fillRect(0, 0, cw, cw); }
  const t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e);
  for (const x of [t, te]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; }
  return { map: t, emissiveMap: te };
}

// Box with world-scaled UVs. tile = metres per texture repeat (w, h). Vertex colour tint.
function boxGeo(x, z, w, d, h, y0, tileW, tileH, col) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, pos = g.attributes.position, nor = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = nor.getX(i), ny = nor.getY(i);
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    if (Math.abs(ny) > .5) uv.setXY(i, .02, .98);
    else { const u = Math.abs(nx) > .5 ? pz : px; uv.setXY(i, (u + w * 2) / tileW, (py + h / 2) / tileH); }
  }
  g.translate(x, y0 + h / 2, z);
  const c = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
function plainGeo(geo, col) {
  const n = geo.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  // world-space planar UVs (3.5 m tiles) so ground textures don't stretch
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const ax = Math.abs(nor.getX(i)), az = Math.abs(nor.getZ(i)); const u = ax > .5 ? pos.getZ(i) : pos.getX(i), v = (ax > .5 || az > .5) ? pos.getY(i) : pos.getZ(i); uv[i * 2] = u / 3.5; uv[i * 2 + 1] = v / 3.5; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

export function signTexture(text, color = '#ff3d7f', bg = 'rgba(10,8,20,.85)') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 192);
  g.font = '900 110px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(1, 960 / g.measureText(text).width);
  g.save(); g.translate(512, 100); g.scale(w, 1);
  g.shadowColor = color; g.shadowBlur = 30; g.fillStyle = color; g.fillText(text, 0, 0); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = .55; g.fillText(text, 0, 0);
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function radialTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

// ---------- build ----------
export async function buildWorld(scene, onProgress) {
  const L = new THREE.TextureLoader();
  const ld = u => L.loadAsync(TEX + u).catch(() => null);
  const [asD, asN, brD, brN, coD, coN] = await Promise.all(['asphalt_02_d.jpg', 'asphalt_02_n.jpg', 'red_brick_03_d.jpg', 'red_brick_03_n.jpg', 'concrete_wall_008_d.jpg', 'concrete_wall_008_n.jpg'].map(ld));
  onProgress?.(.3);
  for (const t of [asD, asN, coD, coN, brD, brN]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  for (const t of [asD, coD, brD]) if (t) t.colorSpace = THREE.SRGBColorSpace;

  const X0 = XR[0] * P, X1 = XR[1] * P, Z0 = ZR[0] * P, Z1 = ZR[1] * P;
  const M = W.mats;
  // ground: asphalt everywhere (roads), blocks sit on top
  if (asD) { asD.repeat.set((X1 - X0 + 400) / 10, (Z1 - Z0 + 400) / 10); asN.repeat.copy(asD.repeat); }
  M.road = new THREE.MeshStandardMaterial({ map: asD, normalMap: asN, normalScale: new THREE.Vector2(.6, .6), roughness: .92, color: 0x8a8a8e });
  W.wetMats.push(M.road);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + 400, Z1 - Z0 + 400), M.road);
  ground.rotation.x = -Math.PI / 2; ground.position.set((X0 + X1) / 2, 0, (Z0 + Z1) / 2); ground.receiveShadow = true; scene.add(ground);
  // outskirts grass ring
  const grassM = new THREE.MeshStandardMaterial({ color: 0x3d5a2a, roughness: 1 });
  const far = new THREE.Mesh(new THREE.RingGeometry(1400, 6000, 32), grassM); far.rotation.x = -Math.PI / 2; far.position.set(-120, -.05, 0); scene.add(far);

  if (coD) { coD.repeat.set(1, 1); }
  M.walk = new THREE.MeshStandardMaterial({ map: coD, normalMap: coN, roughness: .85, color: 0xb8b4ac, vertexColors: true });
  W.wetMats.push(M.walk);
  M.grass = new THREE.MeshStandardMaterial({ color: 0x4e7a34, roughness: 1, vertexColors: true });

  const fac = {
    glassBlue: facadeTex(null, { glass: 1, glassA: '#6f8fb0', glassB: '#1d2d45', mullion: '#2b3036', seed: 3 }),
    glassTeal: facadeTex(null, { glass: 1, glassA: '#7fb3ad', glassB: '#163a3d', mullion: '#c9ccd0', seed: 9 }),
    brick: facadeTex(brD?.image, { frame: '#d9d2c3', seed: 5 }),
    brickDark: facadeTex(brD?.image, { frame: '#2a2522', tint: 'rgba(30,10,0,.35)', seed: 11 }),
    concrete: facadeTex(coD?.image, { frame: '#3b3f44', seed: 13 }),
    siding: facadeTex(null, { wall: '#d8d2c4', frame: '#fafafa', seed: 17 }),
    metal: facadeTex(null, { wall: '#7d848a', frame: '#4a5056', seed: 19 }),
  };
  const facMat = (f, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.emissiveMap, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .8, vertexColors: true, ...extra });
    W.nightMats.push(m); return m;
  };
  M.glassBlue = facMat(fac.glassBlue, { metalness: .7, roughness: .12 });
  M.glassTeal = facMat(fac.glassTeal, { metalness: .6, roughness: .15 });
  M.brick = facMat(fac.brick, { normalMap: null });
  M.brickDark = facMat(fac.brickDark);
  M.concrete = facMat(fac.concrete);
  M.siding = facMat(fac.siding);
  M.metal = facMat(fac.metal, { metalness: .4, roughness: .5 });

  const geos = {}; const push = (k, g) => (geos[k] ||= []).push(g);
  const C = (h, s, l) => new THREE.Color().setHSL(h, s, l);
  const white = new THREE.Color(1, 1, 1);
  const trees = [], lamps = [], signs = [], parked = [];

  // block slabs + content
  for (let i = XR[0]; i < XR[1]; i++) for (let j = ZR[0]; j < ZR[1]; j++) {
    const x0 = i * P + ROAD / 2, x1 = (i + 1) * P - ROAD / 2, z0 = j * P + ROAD / 2, z1 = (j + 1) * P - ROAD / 2;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, bw = x1 - x0, bd = z1 - z0;
    // river blocks: banks only
    if (x1 > RIVER[0] && x0 < RIVER[1]) {
      const lx0 = Math.max(x0, RIVER[1]), lx1 = Math.min(x1, RIVER[0]);
      if (lx0 < x1) push('walk', plainGeo(new THREE.BoxGeometry(x1 - lx0, .3, bd).translate((lx0 + x1) / 2, .15, cz), white));
      if (lx1 > x0) push('walk', plainGeo(new THREE.BoxGeometry(lx1 - x0, .3, bd).translate((x0 + lx1) / 2, .15, cz), white));
      continue;
    }
    const reg = region(cx, cz), r = rng((i + 50) * 977 + (j + 50) * 131);
    const key = i + ',' + j, isPoi = POI_BLOCKS.has(key);
    // park blocks
    const park = !isPoi && ((reg === 'westend' && r() < .22) || (reg === 'downtown' && i === 1 && (j === 0 || j === 1)) || r() < .04);
    // riverfront arch park
    const archPark = i === 1 && j === -1;
    const slabCol = C(0, 0, .85 + r() * .15);
    if (park || archPark) {
      push('walk', plainGeo(new THREE.BoxGeometry(bw, .3, bd).translate(cx, .15, cz), slabCol));
      push('grass', plainGeo(new THREE.BoxGeometry(bw - 6, .34, bd - 6).translate(cx, .17, cz), C(.28, .4, .3 + r() * .08)));
      const nt = archPark ? 10 : 14;
      for (let t = 0; t < nt; t++) trees.push([x0 + 5 + r() * (bw - 10), z0 + 5 + r() * (bd - 10), .8 + r() * .6, reg]);
      if (reg === 'westend' && !archPark && r() < .5) { // pond
        W.ponds ||= []; W.ponds.push([cx, cz, 14 + r() * 6]);
      }
      continue;
    }
    push('walk', plainGeo(new THREE.BoxGeometry(bw, .3, bd).translate(cx, .15, cz), slabCol));
    // street lamps at corners
    lamps.push([x0 + 1, z0 + 1], [x1 - 1, z1 - 1]);
    if (r() < .5) lamps.push([x1 - 1, z0 + 1]);

    const bld = (bx, bz, w, d, h, style, col = white, y0 = .3) => {
      const tile = style.startsWith('glass') ? [16, 14] : style === 'siding' ? [12, 7] : [16, 14];
      push(style, boxGeo(bx, bz, w, d, h, y0, tile[0], tile[1], col));
      addBox(bx - w / 2, bz - d / 2, bx + w / 2, bz + d / 2, h + y0);
      // roof cap
      push('roof', plainGeo(new THREE.BoxGeometry(w + .6, .6, d + .6).translate(bx, y0 + h + .3, bz), C(0, 0, .25 + r() * .15)));
    };

    if (isPoi) {
      const poi = Object.values(POI).find(p => p.b[0] === i && p.b[1] === j);
      // venue building on the north half; open lot on the south half facing marker
      const style = { downtown: 'glassTeal', southside: 'brick', metro: 'brick', belleville: 'siding', westend: 'brickDark', north: 'metal', airport: 'concrete' }[reg] || 'concrete';
      let h = { downtown: 26, southside: 9, metro: 8, belleville: 7, westend: 14, north: 10, airport: 12 }[reg] || 9;
      if (poi.id === 'harbor') h = 150; if (poi.id === 'hotel') h = 60; if (poi.id === 'terminal') h = 16;
      if (poi.id === 'civic') { // plaza with fountain-ish centre
        push('grass', plainGeo(new THREE.CylinderGeometry(14, 14, .4, 32).translate(cx, .3, cz), C(.3, .4, .32)));
        trees.push([cx - 20, cz - 20, 1, reg], [cx + 20, cz - 20, 1, reg], [cx - 20, cz + 18, 1, reg], [cx + 20, cz + 18, 1, reg]);
        continue;
      }
      if (poi.id === 'meet' || poi.id.startsWith('lot')) { // parking lots
        for (let k = 0; k < 8; k++) parked.push([x0 + 8 + k * 6.5, z0 + 10, Math.PI / 2 * (r() < .5 ? 1 : -1)]);
        if (poi.id === 'lotC') bld(cx, z0 + 4, bw - 6, 6, 4, 'metal');
        lamps.push([cx, cz]);
        if (poi.sign) signs.push([poi.sign, cx, 8, z0 + 2, 0, 12]);
        continue;
      }
      const dep = bd * .55;
      bld(cx, z0 + 3 + dep / 2, bw - 6, dep, h, poi.id === 'harbor' ? 'glassBlue' : style);
      if (poi.sign) signs.push([poi.sign, cx, Math.min(h - 1.5, 6.5), z0 + 3 + dep + .35, 0, Math.min(bw - 10, 22)]);
      parked.push([x0 + 6, z1 - 10, 0], [x1 - 6, z1 - 12, Math.PI]);
      continue;
    }

    switch (reg) {
      case 'downtown': {
        const n = 1 + (r() * 3 | 0);
        if (n === 1) bld(cx, cz, bw - 8, bd - 8, 40 + r() * 120, r() < .5 ? 'glassBlue' : 'glassTeal');
        else if (n === 2) { const h1 = 30 + r() * 90; bld(cx - bw / 4, cz, bw / 2 - 5, bd - 10, h1, 'glassBlue'); bld(cx + bw / 4, cz, bw / 2 - 5, bd - 10, 20 + r() * 70, r() < .5 ? 'concrete' : 'glassTeal'); }
        else for (let q = 0; q < 4; q++) { const qx = q & 1 ? 1 : -1, qz = q & 2 ? 1 : -1; bld(cx + qx * bw / 4, cz + qz * bd / 4, bw / 2 - 6, bd / 2 - 6, 14 + r() * 50, pick3(r, ['glassBlue', 'concrete', 'brickDark'])); }
        break;
      }
      case 'southside': case 'metro': {
        // rowhouses along the perimeter
        const edge = (ax, az, bx, bz, nx, nz) => {
          const L = Math.hypot(bx - ax, bz - az); let s = 2;
          while (s < L - 8) {
            const w = 9 + r() * 6, dep = 12 + r() * 4, h = reg === 'metro' && r() < .5 ? 6.5 : 7 + (r() * 3 | 0) * 3.5;
            const t = (s + w / 2) / L, px = ax + (bx - ax) * t - nx * (dep / 2 + 2), pz = az + (bz - az) * t - nz * (dep / 2 + 2);
            const horiz = Math.abs(bx - ax) > 1;
            bld(px, pz, horiz ? w - .4 : dep, horiz ? dep : w - .4, h, r() < .35 ? 'brickDark' : r() < .2 && reg === 'metro' ? 'siding' : 'brick', C(.05, .2, .55 + r() * .45));
            s += w;
          }
        };
        edge(x0 + 16, z1, x1 - 16, z1, 0, 1); edge(x0 + 16, z0, x1 - 16, z0, 0, -1);
        edge(x0, z0 + 2, x0, z1 - 2, -1, 0); edge(x1, z0 + 2, x1, z1 - 2, 1, 0);
        for (let t = 0; t < 3; t++) trees.push([cx + (r() - .5) * 20, cz + (r() - .5) * 20, .7 + r() * .5, reg]);
        break;
      }
      case 'belleville': { // detached houses with yards
        for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) {
          const hx = x0 + 14 + a * (bw - 28), hz = z0 + 10 + b * ((bd - 20) / 2);
          bld(hx, hz, 11, 9, 6 + (r() < .3 ? 3 : 0), r() < .6 ? 'siding' : 'brick', C(r(), .25, .6 + r() * .35));
          push('roof', plainGeo(new THREE.ConeGeometry(8.4, 3.2, 4).rotateY(Math.PI / 4).scale(1, 1, .82).translate(hx, 9.9 + (0), hz), C(.02, .3, .2 + r() * .15)));
          if (r() < .7) trees.push([hx + (a ? -12 : 12), hz + (r() - .5) * 8, .8 + r() * .4, reg]);
          if (r() < .5) parked.push([hx + (a ? -9 : 9), hz + 6, Math.PI / 2]);
        }
        break;
      }
      case 'westend': {
        const n = 2 + (r() * 2 | 0);
        for (let q = 0; q < n; q++) { const qx = n === 2 ? (q ? 1 : -1) * bw / 4 : ((q % 2) ? 1 : -1) * bw / 4, qz = n === 2 ? 0 : (q < 2 ? -1 : 1) * bd / 4;
          bld(cx + qx, cz + qz, bw / 2 - 8, n === 2 ? bd - 16 : bd / 2 - 8, 12 + r() * 18, r() < .5 ? 'brickDark' : 'brick', C(.08, .15, .6 + r() * .4)); }
        for (let t = 0; t < 8; t++) { const e = r() * 4 | 0, u = r(); trees.push([e < 2 ? x0 + 3 + u * (bw - 6) : (e === 2 ? x0 + 3 : x1 - 3), e < 2 ? (e ? z1 - 3 : z0 + 3) : z0 + 3 + u * (bd - 6), .9 + r() * .5, reg]); }
        break;
      }
      case 'north': {
        bld(cx + (r() - .5) * 8, cz - 6, bw - 14, bd * .55, 8 + r() * 6, r() < .5 ? 'metal' : 'concrete');
        for (let k = 0; k < 4; k++) { // shipping containers
          const kx = x0 + 6 + k * 13, kz = z1 - 7, col = C(pick3(r, [0, .08, .55, .33]), .6, .35);
          push('roof', plainGeo(new THREE.BoxGeometry(12, 2.6, 2.5).translate(kx + 6, 1.6, kz), col)); addBox(kx, kz - 1.25, kx + 12, kz + 1.25, 3);
        }
        break;
      }
      case 'airport': {
        if (r() < .5) { bld(cx, cz, bw - 10, bd - 18, 14, 'metal'); }
        else { bld(cx, cz - 10, bw - 16, 20, 9, 'concrete'); for (let k = 0; k < 7; k++) parked.push([x0 + 8 + k * 7, z1 - 10, Math.PI / 2]); }
        break;
      }
    }
  }
  onProgress?.(.6);

  // merge + add meshes
  for (const k in geos) {
    const mat = M[k] || (M[k] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
    const g = mergeGeometries(geos[k].map(x => x.index ? x.toNonIndexed() : x), false);
    const m = new THREE.Mesh(g, mat); m.castShadow = k !== 'walk' && k !== 'grass'; m.receiveShadow = true; scene.add(m);
  }

  // lane markings: dashed yellow centre + white edge lines via instancing
  {
    const dash = new THREE.PlaneGeometry(.25, 3).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0xe8c25a, roughness: .6 });
    const pts = [];
    for (let i = XR[0]; i <= XR[1]; i++) if (vRoadExists(i)) for (let z = ZR[0] * P; z < ZR[1] * P; z += 6) if ((z % P + P) % P > ROAD && (z % P + P) % P < P - ROAD / 2 - 1) pts.push([i * P, z, 0]);
    for (let j = ZR[0]; j <= ZR[1]; j++) for (let i = XR[0]; i < XR[1]; i++) if (hSegExists(i, j)) for (let x = i * P + ROAD; x < (i + 1) * P - ROAD / 2; x += 6) pts.push([x, j * P, 1]);
    const im = new THREE.InstancedMesh(dash, mat, pts.length), o = new THREE.Object3D();
    pts.forEach((p, n) => { o.position.set(p[0], .03, p[1]); o.rotation.set(0, p[2] ? Math.PI / 2 : 0, 0); o.updateMatrix(); im.setMatrixAt(n, o.matrix); });
    im.receiveShadow = true; scene.add(im);
  }

  // river + bridges
  {
    const wm = new THREE.MeshStandardMaterial({ color: 0x2b3f3c, roughness: .08, metalness: .35, normalMap: asN, normalScale: new THREE.Vector2(.25, .25), transparent: true, opacity: .96 });
    if (asN) { W.waterNormal = asN.clone(); W.waterNormal.repeat.set(40, 160); W.waterNormal.needsUpdate = true; wm.normalMap = W.waterNormal; }
    const water = new THREE.Mesh(new THREE.PlaneGeometry(RIVER[1] - RIVER[0] + 4, 4000), wm); water.rotation.x = -Math.PI / 2; water.position.set((RIVER[0] + RIVER[1]) / 2, -1.6, 0); water.receiveShadow = true; scene.add(water); W.water = water;
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(RIVER[1] - RIVER[0] + 4, 4000), new THREE.MeshStandardMaterial({ color: 0x1a2220 })); bed.rotation.x = -Math.PI / 2; bed.position.set(water.position.x, -6, 0); scene.add(bed);
    // river walls
    for (const x of RIVER) { const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 6, 4000), M.walk); wall.position.set(x, -2.7, 0); scene.add(wall); }
    const steel = new THREE.MeshStandardMaterial({ color: 0x5b6b7a, metalness: .8, roughness: .35 });
    for (const bz of BRIDGES) {
      const L = RIVER[1] - RIVER[0] + 20, cxm = (RIVER[0] + RIVER[1]) / 2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(L, 1.2, ROAD + 4), M.road); deck.position.set(cxm, -.55, bz); deck.receiveShadow = true; scene.add(deck);
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(L, 1.1, .4), steel); rail.position.set(cxm, .55, bz + s * (ROAD / 2 + 1.6)); rail.castShadow = true; scene.add(rail);
        addBox(RIVER[0] - 10, bz + s * (ROAD / 2 + 1.6) - .3, RIVER[1] + 10, bz + s * (ROAD / 2 + 1.6) + .3, 1.2);
        // truss arches
        const curve = new THREE.CatmullRomCurve3([-1, -.6, -.2, .2, .6, 1].map(t => new THREE.Vector3(cxm + t * L / 2.2, 1 + 16 * (1 - t * t), bz + s * (ROAD / 2 + 1.8))));
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .6, 8), steel); tube.castShadow = true; scene.add(tube);
        for (let t = -.9; t <= .9; t += .15) { const h = 16 * (1 - t * t); const p = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, h), steel); p.position.set(cxm + t * L / 2.2, 1 + h / 2, bz + s * (ROAD / 2 + 1.8)); scene.add(p); }
      }
      for (let k = 0; k < 3; k++) { const pier = new THREE.Mesh(new THREE.BoxGeometry(4, 8, ROAD + 2), M.walk); pier.position.set(cxm + (k - 1) * 36, -5, bz); scene.add(pier); }
    }
    // block water for cars with boxes along both river walls except bridges
    for (const x of RIVER) {
      let zs = -2000; for (const bz of [...BRIDGES, 2000]) { const ze = bz === 2000 ? 2000 : bz - ROAD / 2 - .5; addBox(x - .5, zs, x + .5, ze, 1.5, 'riverwall'); zs = bz + ROAD / 2 + .5; }
    }
  }

  // The steel arch — landmark on the downtown riverfront
  {
    const pts = []; const H = 190, Wd = 95;
    for (let t = -1; t <= 1.0001; t += .05) { const x = t * Wd; pts.push(new THREE.Vector3(118, H - H * (Math.cosh(t * 2.2) - 1) / (Math.cosh(2.2) - 1), -120 + x)); }
    const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 3.2, 3, false),
      new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: .18 }));
    arch.castShadow = true; scene.add(arch); W.arch = arch;
    addBox(113, -120 - Wd - 5, 123, -120 - Wd + 5, 20); addBox(113, -120 + Wd - 5, 123, -120 + Wd + 5, 20);
  }

  // trees (instanced)
  {
    const trunkG = new THREE.CylinderGeometry(.25, .35, 3.2, 6).translate(0, 1.6, 0);
    const leafG = new THREE.IcosahedronGeometry(2.6, 1).translate(0, 4.6, 0);
    const trunk = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 }), trees.length);
    const leaf = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true }), trees.length);
    const o = new THREE.Object3D(), col = new THREE.Color();
    trees.forEach((t, n) => {
      o.position.set(t[0], .3, t[1]); o.scale.setScalar(t[2]); o.rotation.y = n; o.updateMatrix();
      trunk.setMatrixAt(n, o.matrix); leaf.setMatrixAt(n, o.matrix);
      col.setHSL(.22 + Math.sin(n) * .05, .45, .22 + (n % 5) * .02); leaf.setColorAt(n, col);
      addBox(t[0] - .4, t[1] - .4, t[0] + .4, t[1] + .4, 4, 'tree');
    });
    trunk.castShadow = leaf.castShadow = true; leaf.receiveShadow = true; scene.add(trunk, leaf); W.trees = leaf;
  }
  // ponds
  for (const [x, z, r] of W.ponds || []) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 32), W.water.material); p.rotation.x = -Math.PI / 2; p.position.set(x, .36, z); scene.add(p); }

  // street lamps (instanced) + night glow pools
  {
    const poleG = new THREE.CylinderGeometry(.12, .16, 7, 6).translate(0, 3.5, 0);
    const armG = new THREE.BoxGeometry(2.2, .14, .14).translate(1.1, 7, 0);
    const headG = new THREE.BoxGeometry(.8, .2, .4).translate(2.1, 6.9, 0);
    const pole = new THREE.InstancedMesh(mergeGeometries([poleG, armG]), new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: .6, roughness: .5 }), lamps.length);
    const headM = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffc77a, emissiveIntensity: 0 }); W.lampHead = headM;
    const head = new THREE.InstancedMesh(headG, headM, lamps.length);
    const glowM = new THREE.MeshBasicMaterial({ map: radialTex(), color: 0xffb56a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), glowM, lamps.length); W.glow = glowM;
    const o = new THREE.Object3D();
    lamps.forEach((l, n) => {
      const ang = Math.atan2(-(l[1] - Math.round(l[1] / P) * P), -(l[0] - Math.round(l[0] / P) * P)); // arm points toward the road
      o.position.set(l[0], .3, l[1]); o.rotation.set(0, -ang + Math.PI, 0); o.scale.setScalar(1); o.updateMatrix(); pole.setMatrixAt(n, o.matrix); head.setMatrixAt(n, o.matrix);
      o.position.set(l[0] + Math.cos(ang + Math.PI) * -2, .33, l[1] + Math.sin(ang + Math.PI) * -2); o.rotation.set(0, 0, 0); o.updateMatrix(); glow.setMatrixAt(n, o.matrix);
      addBox(l[0] - .2, l[1] - .2, l[0] + .2, l[1] + .2, 7, 'lamp');
    });
    pole.castShadow = true; scene.add(pole, head, glow);
  }

  // neon signs
  for (const [text, x, y, z, rot, w] of signs) {
    const hue = ['#ff3d7f', '#38e8ff', '#ffd23f', '#7cff6b', '#c06bff'][text.length % 5];
    const m = new THREE.MeshStandardMaterial({ map: signTexture(text, hue), emissive: 0xffffff, emissiveMap: null, emissiveIntensity: .25, roughness: .4 });
    m.emissiveMap = m.map; W.signMats ||= []; W.signMats.push(m);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 192 / 1024), m); s.position.set(x, y, z); s.rotation.y = rot; scene.add(s);
  }
  W.parked = parked;

  // road graph for traffic + GPS
  const nodeAt = {};
  for (let i = XR[0]; i <= XR[1]; i++) for (let j = ZR[0]; j <= ZR[1]; j++) {
    const v = vRoadExists(i), hL = i > XR[0] && hSegExists(i - 1, j), hR = i < XR[1] && hSegExists(i, j);
    if (v || hL || hR) { const n = { id: W.nodes.length, i, j, x: i * P, z: j * P, nb: [] }; W.nodes.push(n); nodeAt[i + ',' + j] = n; }
  }
  const link = (a, b) => { if (a && b) { a.nb.push(b); b.nb.push(a); } };
  for (const n of W.nodes) {
    if (vRoadExists(n.i)) link(n, n.j < ZR[1] ? nodeAt[n.i + ',' + (n.j + 1)] : null);
    if (n.i < XR[1] && hSegExists(n.i, n.j)) link(n, nodeAt[(n.i + 1) + ',' + n.j]);
  }
  W.nodeAt = nodeAt;
  onProgress?.(.9);
}
function pick3(r, a) { return a[(r() * a.length) | 0]; }

export function nearestNode(x, z) {
  let best = null, bd = 1e18;
  for (const n of W.nodes) { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = n; } }
  return best;
}
// BFS route on road graph → array of [x,z]
export function route(ax, az, bx, bz) {
  const s = nearestNode(ax, az), t = nearestNode(bx, bz); if (!s || !t) return [];
  const prev = new Map([[s, null]]), q = [s];
  while (q.length) { const n = q.shift(); if (n === t) break; for (const m of n.nb) if (!prev.has(m)) { prev.set(m, n); q.push(m); } }
  const out = []; let n = t; while (n) { out.unshift([n.x, n.z]); n = prev.get(n); }
  out.push([bx, bz]); return out;
}
