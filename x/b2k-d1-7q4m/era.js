// Back in the 2000s: The Game — "2004 Console" look. Renders the world the way a 2004 console game did:
// low internal resolution (448 lines) scaled up soft, a time-of-day colour filter, a PS2-style "radiosity" glow,
// speed trails in fast cars, a sun glare + lens flare, street-lamp coronas, a fine ordered dither and CRT-ish softness.
// Also the presentation of the era: chunky outlined HUD text, slide-in mission banners, PRESS START, a memory-card save icon,
// and a slow-motion crash camera. Settings > LOOK switches between 2004 CONSOLE, 2004 XBOX-STYLE (sharper, more bloom) and MODERN.
import * as E from './engine.js';
const { G, THREE } = E; const R = G.R, $ = id => document.getElementById(id);
const LOOKS = ['2004 CONSOLE', 'SHARP 2004', 'MODERN'];
G.look = localStorage.getItem('b2k_look') || '2004 CONSOLE';
/* time-of-day colour filter (display-space multiply + lift), glow strength and glow threshold */
const GRADE = {
  day:{ mul:[1.03, 1.0, .93], lift:[.012, .008, 0], sat:1.16, glow:.22, lim:.74 },
  after:{ mul:[1.1, .99, .84], lift:[.03, .015, 0], sat:1.22, glow:.32, lim:.64 },
  dusk:{ mul:[1.12, .9, .96], lift:[.04, .01, .03], sat:1.2, glow:.42, lim:.52 },
  night:{ mul:[.84, .95, 1.16], lift:[0, .01, .035], sat:1.08, glow:.55, lim:.4 },
  indoor:{ mul:[1.04, 1.0, .96], lift:[.01, .008, 0], sat:1.1, glow:.2, lim:.76 } };
const cur = { mul:new THREE.Vector3(1, 1, 1), lift:new THREE.Vector3(), sat:1.15, glow:.25, lim:.7 };

