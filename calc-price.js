// =========================================================================
// แท็บ 1-5: คำนวณโหลด 1P/3P • ตู้ไฟ/เมน • สินค้าอิสระ • ราคา 8 หมวด • ค่าแรง
// =========================================================================

let lastCalcData = {};
let selectedPreset = null;
let collapsedGroups = {};
let currentRateType = 'material';

// TAB 1: CALCULATOR
function setPhase(p) {
  state.phase = p;
  el('btn-phase-1').classList.toggle('active', p === 1);
  el('btn-phase-3').classList.toggle('active', p === 3);
  runCalc();
}

function runCalc() {
  const val = parseFloat(el('calc-val')?.value) || 0;
  const unit = el('calc-unit')?.value || 'W';
  const pf = parseFloat(el('calc-pf')?.value) || 1;
  const install = el('calc-install')?.value || 'conduit';
  const isCont = !!el('calc-cont')?.checked;
  const volt = state.phase === 1 ? 220 : 380;
  const f3 = state.phase === 3 ? Math.sqrt(3) : 1;

  let watt = 0, amp = 0, formula = '';
  if (unit === 'A') {
    amp = val;
    watt = amp * volt * f3 * pf;
    formula = `${amp}A × ${volt}V${state.phase === 3 ? ' × 1.732' : ''} × ${pf} = ${Math.round(watt)}W`;
  } else {
    watt = unit === 'W' ? val : (unit === 'kW' ? val * 1000 : val * 746);
    amp = watt / (volt * f3 * pf);
    formula = `${Math.round(watt)}W ÷ (${volt}V${state.phase === 3 ? ' × 1.732' : ''}${pf < 1 ? ' × ' + pf : ''}) = ${amp.toFixed(2)}A`;
  }

  const designAmp = isCont ? amp * 1.25 : amp;
  const mcb = MCB_SIZES.find(s => s >= designAmp) || 125;
  const wireObj = WIRE_TABLE.find(w => (install === 'clip' ? w.clip : w.conduit) >= mcb) || WIRE_TABLE[WIRE_TABLE.length - 1];
  const gnd = parseFloat(wireObj.size) <= 16 ? wireObj.size : '16';

  el('res-amp').textContent = amp.toFixed(2);
  el('res-formula').textContent = formula;
  el('res-mcb').textContent = mcb + 'A';
  el('res-pole').textContent = state.phase === 1 ? '1P / RCBO' : '3P / MCCB';
  el('res-wire').textContent = wireObj.size + ' sq.mm.';
  el('res-wire-type').textContent = install === 'clip' ? 'VAF' : (install === 'underground' ? 'NYY' : 'IEC01 (THW)');
  el('res-gnd').textContent = gnd + ' sq.mm.';
  el('res-pipe').textContent = wireObj.pipe;
  el('res-ampacity').textContent = `พิกัดสาย ${install === 'clip' ? wireObj.clip : wireObj.conduit}A`;

  lastCalcData = { watt: Math.round(watt), amp: amp.toFixed(2), mcb, wire: wireObj.size, gnd, pipe: wireObj.pipe, phase: state.phase };
}

function sendCalcToPanel() {
  state.circuits.push({ id: Date.now(), name: `โหลด ${lastCalcData.watt}W (${lastCalcData.amp}A)`, watt: lastCalcData.watt, mcb: lastCalcData.mcb, line: 'L1' });
  saveAll();
  showToast('เพิ่มโหลดเข้าหน้าตู้ไฟแล้ว');
  switchTab('panel');
}

function sendCalcToCatalog() {
  switchTab('catalog');
  el('cat-name').value = `โหลดไฟฟ้า ${lastCalcData.watt}W`;
  el('cat-info').value = `MCB ${lastCalcData.mcb}A | สาย ${lastCalcData.wire} sq.mm. | สายดิน ${lastCalcData.gnd} sq.mm.`;
  el('cat-watt').value = lastCalcData.watt;
  showToast('ดึงข้อมูลมาที่ฟอร์มบันทึกสินค้าแล้ว');
}

