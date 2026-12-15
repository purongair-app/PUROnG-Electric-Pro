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
    el('btn-open-admin-from-profile').classList.toggle('hidden', !isAdminUser());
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
      el('my-cloud-docs-list').innerHTML = res.docs.length ? res.docs.map(d => `
        <div class="list-row" style="flex-direction:column; align-items:flex-start;">
          <div style="font-weight:700;">${d.docType} • ${d.docNo}</div>
          <div style="font-size:0.78rem; color:var(--muted);">ลูกค้า: ${d.customer} | ยอดรวม: ${Number(d.total).toLocaleString()} ฿ (${d.date})</div>
          ${d.slips ? `<div style="margin-top:0.25rem;">${d.slips.split(',').map((u, idx) => `<a href="${u.trim()}" target="_blank" style="font-size:0.76rem; color:var(--blue); margin-right:0.5rem;">📎 ดูรูปสลิป ${idx + 1} ↗</a>`).join('')}</div>` : ''}
        </div>
      `).join('') : '<div style="font-size:0.8rem; color:var(--muted);">ยังไม่มีประวัติเอกสารในระบบ</div>';
    } else {
      showToast('⚠️ ' + res.message);
    }
  } catch (e) {
    showToast('❌ ' + e.message);
  }
}
