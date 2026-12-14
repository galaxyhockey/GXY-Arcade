/* Technology Empire: Technologies (XP Store DLC). Two new research lines, two new device types and yearly board decisions.
   Loaded after the main script and gxy.js; uses COMPONENTS, DEVICES, G, advanceQuarter, showModal, closeModal, log, renderAll, money, toast. */
(function(){
  const owned = () => !!(window.GXY && GXY.wallet().owned['technologies']) || !!sessionStorage.dlc_test;
  if(!owned()){
    const tip = () => { const t = document.getElementById('techDlcTip'); if(t) return; const host = document.querySelector('.panel'); if(host) host.insertAdjacentHTML('beforebegin', `<div id="techDlcTip" class="panel" style="padding:10px 14px;margin-bottom:10px"><b>🔬 Technologies</b> (XP Store DLC): Connectivity and Sensors research lines, VR headsets and smart glasses, and yearly board decisions. <a href="../store.html" style="color:inherit">Get it in the XP Store</a></div>`); };
    setTimeout(tip, 500); return;
  }
  COMPONENTS.push(
    { key:'conn', name:'Connectivity', emoji:'📡', tiers:['Infrared', 'Bluetooth', 'Wi-Fi', '5G', '6G', 'Satellite Link'] },
    { key:'sens', name:'Sensors', emoji:'🧭', tiers:['None', 'Accelerometer', 'GPS', 'Face Unlock', 'Health Suite', 'Neural Sensors'] });
  // existing devices now value the new parts a little; the old parts keep 88% of their weight
  DEVICES.forEach(d => { for(const k in d.w) d.w[k] *= .88; d.w.conn = .07; d.w.sens = .05; });
  DEVICES.push(
    { key:'vr', name:'VR Headset', emoji:'🥽', era:3, market:.45, base:450, w:{ cpu:.2, disp:.24, batt:.06, cam:.06, body:.08, os:.14, conn:.08, sens:.14 } },
    { key:'glasses', name:'Smart Glasses', emoji:'👓', era:4, market:.4, base:380, w:{ cpu:.14, disp:.18, batt:.16, cam:.12, body:.12, os:.1, conn:.1, sens:.08 } });
  if(window.G && G.research){ G.research.conn = G.research.conn || 0; G.research.sens = G.research.sens || 0; }

  const DECISIONS = [
    { t:'Build our own chip factory?', o:[['🏭 Build it ($120K)', g => { g.cash -= 120000; g.rd += 60; return 'Our own chips: +60 R&D now and cheaper research ahead.'; }], ['🤝 Keep buying chips', g => 'We stay lean.']] },
    { t:'Open-source our operating system?', o:[['🌐 Open it up', g => { g.rep = Math.min(100, g.rep + 8); return 'Developers love it. Reputation up.'; }], ['🔒 Keep it closed', g => { g.cash += 40000; return 'Licensing deals bring in $40K.'; }]] },
    { t:'A privacy regulator is asking questions.', o:[['🛡️ Privacy-first redesign ($50K)', g => { g.cash -= 50000; g.rep = Math.min(100, g.rep + 10); return 'Customers trust us more.'; }], ['📈 Keep selling data', g => { g.cash += 60000; g.rep = Math.max(0, g.rep - 12); return '+$60K, but headlines hurt our reputation.'; }]] },
    { t:'A rival wants to license our patents.', o:[['💵 License them', g => { g.cash += 80000; return '+$80K in licensing.'; }], ['⚖️ Sue for infringement', g => Math.random() < .5 ? (g.cash += 150000, 'We won $150K in court!') : (g.cash -= 60000, 'We lost. Legal bills: $60K.')]] },
    { t:'Where should next year\'s marketing go?', o:[['📺 Big TV campaign ($70K)', g => { g.cash -= 70000; g.rep = Math.min(100, g.rep + 6); return 'Brand awareness jumps.'; }], ['📱 Creators and social ($30K)', g => { g.cash -= 30000; g.rep = Math.min(100, g.rep + 3); return 'Cheaper, smaller bump.'; }]] },
    { t:'Supply chain: one supplier or many?', o:[['🧩 Diversify suppliers ($40K)', g => { g.cash -= 40000; g.rd += 20; return 'Fewer shortages and a small R&D boost.'; }], ['💰 One cheap supplier', g => { g.cash += 25000; return '+$25K saved this year.'; }]] }];
  window.techDecide = function(i, j){ const d = DECISIONS[i], msg = d.o[j][1](G); closeModal(); log(`🏛️ Board decision: ${d.t} ${msg}`, 'good'); toast(msg); renderAll(); };
  const _adv = advanceQuarter;
  window.advanceQuarter = advanceQuarter = function(){
    const r = _adv.apply(this, arguments);
    if(G && !G.over){ G.tdq = (G.tdq || 0) + 1; if(G.tdq % 4 === 0){ const i = Math.floor(Math.random() * DECISIONS.length), d = DECISIONS[i];
      showModal(`<h2>🏛️ Board decision</h2><p style="margin:8px 0 14px">${d.t}</p>${d.o.map((o, j) => `<button class="btn" style="display:block;width:100%;margin-bottom:8px" onclick="techDecide(${i},${j})">${o[0]}</button>`).join('')}`); } }
    return r;
  };
  if(window.renderAll && window.G) try{ renderAll(); }catch(e){}
})();
