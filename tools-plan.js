// =========================================================================
// แท็บ 6: ร่างแบบติดตั้ง (Canvas) • บิลค่าไฟ PEA/MEA • แรงดันตก • Lux • ท่อ • โซลาร์
// =========================================================================

let fpState = {
  tool: 'symbol',
  activeSym: 'outlet',
  viewMode: 'top', // 'top' | 'side' | '3d'
  zoom: 1.0,
  panX: 0,
  panY: 0,
  plotW: 12,
  plotD: 8,
  rot3D: 35,
  tilt3D: 52,
  wallH3D: 58,
  xray3D: true,
  rotDragX: null,
  pinchDist: null,
  isPanning: false,
  panStart: null,
  snapGrid: true,
  activePage: 0,
  pages: [
    { name: 'หน้า 1: ผังด้านบน', viewMode: 'top', plotW: 12, plotD: 8, walls: [], doors: [], windows: [], wires: [], callouts: [], items: [], labels: [] }
  ],
  walls: [],
  doors: [],
  windows: [],
  wires: [],
  callouts: [],
  items: [],
  labels: [],
  showLegend: true,
  bgImg: null,
  dragStart: null,
  dragCurr: null
};

function fpSyncCurrentPageToStore() {
  if (!Array.isArray(fpState.pages) || !fpState.pages.length) {
    fpState.pages = [{ name: 'หน้า 1: ผังด้านบน', viewMode: 'top', plotW: 12, plotD: 8, walls: [], doors: [], windows: [], wires: [], callouts: [], items: [], labels: [] }];
    fpState.activePage = 0;
  }
  const p = fpState.pages[fpState.activePage] || fpState.pages[0];
  p.viewMode = fpState.viewMode || 'top';
  p.plotW = fpState.plotW || 12;
  p.plotD = fpState.plotD || 8;
  p.walls = fpState.walls;
  p.doors = fpState.doors;
  p.windows = fpState.windows;
  p.wires = fpState.wires;
  p.callouts = fpState.callouts;
  p.items = fpState.items;
  p.labels = fpState.labels;
}

function fpUpdateViewButtonsUI() {
  const vm = fpState.viewMode || 'top';
  const map = { top: 'btn-fp-view-top', side: 'btn-fp-view-side', '3d': 'btn-fp-view-3d' };
  Object.entries(map).forEach(([k, id]) => {
    const b = el(id);
    if (b) b.className = k === vm ? 'btn-h btn-blue' : 'btn-h btn-slate';
  });
  const fsMap = { top: 'fp-fs-v-top', side: 'fp-fs-v-side', '3d': 'fp-fs-v-3d' };
  Object.entries(fsMap).forEach(([k, id]) => {
    const b = el(id);
    if (b) b.classList.toggle('active', k === vm);
  });
  const main3dBtn = el('btn-fp-viewmode');
  if (main3dBtn) {
    main3dBtn.innerHTML = vm === '3d' ? '📐 กลับแปลน 2D' : '🧊 มุมมอง 3D';
    main3dBtn.className = vm === '3d' ? 'btn-h btn-amber' : 'btn-h btn-green';
  }
  el('fp-3d-bar')?.classList.toggle('hidden', vm !== '3d');
  el('fp-side-bar')?.classList.toggle('hidden', vm !== 'side');
  if (vm === '3d') {
    el('fp-symbol-bar')?.classList.add('hidden');
    el('fp-arch-bar')?.classList.add('hidden');
    el('fp-wire-bar')?.classList.add('hidden');
  } else {
    fpSetTool(fpState.tool);
  }
}

function fpLoadPageData(idx) {
  fpSyncCurrentPageToStore();
  const safeIdx = Math.max(0, Math.min(idx, fpState.pages.length - 1));
  fpState.activePage = safeIdx;
  const p = fpState.pages[safeIdx];
  fpState.viewMode = p.viewMode || 'top';
  fpState.plotW = p.plotW || 12;
  fpState.plotD = p.plotD || 8;
  if (el('fp-plot-w')) el('fp-plot-w').value = fpState.plotW;
  if (el('fp-plot-d')) el('fp-plot-d').value = fpState.plotD;
  fpState.walls = p.walls || (p.walls = []);
  fpState.doors = p.doors || (p.doors = []);
  fpState.windows = p.windows || (p.windows = []);
  fpState.wires = p.wires || (p.wires = []);
  fpState.callouts = p.callouts || (p.callouts = []);
  fpState.items = p.items || (p.items = []);
  fpState.labels = p.labels || (p.labels = []);
  fpUpdateViewButtonsUI();
  fpRenderPagesBar();
  fpRender();
}

function fpRenderPagesBar() {
  const bar = el('fp-pages-bar');
  if (!bar) return;
  const icoMap = { top: '📐', side: '🧱', '3d': '🧊' };
  bar.innerHTML = fpState.pages.map((p, idx) => {
    const ico = icoMap[p.viewMode || 'top'] || '📄';
    return `
      <button type="button" onclick="fpLoadPageData(${idx})" class="sub-pill ${idx === fpState.activePage ? 'active' : ''}" style="font-size:0.74rem; padding:0.25rem 0.6rem;">
        ${ico} ${p.name || ('หน้า ' + (idx + 1))}
      </button>
    `;
  }).join('');
}

function fpSetPageView(mode) {
  fpState.viewMode = mode;
  fpSyncCurrentPageToStore();
  fpUpdateViewButtonsUI();
  fpRenderPagesBar();
  fpRenderFullscreenSubbar();
  fpRender();
}

function fpAddPage(mode) {
  fpSyncCurrentPageToStore();
  const viewMode = mode || 'top';
  const nextNum = fpState.pages.length + 1;
  const labelByMode = viewMode === 'side'
    ? `หน้า ${nextNum}: มุมมองด้านข้าง`
    : (viewMode === '3d' ? `หน้า ${nextNum}: มุมมอง 3D` : `หน้า ${nextNum}: ผังด้านบน`);
  const customName = prompt('ตั้งชื่อหน้าแปลนใหม่:', labelByMode);
  const title = (customName || labelByMode).trim();
  // คัดลอกโครงผนัง/อุปกรณ์จากหน้าปัจจุบันมาเป็นฐานให้เห็นมุมมองด้านข้างหรือ 3D ได้ทันที (ถ้าต้องการหน้าว่างกด "ล้างแบบ" ได้)
  const cur = fpState.pages[fpState.activePage] || {};
  const copyBase = (viewMode === 'side' || viewMode === '3d');
  fpState.pages.push({
    name: title,
    viewMode,
    plotW: fpState.plotW || 12,
    plotD: fpState.plotD || 8,
    walls: copyBase ? JSON.parse(JSON.stringify(cur.walls || [])) : [],
    doors: copyBase ? JSON.parse(JSON.stringify(cur.doors || [])) : [],
    windows: copyBase ? JSON.parse(JSON.stringify(cur.windows || [])) : [],
    wires: copyBase ? JSON.parse(JSON.stringify(cur.wires || [])) : [],
    callouts: copyBase ? JSON.parse(JSON.stringify(cur.callouts || [])) : [],
    items: copyBase ? JSON.parse(JSON.stringify(cur.items || [])) : [],
    labels: copyBase ? JSON.parse(JSON.stringify(cur.labels || [])) : []
  });
  fpLoadPageData(fpState.pages.length - 1);
  if (typeof showToast === 'function') {
    showToast('➕ สร้าง "' + title + '" แยกหน้าเรียบร้อยแล้ว');
  }
}

function fpRenamePage() {
  const p = fpState.pages[fpState.activePage];
  if (!p) return;
  const nextName = prompt('เปลี่ยนชื่อหน้าแปลนปัจจุบัน:', p.name || `หน้า ${fpState.activePage + 1}`);
  if (nextName && nextName.trim()) {
    p.name = nextName.trim();
    fpRenderPagesBar();
    if (typeof showToast === 'function') showToast('✏️ เปลี่ยนชื่อเป็น "' + p.name + '" แล้ว');
  }
}

function fpRemoveCurrentPage() {
  if (fpState.pages.length <= 1) {
    return typeof showToast === 'function' ? showToast('ต้องมีอย่างน้อย 1 หน้าในแบบแปลน') : null;
  }
  const removed = fpState.pages[fpState.activePage]?.name || `หน้า ${fpState.activePage + 1}`;
  fpState.pages.splice(fpState.activePage, 1);
  fpState.activePage = Math.max(0, fpState.activePage - 1);
  const p = fpState.pages[fpState.activePage];
  fpState.walls = p.walls || [];
  fpState.doors = p.doors || [];
  fpState.windows = p.windows || [];
  fpState.wires = p.wires || [];
  fpState.callouts = p.callouts || [];
  fpState.items = p.items || [];
  fpState.labels = p.labels || [];
  fpRenderPagesBar();
  fpRender();
  if (typeof showToast === 'function') showToast('🗑️ ลบ "' + removed + '" แล้ว');
}
let lastBillText = '';

