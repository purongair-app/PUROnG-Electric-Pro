// =========================================================================
// ข้อมูลมาตรฐาน วสท. • Presets • ราคาสินค้า 8 หมวด • เรตค่าแรง • State กลาง
// =========================================================================

const PRESETS = [
  { name: 'น้ำอุ่น 3500W', watt: 3500, pf: 1.0, phase: 1, cont: false },
  { name: 'น้ำอุ่น 4500W', watt: 4500, pf: 1.0, phase: 1, cont: false },
  { name: 'น้ำร้อน 6000W', watt: 6000, pf: 1.0, phase: 1, cont: true },
  { name: 'แอร์ 12,000 BTU', watt: 1100, pf: 0.85, phase: 1, cont: true },
  { name: 'แอร์ 18,000 BTU', watt: 1650, pf: 0.85, phase: 1, cont: true },
  { name: 'แอร์ 24,000 BTU', watt: 2200, pf: 0.85, phase: 1, cont: true },
  { name: 'EV Charger 7.4kW', watt: 7400, pf: 0.95, phase: 1, cont: true },
  { name: 'EV Charger 22kW (3P)', watt: 22000, pf: 0.95, phase: 3, cont: true },
  { name: 'เตาแม่เหล็กไฟฟ้า', watt: 2200, pf: 0.95, phase: 1, cont: false }
];

const WIRE_TABLE = [
  { size: '1.5', conduit: 15, clip: 18, pipe: '1/2" (15mm)' },
  { size: '2.5', conduit: 21, clip: 24, pipe: '1/2" (15mm)' },
  { size: '4', conduit: 28, clip: 32, pipe: '3/4" (20mm)' },
  { size: '6', conduit: 36, clip: 41, pipe: '3/4" (20mm)' },
  { size: '10', conduit: 50, clip: 57, pipe: '1" (25mm)' },
  { size: '16', conduit: 66, clip: 76, pipe: '1" (25mm)' },
  { size: '25', conduit: 88, clip: 101, pipe: '1-1/4" (32mm)' },
  { size: '35', conduit: 109, clip: 125, pipe: '1-1/2" (40mm)' },
  { size: '50', conduit: 131, clip: 151, pipe: '2" (50mm)' }
];

const MCB_SIZES = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];

