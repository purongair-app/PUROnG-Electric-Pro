// =========================================================================
// ระบบแอดมิน (ตั้งค่าระบบกลางคนเดียว) + ระบบสมาชิก (สมัคร / ล็อกอิน / OTP)
// =========================================================================

function isAdminUser() {
  return state.user && state.user.email && state.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

function updateAuthUI() {
  const btnAuth = el('btn-auth-header');
  const btnAdmin = el('btn-admin-header');
  const cloudPill = el('cloud-status-pill');
  const gasReady = !!getActiveGasUrl();

  if (btnAuth) {
    if (state.user) {
      btnAuth.textContent = isAdminUser() ? `👑 ${state.user.name}` : `🟢 ${state.user.name}`;
      btnAuth.className = isAdminUser() ? 'btn-h btn-admin' : 'btn-h btn-green';
    } else {
      btnAuth.textContent = '👤 เข้าสู่ระบบ';
      btnAuth.className = 'btn-h btn-blue';
    }
  }

  if (btnAdmin) {
    if (isAdminUser()) {
      btnAdmin.textContent = '👑 ตั้งค่าระบบกลาง';
      btnAdmin.className = 'btn-h btn-admin';
    } else {
      btnAdmin.textContent = '🔐';
      btnAdmin.className = 'btn-h btn-slate';
    }
  }

  if (cloudPill) {
    if (gasReady) {
      cloudPill.textContent = state.user ? `☁️ บัญชี: ${state.user.email}` : '☁️ ระบบกลาง: พร้อมสมัคร/เข้าสู่ระบบ';
      cloudPill.className = 'pill pill-ok';
    } else {
      cloudPill.textContent = '☁️ ระบบกลาง: รอแอดมินตั้งค่า';
      cloudPill.className = 'pill pill-warn';
    }
  }
}

function openAdminCloudGate() {
  if (isAdminUser()) {
    openAdminCloudModal();
    return;
  }
  const pin = prompt('🔒 เฉพาะแอดมินระบบเท่านั้น\nกรุณากรอกรหัส PIN แอดมิน (หรือเข้าสู่ระบบด้วยอีเมลแอดมิน):');
  if (pin === null) return;
  if (pin.trim() === ADMIN_SETUP_PIN) {
    openAdminCloudModal();
  } else {
    showToast('รหัส PIN แอดมินไม่ถูกต้อง');
  }
}

function openAdminCloudModal() {
  el('admin-gas-url').value = state.cloud.gasUrl || DEFAULT_CENTRAL_GAS_URL || '';
  el('admin-sheet-url').value = state.cloud.sheetUrl || '';
  el('admin-drive-url').value = state.cloud.driveUrl || '';
  el('gas-code-preview').value = GAS_CODE_TEMPLATE.trim();
  el('admin-cloud-modal').classList.add('open');
}

function saveAdminCloudSettings() {
  state.cloud.gasUrl = el('admin-gas-url').value.trim();
  state.cloud.sheetUrl = el('admin-sheet-url').value.trim();
  state.cloud.driveUrl = el('admin-drive-url').value.trim();
  saveAll();
  updateAuthUI();
  showToast('บันทึกลิงก์ระบบคลาวด์กลางเรียบร้อย');
}

function openExternalLink(inputId) {
  const url = el(inputId).value.trim();
  if (!url) return showToast('ยังไม่ได้วางลิงก์ในช่องนี้');
  window.open(url, '_blank');
}

function copyEmbedSnippet() {
  const url = el('admin-gas-url').value.trim();
  const snippet = `const DEFAULT_CENTRAL_GAS_URL = "${url}";`;
  copyTextSafe(snippet, 'คัดลอกโค้ดสำหรับนำไปวางในไฟล์ js/config.js แล้ว');
}

function copyGasCode() {
  copyTextSafe(GAS_CODE_TEMPLATE.trim(), 'คัดลอกโค้ด Code.gs เรียบร้อยแล้ว');
}

async function testCloudPing() {
  const url = el('admin-gas-url').value.trim() || getActiveGasUrl();
  if (!url) return showToast('กรุณากรอก Web App URL (/exec) ก่อนทดสอบ');
  showToast('กำลังทดสอบการเชื่อมต่อ...');
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'ping' })
    });
    const data = await res.json();
    if (data.status === 'ok') showToast('✅ ' + data.message);
    else showToast('⚠️ ' + (data.message || 'เชื่อมต่อไม่สำเร็จ'));
  } catch (e) {
    showToast('❌ เชื่อมต่อไม่ได้ ตรวจสอบการ Deploy สิทธิ์ Anyone');
  }
}

