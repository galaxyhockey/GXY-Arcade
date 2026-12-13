/* GXY Sports Online — two players connect browser-to-browser (WebRTC). Firestore is only the meeting point:
   trivia_rooms/sp_{CODE}                 host: kind, meta, offer
   trivia_rooms/sp_{CODE}/players/{uid}   guest: answer
   After connecting, all game traffic goes peer-to-peer over two data channels:
   'fast' (unordered, no retries) for snapshots/inputs, 'sure' (reliable) for events.
   window.GXYNet.host(kind, meta) / .join(code, kind) → Promise<conn>; conn.send(msg, sure), conn.on(fn), conn.close(), conn.onclose */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, onSnapshot, collection } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = getApps()[0] || initializeApp({ apiKey:"AIzaSyCN4mEtGMjSxdgsTlthhzX6FXIjxltJKHQ", authDomain:"gxyhockey.firebaseapp.com", projectId:"gxyhockey",
  storageBucket:"gxyhockey.firebasestorage.app", messagingSenderId:"474584991663", appId:"1:474584991663:web:b8986544418d6b85fa115a" });
const auth = getAuth(app), db = getFirestore(app);
const ICE = { iceServers:[{ urls:['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
const ROOM = c => doc(db, 'trivia_rooms', 'sp_' + c), PLS = c => collection(db, 'trivia_rooms', 'sp_' + c, 'players');
const me = async () => auth.currentUser || (await signInAnonymously(auth)).user;
const code = () => Array.from({ length:5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

// wait until all ICE candidates are in the SDP (no trickle — simpler signalling, one write each way)
const gathered = pc => new Promise(r => { if(pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 4000);
  pc.addEventListener('icegatheringstatechange', () => { if(pc.iceGatheringState === 'complete'){ clearTimeout(t); r(); } }); });

function wrap(pc, fast, sure, cleanup){
  const subs = []; let open = 0, ready;
  const p = new Promise(r => ready = r);
  const conn = { send:(m, reliable) => { const ch = reliable ? sure : fast; if(ch.readyState === 'open') ch.send(JSON.stringify(m)); },
    on:fn => subs.push(fn), close:() => { try{ pc.close(); }catch(e){} cleanup(); }, onclose:null };
  for(const ch of [fast, sure]){
    ch.onopen = () => { if(++open === 2){ cleanup(); ready(conn); } };
    ch.onmessage = e => { const m = JSON.parse(e.data); subs.forEach(f => f(m)); };
    ch.onclose = () => conn.onclose && conn.onclose();
    if(ch.readyState === 'open') ch.onopen();          // the guest's channels can already be open
  }
  pc.addEventListener('connectionstatechange', () => { if(['failed', 'disconnected', 'closed'].includes(pc.connectionState) && conn.onclose) conn.onclose(); });
  return p;
}

window.GXYNet = {
  // host: returns { code, connected: Promise<conn>, cancel() }
  async host(kind, meta){
    const u = await me(), c = code(), pc = new RTCPeerConnection(ICE);
    const fast = pc.createDataChannel('fast', { ordered:false, maxRetransmits:0 }), sure = pc.createDataChannel('sure');
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
    await setDoc(ROOM(c), { kind, host:u.uid, meta, offer:pc.localDescription.sdp, ts:Date.now() });
    let unsub = () => {};
    const cleanup = () => { unsub(); deleteDoc(ROOM(c)).catch(() => {}); };
    unsub = onSnapshot(PLS(c), async snap => {
      for(const d of snap.docs){ const a = d.data().answer; if(a && !pc.remoteDescription){ await pc.setRemoteDescription({ type:'answer', sdp:a }); deleteDoc(d.ref).catch(() => {}); } }
    });
    return { code:c, connected:wrap(pc, fast, sure, cleanup), cancel:() => { try{ pc.close(); }catch(e){} cleanup(); } };
  },
  // guest: returns { meta, connected: Promise<conn> }
  async join(c, kind){
    c = String(c).trim().toUpperCase(); const u = await me(), s = await getDoc(ROOM(c));
    if(!s.exists() || s.data().kind !== kind) throw new Error('No ' + kind + ' room with code ' + c + '.');
    const { offer, meta } = s.data(), pc = new RTCPeerConnection(ICE); let fast, sure, got;
    const both = new Promise(r => got = r), chans = {};
    pc.ondatachannel = e => { chans[e.channel.label] = e.channel; if(chans.fast && chans.sure) got(); };
    await pc.setRemoteDescription({ type:'offer', sdp:offer });
    await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    await setDoc(doc(PLS(c), u.uid), { answer:pc.localDescription.sdp, ts:Date.now() });
    const connected = both.then(() => wrap(pc, chans.fast, chans.sure, () => {}));
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('Could not connect to the host. Both players may need to be on a less strict network (some school/work Wi-Fi blocks direct connections).')), 20000));
    return { meta, connected:Promise.race([connected, timeout]) };
  }
};
