// =========================================================================
// เอกสาร A4 (4 รูปแบบ) • แนบสลิปโอนเงิน • โลโก้/ลายเซ็น • สำรองข้อมูล JSON
// =========================================================================

let sigCtx = null;
let isDrawing = false;
let sigHasStroke = false;
let sigActiveRole = 'signer'; // 'signer' | 'customer'
let sigInkColor = '#0f172a';
let customerSigData = '';
let pendingImport = null;

function initSignaturePad() {
  const c = el('sig-fullscreen-canvas');
  if (!c) return;
  sigCtx = c.getContext('2d');

  const getPos = (e) => {
    const r = c.getBoundingClientRect();
    const t = e.touches && e.touches.length ? e.touches[0] : e;
    const scaleX = c.width / (r.width || 1);
    const scaleY = c.height / (r.height || 1);
    return {
      x: (t.clientX - r.left) * scaleX,
      y: (t.clientY - r.top) * scaleY
    };
  };

  const start = (e) => {
    e.preventDefault();
    isDrawing = true;
    sigHasStroke = true;
    const p = getPos(e);
    sigCtx.lineWidth = Math.max(3, c.width / 220);
    sigCtx.lineCap = 'round';
    sigCtx.lineJoin = 'round';
    sigCtx.strokeStyle = sigInkColor;
    sigCtx.beginPath();
    sigCtx.moveTo(p.x, p.y);
  };

  const move = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const p = getPos(e);
    sigCtx.lineTo(p.x, p.y);
    sigCtx.stroke();
  };

  const end = () => {
    if (!isDrawing) return;
    isDrawing = false;
  };

  c.addEventListener('mousedown', start);
  c.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  c.addEventListener('touchstart', start, { passive: false });
  c.addEventListener('touchmove', move, { passive: false });
  c.addEventListener('touchend', end);
}

function setSigInkColor(color) {
  sigInkColor = color;
  showToast(color === '#1d4ed8' ? 'เปลี่ยนหมึกเป็นสีน้ำเงิน' : 'เปลี่ยนหมึกเป็นสีดำ');
}

function openSignatureModal(role) {
  sigActiveRole = role || 'signer';
  const titleEl = el('sig-modal-title');
  if (titleEl) {
    titleEl.textContent = sigActiveRole === 'customer'
      ? '✍️ เซ็นชื่อผู้อนุมัติ / ลูกค้า (ขยายเต็มจอ)'
      : '✍️ เซ็นชื่อผู้เสนอราคา / ผู้รับเงิน (ขยายเต็มจอ)';
  }
  el('sig-modal').classList.add('open');

  // Resize canvas to match actual display width with high DPI sharpness
  requestAnimationFrame(() => {
    const c = el('sig-fullscreen-canvas');
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = c.getBoundingClientRect();
    c.width = Math.max(600, Math.round((rect.width || 640) * dpr));
    c.height = Math.round(260 * dpr);
    sigCtx = c.getContext('2d');
    sigCtx.clearRect(0, 0, c.width, c.height);
    sigHasStroke = false;

    const existing = sigActiveRole === 'customer' ? customerSigData : state.profile.sig;
    if (existing) {
      const img = new Image();
      img.onload = () => {
        sigCtx.drawImage(img, 0, 0, c.width, c.height);
        sigHasStroke = true;
      };
      img.src = existing;
    }
  });
}

function clearFullscreenSigCanvas() {
  const c = el('sig-fullscreen-canvas');
  if (sigCtx && c) sigCtx.clearRect(0, 0, c.width, c.height);
  sigHasStroke = false;
}

function confirmFullscreenSignature() {
  const c = el('sig-fullscreen-canvas');
  const dataUrl = (c && sigHasStroke) ? c.toDataURL('image/png') : '';
  if (sigActiveRole === 'customer') {
    customerSigData = dataUrl;
  } else {
    state.profile.sig = dataUrl;
    saveAll();
  }
  updateSigThumbUI();
  renderDocPreview();
  closeModal('sig-modal');
  showToast(dataUrl ? '✅ บันทึกลายเซ็นเรียบร้อยแล้ว' : 'ล้างลายเซ็นเรียบร้อยแล้ว');
}