// MEMBER AUTHENTICATION
function openAuthModal() {
  el('auth-modal').classList.add('open');
  if (state.user) {
    el('auth-logged-in-view').classList.remove('hidden');
    el('auth-guest-view').classList.add('hidden');
    el('user-display-name').textContent = state.user.name;
    el('user-display-email').textContent = state.user.email;
    if (el('user-display-tab')) {
      el('user-display-tab').textContent = `พื้นที่เก็บข้อมูล: แยกตามอีเมลในฐานข้อมูลกลาง${state.user.phone ? ' • โทร: ' + state.user.phone : ''}`;
    }
    el('edit-user-profile-box')?.classList.add('hidden');
    el('btn-open-admin-from-profile').classList.toggle('hidden', !isAdminUser());
    el('btn-open-admin-docs')?.classList.toggle('hidden', !isAdminUser());
  } else {
    el('auth-logged-in-view').classList.add('hidden');
    el('auth-guest-view').classList.remove('hidden');
    switchAuthTab('login');
  }
}

function switchAuthTab(tab) {
  ['login', 'register', 'forgot'].forEach(t => {
    el('auth-form-' + t).classList.toggle('hidden', t !== tab);
    el('auth-tab-' + t).className = t === tab ? 'btn-h btn-blue' : 'btn-h btn-slate';
  });
}

