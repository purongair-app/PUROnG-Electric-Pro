// =========================================================================
// แท็บ 6: ร่างแบบติดตั้ง (Canvas) • บิลค่าไฟ PEA/MEA • แรงดันตก • Lux • ท่อ • โซลาร์
// =========================================================================

let fpState = { tool: 'symbol', activeSym: 'outlet', walls: [], wires: [], items: [], labels: [], bgImg: null, dragStart: null };
let lastBillText = '';

// FLOOR PLAN CANVAS
function initFloorPlan() {
  el('fp-symbols-grid').innerHTML = FP_SYMBOLS.map(s => `
    <button onclick="fpSelectSym('${s.id}')" id="fpsym-${s.id}" class="sub-pill ${s.id === 'outlet' ? 'active' : ''}">${s.label}</button>
  `).join('');
  fpLoadTemplate();

  const canvas = el('fp-canvas');
  if (!canvas) return;
  const getPt = (e) => {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return {
      x: Math.round(((t.clientX - r.left) / r.width) * canvas.width / 20) * 20,
      y: Math.round(((t.clientY - r.top) / r.height) * canvas.height / 20) * 20
    };
  };

  const onDown = (e) => {
    e.preventDefault();
    const pt = getPt(e);
    if (fpState.tool === 'symbol') {
      fpState.items.push({ sym: fpState.activeSym, x: pt.x, y: pt.y });
      fpRender();
    } else if (fpState.tool === 'text') {
      const txt = prompt('กรอกชื่อห้อง / จุดติดตั้ง:', 'ห้องนอน 1');
      if (txt) {
        fpState.labels.push({ text: txt, x: pt.x, y: pt.y });
        fpRender();
      }
    } else if (fpState.tool === 'erase') {
      fpState.items = fpState.items.filter(it => Math.hypot(it.x - pt.x, it.y - pt.y) > 22);
      fpState.labels = fpState.labels.filter(lb => Math.hypot(lb.x - pt.x, lb.y - pt.y) > 25);
      fpRender();
    } else {
      fpState.dragStart = pt;
    }
  };

  const onUp = (e) => {
    if (!fpState.dragStart) return;
    const r = canvas.getBoundingClientRect();
    const t = e.changedTouches ? e.changedTouches[0] : e;
    const pt = {
      x: Math.round(((t.clientX - r.left) / r.width) * canvas.width / 20) * 20,
      y: Math.round(((t.clientY - r.top) / r.height) * canvas.height / 20) * 20
    };
    if (fpState.tool === 'wall') fpState.walls.push({ x1: fpState.dragStart.x, y1: fpState.dragStart.y, x2: pt.x, y2: pt.y });
    if (fpState.tool === 'wire') fpState.wires.push({ x1: fpState.dragStart.x, y1: fpState.dragStart.y, x2: pt.x, y2: pt.y });
    fpState.dragStart = null;
    fpRender();
  };

  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  canvas.addEventListener('touchend', onUp);
}

function fpSetTool(t) {
  fpState.tool = t;
  ['symbol', 'wall', 'wire', 'text', 'erase'].forEach(k => {
    el('fp-tool-' + k).className = k === t ? 'btn-h btn-blue' : 'btn-h btn-slate';
  });
}

function fpSelectSym(id) {
  fpState.activeSym = id;
  fpSetTool('symbol');
  FP_SYMBOLS.forEach(s => el('fpsym-' + s.id).classList.toggle('active', s.id === id));
}