function copyCalcLine() {
  const txt = `⚡ ผลคำนวณระบบไฟฟ้า (PUROnG Electric Pro)\n• ระบบ: ${lastCalcData.phase} เฟส (${lastCalcData.phase === 1 ? '220V' : '380V'})\n• กำลังไฟ: ${lastCalcData.watt.toLocaleString()} W | กระแส: ${lastCalcData.amp} A\n• ลูกเบรกเกอร์: ${lastCalcData.mcb}A | สายไฟ: ${lastCalcData.wire} sq.mm. | สายดิน: ${lastCalcData.gnd} sq.mm.\n• ท่อร้อยสาย: ${lastCalcData.pipe}`;
  copyTextSafe(txt, 'คัดลอกผลคำนวณส่ง LINE แล้ว');
}

// TAB 2: PANEL
function addCircuit() {
  const name = el('cir-name').value.trim() || 'วงจรย่อย';
  const watt = parseFloat(el('cir-watt').value) || 0;
  const mcb = parseInt(el('cir-mcb').value) || 16;
  const line = el('cir-phase-line').value;
  if (watt <= 0) return showToast('กรุณากรอกกำลังไฟ (Watt)');
  state.circuits.push({ id: Date.now(), name, watt, mcb, line });
  el('cir-name').value = '';
  el('cir-watt').value = '';
  saveAll();
  renderPanel();
}

function deleteCircuit(id) {
  state.circuits = state.circuits.filter(c => c.id !== id);
  saveAll();
  renderPanel();
}

function clearCircuits() {
  state.circuits = [];
  saveAll();
  renderPanel();
}

function importCatalogToPanel() {
  const loads = state.catalog.filter(i => (parseFloat(i.watt) || 0) > 0);
  if (!loads.length) return showToast('ไม่มีรายการที่มีค่าวัตต์ในคลัง');
  loads.forEach((item, idx) => {
    const w = (parseFloat(item.watt) || 0) * (parseInt(item.qty) || 1);
    const mcb = MCB_SIZES.find(s => s >= w / 220) || 20;
    state.circuits.push({ id: Date.now() + idx, name: item.name, watt: w, mcb, line: ['L1', 'L2', 'L3'][idx % 3] });
  });
  saveAll();
  renderPanel();
  showToast(`ดึง ${loads.length} รายการเข้าตู้ไฟแล้ว`);
}

function renderPanel() {
  const phase = parseInt(el('panel-phase').value);
  const demand = parseFloat(el('panel-demand').value);
  el('circuit-list').innerHTML = state.circuits.length ? state.circuits.map(c => `
    <div class="list-row">
      <div>
        <strong>${c.name}</strong> ${phase === 3 ? `<span class="pill pill-info">${c.line}</span>` : ''}
        <div style="font-size:0.78rem; color:var(--muted);">${c.watt.toLocaleString()} W • ลูกย่อย MCB ${c.mcb}A</div>
      </div>
      <button onclick="deleteCircuit(${c.id})" class="btn-h btn-red">✕</button>
    </div>
  `).join('') : '<div style="text-align:center; color:var(--muted); padding:1rem; font-size:0.84rem;">ยังไม่มีวงจรย่อย</div>';

  const totalW = state.circuits.reduce((s, c) => s + c.watt, 0);
  const demandW = totalW * demand;
  const amp = phase === 1 ? (demandW / (220 * 0.85)) : (demandW / (380 * 1.732 * 0.85));
  const mainMcb = [16, 20, 32, 40, 50, 63, 80, 100, 125, 160].find(s => s >= amp) || 100;

  el('panel-total-watt').textContent = `${totalW.toLocaleString()} W (${amp.toFixed(1)} A)`;
  el('panel-main-mcb').textContent = `${mainMcb}A (${phase === 1 ? '2P' : '3P'})`;

  let meter = '15(45)A 1P', mWire = '16 sq.mm.', gWire = '10 sq.mm.';
  if (phase === 1) {
    if (mainMcb <= 16) { meter = '5(15)A 1P'; mWire = '4 sq.mm.'; gWire = '4 sq.mm.'; }
    else if (mainMcb > 50) { meter = '30(100)A 1P'; mWire = '35 sq.mm.'; gWire = '16 sq.mm.'; }
  } else {
    meter = mainMcb <= 50 ? '15(45)A 3P' : '30(100)A 3P';
    mWire = mainMcb <= 50 ? '16 sq.mm.' : '35 sq.mm.';
    gWire = mainMcb <= 50 ? '10 sq.mm.' : '16 sq.mm.';
  }
  el('panel-meter').textContent = meter;
  el('panel-main-wire').textContent = mWire;
  el('panel-gnd-wire').textContent = gWire;

  const pbBox = el('phase-balance-box');
  if (phase === 3) {
    pbBox.classList.remove('hidden');
    const sums = { L1: 0, L2: 0, L3: 0 };
    state.circuits.forEach(c => { sums[c.line || 'L1'] += c.watt; });
    el('phase-balance-bars').innerHTML = ['L1', 'L2', 'L3'].map(l => `
      <div class="stat-tile"><div class="stat-k">${l}</div><div class="stat-v">${sums[l].toLocaleString()} W</div></div>
    `).join('');
  } else {
    pbBox.classList.add('hidden');
  }
}



