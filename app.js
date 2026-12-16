// =========================================================================
// ตัวควบคุมหลักของแอป (Navigation, Font Scale, Network Status, PWA & Init)
// =========================================================================

let deferredInstallPrompt = null;

function toggleFontScale() {
  state.fontLarge = !state.fontLarge;
  document.documentElement.style.setProperty('--font-scale', state.fontLarge ? '1.14' : '1');
  const lbl = el('btn-font-scale-txt');
  if (lbl) {
    lbl.textContent = state.fontLarge ? 'ตัวอักษรปกติ' : 'ขยายตัวอักษร';
  } else if (el('btn-font-scale')) {
    el('btn-font-scale').textContent = state.fontLarge ? 'ก-' : 'ก+';
  }
  showToast(state.fontLarge ? 'ขยายขนาดตัวอักษรใหญ่ขึ้นแล้ว' : 'กลับสู่ขนาดตัวอักษรปกติ');
}

function closeModal(id) {
  el(id)?.classList.remove('open');
}

function switchTab(tab) {
  try {
    document.querySelectorAll('.tab-view').forEach(v => v.classList.add('hidden'));
    el('tab-' + tab)?.classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    el('nav-' + tab)?.classList.add('active');
    if (tab === 'panel') renderPanel();
    if (tab === 'catalog') renderCatalog();
    if (tab === 'material') renderMaterialGroups();
    if (tab === 'labor') renderLaborGroups();
    if (tab === 'tools') {
      fpRender();
      calcElectricBill();
      calcVDrop();
      calcLux();
      calcConduit();
      calcSolar();
    }
  } catch (e) {}
}

function switchSubTool(sub) {
  try {
    document.querySelectorAll('.sub-tool-view').forEach(v => v.classList.add('hidden'));
    el('sub-' + sub)?.classList.remove('hidden');
    document.querySelectorAll('.sub-pill').forEach(p => p.classList.remove('active'));
    el('sub-btn-' + sub)?.classList.add('active');
    if (sub === 'plan') fpRender();
  } catch (e) {}
}

function updateOnlineStatus() {
  const badge = el('net-badge');
  if (!badge) return;
  if (navigator.onLine) {
    badge.textContent = '● พร้อมออฟไลน์';
    badge.className = 'pill pill-ok';
  } else {
    badge.textContent = '● โหมดออฟไลน์';
    badge.className = 'pill pill-warn';
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

function triggerInstallPWA() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.finally(() => { deferredInstallPrompt = null; });
    return;
  }
  alert('วิธีติดตั้งลงหน้าจอมือถือ:\n• Android (Chrome): กดจุด 3 จุดมุมขวาบน > "เพิ่มลงในหน้าจอหลัก"\n• iPhone (Safari): กดปุ่มแชร์ด้านล่าง > "เพิ่มไปยังหน้าจอโฮม"');
}

window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

window.addEventListener('DOMContentLoaded', () => {
  try {
    runCalc();
    renderPresets();
    renderPanel();
    renderCatalog();
    renderMaterialGroups();
    renderLaborGroups();
    initFloorPlan();
    updateSavedFloorPlanBadge();
    initSignaturePad();
    updateAuthUI();
    updateOnlineStatus();
    const verPill = el('app-version-pill');
    if (verPill && typeof APP_VERSION !== 'undefined') {
      verPill.textContent = `🏷️ ${APP_VERSION}`;
    }


    const vCount = (safeGet('pr_visits', 0) || 0) + 1;
    safeSet('pr_visits', vCount);
    const vp = el('visit-pill');
    if (vp) vp.textContent = `👁️ เข้าชม ${vCount}`;

    // Register Service Worker for Offline PWA
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  } catch (e) {}
});


function openGuideModal() {
  const m = el('guide-modal');
  if (!m) return;
  const inp = el('guide-search-input');
  if (inp) inp.value = '';
  filterUserGuide();
  m.classList.add('open');
}

function scrollGuideSection(secId) {
  const target = el(secId);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function filterUserGuide() {
  const q = (el('guide-search-input')?.value || '').trim().toLowerCase();
  document.querySelectorAll('#guide-modal .guide-card').forEach(card => {
    const match = !q || card.textContent.toLowerCase().includes(q);
    card.style.display = match ? 'block' : 'none';
  });
}


window.toggleHeaderMoreMenu = function(forceState) {
  const drawer = document.getElementById('hdr-collapsible-drawer');
  const btn = document.getElementById('btn-hdr-more');
  if (!drawer) return;
  const shouldOpen = typeof forceState === 'boolean'
    ? forceState
    : drawer.classList.contains('hidden');
  drawer.classList.toggle('hidden', !shouldOpen);
  if (btn) {
    btn.innerHTML = shouldOpen ? '✕ ย่อเมนู ▴' : '☰ เมนู ▾';
    btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    btn.classList.toggle('is-open', shouldOpen);
  }
  if (typeof safeSet === 'function') safeSet('pr_hdr_expanded', shouldOpen ? 1 : 0);
};

document.addEventListener('click', (e) => {
  const hdr = document.getElementById('app-top-header');
  const drawer = document.getElementById('hdr-collapsible-drawer');
  if (!hdr || !drawer || drawer.classList.contains('hidden')) return;
  if (!hdr.contains(e.target)) {
    window.toggleHeaderMoreMenu(false);
  }
});