function fpLoadTemplate() {
  const tpl = el('fp-template')?.value || '1bed';
  fpState.walls = [];
  fpState.labels = [];
  if (tpl === 'studio') {
    fpState.walls = [
      { x1: 60, y1: 40, x2: 700, y2: 40 }, { x1: 700, y1: 40, x2: 700, y2: 400 },
      { x1: 700, y1: 400, x2: 60, y2: 400 }, { x1: 60, y1: 400, x2: 60, y2: 40 }
    ];
    fpState.labels = [{ text: 'โถงร้านค้า / สตูดิโอ', x: 320, y: 220 }];
  } else if (tpl === '1bed') {
    fpState.walls = [
      { x1: 60, y1: 40, x2: 700, y2: 40 }, { x1: 700, y1: 40, x2: 700, y2: 420 },
      { x1: 700, y1: 420, x2: 60, y2: 420 }, { x1: 60, y1: 420, x2: 60, y2: 40 },
      { x1: 380, y1: 40, x2: 380, y2: 260 }, { x1: 380, y1: 260, x2: 700, y2: 260 },
      { x1: 520, y1: 260, x2: 520, y2: 420 }
    ];
    fpState.labels = [
      { text: 'ห้องนั่งเล่น', x: 180, y: 220 },
      { text: 'ห้องนอน', x: 500, y: 150 },
      { text: 'ห้องน้ำ', x: 430, y: 340 },
      { text: 'ครัว', x: 590, y: 340 }
    ];
  } else if (tpl === '2bed') {
    fpState.walls = [
      { x1: 40, y1: 40, x2: 720, y2: 40 }, { x1: 720, y1: 40, x2: 720, y2: 420 },
      { x1: 720, y1: 420, x2: 40, y2: 420 }, { x1: 40, y1: 420, x2: 40, y2: 40 },
      { x1: 280, y1: 40, x2: 280, y2: 240 }, { x1: 40, y1: 240, x2: 280, y2: 240 },
      { x1: 500, y1: 40, x2: 500, y2: 240 }, { x1: 500, y1: 240, x2: 720, y2: 240 }
    ];
    fpState.labels = [
      { text: 'ห้องนอน 1', x: 130, y: 140 },
      { text: 'โถงกลาง', x: 360, y: 300 },
      { text: 'ห้องนอน 2', x: 580, y: 140 }
    ];
  }
  fpRender();
}

function fpUploadBg(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => {
    const img = new Image();
    img.onload = () => { fpState.bgImg = img; fpRender(); };
    img.src = ev.target.result;
  };
  r.readAsDataURL(f);
}

function fpUndo() {
  if (fpState.items.length) fpState.items.pop();
  else if (fpState.wires.length) fpState.wires.pop();
  else if (fpState.walls.length) fpState.walls.pop();
  fpRender();
}

function fpClear() {
  fpState.items = [];
  fpState.wires = [];
  fpState.labels = [];
  fpState.bgImg = null;
  fpRender();
}