function openLoadScheduleA4() {
  renderPanel();
  openDocModal('loadschedule');
  showToast('📊 เปิดตารางโหลดมาตรฐานการไฟฟ้า (A4) พร้อมบันทึกและพิมพ์แล้ว');
}

function sendPanelToDocA4() {
  renderPanel();
  openDocModal('quotation');
  if (el('doc-scope')) {
    el('doc-scope').value = 'panel';
    renderDocPreview();
  }
  showToast('🧰 ส่งสเปกตู้ไฟและวงจรย่อยเข้าเอกสาร A4 แล้ว');
}

function copyPanelLine() {
  const txt = `🧰 สเปกตู้เมนไฟฟ้า (PUROnG Electric Pro)\n• โหลดรวม: ${el('panel-total-watt').textContent}\n• เมนเบรกเกอร์: ${el('panel-main-mcb').textContent}\n• มิเตอร์: ${el('panel-meter').textContent} | สายเมน: ${el('panel-main-wire').textContent}`;
  copyTextSafe(txt, 'คัดลอกสเปกตู้เมนส่ง LINE แล้ว');
}

// TAB 3: CATALOG & PRESETS
function renderPresets() {
  el('presets-grid').innerHTML = PRESETS.map((p, idx) => `
    <button onclick="selectPreset(${idx})" style="padding:0.65rem; border-radius:0.75rem; border:1px solid var(--border); background:#fff; text-align:left;">
      <div style="font-weight:700; font-size:0.86rem;">${p.name}</div>
      <div style="font-size:0.76rem; color:var(--muted);">${p.watt.toLocaleString()}W • ${p.phase} เฟส</div>
    </button>
  `).join('');
}

function selectPreset(idx) {
  selectedPreset = PRESETS[idx];
  el('preset-action-bar').classList.remove('hidden');
  el('preset-selected-label').textContent = `เลือก: ${selectedPreset.name} (${selectedPreset.watt}W)`;
}

function applyPresetToCalc() {
  if (!selectedPreset) return;
  setPhase(selectedPreset.phase);
  el('calc-val').value = selectedPreset.watt;
  el('calc-unit').value = 'W';
  el('calc-pf').value = selectedPreset.pf;
  el('calc-cont').checked = selectedPreset.cont;
  runCalc();
  switchTab('calc');
}

function applyPresetToForm() {
  if (!selectedPreset) return;
  el('cat-name').value = selectedPreset.name;
  el('cat-info').value = `ระบบ ${selectedPreset.phase} เฟส PF ${selectedPreset.pf}`;
  el('cat-watt').value = selectedPreset.watt;
  showToast('กรอกข้อมูลลงฟอร์มแล้ว');
}

function toggleMarketPicker() {
  const box = el('market-picker-box');
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) {
    el('market-picker-list').innerHTML = state.materials.map(m => `
      <div class="list-row" style="cursor:pointer;" onclick="pickMarketItem('${m.id}')">
        <div><strong>${m.name}</strong><div style="font-size:0.76rem; color:var(--muted);">${m.group} • ${m.price.toLocaleString()} ฿/${m.unit}</div></div>
        <span class="btn-h btn-blue">+ เลือก</span>
      </div>
    `).join('');
  }
}