const DEFAULT_MATERIALS = [
  { id: 'm1', group: 'หมวดปลั๊ก', name: 'เต้ารับคู่มีกราวด์ 16A 250V', price: 135, unit: 'ชุด', qty: 0 },
  { id: 'm2', group: 'หมวดปลั๊ก', name: 'เต้ารับคู่มีกราวด์ + ม่านนิรภัย', price: 165, unit: 'ชุด', qty: 0 },
  { id: 'm3', group: 'หมวดปลั๊ก', name: 'เต้ารับเดี่ยวมีกราวด์ 16A', price: 90, unit: 'ชุด', qty: 0 },
  { id: 'm4', group: 'หมวดปลั๊ก', name: 'ชุดปลั๊กกราวด์คู่ + หน้ากาก + บ็อกซ์ลอย', price: 185, unit: 'ชุด', qty: 0 },
  { id: 'm5', group: 'หมวดสวิตช์', name: 'สวิตช์ทางเดียว 1 ช่อง 16A', price: 45, unit: 'ตัว', qty: 0 },
  { id: 'm6', group: 'หมวดสวิตช์', name: 'สวิตช์ 2 ทาง (เปิด-ปิด 2 จุด)', price: 65, unit: 'ตัว', qty: 0 },
  { id: 'm7', group: 'หมวดสวิตช์', name: 'หน้ากากพลาสติก 1-3 ช่อง', price: 32, unit: 'อัน', qty: 0 },
  { id: 'm8', group: 'หมวดสวิตช์', name: 'หน้ากากพลาสติก 4-6 ช่อง', price: 65, unit: 'อัน', qty: 0 },
  { id: 'm9', group: 'หมวดหลอดไฟ', name: 'หลอด LED Bulb 9W - 12W ขั้ว E27', price: 65, unit: 'หลอด', qty: 0 },
  { id: 'm10', group: 'หมวดหลอดไฟ', name: 'โคมดาวน์ไลท์ LED 12W - 18W', price: 140, unit: 'ชุด', qty: 0 },
  { id: 'm11', group: 'หมวดหลอดไฟ', name: 'ชุดรางหลอดยาว LED T8 18W-20W', price: 160, unit: 'ชุด', qty: 0 },
  { id: 'm12', group: 'หมวดหลอดไฟ', name: 'โคมสปอร์ตไลท์ LED 50W กันน้ำ', price: 390, unit: 'โคม', qty: 0 },
  { id: 'm13', group: 'หมวดแป้นรอง / บ็อกซ์', name: 'แป้นรองสวิตช์ / ปลั๊กพลาสติก', price: 15, unit: 'อัน', qty: 0 },
  { id: 'm14', group: 'หมวดแป้นรอง / บ็อกซ์', name: 'บ็อกซ์ลอย PVC 2x4 นิ้ว', price: 18, unit: 'ใบ', qty: 0 },
  { id: 'm15', group: 'หมวดแป้นรอง / บ็อกซ์', name: 'บ็อกซ์ฝังผนัง 2x4 นิ้ว', price: 15, unit: 'ใบ', qty: 0 },
  { id: 'm16', group: 'หมวดแป้นรอง / บ็อกซ์', name: 'บ็อกซ์กันน้ำ 4x4 นิ้ว + ฝาปิด', price: 45, unit: 'ใบ', qty: 0 },
  { id: 'm17', group: 'หมวดตู้เมน', name: 'ตู้คอนซูมเมอร์ยูนิต 4-6 ช่อง (ตู้เปล่า)', price: 980, unit: 'ตู้', qty: 0 },
  { id: 'm18', group: 'หมวดตู้เมน', name: 'ตู้คอนซูมเมอร์ยูนิต 8-10 ช่อง (ตู้เปล่า)', price: 1350, unit: 'ตู้', qty: 0 },
  { id: 'm19', group: 'หมวดตู้เมน', name: 'ตู้คอนซูมเมอร์ยูนิต 10 ช่อง ครบชุดพร้อมเมนกันดูด', price: 2950, unit: 'ชุด', qty: 0 },
  { id: 'm20', group: 'หมวดตู้เมน', name: 'ตู้โหลดเซ็นเตอร์ 3 เฟส 12-18 ช่อง', price: 4800, unit: 'ตู้', qty: 0 },
  { id: 'm21', group: 'หมวดเบรกเกอร์', name: 'ลูกย่อยเบรกเกอร์ MCB 1P (10A-32A)', price: 135, unit: 'ตัว', qty: 0 },
  { id: 'm22', group: 'หมวดเบรกเกอร์', name: 'ลูกย่อยกันดูด RCBO 1P 30mA (16A-32A)', price: 590, unit: 'ตัว', qty: 0 },
  { id: 'm23', group: 'หมวดเบรกเกอร์', name: 'เมนเบรกเกอร์ 2P 50A-63A 10kA', price: 650, unit: 'ตัว', qty: 0 },
  { id: 'm24', group: 'หมวดเบรกเกอร์', name: 'เมนเบรกเกอร์กันดูด RCBO 2P 50A-63A', price: 1650, unit: 'ตัว', qty: 0 },
  { id: 'm25', group: 'หมวดสายไฟ', name: 'สายไฟ THW 1x1.5 sq.mm. (ยกม้วน 100 ม.)', price: 1090, unit: 'ม้วน', qty: 0 },
  { id: 'm26', group: 'หมวดสายไฟ', name: 'สายไฟ THW 1x2.5 sq.mm. (ยกม้วน 100 ม.)', price: 1750, unit: 'ม้วน', qty: 0 },
  { id: 'm27', group: 'หมวดสายไฟ', name: 'สายไฟ THW 1x4 sq.mm. (ยกม้วน 100 ม.)', price: 2790, unit: 'ม้วน', qty: 0 },
  { id: 'm28', group: 'หมวดสายไฟ', name: 'สายไฟ THW 1x6 sq.mm. (ยกม้วน 100 ม.)', price: 4150, unit: 'ม้วน', qty: 0 },
  { id: 'm29', group: 'หมวดสายไฟ', name: 'สายไฟ THW 1x16 sq.mm. (แบ่งตัดเมตร)', price: 95, unit: 'เมตร', qty: 0 },
  { id: 'm30', group: 'หมวดสายไฟ', name: 'สายไฟ VAF 2x2.5 sq.mm. (ยกม้วน 100 ม.)', price: 2850, unit: 'ม้วน', qty: 0 },
  { id: 'm31', group: 'หมวดอุปกรณ์อื่นๆ', name: 'ท่อร้อยสาย PVC 1/2" - 3/4" (ยาว 4 ม.)', price: 45, unit: 'เส้น', qty: 0 },
  { id: 'm32', group: 'หมวดอุปกรณ์อื่นๆ', name: 'แท่งกราวด์ทองแดง 5/8" ยาว 1.8 ม. + แคลมป์', price: 320, unit: 'ชุด', qty: 0 }
];