// วาดสัญลักษณ์มาตรฐานแบบแปลนไฟฟ้า (CAD / วสท.) ลงบน Canvas
function drawStandardCadSymbol(ctx, symId, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color || '#0f172a';
  ctx.fillStyle = color || '#0f172a';
  ctx.lineWidth = 2;

  if (symId === 'outlet' || symId === 'outlet_wp') {
    // สัญลักษณ์ปลั๊กคู่มีกราวด์มาตรฐาน (วงกลม + ขีดคู่ขนาน + ขีดกราวด์)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -10); ctx.lineTo(-4, 10);
    ctx.moveTo(4, -10); ctx.lineTo(4, 10);
    ctx.moveTo(-13, 0); ctx.lineTo(13, 0);
    ctx.stroke();
    if (symId === 'outlet_wp') {
      ctx.font = 'bold 8px sans-serif';
      ctx.fillStyle = color;
      ctx.fillText('WP', 11, -7);
    }
  } else if (symId === 'switch' || symId === 'switch2') {
    // สัญลักษณ์สวิตช์มาตรฐาน วสท. (ตัว S พร้อมก้านหักมุม)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.lineTo(11, -14);
    ctx.lineTo(16, -14);
    ctx.stroke();
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(symId === 'switch2' ? 'S2' : 'S', 0, 3.5);
  } else if (symId === 'light') {
    // สัญลักษณ์โคมไฟเพดานมาตรฐาน (วงกลมกากบาท)
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -7); ctx.lineTo(7, 7);
    ctx.moveTo(7, -7); ctx.lineTo(-7, 7);
    ctx.stroke();
  } else if (symId === 'downlight') {
    // สัญลักษณ์ดาวน์ไลท์ (วงกลมซ้อนสองชั้น)
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (symId === 'panel') {
    // สัญลักษณ์ตู้เมน MDB / Consumer Unit (สี่เหลี่ยมทึบครึ่งแนวทแยง)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-13, -8, 26, 16);
    ctx.strokeRect(-13, -8, 26, 16);
    ctx.beginPath();
    ctx.moveTo(-13, 8);
    ctx.lineTo(13, -8);
    ctx.lineTo(13, 8);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  } else if (symId === 'ac') {
    // สัญลักษณ์เครื่องปรับอากาศ (สี่เหลี่ยมผืนผ้า + AC + เส้นเป่าลม)
    ctx.fillStyle = '#ecfeff';
    ctx.fillRect(-14, -8, 28, 16);
    ctx.strokeRect(-14, -8, 28, 16);
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText('AC', 0, 3);
  } else if (symId === 'heater') {
    // สัญลักษณ์เครื่องทำน้ำอุ่น (สี่เหลี่ยม + WH)
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(-13, -9, 26, 18);
    ctx.strokeRect(-13, -9, 26, 18);
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText('WH', 0, 3);
  } else if (symId === 'ground') {
    // สัญลักษณ์หลักดิน / กราวด์ (ขีดแนวนอนลดหลั่น 3 ชั้น)
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(0, 0);
    ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
    ctx.moveTo(-6.5, 4.5); ctx.lineTo(6.5, 4.5);
    ctx.moveTo(-3, 9); ctx.lineTo(3, 9);
    ctx.stroke();
  } else if (symId === 'emergency_light') {
    // โคมไฟฉุกเฉิน (กรอบสี่เหลี่ยม + กากบาท + ป้าย EM)
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(-13, -8, 26, 16);
    ctx.strokeRect(-13, -8, 26, 16);
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText('EM', 0, 3);
  } else if (symId === 'exhaust_fan') {
    // พัดลมระบายอากาศ (วงกลม + ใบพัดกากบาท)
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
    ctx.moveTo(0, -7); ctx.lineTo(0, 7);
    ctx.stroke();
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText('EF', 0, -12);
  } else if (symId === 'water_pump') {
    // ปั๊มน้ำ (วงกลม + สามเหลี่ยมทิศทางการไหล + PUMP)
    ctx.fillStyle = '#eff6ff';
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -5); ctx.lineTo(6, 0); ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PUMP', 0, 18);
  } else if (symId === 'cctv') {
    // กล้องวงจรปิด (กรวยเลนส์ + ฐานยึด + CCTV)
    ctx.fillStyle = '#eef2ff';
    ctx.beginPath();
    ctx.moveTo(-10, -5); ctx.lineTo(6, -8); ctx.lineTo(6, 8); ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, 0); ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CCTV', -2, 3);
  }
  ctx.restore();
}

// วาดประตูมาตรฐานสถาปัตย์ (ช่องเปิดผนัง + บานประตู + เส้นโค้งวงสวิง)
function drawArchitecturalDoor(ctx, d) {
  const w = Number(d.size) || 50;
  const deg = Number(d.dir) || 0;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate((deg * Math.PI) / 180);
  // เจาะช่องผนังสีขาว
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2, -5, w + 4, 10);
  // วงกบซ้าย-ขวา
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -4); ctx.lineTo(0, 4);
  ctx.moveTo(w, -4); ctx.lineTo(w, 4);
  ctx.stroke();
  // บานประตูเปิดตั้งฉาก
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -w);
  ctx.stroke();
  // เส้นประโค้งรัศมีวงสวิงประตู
  ctx.save();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(0, 0, w, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// วาดหน้าต่างมาตรฐานสถาปัตย์ (กรอบคู่ + เส้นกระจกตรงกลาง)
function drawArchitecturalWindow(ctx, win) {
  const w = Number(win.size) || 50;
  const deg = Number(win.dir) || 0;
  ctx.save();
  ctx.translate(win.x, win.y);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, -4, w, 8);
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(0, -4, w, 8);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.stroke();
  ctx.restore();
}

// วาดเส้นชี้พร้อมหัวลูกศรและกล่องข้อความระบุชนิดสายไฟ / ท่อ / อุปกรณ์ไฟ
function drawLeaderCallout(ctx, c) {
  ctx.save();
  const x1 = c.x1, y1 = c.y1, x2 = c.x2, y2 = c.y2;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  // เส้นชี้
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // หัวลูกศรชี้ที่จุดเริ่มต้น (x1, y1)
  const headLen = 9;
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + headLen * Math.cos(angle - Math.PI / 6), y1 + headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x1 + headLen * Math.cos(angle + Math.PI / 6), y1 + headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  // กล่องป้ายข้อความที่ปลายเส้น (x2, y2)
  const lines = [
    c.dev || 'จุดอุปกรณ์ไฟฟ้า',
    c.wire ? `สาย: ${c.wire}` : '',
    c.pipe ? `ท่อ: ${c.pipe}` : ''
  ].filter(Boolean);

  ctx.font = 'bold 10px sans-serif';
  let maxW = 0;
  lines.forEach((ln, idx) => {
    ctx.font = idx === 0 ? 'bold 10px sans-serif' : '9.5px sans-serif';
    maxW = Math.max(maxW, ctx.measureText(ln).width);
  });
  const padX = 6, padY = 4, lineH = 13;
  const boxW = maxW + padX * 2;
  const boxH = lines.length * lineH + padY * 2 - 2;
  const bx = x2 >= x1 ? x2 : x2 - boxW;
  const by = y2 - boxH / 2;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 1.2;
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeRect(bx, by, boxW, boxH);

  lines.forEach((ln, idx) => {
    ctx.font = idx === 0 ? 'bold 10px sans-serif' : '9.5px sans-serif';
    ctx.fillStyle = idx === 0 ? '#0f172a' : (idx === 1 ? '#1d4ed8' : '#047857');
    ctx.fillText(ln, bx + padX, by + padY + 9 + idx * lineH);
  });
  ctx.restore();
}

// =========================================================================
// เครื่องมือเรนเดอร์ 3D Isometric & อุปกรณ์ไฟฟ้าเสมือนจริง (Realistic 3D Devices)
// =========================================================================
function fpUpdateZoomLabels() {
  const pct = `${Math.round((fpState.zoom || 1) * 100)}%`;
  if (el('fp-zoom-lbl')) el('fp-zoom-lbl').textContent = pct;
  if (el('fp-fs-zoom-lbl')) el('fp-fs-zoom-lbl').textContent = pct;
}

function fpZoomBy(delta) {
  const next = Math.max(0.4, Math.min(3.0, Number(((fpState.zoom || 1) + delta).toFixed(2))));
  fpState.zoom = next;
  fpUpdateZoomLabels();
  fpRender();
}

function fpZoomReset() {
  fpState.zoom = 1.0;
  fpState.panX = 0;
  fpState.panY = 0;
  fpUpdateZoomLabels();
  fpRender();
}

function fpApplyPlotDimensions() {
  const w = Math.max(2, Math.min(100, parseFloat(el('fp-plot-w')?.value || '12') || 12));
  const d = Math.max(2, Math.min(100, parseFloat(el('fp-plot-d')?.value || '8') || 8));
  fpState.plotW = w;
  fpState.plotD = d;
  fpSyncCurrentPageToStore();
  fpRender();
}