function pickMarketItem(id) {
  const m = state.materials.find(x => x.id === id);
  if (!m) return;
  el('cat-name').value = m.name;
  el('cat-info').value = m.group;
  el('cat-price').value = m.price;
  el('cat-unit').value = m.unit;
  el('market-picker-box').classList.add('hidden');
  showToast('เลือกสินค้ามาตรฐานลงฟอร์มแล้ว');
}

function saveCatalogItem() {
  const name = el('cat-name').value.trim();
  if (!name) return showToast('กรุณากรอกชื่อสินค้า / อุปกรณ์');
  const editId = el('cat-edit-id').value;
  const item = {
    id: editId ? parseInt(editId) : Date.now(),
    name,
    group: el('cat-group').value,
    info: el('cat-info').value.trim(),
    watt: parseFloat(el('cat-watt').value) || 0,
    price: parseFloat(el('cat-price').value) || 0,
    qty: parseInt(el('cat-qty').value) || 1,
    unit: el('cat-unit').value.trim() || 'ชิ้น',
    note: el('cat-note').value.trim()
  };
  if (editId) {
    const idx = state.catalog.findIndex(x => x.id === parseInt(editId));
    if (idx >= 0) state.catalog[idx] = item;
  } else {
    state.catalog.unshift(item);
  }
  saveAll();
  resetCatalogForm();
  renderCatalog();
  showToast('บันทึกข้อมูลสินค้าแล้ว');
}

function editCatalogItem(id) {
  const i = state.catalog.find(x => x.id === id);
  if (!i) return;
  el('cat-edit-id').value = i.id;
  el('cat-name').value = i.name;
  el('cat-group').value = i.group;
  el('cat-info').value = i.info || '';
  el('cat-watt').value = i.watt || 0;
  el('cat-price').value = i.price || 0;
  el('cat-qty').value = i.qty || 1;
  el('cat-unit').value = i.unit || 'ชิ้น';
  el('cat-note').value = i.note || '';
  el('cat-form-title').textContent = '✏️ แก้ไขข้อมูลสินค้า';
  el('btn-cancel-cat-edit').classList.remove('hidden');
}

function resetCatalogForm() {
  el('cat-edit-id').value = '';
  el('cat-name').value = '';
  el('cat-info').value = '';
  el('cat-watt').value = '0';
  el('cat-price').value = '0';
  el('cat-qty').value = '1';
  el('cat-unit').value = 'ชิ้น';
  el('cat-note').value = '';
  el('cat-form-title').textContent = '📦 บันทึกสินค้า / อุปกรณ์ (อิสระ)';
  el('btn-cancel-cat-edit').classList.add('hidden');
}

function deleteCatalogItem(id) {
  state.catalog = state.catalog.filter(x => x.id !== id);
  saveAll();
  renderCatalog();
}

function renderCatalog() {
  const q = (el('cat-search')?.value || '').toLowerCase();
  const f = el('cat-filter')?.value || 'ALL';
  const filtered = state.catalog.filter(i =>
    (f === 'ALL' || i.group === f) &&
    (!q || i.name.toLowerCase().includes(q) || (i.info || '').toLowerCase().includes(q))
  );
  el('cat-count').textContent = filtered.length;
  el('cat-total-val').textContent = state.catalog.reduce((s, i) => s + (i.price * i.qty), 0).toLocaleString();
  el('catalog-list').innerHTML = filtered.length ? filtered.map(i => `
    <div class="list-row" style="align-items:flex-start;">
      <div>
        <span class="pill pill-info" style="font-size:0.7rem;">${i.group}</span>
        <div style="font-weight:700; margin-top:0.2rem;">${i.name}</div>
        ${i.info ? `<div style="font-size:0.8rem; color:var(--muted);">ข้อมูล: ${i.info}</div>` : ''}
        <div style="font-size:0.8rem; color:var(--muted);">จำนวน ${i.qty} ${i.unit} • รวม <strong>${(i.price * i.qty).toLocaleString()} ฿</strong></div>
      </div>
      <div style="display:flex; flex-direction:column; gap:0.25rem;">
        <button onclick="editCatalogItem(${i.id})" class="btn-h btn-amber">แก้ไข</button>
        <button onclick="deleteCatalogItem(${i.id})" class="btn-h btn-red">ลบ</button>
      </div>
    </div>
  `).join('') : '<div style="text-align:center; color:var(--muted); padding:1rem; font-size:0.84rem;">ยังไม่มีรายการสินค้าที่บันทึกไว้</div>';
}