const DEFAULT_LABOR = [
  { id: 'l1', group: 'หมวดจุดปลั๊ก / สวิตช์ / แสงสว่าง', name: 'ค่าแรงเดินจุดปลั๊กไฟ (เต้ารับ)', price: 350, unit: 'จุด', qty: 0 },
  { id: 'l2', group: 'หมวดจุดปลั๊ก / สวิตช์ / แสงสว่าง', name: 'ค่าแรงเดินจุดสวิตช์ไฟ (ทางเดียว/2ทาง)', price: 300, unit: 'จุด', qty: 0 },
  { id: 'l3', group: 'หมวดจุดปลั๊ก / สวิตช์ / แสงสว่าง', name: 'ค่าแรงติดตั้งจุดหลอดไฟ / ดาวน์ไลท์', price: 300, unit: 'จุด', qty: 0 },
  { id: 'l4', group: 'หมวดตู้เมน & เบรกเกอร์', name: 'ค่าแรงติดตั้งตู้คอนซูมเมอร์ 1 เฟส', price: 1500, unit: 'ตู้', qty: 0 },
  { id: 'l5', group: 'หมวดตู้เมน & เบรกเกอร์', name: 'ค่าแรงติดตั้งตู้เมน 3 เฟส / MDB', price: 3500, unit: 'ตู้', qty: 0 },
  { id: 'l6', group: 'หมวดตู้เมน & เบรกเกอร์', name: 'ค่าแรงเพิ่มลูกย่อยเบรกเกอร์ในตู้', price: 250, unit: 'ตัว', qty: 0 },
  { id: 'l7', group: 'หมวดเครื่องใช้ไฟฟ้า & ระบบกราวด์', name: 'ค่าแรงเดินสาย + ติดตั้งเครื่องทำน้ำอุ่น', price: 800, unit: 'เครื่อง', qty: 0 },
  { id: 'l8', group: 'หมวดเครื่องใช้ไฟฟ้า & ระบบกราวด์', name: 'ค่าแรงเดินสายเมน / ร้อยท่อเพิ่มเติม', price: 80, unit: 'เมตร', qty: 0 },
  { id: 'l9', group: 'หมวดเครื่องใช้ไฟฟ้า & ระบบกราวด์', name: 'ค่าแรงตอกแท่งกราวด์ + ต่อสายหลักดิน', price: 1200, unit: 'ชุด', qty: 0 }
];

