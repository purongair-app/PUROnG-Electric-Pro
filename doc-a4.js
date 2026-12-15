// =========================================================================
// เอกสาร A4 (4 รูปแบบ) • แนบสลิปโอนเงิน • โลโก้/ลายเซ็น • สำรองข้อมูล JSON
// =========================================================================

let sigCtx = null;
let isDrawing = false;
let pendingImport = null;

function initSignaturePad() {
  const c = el('sig-canvas');
  if (!c) return;
  sigCtx = c.getContext('2d');
  sigCtx.lineWidth = 2;
  sigCtx.lineCap = 'round';
  sigCtx.strokeStyle = '#0f172a';

  const pos = (e) => {
    const r = c.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  };
  const start = (e) => { isDrawing = true; const p = pos(e); sigCtx.beginPath(); sigCtx.moveTo(p.x, p.y); };
  const move = (e) => { if (!isDrawing) return; e.preventDefault(); const p = pos(e); sigCtx.lineTo(p.x, p.y); sigCtx.stroke(); };
  const end = () => { if (!isDrawing) return; isDrawing = false; state.profile.sig = c.toDataURL(); saveAll(); renderDocPreview(); };

  c.addEventListener('mousedown', start);
  c.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  c.addEventListener('touchstart', start, { passive: false });
  c.addEventListener('touchmove', move, { passive: false });
  c.addEventListener('touchend', end);
}

function clearSignature() {
  const c = el('sig-canvas');
  if (sigCtx && c) sigCtx.clearRect(0, 0, c.width, c.height);
  state.profile.sig = '';
  saveAll();
  renderDocPreview();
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
  const prefix = { quotation: 'QT', deposit: 'DP', receipt: 'RC', handover: 'HO' }[el('doc-type').value] || 'DOC';
  el('doc-no').value = `${prefix}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(Math.floor(100 + Math.random() * 900))}`;
  el('prof-shop').value = state.profile.shop || '';
  el('prof-phone').value = state.profile.phone || '';
  el('prof-addr').value = state.profile.addr || '';
  el('prof-signer').value = state.profile.signer || (state.user ? state.user.name : '');
  el('doc-modal').classList.add('open');
  calcDepositAmt();
  renderDocPreview();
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

function calcDepositAmt() {
  const { grand } = getDocRowsAndTotal();
  const pct = el('dep-pct').value;
  if (pct !== 'custom') el('dep-amt').value = Math.round(grand * (parseFloat(pct) / 100));
  renderDocPreview();
}

function renderDocPreview() {
  const type = el('doc-type').value;
  el('deposit-fields').classList.toggle('hidden', type !== 'deposit');
  const titles = {
    quotation: 'ใบเสนอราคา / QUOTATION',
    deposit: 'ใบรับเงินมัดจำ / DEPOSIT RECEIPT',
    receipt: 'ใบเสร็จรับเงิน / RECEIPT',
    handover: 'ใบส่งมอบงาน & ใบรับประกัน / HANDOVER'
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
  if (state.profile.sig) { sig.src = state.profile.sig; sig.classList.remove('hidden'); }
  else sig.classList.add('hidden');

  el('pv-signer').textContent = state.profile.signer ? `( ${state.profile.signer} )` : '( ผู้เสนอราคา / ผู้รับเงิน )';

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
      totalAmount: Math.round(grand),
      depositAmount: Math.round(dep),
      itemsSummary: rows.map(r => `${r.name} (${r.qty})`).join(', '),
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