function fpDrawPlotBoundary() {
  const canvas = el('fp-canvas');
  if (!canvas) return;
  fpApplyPlotDimensions();
  const wM = fpState.plotW || 12;
  const dM = fpState.plotD || 8;
  const maxW = canvas.width - 140;
  const maxH = canvas.height - 150;
  const scale = Math.min(maxW / wM, maxH / dM);
  const boxW = Math.round((wM * scale) / 10) * 10;
  const boxH = Math.round((dM * scale) / 10) * 10;
  const x1 = Math.round(((canvas.width - boxW) / 2) / 10) * 10;
  const y1 = 40;
  const x2 = x1 + boxW;
  const y2 = y1 + boxH;

  fpState.walls = [
    { x1, y1, x2, y2: y1 },
    { x1: x2, y1, x2, y2 },
    { x1: x2, y1: y2, x2: x1, y2 },
    { x1, y1: y2, x2: x1, y2: y1 }
  ];
  fpState.doors = [{ x: Math.round((x1 + boxW * 0.45) / 10) * 10, y: y2, dir: 0, size: 50 }];
  fpState.windows = [{ x: Math.round((x1 + boxW * 0.35) / 10) * 10, y: y1, dir: 0, size: 70 }];
  fpState.labels = [{ text: `แปลงอาคาร ${wM} × ${dM} ม.`, x: x1 + Math.max(20, boxW / 2 - 65), y: y1 + boxH / 2 }];
  fpRender();
  if (typeof showToast === 'function') {
    showToast(`📏 สร้างกรอบแปลงขนาด ${wM} × ${dM} เมตร เรียบร้อยแล้ว`);
  }
}

function fpToggleViewMode(forceMode) {
  const cur = fpState.viewMode || 'top';
  const next = forceMode === '2d' ? 'top' : (forceMode || (cur === '3d' ? 'top' : '3d'));
  fpSetPageView(next);
  if (typeof showToast === 'function') {
    showToast(next === '3d' ? '🧊 เปิดมุมมอง 3D เสมือนจริงแล้ว' : '📐 กลับสู่โหมดแปลนด้านบน (Top View)');
  }
}

// เรนเดอร์มุมมองด้านข้าง / รูปตัดความสูงติดตั้งอุปกรณ์ (Side Elevation View)
function fpRenderSideElevationScene(ctx, canvas) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const axis = el('fp-side-axis')?.value || 'front';
  const ceilM = Math.max(2.2, Math.min(8, parseFloat(el('fp-side-ceil')?.value || '3.0') || 3.0));
  const spanM = axis === 'front' ? (fpState.plotW || 12) : (fpState.plotD || 8);

  const marginL = 85;
  const marginR = 60;
  const floorY = canvas.height - 105;
  const ceilY = 75;
  const elevH = floorY - ceilY;
  const elevW = canvas.width - marginL - marginR;

  // ตารางกริดระดับความสูง
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  for (let x = marginL; x <= marginL + elevW; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, ceilY - 20); ctx.lineTo(x, floorY + 20); ctx.stroke();
  }
  for (let y = ceilY; y <= floorY; y += 30) {
    ctx.beginPath(); ctx.moveTo(marginL - 15, y); ctx.lineTo(marginL + elevW + 15, y); ctx.stroke();
  }

  // เส้นระดับดินและพื้นอาคาร (+0.00 ม.)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(marginL - 20, floorY, elevW + 40, 14);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(marginL - 20, floorY); ctx.lineTo(marginL + elevW + 20, floorY); ctx.stroke();

  // โครงผนังด้านข้างและระดับฝ้าเพดาน
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.fillRect(marginL, ceilY, elevW, elevH);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.strokeRect(marginL, ceilY, elevW, elevH);

  // หลังคาจั่ว/สแลปจำลองด้านบน
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(marginL - 16, ceilY);
  ctx.lineTo(marginL + elevW / 2, ceilY - 36);
  ctx.lineTo(marginL + elevW + 16, ceilY);
  ctx.closePath();
  ctx.fill();

  // ไม้บรรทัดบอกระดับความสูง (เมตร) ด้านซ้าย
  ctx.save();
  ctx.strokeStyle = '#475569';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'right';
  const marks = [0, 0.3, 1.2, 1.6, 2.4, ceilM];
  marks.forEach(m => {
    if (m > ceilM) return;
    const my = floorY - (m / ceilM) * elevH;
    ctx.beginPath(); ctx.moveTo(marginL - 12, my); ctx.lineTo(marginL, my); ctx.stroke();
    ctx.fillText(`+${m.toFixed(2)}ม.`, marginL - 15, my + 3);
  });
  ctx.restore();

  // แปลงตำแหน่งแกน X หรือ Y ของแบบแปลนมาเป็นตำแหน่งแนวนอนบนรูปด้านข้าง
  const mapAlong = (val, maxCanvas) => {
    const ratio = Math.max(0.04, Math.min(0.96, val / maxCanvas));
    return marginL + ratio * elevW;
  };

  // วาดประตูในมุมมองด้านข้าง (สูง 2.00 ม.)
  const doorH = Math.min(elevH * 0.9, (2.0 / ceilM) * elevH);
  (fpState.doors || []).forEach(d => {
    const dx = axis === 'front' ? mapAlong(d.x, canvas.width) : mapAlong(d.y, canvas.height);
    const dw = Math.max(26, ((Number(d.size) || 50) / 50) * 38);
    ctx.save();
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.fillRect(dx, floorY - doorH, dw, doorH);
    ctx.strokeRect(dx, floorY - doorH, dw, doorH);
    ctx.fillStyle = '#92400e';
    ctx.beginPath(); ctx.arc(dx + dw - 6, floorY - doorH * 0.48, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });

  // วาดหน้าต่างในมุมมองด้านข้าง (จาก +0.90 ม. ถึง +2.00 ม.)
  const winBot = floorY - (0.9 / ceilM) * elevH;
  const winTop = floorY - Math.min(ceilM * 0.92, 2.0) / ceilM * elevH;
  (fpState.windows || []).forEach(win => {
    const wx = axis === 'front' ? mapAlong(win.x, canvas.width) : mapAlong(win.y, canvas.height);
    const ww = Math.max(32, ((Number(win.size) || 50) / 50) * 46);
    ctx.save();
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2;
    ctx.fillRect(wx, winTop, ww, Math.max(18, winBot - winTop));
    ctx.strokeRect(wx, winTop, ww, Math.max(18, winBot - winTop));
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, winTop); ctx.lineTo(wx + ww / 2, winBot);
    ctx.stroke();
    ctx.restore();
  });

  // เส้นเมนเดินสายระดับฝ้าเพดาน (+ceilM - 0.15ม.)
  const wireY = ceilY + 12;
  ctx.save();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(marginL + 12, wireY);
  ctx.lineTo(marginL + elevW - 12, wireY);
  ctx.stroke();
  ctx.restore();

  // ความสูงติดตั้งมาตรฐาน (เมตร) ของอุปกรณ์แต่ละชนิดในมุมมองด้านข้าง
  const elevMeterMap = {
    ground: 0.0,
    water_pump: 0.15,
    outlet: 0.30,
    outlet_wp: 0.45,
    switch: 1.20,
    switch2: 1.20,
    heater: 1.55,
    panel: 1.65,
    emergency_light: Math.min(ceilM - 0.25, 2.35),
    ac: Math.min(ceilM - 0.25, 2.40),
    cctv: Math.min(ceilM - 0.15, 2.65),
    exhaust_fan: Math.min(ceilM - 0.2, 2.55),
    light: ceilM,
    downlight: ceilM
  };

  (fpState.items || []).forEach(it => {
    const ix = axis === 'front' ? mapAlong(it.x, canvas.width) : mapAlong(it.y, canvas.height);
    const hM = elevMeterMap[it.sym] ?? 1.2;
    const iy = floorY - (hM / ceilM) * elevH;

    // เส้นท่อร้อยสายแนวดิ่งจากระดับฝ้าเพดานลงมาหาอุปกรณ์
    ctx.save();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(ix, wireY);
    ctx.lineTo(ix, iy);
    ctx.stroke();
    ctx.restore();

    const sObj = FP_SYMBOLS.find(x => x.id === it.sym) || FP_SYMBOLS[0];
    drawRealistic3DDevice(ctx, it.sym, ix, iy, sObj);

    // ป้ายบอกความสูงติดตั้ง
    ctx.save();
    ctx.font = 'bold 8px sans-serif';
    ctx.fillStyle = '#0369a1';
    ctx.textAlign = 'center';
    ctx.fillText(`+${hM.toFixed(2)}ม.`, ix, iy - 19);
    ctx.restore();
  });

  // เส้นบอกขนาดความกว้าง/ลึกแปลงด้านล่าง
  ctx.save();
  const dimY = floorY + 34;
  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(marginL, dimY); ctx.lineTo(marginL + elevW, dimY);
  ctx.moveTo(marginL, dimY - 6); ctx.lineTo(marginL, dimY + 6);
  ctx.moveTo(marginL + elevW, dimY - 6); ctx.lineTo(marginL + elevW, dimY + 6);
  ctx.stroke();
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `มุมมองด้านข้าง (${axis === 'front' ? 'ด้านกว้าง' : 'ด้านลึก'}): ${spanM} เมตร • ความสูงฝ้า ${ceilM.toFixed(1)} เมตร`,
    marginL + elevW / 2,
    dimY + 18
  );
  ctx.restore();
}