function copyCatalogLine() {
  if (!state.catalog.length) return showToast('ไม่มีรายการในคลัง');
  const lines = state.catalog.map((i, idx) => `${idx + 1}. ${i.name}${i.info ? ` (${i.info})` : ''} — ${i.qty} ${i.unit} = ${(i.price * i.qty).toLocaleString()} ฿`);
  copyTextSafe(`📦 รายการสินค้า (PUROnG Electric Pro)\n${lines.join('\n')}`, 'คัดลอกรายการส่ง LINE แล้ว');
}

// TAB 4 & 5: MATERIAL & LABOR
function toggleGroup(k) {
  collapsedGroups[k] = !collapsedGroups[k];
  renderMaterialGroups();
  renderLaborGroups();
}

function toggleAllGroups(type, expand) {
  const list = type === 'material' ? state.materials : state.labor;
  list.forEach(i => { collapsedGroups[type + '_' + i.group] = !expand; });
  type === 'material' ? renderMaterialGroups() : renderLaborGroups();
}

function renderMaterialGroups() {
  const q = (el('mat-search')?.value || '').toLowerCase();
  const groups = [...new Set(state.materials.map(m => m.group))];
  el('material-groups-container').innerHTML = groups.map(g => {
    const items = state.materials.filter(m => m.group === g && (!q || m.name.toLowerCase().includes(q) || g.toLowerCase().includes(q)));
    if (!items.length) return '';
    const gQty = items.reduce((s, i) => s + (i.qty || 0), 0);
    const gSum = items.reduce((s, i) => s + ((i.qty || 0) * i.price), 0);
    const closed = collapsedGroups['material_' + g] && !q;
    return `
      <div class="acc-box">
        <button onclick="toggleGroup('material_${g}')" class="acc-head">
          <span>${closed ? '▶' : '▼'} ${g} (${items.length})</span>
          <span style="color:${gQty > 0 ? 'var(--blue)' : 'var(--muted)'};">${gQty > 0 ? `${gQty} ชิ้น • ${gSum.toLocaleString()} ฿` : '0 ฿'}</span>
        </button>
        <div class="acc-body ${closed ? 'hidden' : ''}">
          ${items.map(item => `
            <div class="mat-item">
              <div style="min-width:0; flex:1;">
                <div style="font-weight:600; font-size:0.86rem;">${item.name}</div>
                <div style="display:flex; align-items:center; gap:0.35rem; margin-top:0.25rem;">
                  <input type="number" value="${item.price}" onchange="updateItemPrice('material','${item.id}',this.value)" style="width:5.5rem; padding:0.25rem 0.45rem; font-weight:700; color:var(--blue);" />
                  <span style="font-size:0.78rem; color:var(--muted);">฿ / ${item.unit}</span>
                </div>
              </div>
              <div class="qty-ctrl">
                <button onclick="changeItemQty('material','${item.id}',-1)" class="qty-btn btn-slate">-</button>
                <span style="min-width:1.6rem; text-align:center; font-weight:800;">${item.qty}</span>
                <button onclick="changeItemQty('material','${item.id}',1)" class="qty-btn btn-blue">+</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
  updateMaterialSummary();
}

function renderLaborGroups() {
  const groups = [...new Set(state.labor.map(l => l.group))];
  el('labor-groups-container').innerHTML = groups.map(g => {
    const items = state.labor.filter(l => l.group === g);
    const gQty = items.reduce((s, i) => s + (i.qty || 0), 0);
    const gSum = items.reduce((s, i) => s + ((i.qty || 0) * i.price), 0);
    const closed = collapsedGroups['labor_' + g];
    return `
      <div class="acc-box">
        <button onclick="toggleGroup('labor_${g}')" class="acc-head">
          <span>${closed ? '▶' : '▼'} ${g}</span>
          <span style="color:${gQty > 0 ? 'var(--green)' : 'var(--muted)'};">${gQty > 0 ? `${gQty} จุด • ${gSum.toLocaleString()} ฿` : '0 ฿'}</span>
        </button>
        <div class="acc-body ${closed ? 'hidden' : ''}">
          ${items.map(item => `
            <div class="mat-item">
              <div style="min-width:0; flex:1;">
                <div style="font-weight:600; font-size:0.86rem;">${item.name}</div>
                <div style="display:flex; align-items:center; gap:0.35rem; margin-top:0.25rem;">
                  <input type="number" value="${item.price}" onchange="updateItemPrice('labor','${item.id}',this.value)" style="width:5.5rem; padding:0.25rem 0.45rem; font-weight:700; color:var(--green);" />
                  <span style="font-size:0.78rem; color:var(--muted);">฿ / ${item.unit}</span>
                </div>
              </div>
              <div class="qty-ctrl">
                <button onclick="changeItemQty('labor','${item.id}',-1)" class="qty-btn btn-slate">-</button>
                <span style="min-width:1.6rem; text-align:center; font-weight:800;">${item.qty}</span>
                <button onclick="changeItemQty('labor','${item.id}',1)" class="qty-btn btn-green">+</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
  updateLaborSummary();
}

function changeItemQty(type, id, delta) {
  const list = type === 'material' ? state.materials : state.labor;
  const item = list.find(x => x.id === id);
  if (item) {
    item.qty = Math.max(0, (item.qty || 0) + delta);
    saveAll();
    type === 'material' ? renderMaterialGroups() : renderLaborGroups();
  }
}

function updateItemPrice(type, id, val) {
  const list = type === 'material' ? state.materials : state.labor;
  const item = list.find(x => x.id === id);
  if (item) {
    item.price = Math.max(0, parseFloat(val) || 0);
    saveAll();
    type === 'material' ? renderMaterialGroups() : renderLaborGroups();
  }
}

function resetSelectedQty(type) {
  const list = type === 'material' ? state.materials : state.labor;
  list.forEach(x => { x.qty = 0; });
  saveAll();
  type === 'material' ? renderMaterialGroups() : renderLaborGroups();
}

function getMaterialTotals() {
  const sub = state.materials.reduce((s, i) => s + ((i.qty || 0) * i.price), 0);
  const disc = parseFloat(el('mat-discount')?.value) || 0;
  const after = Math.max(0, sub - disc);
  const vat = el('mat-vat')?.checked ? after * 0.07 : 0;
  return { sub, disc, vat, grand: after + vat, qty: state.materials.reduce((s, i) => s + (i.qty || 0), 0) };
}

function updateMaterialSummary() {
  const t = getMaterialTotals();
  el('mat-total-qty').textContent = t.qty;
  el('mat-grand-total').textContent = `${Math.round(t.grand).toLocaleString()} บาท`;
}

function getLaborTotals() {
  const raw = state.labor.reduce((s, i) => s + ((i.qty || 0) * i.price), 0);
  const factor = parseFloat(el('labor-factor')?.value) || 1;
  const extra = parseFloat(el('labor-extra')?.value) || 0;
  return { raw, factor, extra, grand: (raw * factor) + extra, qty: state.labor.reduce((s, i) => s + (i.qty || 0), 0) };
}

function updateLaborSummary() {
  const t = getLaborTotals();
  el('lab-total-qty').textContent = t.qty;
  el('lab-grand-total').textContent = `${Math.round(t.grand).toLocaleString()} บาท`;
}

function importPanelToLabor() {
  if (!state.circuits.length) return showToast('ยังไม่มีวงจรในหน้าตู้ไฟ');
  const l4 = state.labor.find(x => x.id === 'l4');
  const l6 = state.labor.find(x => x.id === 'l6');
  if (l4) l4.qty = 1;
  if (l6) l6.qty = state.circuits.length;
  saveAll();
  renderLaborGroups();
  showToast('ดึงจำนวนตู้เมนและลูกย่อยจากหน้าตู้ไฟแล้ว');
}

function copyMaterialLine(withLabor) {
  const sel = state.materials.filter(m => m.qty > 0);
  const mt = getMaterialTotals();
  let txt = `🏷️ สรุปค่าวัสดุอุปกรณ์ (PUROnG Electric Pro)\n` +
    sel.map((m, i) => `${i + 1}. ${m.name} × ${m.qty} ${m.unit} = ${(m.qty * m.price).toLocaleString()} ฿`).join('\n') +
    `\nรวมค่าวัสดุ: ${Math.round(mt.grand).toLocaleString()} บาท`;
  if (withLabor) {
    const lt = getLaborTotals();
    txt += `\n👷 รวมค่าแรง: ${Math.round(lt.grand).toLocaleString()} บาท\n💰 รวมสุทธิ: ${Math.round(mt.grand + lt.grand).toLocaleString()} บาท`;
  }
  copyTextSafe(txt, 'คัดลอกรายการส่ง LINE แล้ว');
}

function copyLaborLine() {
  const sel = state.labor.filter(l => l.qty > 0);
  const lt = getLaborTotals();
  const txt = `👷 สรุปค่าแรงติดตั้ง (PUROnG Electric Pro)\n` +
    sel.map((l, i) => `${i + 1}. ${l.name} × ${l.qty} ${l.unit} = ${(l.qty * l.price).toLocaleString()} ฿`).join('\n') +
    `\nรวมค่าแรงสุทธิ: ${Math.round(lt.grand).toLocaleString()} บาท`;
  copyTextSafe(txt, 'คัดลอกค่าแรงส่ง LINE แล้ว');
}

// RATE EDITOR MODAL
function openRateEditor(type) {
  currentRateType = type;
  el('rate-modal-title').textContent = type === 'material' ? '⚙️ ตั้งค่าราคาสินค้าเริ่มต้น' : '⚙️ ตั้งค่าเรตค่าแรงเริ่มต้น';
  el('rate-modal').classList.add('open');
  renderRateEditorList();
}

function renderRateEditorList() {
  const list = currentRateType === 'material' ? state.materials : state.labor;
  el('rate-editor-list').innerHTML = list.map((item, idx) => `
    <div class="list-row">
      <input type="text" value="${item.name}" onchange="editRateField(${idx},'name',this.value)" style="flex:2;" />
      <input type="number" value="${item.price}" onchange="editRateField(${idx},'price',this.value)" style="width:5.5rem; font-weight:700;" />
      <button onclick="deleteRateItem(${idx})" class="btn-h btn-red">✕</button>
    </div>
  `).join('');
}

function editRateField(idx, field, val) {
  const list = currentRateType === 'material' ? state.materials : state.labor;
  list[idx][field] = field === 'price' ? (parseFloat(val) || 0) : val;
  saveAll();
  currentRateType === 'material' ? renderMaterialGroups() : renderLaborGroups();
}

function addNewRateItem() {
  const list = currentRateType === 'material' ? state.materials : state.labor;
  list.unshift({
    id: 'c_' + Date.now(),
    group: currentRateType === 'material' ? 'หมวดอุปกรณ์อื่นๆ' : 'หมวดเครื่องใช้ไฟฟ้า & ระบบกราวด์',
    name: 'รายการใหม่',
    price: 100,
    unit: 'ชิ้น',
    qty: 0
  });
  saveAll();
  renderRateEditorList();
  currentRateType === 'material' ? renderMaterialGroups() : renderLaborGroups();
}

function deleteRateItem(idx) {
  const list = currentRateType === 'material' ? state.materials : state.labor;
  list.splice(idx, 1);
  saveAll();
  renderRateEditorList();
  currentRateType === 'material' ? renderMaterialGroups() : renderLaborGroups();
}

function resetDefaultRates() {
  if (currentRateType === 'material') state.materials = JSON.parse(JSON.stringify(DEFAULT_MATERIALS));
  else state.labor = JSON.parse(JSON.stringify(DEFAULT_LABOR));
  saveAll();
  renderRateEditorList();
  currentRateType === 'material' ? renderMaterialGroups() : renderLaborGroups();
  showToast('คืนค่าราคากลางเริ่มต้นแล้ว');
}