async function callCentralApi(payload) {
  const url = getActiveGasUrl();
  if (!url) throw new Error('แอดมินยังไม่ได้ตั้งค่าลิงก์ระบบกลาง กรุณาติดต่อผู้ดูแลระบบ');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

async function submitRegister() {
  const name = el('reg-name').value.trim();
  const phone = el('reg-phone').value.trim();
  const email = el('reg-email').value.trim();
  const password = el('reg-pass').value.trim();
  if (!name || !email || password.length < 4) {
    return showToast('กรุณากรอกชื่อ อีเมล และรหัสผ่านอย่างน้อย 4 ตัว');
  }
  showToast('กำลังสมัครสมาชิกและสร้างพื้นที่เก็บข้อมูล...');
  try {
    const res = await callCentralApi({ action: 'register', name, phone, email, password });
    if (res.status === 'ok') {
      state.user = res.user;
      saveAll();
      updateAuthUI();
      openAuthModal();
      showToast('🎉 สมัครสมาชิกสำเร็จ!');
    } else {
      showToast('⚠️ ' + res.message);
    }
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

async function submitLogin() {
  const email = el('login-email').value.trim();
  const password = el('login-pass').value.trim();
  if (!email || !password) return showToast('กรุณากรอกอีเมลและรหัสผ่าน');
  showToast('กำลังเข้าสู่ระบบ...');
  try {
    const res = await callCentralApi({ action: 'login', email, password });
    if (res.status === 'ok') {
      state.user = res.user;
      saveAll();
      updateAuthUI();
      openAuthModal();
      showToast('✅ ยินดีต้อนรับ ' + res.user.name);
    } else {
      showToast('⚠️ ' + res.message);
    }
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

async function requestOtpReset() {
  const email = el('forgot-email').value.trim();
  if (!email) return showToast('กรุณากรอกอีเมลที่สมัครไว้');
  showToast('กำลังส่ง OTP เข้าอีเมล...');
  try {
    const res = await callCentralApi({ action: 'forgot_password', email });
    if (res.status === 'ok') {
      el('otp-verify-box').classList.remove('hidden');
      showToast('📧 ' + res.message);
    } else {
      showToast('⚠️ ' + res.message);
    }
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

async function submitResetPassword() {
  const email = el('forgot-email').value.trim();
  const otp = el('forgot-otp').value.trim();
  const newPassword = el('forgot-new-pass').value.trim();
  if (!otp || newPassword.length < 4) return showToast('กรุณากรอก OTP และรหัสผ่านใหม่');
  try {
    const res = await callCentralApi({ action: 'reset_password', email, otp, newPassword });
    if (res.status === 'ok') {
      showToast('✅ ' + res.message);
      switchAuthTab('login');
    } else {
      showToast('⚠️ ' + res.message);
    }
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

function logoutUser() {
  state.user = null;
  saveAll();
  updateAuthUI();
  closeModal('auth-modal');
  showToast('ออกจากระบบแล้ว');
}

async function fetchMyCloudDocs() {
  if (!state.user) return;
  showToast('กำลังดึงประวัติเอกสารของคุณ...');
  try {
    const res = await callCentralApi({
      action: 'get_my_docs',
      email: state.user.email,
      passHash: state.user.passHash
    });
    if (res.status === 'ok') {
      el('my-cloud-docs-box').classList.remove('hidden');
      window.myCloudDocsCache = res.docs || [];
      el('my-cloud-docs-list').innerHTML = window.myCloudDocsCache.length ? window.myCloudDocsCache.map((d, idx) => `
        <div class="list-row" style="flex-direction:column; align-items:flex-start; gap:0.35rem;">
          <div style="font-weight:700;">${d.docType} • ${d.docNo}</div>
          <div style="font-size:0.78rem; color:var(--muted);">ลูกค้า: ${d.customer} | ยอดรวม: ${Number(d.total).toLocaleString()} ฿ (${d.date})</div>
          <div style="display:flex; gap:0.35rem; flex-wrap:wrap; margin-top:0.15rem;">
            <button type="button" onclick="useCloudDocForNewType(${idx}, 'deposit')" class="btn-h btn-amber" style="font-size:0.72rem;">💰 ดึงออกใบมัดจำ</button>
            <button type="button" onclick="useCloudDocForNewType(${idx}, 'receipt')" class="btn-h btn-green" style="font-size:0.72rem;">🧾 ดึงออกใบเสร็จ</button>
          </div>
          ${d.slips ? `<div style="margin-top:0.15rem;">${d.slips.split(',').map((u, sIdx) => `<a href="${u.trim()}" target="_blank" style="font-size:0.76rem; color:var(--blue); margin-right:0.5rem;">📎 ดูรูปสลิป ${sIdx + 1} ↗</a>`).join('')}</div>` : ''}
        </div>
      `).join('') : '<div style="font-size:0.8rem; color:var(--muted);">ยังไม่มีประวัติเอกสารในระบบ</div>';
    } else {
      showToast('⚠️ ' + res.message);
    }
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}


let adminAllDocsCache = [];

async function fetchAllAdminDocs() {
  if (!state.user || !isUserAdmin()) return showToast('เฉพาะแอดมินระบบเท่านั้น');
  showToast('กำลังดึงเอกสารสมาชิกทั้งหมดจากระบบกลาง...');
  try {
    const res = await callCentralApi({
      action: 'get_all_docs',
      email: state.user.email,
      passHash: state.user.passHash
    });
    if (res.status === 'ok') {
      adminAllDocsCache = res.docs || [];
      el('admin-all-docs-box').classList.remove('hidden');
      renderAdminAllDocs();
      showToast(`ดึงข้อมูลสำเร็จ (${adminAllDocsCache.length} รายการ)`);
    } else {
      showToast('⚠️ ' + res.message);
    }
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}

function renderAdminAllDocs() {
  const q = (el('admin-docs-search')?.value || '').trim().toLowerCase();
  const filtered = adminAllDocsCache.filter(d =>
    !q ||
    String(d.name || '').toLowerCase().includes(q) ||
    String(d.email || '').toLowerCase().includes(q) ||
    String(d.customer || '').toLowerCase().includes(q) ||
    String(d.docNo || '').toLowerCase().includes(q) ||
    String(d.docType || '').toLowerCase().includes(q)
  );
  const sum = filtered.reduce((s, d) => s + (Number(d.total) || 0), 0);
  if (el('admin-docs-total-count')) el('admin-docs-total-count').textContent = filtered.length;
  if (el('admin-docs-total-sum')) el('admin-docs-total-sum').textContent = `รวม ${Math.round(sum).toLocaleString()} ฿`;

  const listEl = el('admin-all-docs-list');
  if (!listEl) return;
  listEl.innerHTML = filtered.length ? filtered.map(d => `
    <div class="list-row" style="flex-direction:column; align-items:flex-start; background:#fff; padding:0.55rem; border-radius:0.5rem; margin-bottom:0.4rem;">
      <div style="display:flex; justify-content:space-between; width:100%; font-weight:700; font-size:0.82rem;">
        <span>${d.docType} • ${d.docNo}</span>
        <span style="color:#047857;">${Number(d.total).toLocaleString()} ฿</span>
      </div>
      <div style="font-size:0.75rem; color:#475569;">ช่าง: <strong>${d.name}</strong> (${d.email})</div>
      <div style="font-size:0.75rem; color:#64748b;">ลูกค้า: ${d.customer} | วันที่: ${d.date}</div>
      ${d.slips ? `<div style="margin-top:0.2rem;">${String(d.slips).split(',').map((u, idx) => `<a href="${u.trim()}" target="_blank" style="font-size:0.74rem; color:var(--blue); margin-right:0.5rem;">📎 สลิป ${idx + 1} ↗</a>`).join('')}</div>` : ''}
    </div>
  `).join('') : '<div style="font-size:0.8rem; color:var(--muted); text-align:center; padding:0.75rem;">ไม่พบเอกสารที่ค้นหา</div>';
}


function toggleEditUserForm(forceShow) {
  const box = el('edit-user-profile-box');
  if (!box || !state.user) return;
  const shouldShow = typeof forceShow === 'boolean' ? forceShow : box.classList.contains('hidden');
  box.classList.toggle('hidden', !shouldShow);
  if (shouldShow) {
    el('edit-user-name').value = state.user.name || '';
    el('edit-user-phone').value = state.user.phone || '';
    el('edit-user-pass').value = '';
  }
}

async function submitUpdateUserProfile() {
  if (!state.user) return;
  const name = el('edit-user-name').value.trim();
  const phone = el('edit-user-phone').value.trim();
  const newPassword = el('edit-user-pass').value.trim();
  if (!name) return showToast('กรุณากรอกชื่อ-นามสกุล / ชื่อช่าง');
  if (newPassword && newPassword.length < 4) return showToast('รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร');

  state.user.name = name;
  state.user.phone = phone;
  if (!state.profile.signer) state.profile.signer = name;
  saveAll();
  updateAuthUI();
  el('user-display-name').textContent = state.user.name;
  if (el('user-display-tab')) {
    el('user-display-tab').textContent = `พื้นที่เก็บข้อมูล: แยกตามอีเมลในฐานข้อมูลกลาง${state.user.phone ? ' • โทร: ' + state.user.phone : ''}`;
  }

  try {
    const res = await callCentralApi({
      action: 'update_profile',
      email: state.user.email,
      passHash: state.user.passHash,
      name,
      phone,
      newPassword
    });
    if (res.status === 'ok') {
      if (res.user) {
        state.user = Object.assign({}, state.user, res.user);
        saveAll();
      }
      el('edit-user-profile-box')?.classList.add('hidden');
      showToast('✅ ' + res.message);
    } else {
      showToast('⚠️ อัปเดตในเครื่องแล้ว แต่คลาวด์แจ้ง: ' + res.message);
    }
  } catch (e) {
    showToast('💾 บันทึกในเครื่องแล้ว (ออฟไลน์/รอซิงก์คลาวด์)');
  }
}


function findPaidDepositForDoc(doc, allDocs) {
  if (!doc) return 0;
  let paid = Number(doc.deposit) || 0;
  if (Array.isArray(allDocs)) {
    const custKey = String(doc.customer || '').trim().toLowerCase();
    const noKey = String(doc.docNo || '').trim().toLowerCase();
    allDocs.forEach(item => {
      if (!item || item === doc) return;
      const itemDep = Number(item.deposit) || 0;
      if (itemDep <= 0) return;
      const tStr = String(item.docType || '').toLowerCase();
      const sumStr = String(item.summary || '').toLowerCase();
      const noteMatch = noKey && sumStr.includes(noKey);
      const custMatch = custKey && String(item.customer || '').trim().toLowerCase() === custKey && (tStr.includes('มัดจำ') || tStr.includes('deposit'));
      if (noteMatch || custMatch) {
        paid = Math.max(paid, itemDep);
      }
    });
  }
  return paid;
}

function useCloudDocForNewType(idx, targetType) {
  const list = window.myCloudDocsCache || [];
  const doc = list[idx];
  if (!doc) return;
  const paidDep = findPaidDepositForDoc(doc, list);
  activeCloudRefDoc = Object.assign({}, doc, { paidDeposit: paidDep });
  closeModal('auth-modal');
  openDocModal(targetType || 'deposit');
  if (el('doc-cust') && doc.customer) {
    el('doc-cust').value = doc.customer;
  }
  const noteEl = el('doc-note');
  if (noteEl && !noteEl.value.trim()) {
    if ((targetType === 'receipt' || targetType === 'handover') && paidDep > 0) {
      noteEl.value = `อ้างอิงเลขที่ ${doc.docNo} ยอดรวม ${Number(doc.total || 0).toLocaleString()} บ. หักมัดจำแล้ว ${Math.round(paidDep).toLocaleString()} บ.`;
    } else {
      noteEl.value = `อ้างอิงเอกสาร ${doc.docType} เลขที่ ${doc.docNo} (ยอดรวม ${Number(doc.total || 0).toLocaleString()} บาท)`;
    }
  }
  if (targetType === 'deposit') {
    calcDepositAmt();
  }
  renderDocPreview();
  const msgDep = ((targetType === 'receipt' || targetType === 'handover') && paidDep > 0)
    ? ` (หักมัดจำ ${Math.round(paidDep).toLocaleString()} ฿)`
    : '';
  showToast(`📌 ดึงยอด ${Number(doc.total || 0).toLocaleString()} ฿ จากเลขที่ ${doc.docNo}${msgDep} มาเตรียมออกเอกสารแล้ว`);
}