function fpUpdate3DControls() {
  const rot = parseFloat(el('fp-3d-rot')?.value || '35');
  const tilt = parseFloat(el('fp-3d-tilt')?.value || '52');
  const wallH = parseFloat(el('fp-3d-wallh')?.value || '58');
  fpState.rot3D = rot;
  fpState.tilt3D = tilt;
  fpState.wallH3D = wallH;
  if (el('fp-3d-rot-lbl')) el('fp-3d-rot-lbl').textContent = `${Math.round(rot)}°`;
  if (el('fp-3d-tilt-lbl')) el('fp-3d-tilt-lbl').textContent = `${Math.round(tilt)}°`;
  if (el('fp-3d-wallh-lbl')) el('fp-3d-wallh-lbl').textContent = `${Math.round(wallH)} px`;
  fpRender();
}

function fpProject3D(x, y, z, canvasW, canvasH) {
  const cx = canvasW / 2;
  const cy = canvasH / 2;
  const rad = ((fpState.rot3D || 35) * Math.PI) / 180;
  const tiltRad = ((fpState.tilt3D || 52) * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const scale = 0.82;

  const dx = (x - cx) * scale;
  const dy = (y - cy) * scale;
  const rx = dx * cosA - dy * sinA;
  const ry = dx * sinA + dy * cosA;

  const sx = cx + rx;
  const sy = cy + 25 + ry * Math.cos(tiltRad) - (z || 0) * Math.sin(tiltRad);
  return { x: sx, y: sy, depth: ry };
}

// วาดอุปกรณ์ไฟฟ้า 3D แบบคล้ายเหมือนจริง (Realistic Shaded 3D Models)
function drawRealistic3DDevice(ctx, symId, sx, sy, sObj) {
  ctx.save();
  ctx.translate(sx, sy);

  // เงาตกกระทบพื้น/ผนัง
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(3, 12, 14, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (symId === 'outlet' || symId === 'outlet_wp') {
    // หน้ากากปลั๊กไฟ 3D มีมิติความหนา + รูเสียบ 3 ขาคู่ + ฝาครอบกันน้ำใส (กรณี WP)
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-10, -14, 23, 26); // ขอบข้าง 3D
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-12, -16, 22, 26);
    ctx.strokeRect(-12, -16, 22, 26);
    // ช่องปลั๊กบนและล่าง
    [-8, 2].forEach(oy => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-6, oy, 2.5, 5);
      ctx.fillRect(2, oy, 2.5, 5);
      ctx.beginPath(); ctx.arc(-0.7, oy + 6.5, 1.4, 0, Math.PI * 2); ctx.fill();
    });
    if (symId === 'outlet_wp') {
      // ฝาครอบกันน้ำสีฟ้าใสเปิดแง้ม 3D
      ctx.fillStyle = 'rgba(14, 165, 233, 0.32)';
      ctx.strokeStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(-12, -16); ctx.lineTo(10, -16); ctx.lineTo(15, -23); ctx.lineTo(-7, -23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (symId === 'switch' || symId === 'switch2') {
    // แป้นสวิตช์ไฟ 3D พร้อมปุ่มกระดกและไฟสถานะสีเขียว
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-9, -13, 21, 25);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-11, -15, 20, 25);
    ctx.strokeRect(-11, -15, 20, 25);
    const count = symId === 'switch2' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const py = count === 1 ? -7 : (-10 + i * 9);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-6, py, 10, 7);
      ctx.strokeRect(-6, py, 10, 7);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(-3, py + 2.5, 4, 1.5);
    }
  } else if (symId === 'light' || symId === 'downlight') {
    // โคมไฟ LED 3D พร้อมรัศมีแสงสว่างนวล
    const grad = ctx.createRadialGradient(0, 6, 2, 0, 14, 26);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(22, 26); ctx.lineTo(-22, 26);
    ctx.closePath();
    ctx.fill();

    // ตัวโคมทรงกระบอกแบน 3D
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (symId === 'panel') {
    // ตู้คอนซูมเมอร์ / MDB 3D โลหะสีขาวครีม + ฝาใสเห็นลูกย่อยเบรกเกอร์
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(14, -18); ctx.lineTo(20, -22); ctx.lineTo(20, 12); ctx.lineTo(14, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-15, -18, 29, 34);
    ctx.strokeRect(-15, -18, 29, 34);
    // ช่องหน้าต่างเบรกเกอร์
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-11, -10, 21, 14);
    // คันโยกเมน & ลูกย่อย
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-9, -7, 5, 8);
    ctx.fillStyle = '#38bdf8';
    for (let b = 0; b < 4; b++) {
      ctx.fillRect(-2 + b * 3, -7, 2, 8);
    }
  } else if (symId === 'ac') {
    // คอยล์เย็นแอร์ติดผนัง 3D ทรงกล่องโค้ง + บานสวิง + ลมเย็นสีฟ้า
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-20, -10); ctx.lineTo(-14, -15); ctx.lineTo(24, -15); ctx.lineTo(18, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-20, -10, 38, 15);
    ctx.strokeRect(-20, -10, 38, 15);
    // ช่องลม & ไฟสถานะ
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-17, 1, 32, 2.5);
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.arc(13, -5, 1.6, 0, Math.PI * 2); ctx.fill();
    // เส้นลมเย็น
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 1.3;
    [-10, 0, 10].forEach(lx => {
      ctx.beginPath();
      ctx.moveTo(lx, 5);
      ctx.quadraticCurveTo(lx - 3, 11, lx + 2, 16);
      ctx.stroke();
    });
  } else if (symId === 'heater') {
    // เครื่องทำน้ำอุ่น 3D ทรงตั้ง + ปุ่มปรับอุณหภูมิ + สายฝักบัว
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(-10, -17, 23, 30);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-12, -19, 22, 30);
    ctx.strokeRect(-12, -19, 22, 30);
    // หน้าปัดปรับอุณหภูมิ + ปุ่ม ELCB
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.arc(-1, -5, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-7, 4, 4, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(1, 4, 4, 3);
    // สายฝักบัวโค้งด้านล่าง
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1, 11);
    ctx.quadraticCurveTo(-8, 22, 6, 20);
    ctx.stroke();
  } else if (symId === 'ground') {
    // แท่งกราวด์ทองแดงปักดิน 3D + แคลมป์หัวใจ + สายดินสีเขียว
    ctx.fillStyle = '#854d0e';
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-3.5, -8, 7, 5);
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.quadraticCurveTo(10, -14, 15, -8);
    ctx.stroke();
  } else if (symId === 'emergency_light') {
    // โคมไฟฉุกเฉิน 3D กล่องแบต + โคมตาคู่ด้านบน
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-13, -6, 26, 14);
    ctx.strokeRect(-13, -6, 26, 14);
    [-7, 7].forEach(hx => {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(hx, -10, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(hx, -10, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-2, 1, 4, 2.5);
  } else if (symId === 'exhaust_fan') {
    // พัดลมระบายอากาศ 3D กรอบสี่เหลี่ยม + ใบพัด 4 แฉก
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 2 + 0.3);
      ctx.fillRect(-1.5, -8, 3, 16);
      ctx.restore();
    }
  } else if (symId === 'water_pump') {
    // ปั๊มน้ำอัตโนมัติ 3D ถังแรงดันทรงกระบอก + มอเตอร์ + ท่อน้ำ
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-12, -10, 16, 18);
    ctx.strokeRect(-12, -10, 16, 18);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(8, -2, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -10); ctx.lineTo(-4, -16); ctx.lineTo(6, -16);
    ctx.stroke();
  } else if (symId === 'cctv') {
    // กล้องวงจรปิด 3D ทรงกระบอกพร้อมขายึดและเลนส์
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-6, 0); ctx.stroke();
    ctx.save();
    ctx.rotate(-0.25);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-8, -7, 20, 11);
    ctx.strokeRect(-8, -7, 20, 11);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.ellipse(12, -1.5, 2.5, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(12, -4, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ป้ายชื่ออุปกรณ์สั้นๆ ใต้โมเดล 3D
  if (sObj) {
    ctx.font = 'bold 8.5px sans-serif';
    const tag = sObj.code || sObj.label;
    const tw = ctx.measureText(tag).width + 6;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(-tw / 2, 14, tw, 12);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(tag, 0, 23);
  }
  ctx.restore();
}

function fpRender3DScene(ctx, canvas) {
  // พื้นหลังห้องแบบ 3D Studio
  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const wallH = fpState.wallH3D || 58;
  const xray = el('fp-3d-xray') ? el('fp-3d-xray').checked : true;

  // แผ่นพื้นบ้าน 3D (Floor Slab)
  const pTL = fpProject3D(30, 30, 0, canvas.width, canvas.height);
  const pTR = fpProject3D(canvas.width - 30, 30, 0, canvas.width, canvas.height);
  const pBR = fpProject3D(canvas.width - 30, canvas.height - 30, 0, canvas.width, canvas.height);
  const pBL = fpProject3D(30, canvas.height - 30, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pTL.x, pTL.y); ctx.lineTo(pTR.x, pTR.y);
  ctx.lineTo(pBR.x, pBR.y); ctx.lineTo(pBL.x, pBL.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ตารางกระเบื้องพื้น 3D
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 0.8;
  for (let gx = 40; gx <= canvas.width - 40; gx += 40) {
    const a = fpProject3D(gx, 30, 0, canvas.width, canvas.height);
    const b = fpProject3D(gx, canvas.height - 30, 0, canvas.width, canvas.height);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let gy = 40; gy <= canvas.height - 40; gy += 40) {
    const a = fpProject3D(30, gy, 0, canvas.width, canvas.height);
    const b = fpProject3D(canvas.width - 30, gy, 0, canvas.width, canvas.height);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.restore();

  // ชื่อห้องบนพื้น 3D
  ctx.save();
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  (fpState.labels || []).forEach(l => {
    const lp = fpProject3D(l.x + 25, l.y, 1, canvas.width, canvas.height);
    ctx.fillText(l.text, lp.x, lp.y);
  });
  ctx.restore();

  // เส้นเดินสายไฟ 3D (ลอยระดับฝ้าเพดาน)
  ctx.save();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([5, 4]);
  (fpState.wires || []).forEach(w => {
    const a = fpProject3D(w.x1, w.y1, wallH * 0.92, canvas.width, canvas.height);
    const b = fpProject3D(w.x2, w.y2, wallH * 0.92, canvas.width, canvas.height);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  });
  ctx.restore();

  // ผนังอาคาร 3D (เรียงตามความลึก Painter's Algorithm)
  const sortedWalls = [...(fpState.walls || [])].map(w => {
    const mid = fpProject3D((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2, 0, canvas.width, canvas.height);
    return { w, depth: mid.depth };
  }).sort((a, b) => a.depth - b.depth);

  sortedWalls.forEach(({ w }) => {
    const b1 = fpProject3D(w.x1, w.y1, 0, canvas.width, canvas.height);
    const b2 = fpProject3D(w.x2, w.y2, 0, canvas.width, canvas.height);
    const t1 = fpProject3D(w.x1, w.y1, wallH, canvas.width, canvas.height);
    const t2 = fpProject3D(w.x2, w.y2, wallH, canvas.width, canvas.height);

    ctx.save();
    ctx.fillStyle = xray ? 'rgba(203, 213, 225, 0.55)' : 'rgba(226, 232, 240, 0.95)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y);
    ctx.lineTo(t2.x, t2.y); ctx.lineTo(t1.x, t1.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // สันบนผนังสีเข้ม
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
    ctx.restore();
  });

  // ประตู 3D (บานไม้สีน้ำตาล + วงกบ)
  (fpState.doors || []).forEach(d => {
    const w = Number(d.size) || 50;
    const rad = ((Number(d.dir) || 0) * Math.PI) / 180;
    const x2 = d.x + Math.cos(rad) * w;
    const y2 = d.y + Math.sin(rad) * w;
    const ox = d.x - Math.sin(rad) * w * 0.85;
    const oy = d.y + Math.cos(rad) * w * 0.85;
    const dh = wallH * 0.82;

    const p0 = fpProject3D(d.x, d.y, 0, canvas.width, canvas.height);
    const pOpen = fpProject3D(ox, oy, 0, canvas.width, canvas.height);
    const t0 = fpProject3D(d.x, d.y, dh, canvas.width, canvas.height);
    const tOpen = fpProject3D(ox, oy, dh, canvas.width, canvas.height);

    ctx.save();
    ctx.fillStyle = 'rgba(180, 83, 9, 0.85)';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y); ctx.lineTo(pOpen.x, pOpen.y);
    ctx.lineTo(tOpen.x, tOpen.y); ctx.lineTo(t0.x, t0.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // เส้นรัศมีเปิดบนพื้น
    const pEnd = fpProject3D(x2, y2, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#b45309';
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(pOpen.x, pOpen.y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke();
    ctx.restore();
  });

  // หน้าต่าง 3D (บานกระจกสีฟ้าใส)
  (fpState.windows || []).forEach(win => {
    const w = Number(win.size) || 50;
    const rad = ((Number(win.dir) || 0) * Math.PI) / 180;
    const x2 = win.x + Math.cos(rad) * w;
    const y2 = win.y + Math.sin(rad) * w;
    const zBot = wallH * 0.32;
    const zTop = wallH * 0.82;

    const b1 = fpProject3D(win.x, win.y, zBot, canvas.width, canvas.height);
    const b2 = fpProject3D(x2, y2, zBot, canvas.width, canvas.height);
    const t1 = fpProject3D(win.x, win.y, zTop, canvas.width, canvas.height);
    const t2 = fpProject3D(x2, y2, zTop, canvas.width, canvas.height);

    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y);
    ctx.lineTo(t2.x, t2.y); ctx.lineTo(t1.x, t1.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // อุปกรณ์ไฟฟ้า 3D เสมือนจริง (จัดระดับความสูงติดตั้งตามจริงของแต่ละอุปกรณ์)
  const heightMap = {
    ground: 2,
    outlet: wallH * 0.22,
    outlet_wp: wallH * 0.25,
    water_pump: 6,
    switch: wallH * 0.52,
    switch2: wallH * 0.52,
    panel: wallH * 0.65,
    heater: wallH * 0.62,
    emergency_light: wallH * 0.82,
    ac: wallH * 0.85,
    cctv: wallH * 0.90,
    exhaust_fan: wallH * 0.88,
    light: wallH * 0.96,
    downlight: wallH * 0.96
  };

  const sortedItems = [...(fpState.items || [])].map(it => {
    const z = heightMap[it.sym] ?? wallH * 0.5;
    const pt = fpProject3D(it.x, it.y, z, canvas.width, canvas.height);
    return { it, pt, z };
  }).sort((a, b) => a.pt.depth - b.pt.depth);

  sortedItems.forEach(({ it, pt, z }) => {
    // เส้นประแนวดิ่งบอกระดับความสูงติดตั้งจากพื้นถึงอุปกรณ์
    if (z > 8) {
      const floorPt = fpProject3D(it.x, it.y, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(floorPt.x, floorPt.y); ctx.lineTo(pt.x, pt.y); ctx.stroke();
      ctx.restore();
    }
    const sObj = FP_SYMBOLS.find(x => x.id === it.sym) || FP_SYMBOLS[0];
    drawRealistic3DDevice(ctx, it.sym, pt.x, pt.y, sObj);
  });

  // ป้ายหัวมุม 3D View
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.fillRect(12, 12, 235, 26);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('🧊 มุมมอง 3D เสมือนจริง (ลากหมุนได้)', 20, 29);
  ctx.restore();
}

// FLOOR PLAN CANVAS
function initFloorPlan() {
  const symGrid = el('fp-symbols-grid');
  if (symGrid) {
    symGrid.innerHTML = FP_SYMBOLS.map(s => `
      <button type="button" onclick="fpSelectSym('${s.id}')" id="fpsym-${s.id}" class="sub-pill ${s.id === 'outlet' ? 'active' : ''}">${s.label} (${s.code})</button>
    `).join('');
  }
  fpRenderPagesBar();
  fpLoadTemplate();

  const canvas = el('fp-canvas');
  if (!canvas) return;
  const getPt = (e, useChanged) => {
    const r = canvas.getBoundingClientRect();
    const src = useChanged && e.changedTouches ? e.changedTouches[0] : (e.touches ? e.touches[0] : e);
    const sx = ((src.clientX - r.left) / r.width) * canvas.width;
    const sy = ((src.clientY - r.top) / r.height) * canvas.height;
    const z = fpState.zoom || 1;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const rawX = (sx - cx - (fpState.panX || 0)) / z + cx;
    const rawY = (sy - cy - (fpState.panY || 0)) / z + cy;
    if (fpState.snapGrid !== false) {
      return {
        x: Math.round(rawX / 10) * 10,
        y: Math.round(rawY / 10) * 10
      };
    }
    return { x: Math.round(rawX), y: Math.round(rawY) };
  };

  const onDown = (e) => {
    e.preventDefault();
    if (fpState.viewMode === '3d') {
      const src = e.touches ? e.touches[0] : e;
      fpState.rotDragX = src.clientX;
      return;
    }
    const pt = getPt(e, false);
    if (fpState.tool === 'symbol') {
      fpState.items.push({ sym: fpState.activeSym, x: pt.x, y: pt.y });
      fpRender();
    } else if (fpState.tool === 'door') {
      const dir = parseInt(el('fp-arch-dir')?.value || '0') || 0;
      const size = parseInt(el('fp-arch-size')?.value || '50') || 50;
      fpState.doors.push({ x: pt.x, y: pt.y, dir, size });
      fpRender();
    } else if (fpState.tool === 'window') {
      const dir = parseInt(el('fp-arch-dir')?.value || '0') || 0;
      const size = parseInt(el('fp-arch-size')?.value || '50') || 50;
      fpState.windows.push({ x: pt.x, y: pt.y, dir, size });
      fpRender();
    } else if (fpState.tool === 'text') {
      const txt = prompt('กรอกชื่อห้อง / จุดติดตั้ง:', 'ห้องนอน 1');
      if (txt) {
        fpState.labels.push({ text: txt, x: pt.x, y: pt.y });
        fpRender();
      }
    } else if (fpState.tool === 'erase') {
      fpState.items = fpState.items.filter(it => Math.hypot(it.x - pt.x, it.y - pt.y) > 20);
      fpState.doors = fpState.doors.filter(d => Math.hypot(d.x - pt.x, d.y - pt.y) > 28);
      fpState.windows = fpState.windows.filter(w => Math.hypot(w.x - pt.x, w.y - pt.y) > 28);
      fpState.callouts = fpState.callouts.filter(c => Math.hypot(c.x1 - pt.x, c.y1 - pt.y) > 22 && Math.hypot(c.x2 - pt.x, c.y2 - pt.y) > 28);
      fpState.wires = fpState.wires.filter(w => Math.hypot((w.x1 + w.x2) / 2 - pt.x, (w.y1 + w.y2) / 2 - pt.y) > 24);
      fpState.labels = fpState.labels.filter(lb => Math.hypot(lb.x - pt.x, lb.y - pt.y) > 25);
      fpRender();
    } else {
      fpState.dragStart = pt;
      fpState.dragCurr = pt;
    }
  };

  const onMove = (e) => {
    if (fpState.viewMode === '3d') {
      if (fpState.rotDragX === null) return;
      e.preventDefault();
      const src = e.touches ? e.touches[0] : e;
      const dx = src.clientX - fpState.rotDragX;
      fpState.rotDragX = src.clientX;
      let nextRot = (fpState.rot3D || 35) + dx * 0.45;
      if (nextRot > 180) nextRot -= 360;
      if (nextRot < -180) nextRot += 360;
      fpState.rot3D = nextRot;
      if (el('fp-3d-rot')) el('fp-3d-rot').value = Math.round(nextRot);
      if (el('fp-3d-rot-lbl')) el('fp-3d-rot-lbl').textContent = `${Math.round(nextRot)}°`;
      fpRender();
      return;
    }
    if (!fpState.dragStart) return;
    e.preventDefault();
    fpState.dragCurr = getPt(e, false);
    fpRender();
  };

  const onUp = (e) => {
    if (fpState.viewMode === '3d') {
      fpState.rotDragX = null;
      return;
    }
    if (!fpState.dragStart) return;
    const pt = getPt(e, true);
    if (fpState.tool === 'wall') {
      fpState.walls.push({ x1: fpState.dragStart.x, y1: fpState.dragStart.y, x2: pt.x, y2: pt.y });
    } else if (fpState.tool === 'wire') {
      const wireSpec = el('fp-wire-spec')?.value || '';
      const pipeSpec = el('fp-pipe-spec')?.value || '';
      fpState.wires.push({ x1: fpState.dragStart.x, y1: fpState.dragStart.y, x2: pt.x, y2: pt.y, wire: wireSpec, pipe: pipeSpec });
    } else if (fpState.tool === 'callout') {
      const dev = (el('fp-callout-dev')?.value || '').trim() || 'จุดติดตั้งอุปกรณ์';
      const wire = el('fp-wire-spec')?.value || '';
      const pipe = el('fp-pipe-spec')?.value || '';
      const endX = Math.hypot(pt.x - fpState.dragStart.x, pt.y - fpState.dragStart.y) < 15 ? fpState.dragStart.x + 50 : pt.x;
      const endY = Math.hypot(pt.x - fpState.dragStart.x, pt.y - fpState.dragStart.y) < 15 ? fpState.dragStart.y - 30 : pt.y;
      fpState.callouts.push({ x1: fpState.dragStart.x, y1: fpState.dragStart.y, x2: endX, y2: endY, dev, wire, pipe });
    }
    fpState.dragStart = null;
    fpState.dragCurr = null;
    fpRender();
  };

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    fpZoomBy(e.deltaY < 0 ? 0.1 : -0.1);
  }, { passive: false });

  const wrappedTouchStart = (e) => {
    if (e.touches && e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      fpState.pinchDist = Math.hypot(dx, dy);
      fpState.panStart = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
      fpState.dragStart = null;
      return;
    }
    onDown(e);
  };

  const wrappedTouchMove = (e) => {
    if (e.touches && e.touches.length === 2 && fpState.pinchDist) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / fpState.pinchDist;
      fpState.pinchDist = dist;
      fpState.zoom = Math.max(0.4, Math.min(3.0, Number(((fpState.zoom || 1) * ratio).toFixed(2))));

      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      if (fpState.panStart) {
        fpState.panX = (fpState.panX || 0) + (midX - fpState.panStart.x);
        fpState.panY = (fpState.panY || 0) + (midY - fpState.panStart.y);
      }
      fpState.panStart = { x: midX, y: midY };
      fpUpdateZoomLabels();
      fpRender();
      return;
    }
    onMove(e);
  };

  const wrappedTouchEnd = (e) => {
    if (fpState.pinchDist && (!e.touches || e.touches.length < 2)) {
      fpState.pinchDist = null;
      fpState.panStart = null;
      return;
    }
    onUp(e);
  };

  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', wrappedTouchStart, { passive: false });
  canvas.addEventListener('touchmove', wrappedTouchMove, { passive: false });
  canvas.addEventListener('touchend', wrappedTouchEnd);
}

function fpRenderFullscreenSubbar() {
  const sub = el('fp-fs-subbar');
  if (!sub) return;
  const t = fpState.tool;
  if (t === 'symbol') {
    sub.innerHTML = FP_SYMBOLS.map(s => `
      <button type="button" onclick="fpSelectSym('${s.id}')" class="fp-fs-chip ${fpState.activeSym === s.id ? 'active' : ''}">${s.label} (${s.code})</button>
    `).join('');
  } else if (t === 'door' || t === 'window') {
    const curDir = el('fp-arch-dir')?.value || '0';
    const curSize = el('fp-arch-size')?.value || '50';
    sub.innerHTML = `
      <span style="color:#fde68a; font-weight:700;">${t === 'door' ? '🚪 ประตู:' : '🪟 หน้าต่าง:'}</span>
      <select onchange="if(el('fp-arch-dir'))el('fp-arch-dir').value=this.value;" style="width:auto; padding:0.18rem 0.35rem; font-size:0.7rem; background:#0f172a; color:#fff; border-color:#475569;">
        <option value="0" ${curDir==='0'?'selected':''}>แนวนอน (0°)</option>
        <option value="90" ${curDir==='90'?'selected':''}>แนวตั้ง (90°)</option>
        <option value="180" ${curDir==='180'?'selected':''}>กลับด้าน (180°)</option>
        <option value="270" ${curDir==='270'?'selected':''}>ตั้งกลับด้าน (270°)</option>
      </select>
      <select onchange="if(el('fp-arch-size'))el('fp-arch-size').value=this.value;" style="width:auto; padding:0.18rem 0.35rem; font-size:0.7rem; background:#0f172a; color:#fff; border-color:#475569;">
        <option value="40" ${curSize==='40'?'selected':''}>0.80 ม.</option>
        <option value="50" ${curSize==='50'?'selected':''}>0.90-1.00 ม.</option>
        <option value="70" ${curSize==='70'?'selected':''}>1.40 ม.</option>
        <option value="90" ${curSize==='90'?'selected':''}>1.80 ม.</option>
      </select>
    `;
  } else if (t === 'wire' || t === 'callout') {
    const wVal = el('fp-wire-spec')?.value || '';
    const pVal = el('fp-pipe-spec')?.value || '';
    const dVal = el('fp-callout-dev')?.value || '';
    sub.innerHTML = `
      <span style="color:#93c5fd; font-weight:700;">สาย/ท่อ:</span>
      <input type="text" value="${wVal.replace(/"/g, '&quot;')}" oninput="if(el('fp-wire-spec'))el('fp-wire-spec').value=this.value;" placeholder="ชนิดสายไฟ" style="width:9.5rem; padding:0.2rem 0.4rem; font-size:0.7rem; background:#0f172a; color:#fff; border-color:#475569;" />
      <input type="text" value="${pVal.replace(/"/g, '&quot;')}" oninput="if(el('fp-pipe-spec'))el('fp-pipe-spec').value=this.value;" placeholder="ชนิดท่อ" style="width:8.5rem; padding:0.2rem 0.4rem; font-size:0.7rem; background:#0f172a; color:#fff; border-color:#475569;" />
      <input type="text" value="${dVal.replace(/"/g, '&quot;')}" oninput="if(el('fp-callout-dev'))el('fp-callout-dev').value=this.value;" placeholder="ชื่ออุปกรณ์/วงจร" style="width:8.5rem; padding:0.2rem 0.4rem; font-size:0.7rem; background:#0f172a; color:#fff; border-color:#475569;" />
    `;
  } else {
    sub.innerHTML = `<span style="color:#cbd5e1;">${t === 'wall' ? '🧱 ลากนิ้ว/เมาส์เพื่อวาดผนัง' : (t === 'text' ? '🔤 แตะบนผังเพื่อใส่ชื่อห้อง' : '❌ แตะบนวัตถุเพื่อลบออก')}</span>`;
  }
}

function fpToggleFullscreen(forceOpen) {
  const sec = el('sub-plan');
  if (!sec) return;
  const open = typeof forceOpen === 'boolean' ? forceOpen : !sec.classList.contains('fp-fullscreen');
  sec.classList.toggle('fp-fullscreen', open);
  document.body.style.overflow = open ? 'hidden' : '';
  fpRenderFullscreenSubbar();
  fpRender();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const sec = el('sub-plan');
    if (sec && sec.classList.contains('fp-fullscreen')) {
      fpToggleFullscreen(false);
    }
  }
});

function fpSetTool(t) {
  fpState.tool = t;
  ['symbol', 'wall', 'door', 'window', 'wire', 'callout', 'text', 'erase'].forEach(k => {
    const btn = el('fp-tool-' + k);
    if (btn) btn.className = k === t ? 'btn-h btn-blue' : 'btn-h btn-slate';
    const fsBtn = el('fp-fstool-' + k);
    if (fsBtn) fsBtn.classList.toggle('active', k === t);
  });
  el('fp-symbol-bar')?.classList.toggle('hidden', t !== 'symbol');
  el('fp-arch-bar')?.classList.toggle('hidden', t !== 'door' && t !== 'window');
  el('fp-wire-bar')?.classList.toggle('hidden', t !== 'wire' && t !== 'callout');
  if (el('fp-arch-hint')) {
    el('fp-arch-hint').textContent = t === 'door'
      ? '🚪 แตะวางประตูบนผนัง (เลือกทิศทางเปิดและความกว้างบาน):'
      : '🪟 แตะวางหน้าต่างบนผนัง (เลือกแนวผนังและความกว้างช่องหน้าต่าง):';
  }
  fpRenderFullscreenSubbar();
}

function fpSelectSym(id) {
  fpState.activeSym = id;
  const s = FP_SYMBOLS.find(x => x.id === id);
  if (s) {
    if (el('fp-callout-dev')) el('fp-callout-dev').value = `${s.label} (${s.code})`;
  }
  fpSetTool('symbol');
  FP_SYMBOLS.forEach(sym => el('fpsym-' + sym.id)?.classList.toggle('active', sym.id === id));
  fpRenderFullscreenSubbar();
}

function fpToggleLegend() {
  fpState.showLegend = !fpState.showLegend;
  const btn = el('btn-fp-legend');
  if (btn) btn.className = fpState.showLegend ? 'btn-h btn-blue' : 'btn-h btn-slate';
  fpRender();
}

function fpLoadTemplate() {
  const tpl = el('fp-template')?.value || '1bed';
  fpState.walls = [];
  fpState.doors = [];
  fpState.windows = [];
  fpState.labels = [];
  if (tpl === 'studio') {
    fpState.walls = [
      { x1: 60, y1: 40, x2: 700, y2: 40 }, { x1: 700, y1: 40, x2: 700, y2: 400 },
      { x1: 700, y1: 400, x2: 60, y2: 400 }, { x1: 60, y1: 400, x2: 60, y2: 40 }
    ];
    fpState.doors = [{ x: 350, y: 400, dir: 0, size: 60 }];
    fpState.windows = [
      { x: 140, y: 40, dir: 0, size: 70 },
      { x: 500, y: 40, dir: 0, size: 70 }
    ];
    fpState.labels = [{ text: 'โถงร้านค้า / สตูดิโอ', x: 310, y: 220 }];
  } else if (tpl === '1bed') {
    fpState.walls = [
      { x1: 60, y1: 40, x2: 700, y2: 40 }, { x1: 700, y1: 40, x2: 700, y2: 420 },
      { x1: 700, y1: 420, x2: 60, y2: 420 }, { x1: 60, y1: 420, x2: 60, y2: 40 },
      { x1: 380, y1: 40, x2: 380, y2: 260 }, { x1: 380, y1: 260, x2: 700, y2: 260 },
      { x1: 520, y1: 260, x2: 520, y2: 420 }
    ];
    fpState.doors = [
      { x: 180, y: 420, dir: 0, size: 50 },   // ประตูทางเข้าหลัก
      { x: 380, y: 180, dir: 90, size: 50 },  // ประตูห้องนอน
      { x: 430, y: 260, dir: 180, size: 40 }, // ประตูห้องน้ำ
      { x: 580, y: 260, dir: 180, size: 50 }  // ประตูห้องครัว
    ];
    fpState.windows = [
      { x: 150, y: 40, dir: 0, size: 70 },
      { x: 490, y: 40, dir: 0, size: 70 },
      { x: 60, y: 170, dir: 90, size: 70 },
      { x: 700, y: 310, dir: 90, size: 50 }
    ];
    fpState.labels = [
      { text: 'ห้องนั่งเล่น', x: 170, y: 220 },
      { text: 'ห้องนอน', x: 500, y: 150 },
      { text: 'ห้องน้ำ', x: 425, y: 350 },
      { text: 'ครัว', x: 595, y: 350 }
    ];
  } else if (tpl === '2bed') {
    fpState.walls = [
      { x1: 40, y1: 40, x2: 720, y2: 40 }, { x1: 720, y1: 40, x2: 720, y2: 420 },
      { x1: 720, y1: 420, x2: 40, y2: 420 }, { x1: 40, y1: 420, x2: 40, y2: 40 },
      { x1: 280, y1: 40, x2: 280, y2: 240 }, { x1: 40, y1: 240, x2: 280, y2: 240 },
      { x1: 500, y1: 40, x2: 500, y2: 240 }, { x1: 500, y1: 240, x2: 720, y2: 240 }
    ];
    fpState.doors = [
      { x: 360, y: 420, dir: 0, size: 60 },
      { x: 200, y: 240, dir: 180, size: 50 },
      { x: 520, y: 240, dir: 180, size: 50 }
    ];
    fpState.windows = [
      { x: 110, y: 40, dir: 0, size: 70 },
      { x: 570, y: 40, dir: 0, size: 70 },
      { x: 350, y: 40, dir: 0, size: 70 }
    ];
    fpState.labels = [
      { text: 'ห้องนอน 1', x: 120, y: 140 },
      { text: 'โถงกลาง', x: 350, y: 310 },
      { text: 'ห้องนอน 2', x: 575, y: 140 }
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
  if (fpState.callouts.length) fpState.callouts.pop();
  else if (fpState.items.length) fpState.items.pop();
  else if (fpState.wires.length) fpState.wires.pop();
  else if (fpState.doors.length) fpState.doors.pop();
  else if (fpState.windows.length) fpState.windows.pop();
  else if (fpState.walls.length) fpState.walls.pop();
  fpRender();
}

function fpClear() {
  fpState.items = [];
  fpState.wires = [];
  fpState.callouts = [];
  fpState.doors = [];
  fpState.windows = [];
  fpState.labels = [];
  fpState.bgImg = null;
  fpRender();
}

function fpRender() {
  fpSyncCurrentPageToStore();
  const canvas = el('fp-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  const z = fpState.zoom || 1;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  ctx.translate(cx + (fpState.panX || 0), cy + (fpState.panY || 0));
  ctx.scale(z, z);
  ctx.translate(-cx, -cy);

  if (fpState.viewMode === '3d') {
    fpRender3DScene(ctx, canvas);
    ctx.restore();
    return;
  }
  if (fpState.viewMode === 'side') {
    fpRenderSideElevationScene(ctx, canvas);
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (fpState.bgImg) {
    ctx.globalAlpha = 0.35;
    ctx.drawImage(fpState.bgImg, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }

  // ตารางกริด 20px
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y <= canvas.height; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  // ผนังอาคาร
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'square';
  fpState.walls.forEach(w => { ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke(); });

  // ประตู & หน้าต่างมาตรฐานสถาปัตย์
  (fpState.doors || []).forEach(d => drawArchitecturalDoor(ctx, d));
  (fpState.windows || []).forEach(win => drawArchitecturalWindow(ctx, win));

  // เส้นเดินสายไฟ + ป้ายชนิดสาย/ท่อกลางเส้น (ถ้ามี)
  ctx.save();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([6, 4]);
  fpState.wires.forEach(w => {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
    if (w.wire || w.pipe) {
      const mx = (w.x1 + w.x2) / 2;
      const my = (w.y1 + w.y2) / 2;
      const tag = [w.wire, w.pipe].filter(Boolean).join(' | ');
      ctx.save();
      ctx.setLineDash([]);
      ctx.font = 'bold 8.5px sans-serif';
      const tw = ctx.measureText(tag).width + 8;
      ctx.fillStyle = 'rgba(239, 246, 255, 0.92)';
      ctx.fillRect(mx - tw / 2, my - 8, tw, 13);
      ctx.fillStyle = '#1e40af';
      ctx.textAlign = 'center';
      ctx.fillText(tag, mx, my + 1.5);
      ctx.restore();
    }
  });
  ctx.restore();

  // ชื่อห้อง
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 13px sans-serif';
  fpState.labels.forEach(l => ctx.fillText(l.text, l.x, l.y));

  // สัญลักษณ์อุปกรณ์ไฟฟ้ามาตรฐาน CAD
  const autoCallout = !!el('fp-auto-callout')?.checked;
  fpState.items.forEach(it => {
    const s = FP_SYMBOLS.find(x => x.id === it.sym) || FP_SYMBOLS[0];
    drawStandardCadSymbol(ctx, s.id, it.x, it.y, s.color);
    if (autoCallout) {
      ctx.save();
      ctx.font = '8.5px sans-serif';
      const specTxt = `${s.code}: ${s.wireSpec} • ${s.pipeSpec}`;
      const tw = ctx.measureText(specTxt).width + 6;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(it.x - tw / 2, it.y + 13, tw, 12);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(specTxt, it.x, it.y + 22);
      ctx.restore();
    }
  });

  // ลูกศรข้อความชี้สายไฟ / ท่อ / อุปกรณ์
  (fpState.callouts || []).forEach(c => drawLeaderCallout(ctx, c));

  // เส้นพรีวิวขณะลากเมาส์/นิ้ว
  if (fpState.dragStart && fpState.dragCurr) {
    ctx.save();
    ctx.strokeStyle = fpState.tool === 'wall' ? '#0f172a' : '#2563eb';
    ctx.lineWidth = fpState.tool === 'wall' ? 5 : 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(fpState.dragStart.x, fpState.dragStart.y);
    ctx.lineTo(fpState.dragCurr.x, fpState.dragCurr.y);
    ctx.stroke();
    ctx.restore();
  }

  // กล่องคำอธิบายสัญลักษณ์มาตรฐาน (CAD Legend) ด้านล่างของแบบ ปรับขนาดรองรับ 14 สัญลักษณ์ (7 คอลัมน์ × 2 แถว)
  if (fpState.showLegend) {
    ctx.save();
    const legX = 10, legY = canvas.height - 78, legW = canvas.width - 20, legH = 68;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.fillRect(legX, legY, legW, legH);
    ctx.strokeRect(legX, legY, legW, legH);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.fillText('คำอธิบายสัญลักษณ์แบบแปลนมาตรฐาน (CAD / วสท. — รวมอุปกรณ์เฉพาะทาง):', legX + 8, legY + 13);

    const cols = 7;
    const colW = (legW - 12) / cols;
    FP_SYMBOLS.forEach((sym, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const sx = legX + 16 + c * colW;
      const sy = legY + 30 + r * 23;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(0.58, 0.58);
      drawStandardCadSymbol(ctx, sym.id, 0, 0, sym.color);
      ctx.restore();
      ctx.fillStyle = '#1e293b';
      ctx.font = '8.2px sans-serif';
      ctx.fillText(`${sym.label}`, sx + 11, sy + 3);
    });
    ctx.restore();
  }

  fpSyncCurrentPageToStore();
  const counts = {};
  const allPages = Array.isArray(fpState.pages) && fpState.pages.length ? fpState.pages : [{ items: fpState.items || [] }];
  allPages.forEach(pg => (pg.items || []).forEach(it => { counts[it.sym] = (counts[it.sym] || 0) + 1; }));
  const parts = Object.entries(counts).map(([k, v]) => `${FP_SYMBOLS.find(s => s.id === k)?.label}: ${v} จุด`);
  const archInfo = [];
  if (fpState.doors?.length) archInfo.push(`ประตู ${fpState.doors.length} บาน`);
  if (fpState.windows?.length) archInfo.push(`หน้าต่าง ${fpState.windows.length} ช่อง`);
  if (fpState.callouts?.length) archInfo.push(`ป้ายชี้แบบ ${fpState.callouts.length} จุด`);
  // ป้ายบอกขนาดแปลงที่กำหนดในมุมมองด้านบน
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.fillRect(10, 10, 215, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(`📐 ผังด้านบน • แปลง ${fpState.plotW || 12} × ${fpState.plotD || 8} ม.`, 18, 24);
  ctx.restore();

  ctx.restore();

  const summaryLines = [
    parts.length ? parts.join(' • ') : 'แตะบนผังด้านบนเพื่อวางสัญลักษณ์อุปกรณ์ไฟฟ้ามาตรฐาน วสท.',
    archInfo.length ? `องค์ประกอบแบบแปลน: ${archInfo.join(' • ')}` : ''
  ].filter(Boolean);
  if (el('fp-summary-text')) el('fp-summary-text').textContent = summaryLines.join(' | ');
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

function fpToggleSnap() {
  fpState.snapGrid = !(fpState.snapGrid !== false);
  const btn = el('btn-fp-snap');
  if (btn) btn.className = fpState.snapGrid ? 'btn-h btn-blue' : 'btn-h btn-slate';
  if (typeof showToast === 'function') {
    showToast(fpState.snapGrid ? '🧲 เปิดโหมดล็อกกริด 10px แล้ว' : '✏️ ปิดโหมดล็อกกริด (วางอิสระทุกจุด)');
  }
}

function fpExportPNG() {
  const curPage = fpState.pages?.[fpState.activePage];
  const pageSlug = (curPage?.name || `Page-${(fpState.activePage || 0) + 1}`).replace(/[^a-zA-Z0-9ก-๙_-]+/g, '_');
  const a = document.createElement('a');
  a.href = el('fp-canvas').toDataURL('image/png');
  a.download = `PUROnG-Layout-${pageSlug}-${Date.now()}.png`;
  a.click();
}

function fpExportAllPagesPNG() {
  fpSyncCurrentPageToStore();
  const pages = Array.isArray(fpState.pages) && fpState.pages.length ? fpState.pages : null;
  if (!pages || pages.length <= 1) {
    return fpExportPNG();
  }
  const origIdx = fpState.activePage || 0;
  pages.forEach((p, idx) => {
    fpState.activePage = idx;
    fpState.walls = p.walls || [];
    fpState.doors = p.doors || [];
    fpState.windows = p.windows || [];
    fpState.wires = p.wires || [];
    fpState.callouts = p.callouts || [];
    fpState.items = p.items || [];
    fpState.labels = p.labels || [];
    fpRender();
    const safeName = (p.name || `Page_${idx + 1}`).replace(/[^a-zA-Z0-9ก-๙_-]+/g, '_');
    const a = document.createElement('a');
    a.href = el('fp-canvas').toDataURL('image/png');
    a.download = `PUROnG-Layout-P${idx + 1}-${safeName}.png`;
    a.click();
  });
  fpLoadPageData(origIdx);
  if (typeof showToast === 'function') {
    showToast(`📚 ส่งออกไฟล์ PNG ครบทั้ง ${pages.length} หน้าแล้ว`);
  }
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
    activePage: fpState.activePage || 0,
    pages: JSON.parse(JSON.stringify(fpState.pages || [])),
    walls: JSON.parse(JSON.stringify(fpState.walls || [])),
    doors: JSON.parse(JSON.stringify(fpState.doors || [])),
    windows: JSON.parse(JSON.stringify(fpState.windows || [])),
    wires: JSON.parse(JSON.stringify(fpState.wires || [])),
    callouts: JSON.parse(JSON.stringify(fpState.callouts || [])),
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
  if (Array.isArray(fp.pages) && fp.pages.length) {
    fpState.pages = JSON.parse(JSON.stringify(fp.pages));
    fpState.activePage = Math.max(0, Math.min(fp.activePage || 0, fpState.pages.length - 1));
    const curP = fpState.pages[fpState.activePage];
    fpState.walls = curP.walls || [];
    fpState.doors = curP.doors || [];
    fpState.windows = curP.windows || [];
    fpState.wires = curP.wires || [];
    fpState.callouts = curP.callouts || [];
    fpState.items = curP.items || [];
    fpState.labels = curP.labels || [];
  } else {
    fpState.pages = [{
      name: 'หน้า 1 (ผังหลัก)',
      walls: JSON.parse(JSON.stringify(fp.walls || [])),
      doors: JSON.parse(JSON.stringify(fp.doors || [])),
      windows: JSON.parse(JSON.stringify(fp.windows || [])),
      wires: JSON.parse(JSON.stringify(fp.wires || [])),
      callouts: JSON.parse(JSON.stringify(fp.callouts || [])),
      items: JSON.parse(JSON.stringify(fp.items || [])),
      labels: JSON.parse(JSON.stringify(fp.labels || []))
    }];
    fpState.activePage = 0;
    fpState.walls = fpState.pages[0].walls;
    fpState.doors = fpState.pages[0].doors;
    fpState.windows = fpState.pages[0].windows;
    fpState.wires = fpState.pages[0].wires;
    fpState.callouts = fpState.pages[0].callouts;
    fpState.items = fpState.pages[0].items;
    fpState.labels = fpState.pages[0].labels;
  }
  fpRenderPagesBar();
  fpState.doors = JSON.parse(JSON.stringify(fp.doors || []));
  fpState.windows = JSON.parse(JSON.stringify(fp.windows || []));
  fpState.wires = JSON.parse(JSON.stringify(fp.wires || []));
  fpState.callouts = JSON.parse(JSON.stringify(fp.callouts || []));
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