function clearSignature(role) {
  const target = role || 'signer';
  if (target === 'customer') {
    customerSigData = '';
  } else {
    state.profile.sig = '';
    saveAll();
  }
  clearFullscreenSigCanvas();
  updateSigThumbUI();
  renderDocPreview();
  showToast('ล้างลายเซ็นเรียบร้อยแล้ว');
}

function updateSigThumbUI() {
  const thumb = el('sig-preview-thumb-signer');
  const holder = el('sig-placeholder-signer');
  if (thumb && holder) {
    if (state.profile.sig) {
      thumb.src = state.profile.sig;
      thumb.classList.remove('hidden');
      holder.classList.add('hidden');
    } else {
      thumb.classList.add('hidden');
      holder.classList.remove('hidden');
    }
  }
}

function handleLogoUpload(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const s = Math.min(1, 200 / img.width);
      c.width = img.width * s;
      c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      state.profile.logo = c.toDataURL('image/png');
      saveAll();
      renderDocPreview();
    };
    img.src = ev.target.result;
  };
  r.readAsDataURL(f);
}

function handleSlipUpload(e) {
  const files = Array.from(e.target.files || []);
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const s = Math.min(1, 900 / img.width);
        c.width = img.width * s;
        c.height = img.height * s;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        state.slips.push(c.toDataURL('image/jpeg', 0.8));
        renderSlipThumbs();
        renderDocPreview();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderSlipThumbs() {
  el('slip-thumbs').innerHTML = state.slips.map((src, i) => `
    <div style="position:relative; width:3.8rem; height:3.8rem; border:1px solid var(--border); border-radius:0.4rem; overflow:hidden;">
      <img src="${src}" style="width:100%; height:100%; object-fit:cover;" />
      <button onclick="state.slips.splice(${i},1);renderSlipThumbs();renderDocPreview()" style="position:absolute; top:0; right:0; background:rgba(220,38,38,0.9); color:#fff; font-size:0.65rem; padding:0.1rem 0.3rem;">✕</button>
    </div>
  `).join('');
}

function openDocModal(type) {
  el('doc-type').value = type || 'quotation';
  const now = new Date();
  const prefix = { quotation: 'QT', deposit: 'DP', receipt: 'RC', handover: 'HO', loadschedule: 'LS' }[el('doc-type').value] || 'DOC';
  el('doc-no').value = `${prefix}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(Math.floor(100 + Math.random() * 900))}`;
  el('prof-shop').value = state.profile.shop || '';
  el('prof-phone').value = state.profile.phone || '';
  el('prof-addr').value = state.profile.addr || '';
  el('prof-signer').value = state.profile.signer || (state.user ? state.user.name : '');
  if (el('doc-review-confirm')) el('doc-review-confirm').checked = false;
  updateSigThumbUI();
  toggleDocExportReady();
  el('doc-modal').classList.add('open');
  calcDepositAmt();
  renderDocPreview();
}

function toggleDocExportReady() {
  const ok = !!el('doc-review-confirm')?.checked;
  const bPrint = el('btn-doc-print');
  const bCloud = el('btn-doc-cloud');
  if (bPrint) bPrint.style.opacity = ok ? '1' : '0.55';
  if (bCloud) bCloud.style.opacity = ok ? '1' : '0.55';
}

function scrollToDocPreview() {
  el('a4-print-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function exportDocPrint() {
  if (!el('doc-review-confirm')?.checked) {
    showToast('กรุณาติ๊กยืนยันการตรวจสอบเอกสารในช่องรีวิวก่อนพิมพ์/บันทึก PDF');
    el('doc-review-confirm')?.focus();
    return;
  }
  window.print();
}

function saveProfileAndPreview() {
  state.profile.shop = el('prof-shop').value;
  state.profile.phone = el('prof-phone').value;
  state.profile.addr = el('prof-addr').value;
  state.profile.signer = el('prof-signer').value;
  saveAll();
  renderDocPreview();
}

function getDocRowsAndTotal() {
  const scope = el('doc-scope').value;
  let rows = [];
  if (scope === 'panel') {
    const ph = el('panel-phase')?.value === '3' ? '3 เฟส 380V' : '1 เฟส 220V';
    const mainMcb = el('panel-main-mcb')?.textContent || '-';
    const meter = el('panel-meter')?.textContent || '-';
    const mainWire = el('panel-main-wire')?.textContent || '-';
    const gndWire = el('panel-gnd-wire')?.textContent || '-';
    rows.push({
      name: `[สเปกตู้เมน] ระบบ ${ph} • เมน ${mainMcb} • มิเตอร์ ${meter} • สายเมน ${mainWire} (G: ${gndWire})`,
      qty: '1 ชุด',
      price: 0,
      total: 0
    });
    (state.circuits || []).forEach((c, idx) => {
      rows.push({
        name: `วงจรที่ ${idx + 1}: ${c.name} (${c.watt.toLocaleString()}W • MCB ${c.mcb}A${el('panel-phase')?.value === '3' ? ' • เฟส ' + c.line : ''})`,
        qty: '1 วงจร',
        price: 0,
        total: 0
      });
    });
    return { rows, grand: 0 };
  }
  if (scope === 'bill') {
    const unitsTxt = el('bill-total-units-badge')?.textContent || '0 หน่วย';
    const baseTxt = el('bill-sub-base')?.textContent || '0.00';
    const ftTxt = el('bill-sub-ft')?.textContent || '0.00';
    const vatTxt = el('bill-sub-vat')?.textContent || '0.00';
    const grandNum = parseFloat((el('bill-grand-total')?.textContent || '0').replace(/[^0-9.]/g, '')) || 0;
    const typeSel = el('bill-type');
    const typeLabel = typeSel ? typeSel.options[typeSel.selectedIndex].text : 'ค่าไฟฟ้า';
    rows.push({ name: `ค่าพลังงานไฟฟ้าฐาน + ค่าบริการ (${typeLabel})`, qty: unitsTxt, price: parseFloat(baseTxt) || 0, total: parseFloat(baseTxt) || 0 });
    rows.push({ name: `ค่าไฟฟ้าผันแปร (Ft = ${el('bill-ft')?.value || 0} บาท/หน่วย)`, qty: unitsTxt, price: parseFloat(ftTxt) || 0, total: parseFloat(ftTxt) || 0 });
    rows.push({ name: `ภาษีมูลค่าเพิ่ม (VAT 7%)`, qty: '1 รายการ', price: parseFloat(vatTxt) || 0, total: parseFloat(vatTxt) || 0 });
    return { rows, grand: grandNum };
  }
  if (scope === 'all' || scope === 'material') {
    state.materials.filter(m => m.qty > 0).forEach(m => {
      rows.push({ name: `[วัสดุ] ${m.name}`, qty: `${m.qty} ${m.unit}`, price: m.price, total: m.qty * m.price });
    });
  }
  if (scope === 'all' || scope === 'labor') {
    const f = parseFloat(el('labor-factor')?.value) || 1;
    state.labor.filter(l => l.qty > 0).forEach(l => {
      rows.push({ name: `[ค่าแรง] ${l.name}`, qty: `${l.qty} ${l.unit}`, price: l.price * f, total: l.qty * l.price * f });
    });
  }
  return { rows, grand: rows.reduce((s, r) => s + r.total, 0) };
}

function toggleDocFloorPlan() {
  const chk = el('doc-attach-plan');
  const sec = el('pv-plan-section');
  const img = el('pv-plan-img');
  if (!chk || !sec || !img) return;
  if (chk.checked) {
    if (typeof fpRender === 'function') fpRender();
    const c = el('fp-canvas');
    if (c) img.src = c.toDataURL('image/png');
    sec.classList.remove('hidden');
  } else {
    sec.classList.add('hidden');
  }
}

function refreshDocFloorPlan() {
  const chk = el('doc-attach-plan');
  if (chk) chk.checked = true;
  toggleDocFloorPlan();
  showToast('🔄 อัปเดตภาพแบบร่างผังไฟฟ้าล่าสุดเข้าเอกสารแล้ว');
}

function calcDepositAmt() {
  const { grand } = getDocRowsAndTotal();
  const pct = el('dep-pct').value;
  if (pct !== 'custom') el('dep-amt').value = Math.round(grand * (parseFloat(pct) / 100));
  renderDocPreview();
}


function getEitCircuitSpec(mcbAmp) {
  const a = Number(mcbAmp) || 16;
  if (a <= 10) return { wire: '1.5 sq.mm.', gnd: '1.5 sq.mm.', pipe: '1/2"' };
  if (a <= 16) return { wire: '2.5 sq.mm.', gnd: '2.5 sq.mm.', pipe: '1/2"' };
  if (a <= 20) return { wire: '2.5 sq.mm.', gnd: '2.5 sq.mm.', pipe: '1/2"' };
  if (a <= 32) return { wire: '4.0 sq.mm.', gnd: '4.0 sq.mm.', pipe: '3/4"' };
  if (a <= 40) return { wire: '6.0 sq.mm.', gnd: '6.0 sq.mm.', pipe: '3/4"' };
  return { wire: '10.0 sq.mm.', gnd: '10.0 sq.mm.', pipe: '1"' };
}

function renderDocPreview() {
  const type = el('doc-type').value;
  const isLoadSched = type === 'loadschedule';
  el('deposit-fields').classList.toggle('hidden', type !== 'deposit');
  el('doc-scope-group')?.classList.toggle('hidden', isLoadSched);
  el('doc-slips-group')?.classList.toggle('hidden', isLoadSched);
  el('doc-shop-settings-group')?.classList.toggle('hidden', isLoadSched);
  el('pv-standard-header-wrap')?.classList.toggle('hidden', isLoadSched);
  el('pv-standard-meta-wrap')?.classList.toggle('hidden', isLoadSched);
  el('pv-logo-wrap')?.classList.toggle('hidden', isLoadSched);
  el('pv-signatures-wrap')?.classList.toggle('hidden', isLoadSched);
  el('loadschedule-fields')?.classList.toggle('hidden', !isLoadSched);
  el('pv-standard-table-wrap')?.classList.toggle('hidden', isLoadSched);
  el('pv-loadschedule-wrap')?.classList.toggle('hidden', !isLoadSched);

  const titles = {
    quotation: 'ใบเสนอราคา / QUOTATION',
    deposit: 'ใบรับเงินมัดจำ / DEPOSIT RECEIPT',
    receipt: 'ใบเสร็จรับเงิน / RECEIPT',
    handover: 'ใบส่งมอบงาน & ใบรับประกัน / HANDOVER',
    loadschedule: 'ตารางบันทึกโหลดไฟฟ้า (LOAD SCHEDULE) มาตรฐาน กฟภ./กฟน. & วสท.'
  };
  el('pv-doc-title').textContent = titles[type];
  el('pv-shop').textContent = state.profile.shop || 'PUROnG Electric Service';
  el('pv-addr').textContent = state.profile.addr || '';
  el('pv-phone').textContent = state.profile.phone ? `โทร: ${state.profile.phone}` : '';
  el('pv-doc-no').textContent = el('doc-no').value;
  el('pv-doc-date').textContent = new Date().toLocaleDateString('th-TH');
  el('pv-cust').textContent = el('doc-cust').value || 'ลูกค้าทั่วไป';
  el('pv-maker').textContent = state.user ? `${state.user.name} (${state.user.email})` : (state.profile.signer || 'ผู้เสนอราคา');

  const logo = el('pv-logo');
  if (state.profile.logo) { logo.src = state.profile.logo; logo.classList.remove('hidden'); }
  else logo.classList.add('hidden');

  const sig = el('pv-sig');
  const hintSigner = el('pv-sig-hint-signer');
  if (state.profile.sig) {
    sig.src = state.profile.sig;
    sig.classList.remove('hidden');
    if (hintSigner) hintSigner.classList.add('hidden');
  } else {
    sig.classList.add('hidden');
    if (hintSigner) hintSigner.classList.remove('hidden');
  }

  const custSig = el('pv-cust-sig');
  const hintCust = el('pv-sig-hint-customer');
  if (custSig) {
    if (customerSigData) {
      custSig.src = customerSigData;
      custSig.classList.remove('hidden');
      if (hintCust) hintCust.classList.add('hidden');
    } else {
      custSig.classList.add('hidden');
      if (hintCust) hintCust.classList.remove('hidden');
    }
  }

  el('pv-signer').textContent = state.profile.signer ? `( ${state.profile.signer} )` : '( ผู้เสนอราคา / ผู้รับเงิน )';
  const custName = (el('doc-cust')?.value || '').trim();
  if (el('pv-cust-signer')) {
    el('pv-cust-signer').textContent = custName ? `( ${custName} )` : '( ผู้อนุมัติ / ลูกค้า )';
  }

  const { rows, grand } = getDocRowsAndTotal();
  el('pv-tbody').innerHTML = rows.length ? rows.map((r, i) => `
    <tr>
      <td class="text-center">${i + 1}</td>
      <td>${r.name}</td>
      <td class="text-center">${r.qty}</td>
      <td class="text-right">${r.price.toLocaleString()}</td>
      <td class="text-right"><strong>${r.total.toLocaleString()}</strong></td>
    </tr>
  `).join('') : '<tr><td colspan="5" class="text-center" style="padding:1rem; color:var(--muted);">กรุณาเลือกรายการในหน้า "ราคา" หรือ "ค่าแรง" ก่อนออกเอกสาร</td></tr>';

  let footHtml = `<tr style="background:#f8fafc; font-weight:700;"><td colspan="4" class="text-right">ยอดรวมมูลค่างานทั้งสิ้น (บาท)</td><td class="text-right">${Math.round(grand).toLocaleString()} ฿</td></tr>`;
  if (type === 'deposit') {
    const dep = parseFloat(el('dep-amt').value) || 0;
    const rem = Math.max(0, grand - dep);
    footHtml += `
      <tr style="background:#fffbeb; font-weight:800; color:#b45309;"><td colspan="4" class="text-right">ยอดรับเงินมัดจำงวดนี้ (${el('dep-method').value})</td><td class="text-right">${Math.round(dep).toLocaleString()} ฿</td></tr>
      <tr style="font-weight:700;"><td colspan="4" class="text-right">ยอดคงเหลือชำระวันส่งมอบงาน</td><td class="text-right">${Math.round(rem).toLocaleString()} ฿</td></tr>
    `;
  }
  el('pv-tfoot').innerHTML = footHtml;

  const noteVal = (el('doc-note')?.value || '').trim();
  const noteBox = el('pv-note-box');
  if (noteBox) {
    noteBox.classList.toggle('hidden', !noteVal);
    if (el('pv-note')) el('pv-note').textContent = noteVal;
  }

  // Render Load Schedule Table if type === 'loadschedule'
  const circuits = state.circuits || [];
  let lsTotalW = 0;
  let lsTotalA = 0;
  if (isLoadSched) {
    const pPhase = parseInt(el('panel-phase')?.value || '1');
    const pDemand = parseFloat(el('panel-demand')?.value || '0.8');
    const utilityName = el('ls-utility')?.value || 'กฟภ. (PEA)';
    const locTxt = (el('ls-location')?.value || '').trim();
    const engTxt = (el('ls-engineer')?.value || '').trim();
    const mainMcbTxt = el('panel-main-mcb')?.textContent || '50A (2P)';
    const meterTxt = el('panel-meter')?.textContent || '15(45)A 1P';
    const mainWireTxt = el('panel-main-wire')?.textContent || '16 sq.mm.';
    const gndWireTxt = el('panel-gnd-wire')?.textContent || '10 sq.mm.';

    const sums = { L1: 0, L2: 0, L3: 0 };
    const totalSlots = Math.max(12, circuits.length);
    let rowsHtml = '';
    for (let i = 0; i < totalSlots; i++) {
      const c = circuits[i];
      if (c) {
        const cAmp = c.watt / (220 * 0.85);
        lsTotalW += c.watt;
        lsTotalA += cAmp;
        sums[c.line || 'L1'] = (sums[c.line || 'L1'] || 0) + c.watt;
        const spec = getEitCircuitSpec(c.mcb);
        rowsHtml += `
          <tr>
            <td class="text-center"><strong>${i + 1}</strong></td>
            <td>${c.name}</td>
            <td class="text-right">${c.watt.toLocaleString()}</td>
            <td class="text-right">${cAmp.toFixed(1)}</td>
            <td class="text-center">${pPhase === 3 ? (c.line || 'L1') : '1P'}</td>
            <td class="text-center"><strong>${c.mcb}A</strong></td>
            <td class="text-center">${spec.wire}</td>
            <td class="text-center">${spec.gnd}</td>
            <td class="text-center">${spec.pipe}</td>
          </tr>
        `;
      } else {
        rowsHtml += `
          <tr style="color:#94a3b8;">
            <td class="text-center">${i + 1}</td>
            <td>&nbsp;</td>
            <td class="text-right">-</td>
            <td class="text-right">-</td>
            <td class="text-center">${pPhase === 3 ? '-' : '1P'}</td>
            <td class="text-center">-</td>
            <td class="text-center">-</td>
            <td class="text-center">-</td>
            <td class="text-center">-</td>
          </tr>
        `;
      }
    }
    el('pv-ls-tbody').innerHTML = rowsHtml;

    const demandW = lsTotalW * pDemand;
    const demandA = pPhase === 1 ? (demandW / (220 * 0.85)) : (demandW / (380 * 1.732 * 0.85));

    if (el('pv-ls-cust-top')) el('pv-ls-cust-top').textContent = el('doc-cust')?.value || 'ลูกค้าทั่วไป';
    if (el('pv-ls-maker-top')) el('pv-ls-maker-top').textContent = state.user ? `${state.user.name} (${state.user.email})` : (state.profile.signer || 'ผู้จัดทำ');
    if (el('pv-ls-docno-top')) el('pv-ls-docno-top').textContent = el('doc-no')?.value || '-';
    if (el('pv-ls-date-top')) el('pv-ls-date-top').textContent = new Date().toLocaleDateString('th-TH');
    if (el('pv-ls-util')) el('pv-ls-util').textContent = utilityName;
    if (el('pv-ls-loc')) el('pv-ls-loc').textContent = locTxt || (el('doc-cust')?.value || '-');
    if (el('pv-ls-eng')) el('pv-ls-eng').textContent = engTxt || (state.profile.signer || '-');
    if (el('pv-ls-sys')) el('pv-ls-sys').textContent = pPhase === 3 ? '3 เฟส 4 สาย 380/220V 50Hz' : '1 เฟส 2 สาย 220V 50Hz';
    if (el('pv-ls-meter')) el('pv-ls-meter').textContent = meterTxt;
    if (el('pv-ls-main')) el('pv-ls-main').textContent = mainMcbTxt;
    if (el('pv-ls-mwire')) el('pv-ls-mwire').textContent = mainWireTxt;
    if (el('pv-ls-gwire')) el('pv-ls-gwire').textContent = gndWireTxt;
    if (el('pv-ls-df')) el('pv-ls-df').textContent = `${Math.round(pDemand * 100)}% / PF 0.85`;
    if (el('pv-ls-phase-line')) {
      el('pv-ls-phase-line').textContent = pPhase === 3
        ? `สมดุลโหลดรายเฟส: L1 = ${sums.L1.toLocaleString()} W | L2 = ${sums.L2.toLocaleString()} W | L3 = ${sums.L3.toLocaleString()} W`
        : '';
    }

    if (el('pv-ls-tfoot')) {
      el('pv-ls-tfoot').innerHTML = `
        <tr style="background:#f8fafc; font-weight:700;">
          <td colspan="2" class="text-right">รวมโหลดติดตั้งทั้งหมด (Connected Load)</td>
          <td class="text-right">${lsTotalW.toLocaleString()} W</td>
          <td class="text-right">${lsTotalA.toFixed(1)} A</td>
          <td colspan="5" class="text-center">รวม ${circuits.length} วงจรย่อย</td>
        </tr>
        <tr style="background:#eff6ff; font-weight:800; color:#1e3a8a;">
          <td colspan="2" class="text-right">โหลดใช้งานสูงสุดหลังคูณ Demand (${Math.round(pDemand * 100)}%)</td>
          <td class="text-right">${Math.round(demandW).toLocaleString()} W</td>
          <td class="text-right">${demandA.toFixed(1)} A</td>
          <td colspan="5" class="text-center">เมน ${mainMcbTxt} / มิเตอร์ ${meterTxt}</td>
        </tr>
      `;
    }

    const showRef = el('ls-show-ref-table')?.checked !== false;
    el('pv-ls-ref-box')?.classList.toggle('hidden', !showRef);
  }

  const revBox = el('doc-review-summary');
  if (revBox) {
    if (isLoadSched) {
      const warnLs = !circuits.length ? '<div style="color:#dc2626; font-weight:700;">⚠️ ยังไม่มีวงจรในตู้ไฟ กรุณาเพิ่มวงจรในแท็บ "ตู้ไฟ" ก่อนส่งออก</div>' : '';
      revBox.innerHTML = `
        <div>• ประเภท: <strong>${titles[type]}</strong> | เลขที่: <strong>${el('doc-no').value}</strong></div>
        <div>• ลูกค้า/โครงการ: <strong>${el('doc-cust').value || 'ลูกค้าทั่วไป'}</strong> | จำนวนวงจร: <strong>${circuits.length} วงจร</strong></div>
        <div>• โหลดรวม: <strong>${lsTotalW.toLocaleString()} W</strong> | มิเตอร์: <strong>${el('panel-meter')?.textContent || '-'}</strong> | เมน: <strong>${el('panel-main-mcb')?.textContent || '-'}</strong></div>
        ${warnLs}
      `;
    } else {
      const depTxt = type === 'deposit' ? ` • มัดจำ: <strong>${(parseFloat(el('dep-amt')?.value) || 0).toLocaleString()} ฿</strong>` : '';
      const warnTxt = !rows.length ? '<div style="color:#dc2626; font-weight:700;">⚠️ ยังไม่มีรายการสินค้า/ค่าแรงในเอกสาร กรุณาเลือกจำนวนรายการก่อน</div>' : '';
      revBox.innerHTML = `
        <div>• ประเภท: <strong>${titles[type]}</strong> | เลขที่: <strong>${el('doc-no').value}</strong></div>
        <div>• ลูกค้า: <strong>${el('doc-cust').value || 'ลูกค้าทั่วไป'}</strong> | จำนวนรายการ: <strong>${rows.length} รายการ</strong></div>
        <div>• ยอดรวมสุทธิ: <strong>${Math.round(grand).toLocaleString()} ฿</strong>${depTxt} | สลิปแนบ: <strong>${state.slips.length} รูป</strong></div>
        ${warnTxt}
      `;
    }
  }

  const showSlips = el('doc-print-slips').checked && state.slips.length > 0;
  el('pv-slips-section').classList.toggle('hidden', !showSlips);
  el('pv-slips-grid').innerHTML = state.slips.map((s, idx) => `
    <div style="border:1px solid #cbd5e1; border-radius:0.4rem; padding:0.3rem; text-align:center;">
      <img src="${s}" style="max-height:11rem; max-width:100%; object-fit:contain;" />
      <div style="font-size:0.7rem; color:#475569;">เอกสารแนบ / สลิปที่ ${idx + 1}</div>
    </div>
  `).join('');
}

async function saveDocToCentralCloud() {
  if (!el('doc-review-confirm')?.checked) {
    showToast('กรุณาติ๊กยืนยันการตรวจสอบเอกสารในช่องรีวิวก่อนบันทึกขึ้นระบบกลาง');
    el('doc-review-confirm')?.focus();
    return;
  }
  if (!state.user) {
    closeModal('doc-modal');
    openAuthModal();
    return showToast('กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนบันทึกขึ้นระบบกลาง');
  }
  const { rows, grand } = getDocRowsAndTotal();
  const dep = el('doc-type').value === 'deposit' ? (parseFloat(el('dep-amt').value) || 0) : 0;
  showToast('กำลังบันทึกเอกสารและอัปโหลดสลิปขึ้น Google Sheet & Drive กลาง...');
  try {
    const res = await callCentralApi({
      action: 'save_doc',
      email: state.user.email,
      passHash: state.user.passHash,
      docType: el('pv-doc-title').textContent,
      docNo: el('doc-no').value,
      customer: el('doc-cust').value || 'ลูกค้าทั่วไป',
      totalAmount: el('doc-type').value === 'loadschedule'
        ? (state.circuits || []).reduce((s, c) => s + c.watt, 0)
        : Math.round(grand),
      depositAmount: Math.round(dep),
      itemsSummary: el('doc-type').value === 'loadschedule'
        ? `[ตารางโหลด ${el('panel-meter')?.textContent || ''} / เมน ${el('panel-main-mcb')?.textContent || ''}] ` + (state.circuits || []).map((c, idx) => `C${idx+1}:${c.name}(${c.watt}W/MCB${c.mcb}A)`).join(', ')
        : rows.map(r => `${r.name} (${r.qty})`).join(', '),
      slips: state.slips
    });
    if (res.status === 'ok') showToast('✅ ' + res.message);
    else showToast('⚠️ ' + res.message);
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

// SELECTIVE BACKUP
function openBackupModal() {
  el('backup-modal').classList.add('open');
}

function buildExport() {
  return {
    materials: state.materials,
    labor: state.labor,
    catalog: state.catalog,
    circuits: state.circuits,
    profile: state.profile
  };
}

function exportDataJSON() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(buildExport(), null, 2)], { type: 'application/json' }));
  a.download = `PUROnG-Backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

function copyBackupCode() {
  copyTextSafe(JSON.stringify(buildExport()), 'คัดลอกรหัสสำรองข้อมูลแล้ว');
}

function previewImportFile(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (ev) => {
    try {
      pendingImport = JSON.parse(ev.target.result);
      showToast('อ่านไฟล์สำเร็จ กดยืนยันนำเข้าได้เลย');
    } catch (err) {
      showToast('รูปแบบไฟล์ไม่ถูกต้อง');
    }
  };
  r.readAsText(f);
}

function previewImportText() {
  try { pendingImport = JSON.parse(el('imp-text-code').value); } catch (e) {}
}

function confirmSelectiveImport() {
  if (!pendingImport) return showToast('กรุณาเลือกไฟล์หรือวางรหัสก่อน');
  if (el('imp-chk-rates').checked) {
    if (pendingImport.materials) state.materials = pendingImport.materials;
    if (pendingImport.labor) state.labor = pendingImport.labor;
  }
  if (el('imp-chk-catalog').checked && pendingImport.catalog) state.catalog = pendingImport.catalog;
  if (el('imp-chk-panel').checked && pendingImport.circuits) state.circuits = pendingImport.circuits;
  if (el('imp-chk-profile').checked && pendingImport.profile) state.profile = pendingImport.profile;
  saveAll();
  renderMaterialGroups();
  renderLaborGroups();
  renderCatalog();
  renderPanel();
  closeModal('backup-modal');
  showToast('นำเข้าข้อมูลเรียบร้อยแล้ว');
}