/* ---------- render targets ---------- */
const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type:THREE.HalfFloatType, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, depthBuffer:false, ...o });
let W = 0, H = 0, sceneRT, trailA, trailB, gA, gB;
function size(){
  const sharp = G.look === 'SHARP 2004', lines = sharp ? 540 : 448, h = Math.min(lines, innerHeight), w = Math.round(h * innerWidth / innerHeight);
  if(w === W && h === H) return; W = w; H = h; [sceneRT, trailA, trailB, gA, gB].forEach(t => t && t.dispose());
  sceneRT = mk(w, h, { depthBuffer:true, samples:sharp ? 4 : 0 }); sceneRT.depthTexture = new THREE.DepthTexture(w, h); sceneRT.depthTexture.type = THREE.UnsignedIntType;
  trailA = mk(w, h); trailB = mk(w, h); gA = mk(w >> 2, h >> 2); gB = mk(w >> 2, h >> 2);
}
/* ---------- shader passes ---------- */
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quadScene.add(quad);
const V = 'varying vec2 uv;void main(){uv=uv;gl_Position=vec4(position.xy,0.,1.);}'.replace('uv=uv', 'vUv=uv').replace('varying vec2 uv', 'varying vec2 vUv');
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader:V, fragmentShader:frag, uniforms, depthTest:false, depthWrite:false, toneMapped:false });
const LUM = 'float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}';
// bright pass: keep what is above the threshold (on a soft tone-mapped copy), offset up-left like the PS2 glow
const brightM = pass(`varying vec2 vUv;uniform sampler2D t;uniform float lim;${LUM}
void main(){vec3 c=texture2D(t,vUv+vec2(.004,-.006)).rgb;c=c/(1.+c);float l=lum(c);gl_FragColor=vec4(c*clamp((l-lim)*2.6,0.,1.),1.);}`, { t:{ value:null }, lim:{ value:.7 } });
const blurM = pass(`varying vec2 vUv;uniform sampler2D t;uniform vec2 d;
void main(){vec3 s=texture2D(t,vUv).rgb*.227;s+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316;s+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07;gl_FragColor=vec4(s,1.);}`, { t:{ value:null }, d:{ value:new THREE.Vector2() } });
// speed trails: blend this frame with a slightly zoomed copy of the last one
const trailM = pass(`varying vec2 vUv;uniform sampler2D t,prev;uniform float k,zoom;uniform vec2 wob;
void main(){vec3 c=texture2D(t,vUv).rgb;vec2 q=(vUv-.5)*(1.-zoom)+.5+wob;vec3 p=texture2D(prev,q).rgb;gl_FragColor=vec4(mix(c,p,k),1.);}`, { t:{ value:null }, prev:{ value:null }, k:{ value:0 }, zoom:{ value:0 }, wob:{ value:new THREE.Vector2() } });
// final: tone map, colour filter, glow, lens flare, chroma softness, dither, vignette
const finalM = new THREE.ShaderMaterial({ vertexShader:V, depthTest:false, depthWrite:false, toneMapped:true, uniforms:{
    t:{ value:null }, glow:{ value:null }, depth:{ value:null }, mul:{ value:cur.mul }, lift:{ value:cur.lift }, sat:{ value:1 }, gk:{ value:.25 }, res:{ value:new THREE.Vector2(640, 448) },
    sun:{ value:new THREE.Vector3(0, 0, -1) }, aspect:{ value:1 }, flare:{ value:0 }, ps2:{ value:1 }, time:{ value:0 }, flash:{ value:0 } },
  fragmentShader:`varying vec2 vUv;uniform sampler2D t,glow,depth;uniform vec3 mul,lift,sun;uniform float sat,gk,aspect,flare,ps2,time,flash;uniform vec2 res;${LUM}
float bayer(vec2 p){ivec2 i=ivec2(mod(p,4.));int b[16];b[0]=0;b[1]=8;b[2]=2;b[3]=10;b[4]=12;b[5]=4;b[6]=14;b[7]=6;b[8]=3;b[9]=11;b[10]=1;b[11]=9;b[12]=15;b[13]=7;b[14]=13;b[15]=5;return float(b[i.y*4+i.x])/16.-.47;}
vec3 ghost(vec2 p,vec2 c,float r,vec3 col){float d=length((p-c)*vec2(aspect,1.));return col*smoothstep(r,r*.55,d)*.5;}
void main(){
  vec3 c=texture2D(t,vUv).rgb;
  if(ps2>.5){vec2 px=vec2(1./res.x,0.);vec3 a=texture2D(t,vUv-px).rgb,b=texture2D(t,vUv+px).rgb;   // composite-video chroma bleed: luma sharp, colour soft
    float L=lum(c);vec3 ch=(a+b+c*2.)*.25;c=ch-vec3(lum(ch))+L;}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 o=gl_FragColor.rgb;
  o=mix(vec3(lum(o)),o,sat)*mul+lift;
  o+=texture2D(glow,vUv).rgb*gk;
  if(flare>0.){vec2 s=sun.xy*.5+.5;float vis=step(.9999,texture2D(depth,s).r)*flare;
    vec2 dv=(vUv-s)*vec2(aspect,1.);float d=length(dv);
    o+=vec3(1.,.92,.75)*(pow(max(0.,1.-d*1.3),6.)*.9+pow(max(0.,1.-d*.6),3.)*.18)*vis;                // glare
    float ray=pow(abs(cos(atan(dv.y,dv.x)*6.+time*.05)),40.)*max(0.,1.-d*2.2);o+=vec3(1.,.95,.8)*ray*.25*vis;
    vec2 ax=vec2(.5)-s;o+=(ghost(vUv,s+ax*.6,.05,vec3(.6,1.,.5))+ghost(vUv,s+ax*1.2,.09,vec3(.5,.6,1.))+ghost(vUv,s+ax*1.55,.03,vec3(1.,.7,.4))+ghost(vUv,s+ax*2.,.14,vec3(.4,.5,1.))*.6)*vis;}
  vec2 q=vUv-.5;o*=1.-dot(q,q)*.55;
  o+=flash;
  if(ps2>.5){o+=bayer(floor(vUv*res))/40.;o=floor(o*64.+.5)/64.;}else o+=bayer(gl_FragCoord.xy)/255.;
  gl_FragColor=vec4(o,1.);}`})
