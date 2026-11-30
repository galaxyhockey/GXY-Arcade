// Back in the 2000s: The Game — ALPHA VR (WebXR, Quest 2 / 3). Seated or standing, first person only.
// Left stick: walk / steer. Right stick: snap turn (left/right), menus (up/down). Right trigger: gas. Left trigger: brake / run.
// A: interact / confirm. X: jump / next line. B: skateboard. Y: camera (driving views). Grip (right): get in / out = A as well.
// The game's 2D text (dialogue, choices, prompts, notices) is copied onto a panel that floats in front of you.
import * as E from './engine.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
const { THREE, G, P } = E;
const R = G.R, cam = G.cam, $ = id => document.getElementById(id);
if(R && navigator.xr){
  R.xr.enabled = true; R.xr.setReferenceSpaceType('local-floor'); R.xr.setFramebufferScaleFactor(.85);
  const btn = VRButton.createButton(R); btn.style.zIndex = 60; btn.id = 'vrbtn'; document.body.appendChild(btn); navigator.xr.isSessionSupported('immersive-vr').then(ok => { if(!ok) btn.style.display = 'none'; }, () => btn.style.display = 'none');
  const rig = new THREE.Group(); G.scene.add(rig); G.vrRig = rig;
  // floating text panel, head-locked a metre and a half ahead, slightly below eye level
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 600; const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .76), new THREE.MeshBasicMaterial({ map:tex, transparent:true, depthTest:false })); panel.renderOrder = 999; panel.position.set(0, -.25, -1.5); panel.visible = false;
  let saved = null, snapT = 0, navT = 0, prev = {}, lastTxt = '', drawT = 0;
  const key = code => { for(const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles:true })); };
  R.xr.addEventListener('sessionstart', () => { saved = { mode:G.camMode, car:G.carCam, q:G.quality, dist:G.npcDist }; G.camMode = 'fp'; G.carCam = 3; G.vr = true; E.setQuality('LOW'); G.npcDist = 55; rig.add(cam); cam.add(panel); E.unlock(); });
  R.xr.addEventListener('sessionend', () => { G.vr = false; cam.remove(panel); rig.remove(cam); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); if(saved){ G.camMode = saved.mode; G.carCam = saved.car; E.setQuality(saved.q || 'MEDIUM'); G.npcDist = saved.dist; } });
  // every frame, after the game has placed its camera: put the play space there (yaw only, never pitch or roll)
  const fwd = new THREE.Vector3(); let headY = 1.6;
  G.xrSync = () => { if(!R.xr.isPresenting) return; const p = cam.position, q = cam.quaternion; fwd.set(0, 0, -1).applyQuaternion(q);
    const xc = R.xr.getCamera(); if(xc && xc.cameras && xc.cameras.length){ headY = THREE.MathUtils.lerp(headY, xc.cameras[0].position.y - rig.position.y, .02) || headY; }
    rig.position.set(p.x, p.y - Math.max(.9, Math.min(1.9, headY)), p.z); rig.rotation.set(0, Math.atan2(-fwd.x, -fwd.z), 0); P.pitch = 0; };
  // controllers -> the game's controller state (called from the engine's controller poll)
  G.xrPad = dt => { const s = R.xr.getSession && R.xr.getSession(); const PAD = G.pad; PAD.f = PAD.s = PAD.gas = PAD.steer = 0; PAD.run = PAD.brake = false; if(!s) return;
    const hand = {}; for(const src of s.inputSources) if(src.gamepad && src.handedness) hand[src.handedness] = src.gamepad;
    const L = hand.left, Rt = hand.right, dz = v => Math.abs(v) < .2 ? 0 : (v - Math.sign(v) * .2) / .8, ax = (g, i) => g ? dz(g.axes[i] || 0) : 0, bt = (g, i) => !!(g && g.buttons[i] && g.buttons[i].pressed), bv = (g, i) => g && g.buttons[i] ? g.buttons[i].value : 0;
    const lx = ax(L, 2), ly = ax(L, 3), rx = ax(Rt, 2), ry = ax(Rt, 3); PAD.on = true;
    PAD.f = -ly; PAD.s = lx; PAD.steer = -lx; PAD.gas = bv(Rt, 0) - bv(L, 0); PAD.run = bt(L, 0); PAD.brake = bt(L, 1);
    const menu = G.paused || G.choiceOn || !G.ctl;
    // snap turn 30 degrees on foot; menus scroll with either stick
    snapT -= dt; if(!menu && !G.driving && Math.abs(rx) > .7 && snapT <= 0){ P.yaw -= Math.sign(rx) * Math.PI / 6; snapT = .35; } if(Math.abs(rx) < .3) snapT = 0;
    navT -= dt; const nv = Math.abs(ry) > .6 ? ry : Math.abs(ly) > .6 && menu ? ly : 0; if(menu && nv && navT <= 0){ key(nv < 0 ? 'ArrowUp' : 'ArrowDown'); navT = .3; } if(!nv) navT = 0;
    const edge = (id, on, code) => { if(on && !prev[id]) key(code); prev[id] = on; };
    edge('A', bt(Rt, 4), 'KeyE'); edge('grip', bt(Rt, 1), 'KeyE'); edge('X', bt(L, 4), 'Space'); edge('B', bt(Rt, 5), 'KeyB'); edge('Y', bt(L, 5), 'KeyV'); edge('menu', bt(L, 3), 'Escape'); };
  // copy the 2D text the player would normally read onto the panel
  const vis = el => el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none' && el.textContent.trim();
  const wrap = (t, x, y, w, lh, max = 6) => { const words = t.split(/\s+/); let line = '', n = 0; for(const wd of words){ const tryL = line ? line + ' ' + wd : wd; if(cx.measureText(tryL).width > w && line){ cx.fillText(line, x, y + n * lh); line = wd; if(++n >= max) return n; } else line = tryL; } if(line) cx.fillText(line, x, y + n * lh); return n + 1; };
  const vrTick = dt => { if(!R.xr.isPresenting) return; if((drawT -= dt) > 0) return; drawT = .1;
    const dlg = $('dlg'), ch = $('choices'), pr = $('prompt'), card = $('card'), toastEl = document.querySelector('#toast,.toast'), parts = [];
    const mid = ['slots', 'settings', 'about', 'help', 'pause', 'title'].find(id => { const e = $(id); return e && e.style.display !== 'none' && getComputedStyle(e).display !== 'none' && (id !== 'title' || document.body.classList.contains('inmenu')); });
    if(mid){ const bs = [...$(mid).querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent); if(bs.length) parts.push(['ch', bs.map(b => (b === document.activeElement ? '▶ ' : '   ') + b.textContent.trim()).join('\n')]); }
    if(vis(card)) parts.push(['card', card.innerText]); if(vis(dlg)) parts.push(['dlg', (dlg.querySelector('.who')?.textContent || '') + '|' + (dlg.querySelector('.txt')?.textContent || '')]);
    if(vis(ch)) parts.push(['ch', [...ch.children].map(c => (c.classList.contains('on') ? '▶ ' : '   ') + c.textContent).join('\n')]); if(vis(pr)) parts.push(['pr', pr.textContent]); if(vis(toastEl)) parts.push(['to', toastEl.innerText]);
    const txt = JSON.stringify(parts); if(txt === lastTxt) return; lastTxt = txt; panel.visible = parts.length > 0; if(!parts.length) return;
    cx.clearRect(0, 0, 1024, 600); cx.fillStyle = 'rgba(12,16,30,.86)'; cx.beginPath(); cx.roundRect(8, 8, 1008, 584, 26); cx.fill(); cx.strokeStyle = '#ffd23f'; cx.lineWidth = 4; cx.stroke(); let y = 70;
    for(const [k, v] of parts){ cx.fillStyle = '#fff';
      if(k === 'card'){ cx.font = 'bold 46px Arial'; cx.textAlign = 'center'; y += 50 * wrap(v.replace(/\n/g, ' · '), 512, y, 940, 52, 2); cx.textAlign = 'left'; }
      if(k === 'dlg'){ const [who, t] = v.split('|'); if(who){ cx.fillStyle = '#ffd23f'; cx.font = 'bold 36px Arial'; cx.fillText(who, 40, y); y += 46; } cx.fillStyle = '#fff'; cx.font = '34px Arial'; y += 42 * wrap(t, 40, y, 940, 42, 5) + 10; }
      if(k === 'ch'){ cx.font = '32px Arial'; for(const line of v.split('\n')){ cx.fillStyle = line.startsWith('▶') ? '#ffd23f' : '#ddd'; cx.fillText(line, 40, y); y += 40; } y += 8; }
      if(k === 'pr'){ cx.fillStyle = '#7ee0ff'; cx.font = 'bold 34px Arial'; cx.fillText('A — ' + v.replace(/^[EX]/, '').trim(), 40, Math.max(y, 540)); }
      if(k === 'to'){ cx.fillStyle = '#c8e8c8'; cx.font = '28px Arial'; y += 34 * wrap(v.replace(/\n/g, ' '), 40, y, 940, 34, 3); } }
    tex.needsUpdate = true; }; vrTick.amb = true; G.ticks.push(vrTick);
  // Quest app (?vr=1): go straight into VR; if the headset wants a tap first, the first tap/trigger does it
  if(new URLSearchParams(location.search).has('vr')){ let busy = false; E.setQuality('LOW'); R.shadowMap.enabled = false;
    const go = () => { if(busy || R.xr.isPresenting) return; busy = true; navigator.xr.requestSession('immersive-vr', { optionalFeatures:['local-floor', 'bounded-floor', 'hand-tracking'] }).then(s => R.xr.setSession(s)).catch(() => {}).finally(() => { busy = false; }); };
    go(); for(const ev of ['click', 'pointerdown', 'keydown', 'touchend']) addEventListener(ev, go, true); }
}