function fpRender() {
  const canvas = el('fp-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (fpState.bgImg) {
    ctx.globalAlpha = 0.35;
    ctx.drawImage(fpState.bgImg, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y <= canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  fpState.walls.forEach(w => { ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke(); });

  ctx.save();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  fpState.wires.forEach(w => { ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke(); });
  ctx.restore();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 14px sans-serif';
  fpState.labels.forEach(l => ctx.fillText(l.text, l.x, l.y));

  fpState.items.forEach(it => {
    const s = FP_SYMBOLS.find(x => x.id === it.sym) || FP_SYMBOLS[0];
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(it.x, it.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.label.slice(0, 3), it.x, it.y + 4);
  });
  ctx.textAlign = 'left';

  const counts = {};
  fpState.items.forEach(it => { counts[it.sym] = (counts[it.sym] || 0) + 1; });
  const parts = Object.entries(counts).map(([k, v]) => `${FP_SYMBOLS.find(s => s.id === k)?.label}: ${v} จุด`);
  el('fp-summary-text').textContent = parts.length ? parts.join(' • ') : 'แตะบนผังด้านบนเพื่อวางสัญลักษณ์อุปกรณ์ไฟฟ้า';
}

function fpSyncToPrices() {
  if (!fpState.items.length) return showToast('กรุณาวางสัญลักษณ์บนผังก่อน');
  const counts = {};
  fpState.items.forEach(it => { counts[it.sym] = (counts[it.sym] || 0) + 1; });
  Object.entries(counts).forEach(([k, qty]) => {
    const sym = FP_SYMBOLS.find(s => s.id === k);
    if (!sym) return;
    const m = state.materials.find(x => x.id === sym.matId);
    if (m) m.qty = (m.qty || 0) + qty;
    const l = state.labor.find(x => x.id === sym.labId);
    if (l) l.qty = (l.qty || 0) + qty;
  });
  saveAll();
  showToast('ส่งจำนวนจุดเข้าหน้า "ราคา" และ "ค่าแรง" แล้ว');
}

function fpExportPNG() {
  const a = document.createElement('a');
  a.href = el('fp-canvas').toDataURL('image/png');
  a.download = `PUROnG-Layout-${Date.now()}.png`;
  a.click();
}

// ELECTRICITY BILL (PEA / MEA)
function toggleBillMode() {
  const m = el('bill-input-mode').value;
  el('bill-mode-direct').classList.toggle('hidden', m !== 'direct');
  el('bill-mode-meter').classList.toggle('hidden', m !== 'meter');
  el('bill-mode-appliances').classList.toggle('hidden', m !== 'appliances');
  if (m === 'appliances') renderBillAppList();
  calcElectricBill();
}

function setBillUnits(u) {
  el('bill-units').value = u;
  calcElectricBill();
}

function addBillApplianceRow(name, watt, count, hrs, days) {
  state.billApps.push({ name, watt, count, hrs, days });
  renderBillAppList();
  calcElectricBill();
}

function importPanelToBill() {
  if (!state.circuits.length) return showToast('ไม่มีรายการในหน้าตู้ไฟ');
  state.circuits.forEach(c => state.billApps.push({ name: c.name, watt: c.watt, count: 1, hrs: 4, days: 30 }));
  renderBillAppList();
  calcElectricBill();
}

function renderBillAppList() {
  el('bill-app-list').innerHTML = state.billApps.map((a, idx) => `
    <div class="list-row">
      <div style="flex:1;"><strong>${a.name}</strong> (${a.watt}W × ${a.hrs}ชม./วัน)</div>
      <button onclick="state.billApps.splice(${idx},1);renderBillAppList();calcElectricBill()" class="btn-h btn-red">✕</button>
    </div>
  `).join('');
}

function calcElectricBill() {
  const mode = el('bill-input-mode')?.value || 'direct';
  let units = 0;
  if (mode === 'direct') units = Math.max(0, parseFloat(el('bill-units')?.value) || 0);
  else if (mode === 'meter') units = Math.max(0, (parseFloat(el('bill-m-curr')?.value) || 0) - (parseFloat(el('bill-m-prev')?.value) || 0));
  else units = state.billApps.reduce((s, a) => s + ((a.watt * a.count * a.hrs * a.days) / 1000), 0);

  const type = el('bill-type')?.value || '112';
  el('bill-tou-box').classList.toggle('hidden', type !== '12tou');
  const ftRate = parseFloat(el('bill-ft')?.value) || 0;
  const hasVat = !!el('bill-vat')?.checked;
  let rows = [], srv = 24.62;

  if (type === '111') {
    srv = 8.19;
    const tiers = [
      { l: '1-15 หน่วย', c: 15, r: 2.3488 }, { l: '16-25 หน่วย', c: 10, r: 2.9882 },
      { l: '26-35 หน่วย', c: 10, r: 3.2405 }, { l: '36-100 หน่วย', c: 65, r: 3.6237 },
      { l: '101-150 หน่วย', c: 50, r: 3.7171 }, { l: '151-400 หน่วย', c: 250, r: 4.2218 },
      { l: '401+ หน่วย', c: Infinity, r: 4.4217 }
    ];
    let rem = units;
    tiers.forEach(t => { if (rem > 0) { const u = Math.min(rem, t.c); rows.push({ l: t.l, u, r: t.r, a: u * t.r }); rem -= u; } });
  } else if (type === '12tou') {
    const onPct = parseInt(el('bill-tou-ratio')?.value) || 45;
    el('tou-on-pct').textContent = onPct;
    el('tou-off-pct').textContent = 100 - onPct;
    const onU = units * (onPct / 100), offU = units - onU;
    rows.push({ l: 'On-Peak (09:00-22:00)', u: onU, r: 5.7982, a: onU * 5.7982 });
    rows.push({ l: 'Off-Peak (22:00-09:00)', u: offU, r: 2.6369, a: offU * 2.6369 });
  } else {
    srv = type === '2' ? 33.29 : 24.62;
    const tiers = [
      { l: '1-150 หน่วยแรก', c: 150, r: 3.2484 },
      { l: '151-400 หน่วยต่อไป', c: 250, r: 4.2218 },
      { l: 'เกิน 400 หน่วยขึ้นไป', c: Infinity, r: 4.4217 }
    ];
    let rem = units;
    tiers.forEach(t => { if (rem > 0) { const u = Math.min(rem, t.c); rows.push({ l: t.l, u, r: t.r, a: u * t.r }); rem -= u; } });
  }

  const base = rows.reduce((s, r) => s + r.a, 0) + srv;
  const ft = units * ftRate;
  const vat = hasVat ? (base + ft) * 0.07 : 0;
  const grand = base + ft + vat;

  el('bill-total-units-badge').textContent = `${units.toFixed(1)} หน่วย`;
  el('bill-table-body').innerHTML = rows.map(r =>
    `<tr><td>${r.l}</td><td class="text-right">${r.u.toFixed(1)}</td><td class="text-right">${r.r.toFixed(4)}</td><td class="text-right">${r.a.toFixed(2)}</td></tr>`
  ).join('') + `<tr><td colspan="3">ค่าบริการรายเดือน</td><td class="text-right">${srv.toFixed(2)}</td></tr>`;
  el('bill-sub-base').textContent = base.toFixed(2);
  el('bill-sub-ft').textContent = ft.toFixed(2);
  el('bill-sub-vat').textContent = vat.toFixed(2);
  el('bill-grand-total').textContent = `${grand.toFixed(2)} ฿`;
  lastBillText = `🧾 ประมาณการบิลค่าไฟ (${units.toFixed(1)} หน่วย)\nรวมชำระทั้งสิ้น: ${grand.toFixed(2)} บาท`;
}

function copyBillLine() {
  copyTextSafe(lastBillText, 'คัดลอกบิลค่าไฟส่ง LINE แล้ว');
}

// VOLTAGE DROP, LUX, CONDUIT 40%, SOLAR
function calcVDrop() {
  const p = parseInt(el('vd-phase')?.value) || 1, w = parseFloat(el('vd-wire')?.value) || 2.5;
  const a = parseFloat(el('vd-amp')?.value) || 0, d = parseFloat(el('vd-dist')?.value) || 0;
  const v = p === 1 ? 220 : 380, f = p === 1 ? 2 : Math.sqrt(3);
  const vd = (f * a * d * 0.0178) / w, pct = (vd / v) * 100;
  el('vd-result').textContent = `${pct.toFixed(2)}% (${vd.toFixed(2)} V)`;
  el('vd-end-volt').textContent = `${(v - vd).toFixed(1)} V`;
  const rec = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70].find(s => (((f * a * d * 0.0178) / s) / v) * 100 <= 3) || 70;
  el('vd-rec-wire').textContent = rec + ' sq.mm.';
}

function calcLux() {
  const area = (parseFloat(el('lux-w')?.value) || 0) * (parseFloat(el('lux-l')?.value) || 0);
  const lux = parseFloat(el('lux-room')?.value) || 250;
  const lm = parseFloat(el('lux-bulb')?.value) || 1200;
  const reqLm = (area * lux) / 0.7;
  const count = Math.max(1, Math.ceil(reqLm / lm));
  el('lux-result').textContent = `${count} หลอด`;
  el('lux-detail').textContent = `พื้นที่ ${area.toFixed(1)} ตร.ม. • ต้องการแสงรวม ${Math.round(reqLm).toLocaleString()} ลูเมน`;
}

function calcConduit() {
  const area =
    ((+el('c-w-15')?.value || 0) * 8.6) +
    ((+el('c-w-25')?.value || 0) * 11.9) +
    ((+el('c-w-4')?.value || 0) * 15.2) +
    ((+el('c-w-6')?.value || 0) * 22.9) +
    ((+el('c-w-10')?.value || 0) * 36.3) +
    ((+el('c-w-16')?.value || 0) * 50.3);
  const req = area / 0.4;
  const rec = [
    { n: '1/2" (15mm)', a: 196 }, { n: '3/4" (20mm)', a: 333 },
    { n: '1" (25mm)', a: 530 }, { n: '1-1/4" (32mm)', a: 897 },
    { n: '1-1/2" (40mm)', a: 1256 }
  ].find(p => p.a >= req) || { n: '2" (50mm)' };
  el('conduit-area').textContent = area.toFixed(1) + ' mm²';
  el('conduit-req-area').textContent = req.toFixed(1) + ' mm²';
  el('conduit-result').textContent = rec.n;
}

function calcSolar() {
  const bill = parseFloat(el('sol-bill')?.value) || 0;
  const pw = parseFloat(el('sol-panel-w')?.value) || 550;
  const dp = (parseFloat(el('sol-day-pct')?.value) || 70) / 100;
  const kwp = Math.max(1.5, ((bill * dp) / 4.4) / 130);
  const panels = Math.ceil((kwp * 1000) / pw);
  const act = (panels * pw) / 1000;
  const save = act * 130 * 4.4;
  const cost = act * 26500;
  el('sol-kwp').textContent = `${act.toFixed(2)} kWp (${panels} แผง)`;
  el('sol-save').textContent = `${Math.round(save).toLocaleString()} ฿/เดือน`;
  el('sol-inv').textContent = `${Math.ceil(act)} kW / MCB ${act <= 5 ? '32A' : '50A'}`;
  el('sol-roi').textContent = `~${Math.round(cost).toLocaleString()} ฿ (${(cost / (save * 12)).toFixed(1)} ปี)`;
}


// SAVED FLOOR PLANS (LOCAL STORAGE)
const FP_SAVED_KEY = 'pr_saved_floorplans_v1';

function getSavedFloorPlans() {
  return safeGet(FP_SAVED_KEY, []) || [];
}

function updateSavedFloorPlanBadge() {
  const badge = el('fp-saved-count');
  if (badge) badge.textContent = getSavedFloorPlans().length;
}

function fpSaveDraft() {
  const name = prompt('ตั้งชื่อแบบแปลนนี้ (เช่น บ้านคุณสมชาย ชั้น 1):', `แบบติดตั้ง ${new Date().toLocaleDateString('th-TH')}`);
  if (!name) return;
  const c = el('fp-canvas');
  const thumb = c ? c.toDataURL('image/png') : '';
  const list = getSavedFloorPlans();
  list.unshift({
    id: 'fp_' + Date.now(),
    name: name.trim(),
    date: new Date().toLocaleString('th-TH'),
    walls: JSON.parse(JSON.stringify(fpState.walls || [])),
    wires: JSON.parse(JSON.stringify(fpState.wires || [])),
    items: JSON.parse(JSON.stringify(fpState.items || [])),
    labels: JSON.parse(JSON.stringify(fpState.labels || [])),
    thumb
  });
  safeSet(FP_SAVED_KEY, list.slice(0, 20));
  updateSavedFloorPlanBadge();
  showToast('💾 บันทึกแบบแปลน "' + name.trim() + '" เรียบร้อยแล้ว');
}

function fpOpenSavedModal() {
  const list = getSavedFloorPlans();
  const box = el('fp-saved-list');
  if (!box) return;
  box.innerHTML = list.length ? list.map((fp, idx) => `
    <div class="list-row" style="gap:0.65rem; align-items:center;">
      ${fp.thumb ? `<img src="${fp.thumb}" style="width:4.5rem; height:3rem; object-fit:cover; border-radius:0.4rem; border:1px solid var(--border); flex-shrink:0;" />` : ''}
      <div style="flex:1; min-width:0;">
        <div style="font-weight:700; font-size:0.88rem;">${fp.name}</div>
        <div style="font-size:0.75rem; color:var(--muted);">บันทึกเมื่อ: ${fp.date} • อุปกรณ์ ${fp.items?.length || 0} จุด</div>
      </div>
      <div style="display:flex; gap:0.35rem; flex-shrink:0;">
        <button onclick="fpLoadSavedByIndex(${idx})" class="btn-h btn-blue">เปิดแบบ</button>
        <button onclick="fpDeleteSavedByIndex(${idx})" class="btn-h btn-red">ลบ</button>
      </div>
    </div>
  `).join('') : '<div style="text-align:center; padding:1.5rem; color:var(--muted); font-size:0.86rem;">ยังไม่มีแบบแปลนที่บันทึกไว้ กดปุ่ม "💾 บันทึกแบบแปลน" เพื่อเก็บแบบร่างได้เลย</div>';
  el('fp-saved-modal').classList.add('open');
}

function fpLoadSavedByIndex(idx) {
  const list = getSavedFloorPlans();
  const fp = list[idx];
  if (!fp) return;
  fpState.walls = JSON.parse(JSON.stringify(fp.walls || []));
  fpState.wires = JSON.parse(JSON.stringify(fp.wires || []));
  fpState.items = JSON.parse(JSON.stringify(fp.items || []));
  fpState.labels = JSON.parse(JSON.stringify(fp.labels || []));
  fpState.bgImg = null;
  fpRender();
  closeModal('fp-saved-modal');
  showToast('📂 โหลดแบบ "' + fp.name + '" เรียบร้อยแล้ว');
}

function fpDeleteSavedByIndex(idx) {
  const list = getSavedFloorPlans();
  list.splice(idx, 1);
  safeSet(FP_SAVED_KEY, list);
  updateSavedFloorPlanBadge();
  fpOpenSavedModal();
  showToast('ลบแบบแปลนที่เลือกแล้ว');
}

function fpAttachToDocA4() {
  openDocModal('quotation');
  const chk = el('doc-attach-plan');
  if (chk) {
    chk.checked = true;
    toggleDocFloorPlan();
  }
  showToast('📐 แนบภาพแบบร่างผังไฟฟ้าลงท้ายเอกสาร A4 แล้ว');
}

function sendBillToDocA4() {
  calcElectricBill();
  openDocModal('quotation');
  if (el('doc-scope')) {
    el('doc-scope').value = 'bill';
    renderDocPreview();
  }
  showToast('🧾 ส่งรายการคำนวณบิลค่าไฟเข้าเอกสาร A4 แล้ว');
}