/* ---------- street lamp coronas: one point cloud, drawn after the world ---------- */
let corona = null;
function buildCoronas(){
  if(corona || !G.lampM || G.t < 2) return;
  // find every lamp bulb (24-vertex boxes using the shared lamp material), merged or not
  const pts = [], v = new THREE.Vector3(); G.scene.updateMatrixWorld(true);
  G.scene.traverse(o => { if(!o.isMesh || o.material !== G.lampM) return; const p = o.geometry.attributes.position, n = p.count, per = n % 24 === 0 ? 24 : n;
    for(let s = 0; s < n; s += per){ let x = 0, y = 0, z = 0; for(let i = s; i < s + per; i++){ x += p.getX(i); y += p.getY(i); z += p.getZ(i); } v.set(x / per, y / per - .25, z / per).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); } });
  if(!pts.length) return; const pos = new Float32Array(pts);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(.18, 'rgba(255,225,150,.85)'); gr.addColorStop(.5, 'rgba(255,190,90,.18)'); gr.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,230,180,.35)'; x.fillRect(12, 31, 40, 2); x.fillRect(31, 12, 2, 40);   // the little star streaks
  corona = new THREE.Points(g, new THREE.PointsMaterial({ map:new THREE.CanvasTexture(c), size:1.5, sizeAttenuation:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0, fog:false }));
  corona.frustumCulled = false; corona.renderOrder = 5; G.scene.add(corona);
}
/* ---------- the render hook ---------- */
const orig = R.render.bind(R);
let prevSpeed = 0, slow = 0;
const sunV = new THREE.Vector3();
R.render = (scene, cam) => {
  if(G.look === 'MODERN' || R.xr.isPresenting || scene !== G.scene) return orig(scene, cam);
  size(); const g = GRADE[G.indoors ? 'indoor' : G.time] || GRADE.day, k = .06;
  cur.mul.lerp(new THREE.Vector3(...g.mul), k); cur.lift.lerp(new THREE.Vector3(...g.lift), k); cur.sat += (g.sat - cur.sat) * k; cur.glow += (g.glow - cur.glow) * k; cur.lim += (g.lim - cur.lim) * k;
  buildCoronas(); if(corona) corona.material.opacity = G.time === 'night' ? .95 : G.time === 'dusk' ? .55 : 0;
  const tm = R.toneMapping, prevT = R.getRenderTarget();
  R.setRenderTarget(sceneRT); orig(scene, cam);
  // speed trails while driving fast
  const sp = G.driving ? Math.abs(G.driving.speed) : 0, tk = G.look === '2004 CONSOLE' ? 1 : .6, trail = Math.min(.62, Math.max(0, (sp - 14) / 22) * .62) * tk + slow * .5;
  let src = sceneRT.texture;
  if(trail > .01){ trailM.uniforms.t.value = sceneRT.texture; trailM.uniforms.prev.value = trailB.texture; trailM.uniforms.k.value = trail; trailM.uniforms.zoom.value = .012 * Math.min(1, sp / 30);
    trailM.uniforms.wob.value.set((Math.random() - .5) * .002 * (sp > 30 ? 1 : 0), (Math.random() - .5) * .002 * (sp > 30 ? 1 : 0));
    quad.material = trailM; R.setRenderTarget(trailA); orig(quadScene, quadCam); [trailA, trailB] = [trailB, trailA]; src = trailB.texture; }
  else { quad.material = trailM; trailM.uniforms.t.value = sceneRT.texture; trailM.uniforms.prev.value = sceneRT.texture; trailM.uniforms.k.value = 0; R.setRenderTarget(trailB); orig(quadScene, quadCam); }
  // glow
  brightM.uniforms.t.value = src; brightM.uniforms.lim.value = cur.lim * (G.look === 'SHARP 2004' ? 1.08 : 1); quad.material = brightM; R.setRenderTarget(gA); orig(quadScene, quadCam);
  quad.material = blurM; for(let i = 0; i < 2; i++){ blurM.uniforms.t.value = gA.texture; blurM.uniforms.d.value.set(1 / gA.width, 0); R.setRenderTarget(gB); orig(quadScene, quadCam);
    blurM.uniforms.t.value = gB.texture; blurM.uniforms.d.value.set(0, 1 / gA.height); R.setRenderTarget(gA); orig(quadScene, quadCam); }
  // sun position on screen for the glare
  let fl = 0; if(G.sunDir && !G.indoors && G.time !== 'night'){ sunV.copy(cam.position).addScaledVector(G.sunDir, 300).project(cam); const on = sunV.z < 1 && Math.abs(sunV.x) < 1.15 && Math.abs(sunV.y) < 1.15; fl = on ? (G.time === 'dusk' ? 1 : .8) * Math.max(0, 1 - Math.hypot(sunV.x, sunV.y) * .55) : 0; }
  const U = finalM.uniforms; U.t.value = src; U.glow.value = gA.texture; U.depth.value = sceneRT.depthTexture; U.sat.value = cur.sat; U.gk.value = cur.glow * (G.look === 'SHARP 2004' ? 1.35 : 1);
  U.res.value.set(W, H); U.sun.value.copy(sunV); U.aspect.value = W / H; U.flare.value = fl; U.ps2.value = G.look === '2004 CONSOLE' ? 1 : 0; U.time.value = G.t; U.flash.value = slow * .12;
  quad.material = finalM; R.setRenderTarget(prevT); R.toneMapping = tm; orig(quadScene, quadCam);
};
/* ---------- slow-motion crash cam: a hard stop at speed drops time to 25% for a moment ---------- */
const T0 = G.ticks.length;   // ticks from here on survive mission resets (game.js keeps only .amb ticks)
G.ticks.push(dt => {
  const sp = G.driving ? Math.abs(G.driving.speed) : 0;
  if(G.look !== 'MODERN' && G.driving && !G.mission && prevSpeed > 20 && sp < prevSpeed * .35 && !G.paused){ slow = 1; E.sfx && E.sfx('fail'); shake = .6; G.onCrash && G.onCrash(); }
  prevSpeed = sp; if(slow > 0){ slow = Math.max(0, slow - dt * 1.6 / (G.timeScale || 1)); G.timeScale = slow > .05 ? .25 : 1; }
  if(shake > 0){ shake -= dt; G.cam.position.x += (Math.random() - .5) * shake * .3; G.cam.position.y += (Math.random() - .5) * shake * .3; }
});
let shake = 0;
/* ---------- presentation: era HUD styling, PRESS START, memory-card icon ---------- */
const css = document.createElement('style'); css.textContent = `
body.era #clock,body.era #timer,body.era #speedo,body.era #prompt,body.era #carts{font-family:'Arial Black',Impact,sans-serif;font-style:italic;letter-spacing:.5px;-webkit-text-stroke:1px #000;paint-order:stroke fill}
body.era #clock{font-size:17px;text-shadow:2px 2px 0 #000,0 0 8px #0008;color:#fff}
body.era #speedo{font-size:15px;color:#7cf;background:linear-gradient(180deg,#0b1430dd,#000a);border:2px solid #7cf;border-radius:10px;box-shadow:0 0 12px #39f8}
body.era #prompt{font-size:15px;background:linear-gradient(180deg,#16244ddd,#000c);border:2px solid #ffd23f;border-radius:20px;box-shadow:0 0 14px #ffd23f55}
body.era #banner b{font-family:'Arial Black',Impact,sans-serif;font-style:italic;font-size:clamp(34px,6vw,72px);letter-spacing:1px;color:#ffd23f;-webkit-text-stroke:2px #000;paint-order:stroke fill;text-shadow:5px 5px 0 #000,0 0 22px #ff9a0088;animation:eraIn .45s cubic-bezier(.2,1.6,.4,1)}
body.era #banner.fail b{color:#ff4f4f;text-shadow:5px 5px 0 #000,0 0 22px #f008}
body.era #banner span{font-family:'Arial Black',Arial,sans-serif;font-style:italic;font-size:clamp(13px,1.8vw,20px);-webkit-text-stroke:.6px #000;text-shadow:2px 2px 0 #000}
body.era #card b{font-family:'Arial Black',Impact,sans-serif;font-style:italic;font-size:clamp(28px,4.4vw,56px);-webkit-text-stroke:1.5px #000;text-shadow:4px 4px 0 #000;animation:eraIn .5s cubic-bezier(.2,1.5,.4,1)}
body.era #card span{font-family:'Arial Black',Arial,sans-serif;letter-spacing:3px}
@keyframes eraIn{from{transform:translateX(-60vw) skewX(-12deg);opacity:0}to{transform:none;opacity:1}}
#pressStart{position:fixed;left:0;right:0;bottom:16vh;text-align:center;z-index:41;font:italic 900 clamp(20px,3vw,34px) 'Arial Black',Impact,sans-serif;color:#fff;-webkit-text-stroke:1.5px #000;text-shadow:3px 3px 0 #000,0 0 18px #7ec8ff;animation:blink 1.1s steps(2) infinite;cursor:pointer}
@keyframes blink{50%{opacity:0}}
#memCard{position:fixed;right:18px;bottom:70px;z-index:26;display:none;align-items:center;gap:8px;font:italic 900 12px 'Arial Black',Arial;color:#fff;text-shadow:1px 1px 0 #000;background:#000a;padding:6px 10px;border-radius:8px}
#memCard i{width:18px;height:24px;background:linear-gradient(180deg,#d6d9e0,#8b90a0);border-radius:2px 6px 2px 2px;position:relative;animation:spin 1s linear infinite;display:block}
#memCard i::after{content:'';position:absolute;left:3px;right:3px;bottom:3px;height:6px;background:#2a2f3a}
@keyframes spin{to{transform:rotateY(360deg)}}`;
document.head.appendChild(css);
const applyLook = () => { document.body.classList.toggle('era', G.look !== 'MODERN'); W = 0; };
applyLook();
// PRESS START on the title screen, the way console games opened
{ const ps = document.createElement('div'); ps.id = 'pressStart'; ps.textContent = 'PRESS START'; document.body.appendChild(ps);
  const menu = () => document.querySelector('#title .menu'), shown = () => $('title') && $('title').style.display !== 'none' && getComputedStyle($('title')).visibility !== 'hidden';
  let pressed = false; const go = () => { if(pressed) return; pressed = true; ps.remove(); const m = menu(); if(m) m.style.visibility = ''; E.sfx && E.sfx('ok'); };
  const iv = setInterval(() => { if(pressed) return clearInterval(iv); const m = menu(); ps.style.display = shown() ? 'block' : 'none'; if(m && shown()) m.style.visibility = 'hidden';
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; if(pads.some(p => p.buttons.some(b => b.pressed)) && shown()) go(); }, 120);
  addEventListener('keydown', e => { if(!pressed && shown() && !e.repeat){ e.stopImmediatePropagation(); e.preventDefault(); go(); } }, true);
  ps.onclick = go; }
// memory card icon when the game saves (at most once a minute for the 5-second autosave)
{ const mc = document.createElement('div'); mc.id = 'memCard'; mc.innerHTML = '<i></i>SAVING… DON’T TURN OFF THE POWER'; document.body.appendChild(mc);
  let lastShow = 0; const wrap = () => { const s = G.saveNow; if(!s || s._era) return; const w = (...a) => { const r = s(...a); if(G.look !== 'MODERN' && performance.now() - lastShow > 60000){ lastShow = performance.now(); mc.style.display = 'flex'; setTimeout(() => mc.style.display = 'none', 1800); } return r; }; w._era = true; G.saveNow = w; };
  setInterval(wrap, 1000); wrap(); }
/* ---------- settings row ---------- */
G.setLook = v => { G.look = v; try{ localStorage.setItem('b2k_look', v); }catch(e){} applyLook(); };
G.LOOKS = LOOKS;

G.ticks.slice(T0).forEach(t => t.amb = true);