const FP_SYMBOLS = [
  { id: 'outlet', label: 'ปลั๊กคู่มีกราวด์', code: 'DUPLEX', color: '#1d4ed8', matId: 'm1', labId: 'l1', wireSpec: 'THW 2×2.5+G2.5', pipeSpec: 'ท่อ PVC 1/2" (15mm)' },
  { id: 'outlet_wp', label: 'ปลั๊กกันน้ำ', code: 'WP', color: '#0369a1', matId: 'm1', labId: 'l1', wireSpec: 'THW 2×2.5+G2.5 (RCBO)', pipeSpec: 'ท่อ PVC 1/2" กันน้ำ' },
  { id: 'switch', label: 'สวิตช์ 1 ทาง', code: 'S', color: '#047857', matId: 'm5', labId: 'l2', wireSpec: 'THW 2×1.5 sq.mm.', pipeSpec: 'ท่อ PVC 1/2" (15mm)' },
  { id: 'switch2', label: 'สวิตช์ 2 ทาง', code: 'S2', color: '#0f766e', matId: 'm5', labId: 'l2', wireSpec: 'THW 3×1.5 sq.mm.', pipeSpec: 'ท่อ PVC 1/2" (15mm)' },
  { id: 'light', label: 'โคมเพดาน/LED', code: 'L', color: '#b45309', matId: 'm10', labId: 'l3', wireSpec: 'THW 2×1.5 sq.mm.', pipeSpec: 'ท่อ PVC 1/2" (15mm)' },
  { id: 'downlight', label: 'ดาวน์ไลท์', code: 'DL', color: '#d97706', matId: 'm10', labId: 'l3', wireSpec: 'THW 2×1.5 sq.mm.', pipeSpec: 'ท่ออ่อน/PVC 1/2"' },
  { id: 'panel', label: 'ตู้เมน MDB/CU', code: 'CU', color: '#b91c1c', matId: 'm19', labId: 'l4', wireSpec: 'เมน THW 16 sq.mm.', pipeSpec: 'ท่อ EMT/PVC 1"' },
  { id: 'ac', label: 'แอร์ (AC)', code: 'AC', color: '#0e7490', matId: 'm21', labId: 'l6', wireSpec: 'THW 2×4+G2.5 sq.mm.', pipeSpec: 'ท่อ PVC 3/4" (20mm)' },
  { id: 'heater', label: 'เครื่องทำน้ำอุ่น', code: 'WH', color: '#c2410c', matId: 'm22', labId: 'l7', wireSpec: 'THW 2×4+G2.5 (RCBO)', pipeSpec: 'ท่อ PVC 3/4" (20mm)' },
  { id: 'ground', label: 'หลักดิน/กราวด์', code: 'G', color: '#15803d', matId: 'm32', labId: 'l9', wireSpec: 'THW 10 sq.mm. (เขียว)', pipeSpec: 'แท่งกราวด์ 5/8"×2.4m' },
  { id: 'emergency_light', label: 'โคมไฟฉุกเฉิน', code: 'EM', color: '#dc2626', matId: 'm10', labId: 'l3', wireSpec: 'IEC01 (THW) 2×1.5 sq.mm.', pipeSpec: 'ท่อ PVC เหลือง 1/2" (15mm)' },
  { id: 'exhaust_fan', label: 'พัดลมระบายอากาศ', code: 'EF', color: '#0284c7', matId: 'm10', labId: 'l3', wireSpec: 'IEC01 (THW) 2×1.5 sq.mm.', pipeSpec: 'ท่อ PVC เหลือง 1/2" (15mm)' },
  { id: 'water_pump', label: 'ปั๊มน้ำอัตโนมัติ', code: 'PUMP', color: '#1d4ed8', matId: 'm21', labId: 'l7', wireSpec: 'THW 2×2.5+G2.5 (RCBO)', pipeSpec: 'ท่อ PVC 3/4" / NYY' },
  { id: 'cctv', label: 'กล้องวงจรปิด', code: 'CCTV', color: '#4338ca', matId: 'm10', labId: 'l3', wireSpec: 'สาย RG6/LAN + ไฟเลี้ยง', pipeSpec: 'ท่อ PVC/EMT 1/2" กันน้ำ' }
];

// APP STATE (แยกอิสระตามอุปกรณ์ของผู้ใช้แต่ละคนใน localStorage)
let state = {
  phase: 1,
  fontLarge: false,
  circuits: safeGet('pr_circuits', []),
  catalog: safeGet('pr_catalog', []),
  materials: safeGet('pr_materials', JSON.parse(JSON.stringify(DEFAULT_MATERIALS))),
  labor: safeGet('pr_labor', JSON.parse(JSON.stringify(DEFAULT_LABOR))),
  profile: safeGet('pr_profile', {
    shop: 'PUROnG Electric Service',
    phone: '',
    addr: 'บริการติดตั้งและออกแบบระบบไฟฟ้ามาตรฐาน วสท.',
    signer: '',
    logo: '',
    sig: ''
  }),
  user: safeGet('pr_user', null),
  cloud: safeGet('pr_cloud', { gasUrl: DEFAULT_CENTRAL_GAS_URL, sheetUrl: '', driveUrl: '' }),
  slips: [],
  billApps: [{ name: 'แอร์ 12,000 BTU', watt: 1000, count: 1, hrs: 8, days: 30 }]
};

function getActiveGasUrl() {
  return (state.cloud && state.cloud.gasUrl)
    ? state.cloud.gasUrl.trim()
    : DEFAULT_CENTRAL_GAS_URL.trim();
}

function saveAll() {
  safeSet('pr_circuits', state.circuits);
  safeSet('pr_catalog', state.catalog);
  safeSet('pr_materials', state.materials);
  safeSet('pr_labor', state.labor);
  safeSet('pr_profile', state.profile);
  safeSet('pr_user', state.user);
  safeSet('pr_cloud', state.cloud);
}
