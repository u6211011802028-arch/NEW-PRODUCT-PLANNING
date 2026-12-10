import {
  NpdItem,
  NpdMetrics,
  NpdStatus,
  StatusUpdateEntry,
} from '../types/npd';

export const NPD_STATUS_OPTIONS: NpdStatus[] = [
  'Not started (ยังไม่เริ่ม)',
  'Pending (รอดำเนินการ)',
  'In Progress (กำลังดำเนินการ)',
  'Completed (เสร็จสิ้น)',
];

export const NPD_COLUMNS = [
  'ลำดับ',
  'รหัสสินค้า (Item)',
  'รายละเอียดสินค้า (Description)',
  'แบรนด์ (Brand)',
  'หมวดหมู่ (Category)',
  'ประเภท (Type)',
  'คอนเซปต์ / รูปแบบ (Concept / Specification)',
  'สถานะ (Status)',
  'แหล่งที่มา / ยกยอด (Source / Carry-over)',
  'ดีไซเนอร์ (Designer)',
  'จัดซื้อ (Purchaser)',
  'การตลาด (Marketing)',
  'ผู้ผลิต (Vendor)',
  'กำหนดเสร็จออกแบบ (Process Completed)',
  'เดือนเปิดตัว (Target Launch)',
  'หมายเหตุ (Remarks)',
  'รูปสินค้า (Product Image)',
  'วันที่บันทึกครั้งแรก (Created Date)',
  'อัปเดตสถานะล่าสุด (Last Updated)',
  'ประวัติอัปเดตสถานะ (Status History)',
] as const;

export const INITIAL_NPD_ITEMS: NpdItem[] = [
  {
    id: 'npd-1',
    seq: 1,
    itemCode: 'PACK',
    description: 'แพ็คสีโปสเตอร์ใส่กระป๋อง (กระป๋องมาจากคุณกัญญาช่วงเดือน11-69)',
    brand: 'SAKURA',
    category: 'ART',
    type: 'NEW ITEM',
    concept: 'มีกล่องป๋องให้ให้คิดต่อว่าควรใส่อะไร และจะเป็นอย่างไร',
    status: 'Not started (ยังไม่เริ่ม)',
    source: 'ย้ายมาจากปี69',
    designer: 'Bo',
    purchaser: 'Faii',
    marketing: 'Terdkwan',
    vendor: 'condara',
    processCompleted: '',
    targetLaunch: '2027-01',
    remarks: '',
  },
  {
    id: 'npd-2',
    seq: 2,
    itemCode: 'APW-15, 30',
    description: 'กล่อง, ลัง สีโมโน',
    brand: 'SAKURA',
    category: 'ART',
    type: 'NEW LOOK',
    concept: 'ปรับกล่องและลังใหม่ ให้เหมือนสีโปสเตอร์',
    status: 'Not started (ยังไม่เริ่ม)',
    source: 'ย้ายมาจากปี69',
    designer: 'Bo',
    purchaser: 'Faii',
    marketing: 'Terdkwan',
    vendor: 'condara',
    processCompleted: '',
    targetLaunch: '',
    remarks: '',
  },
  {
    id: 'npd-3',
    seq: 3,
    itemCode: 'PW 60, 130',
    description: 'กล่อง, ลัง สีโปสเตอร์',
    brand: 'SAKURA',
    category: 'ART',
    type: 'NEW LOOK',
    concept: 'ปรับกล่องและลังใหม่ ให้เหมือนสีโปสเตอร์',
    status: 'Not started (ยังไม่เริ่ม)',
    source: 'ย้ายมาจากปี69',
    designer: 'Bo',
    purchaser: 'Faii',
    marketing: 'Terdkwan',
    vendor: 'condara',
    processCompleted: '',
    targetLaunch: '',
    remarks: '',
  },
  {
    id: 'npd-4',
    seq: 4,
    itemCode: '',
    description: 'เฟรมกระดาษ 20x20 cm',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: '',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '2027-02',
    remarks: '',
  },
  {
    id: 'npd-5',
    seq: 5,
    itemCode: '',
    description: 'เฟรมกระดาษ 20x25 cm',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: '',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '2027-02',
    remarks: '',
  },
  {
    id: 'npd-6',
    seq: 6,
    itemCode: '',
    description: 'เฟรมกระดาษ 20x30 cm',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: '',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '2027-02',
    remarks: '',
  },
  {
    id: 'npd-7',
    seq: 7,
    itemCode: '',
    description: 'CHALK MARKER 6c',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: 'กล่องกระดาษ หัวปากกา 4mm',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '2027-02-28',
    targetLaunch: '2027-04',
    remarks: '',
  },
  {
    id: 'npd-8',
    seq: 8,
    itemCode: '',
    description: 'CHALK MARKER 12c',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: 'กล่องกระดาษ หัวปากกา 4mm',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '2027-02-28',
    targetLaunch: '2027-04',
    remarks: '',
  },
  {
    id: 'npd-9',
    seq: 9,
    itemCode: 'IPWC-03-12M',
    description: 'สีไม้สด มินิ',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: '',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '2027-05',
    remarks: '',
  },
  {
    id: 'npd-10',
    seq: 10,
    itemCode: 'IPWC-03-12J',
    description: 'สีไม้สด จัมโบ้',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: '',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '2027-06',
    remarks: '',
  },
  {
    id: 'npd-11',
    seq: 11,
    itemCode: 'IPWC-03-12P',
    description: 'สีไม้สด พาสเทล',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: '',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '2027-08',
    remarks: '',
  },
  {
    id: 'npd-12',
    seq: 12,
    itemCode: '',
    description: 'เมจิ หัวกลมทั่วไป',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: '',
    status: 'Pending (รอดำเนินการ)',
    source: 'ย้ายมาจากปี69',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '2027-09',
    remarks: '',
  },
  {
    id: 'npd-13',
    seq: 13,
    itemCode: 'GP29',
    description: 'ชุดศิลปะ ไอ-เพ้นท์',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW LOOK',
    concept: 'เปลี่ยนแพ็กเกจเป็นแบบถุงซองกระดาษมีตูด',
    status: 'Pending (รอดำเนินการ)',
    source: '',
    designer: 'Bo',
    purchaser: 'Faii',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '',
    remarks: '',
  },
  {
    id: 'npd-14',
    seq: 14,
    itemCode: '',
    description: 'ปากกาอะคริลิกมาร์คเกอร์2หัว(บรัช)',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: 'ปากกาอะคริลิกมาร์คเกอร์2หัว(บรัช)',
    status: 'Not started (ยังไม่เริ่ม)',
    source: 'ย้ายมาจากปี69',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: 'Terdkwan',
    vendor: '',
    processCompleted: '',
    targetLaunch: '',
    remarks: '',
  },
  {
    id: 'npd-15',
    seq: 15,
    itemCode: '',
    description: 'กระเป๋าระบายสี 1 ลาย+ 3สี อะคริลิคมาร์คเกอร์',
    brand: 'I-PAINT',
    category: 'ART',
    type: 'NEW ITEM',
    concept: 'แพ็กกระเป๋าดินสอผ้า+สีอะคริลิคมาร์คเกอร์ 4 ด้าม เจ้าเดียวกับ สีอะคริลิคมาร์คเกอร์',
    status: 'Not started (ยังไม่เริ่ม)',
    source: 'ย้ายมาจากปี69',
    designer: 'Bo',
    purchaser: 'Dew',
    marketing: '',
    vendor: '',
    processCompleted: '',
    targetLaunch: '',
    remarks: '',
  },
];

export function normalizeStatus(raw: string): NpdStatus {
  const val = (raw || '').trim().toLowerCase();
  if (val.includes('completed') || val.includes('เสร็จสิ้น') || val.includes('done')) {
    return 'Completed (เสร็จสิ้น)';
  }
  if (val.includes('in progress') || val.includes('กำลังดำเนินการ')) {
    return 'In Progress (กำลังดำเนินการ)';
  }
  if (val.includes('pending') || val.includes('รอดำเนินการ')) {
    return 'Pending (รอดำเนินการ)';
  }
  return 'Not started (ยังไม่เริ่ม)';
}

export function isCarryOver(source: string): boolean {
  const s = (source || '').trim().toLowerCase();
  return s.includes('69') || s.includes('ย้าย') || s.includes('carry');
}

export function isScheduled2027(targetLaunch: string): boolean {
  return (targetLaunch || '').trim().startsWith('2027');
}

export function computeMetrics(items: NpdItem[]): NpdMetrics {
  let carryOver = 0;
  let inProgress = 0;
  let pending = 0;
  let notStarted = 0;
  let completed = 0;
  let scheduled2027 = 0;

  for (const item of items) {
    if (isCarryOver(item.source)) carryOver++;
    if (isScheduled2027(item.targetLaunch)) scheduled2027++;

    switch (item.status) {
      case 'In Progress (กำลังดำเนินการ)':
        inProgress++;
        break;
      case 'Pending (รอดำเนินการ)':
        pending++;
        break;
      case 'Completed (เสร็จสิ้น)':
        completed++;
        break;
      case 'Not started (ยังไม่เริ่ม)':
      default:
        notStarted++;
        break;
    }
  }

  return {
    total: items.length,
    carryOver,
    inProgress,
    pending,
    notStarted,
    completed,
    scheduled2027,
  };
}

function normalizeTargetMonth(raw: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  const isoMatch = val.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}`;
  }
  const monthFirstMatch = val.match(/^(\d{1,2})[-/](\d{4})$/);
  if (monthFirstMatch) {
    return `${monthFirstMatch[2]}-${monthFirstMatch[1].padStart(2, '0')}`;
  }
  return val;
}

function normalizeDateInput(raw: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  const isoMatch = val.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  const dmyMatch = val.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }
  return val;
}

function normalizeDateTimeInput(raw: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  const dtMatch = val.match(
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2}))?/
  );
  if (dtMatch) {
    const datePart = `${dtMatch[1]}-${dtMatch[2].padStart(2, '0')}-${dtMatch[3].padStart(2, '0')}`;
    if (dtMatch[4] !== undefined && dtMatch[5] !== undefined) {
      return `${datePart} ${dtMatch[4].padStart(2, '0')}:${dtMatch[5].padStart(2, '0')}`;
    }
    return datePart;
  }
  const dmyMatch = val.match(
    /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:[T\s]+(\d{1,2}):(\d{1,2}))?/
  );
  if (dmyMatch) {
    const datePart = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
    if (dmyMatch[4] !== undefined && dmyMatch[5] !== undefined) {
      return `${datePart} ${dmyMatch[4].padStart(2, '0')}:${dmyMatch[5].padStart(2, '0')}`;
    }
    return datePart;
  }
  return val;
}

export function serializeStatusHistory(entries?: StatusUpdateEntry[]): string {
  if (!entries || entries.length === 0) return '';
  return entries
    .map((entry) => {
      const ts = (entry.updatedAt || '').trim() || '-';
      const noteClean = (entry.note || '')
        .replace(/[\r\n]+/g, ' ')
        .trim();
      const byClean = (entry.updatedBy || '')
        .replace(/[\r\n]+/g, ' ')
        .replace(/[\[\]]/g, '')
        .trim();
      const base = `[${ts}] ${entry.status}${noteClean ? ` — ${noteClean}` : ''}`;
      return byClean ? `${base} [โดย: ${byClean}]` : base;
    })
    .join('\n');
}

export function parseStatusHistory(
  raw: string,
  fallbackStatus: NpdStatus
): StatusUpdateEntry[] {
  const trimmed = (raw || '').trim();
  if (!trimmed) return [];

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    let rest = line;
    let updatedAt = '';
    const tsMatch = rest.match(/^\[([^\]]+)\]\s*(.+)$/);
    if (tsMatch) {
      updatedAt = tsMatch[1].trim() === '-' ? '' : tsMatch[1].trim();
      rest = tsMatch[2].trim();
    }

    let updatedBy = '';
    const byMatch = rest.match(/\s*\[โดย:\s*([^\]]+)\]\s*$/);
    if (byMatch) {
      updatedBy = byMatch[1].trim();
      rest = rest.slice(0, byMatch.index).trim();
    }

    const sepIdx = rest.indexOf(' — ');
    let status: NpdStatus = fallbackStatus;
    let note = '';
    if (sepIdx !== -1) {
      const rawStatus = rest.slice(0, sepIdx).trim();
      status = normalizeStatus(rawStatus);
      note = rest.slice(sepIdx + 3).trim();
    } else if (
      /not started|pending|in progress|completed|ยังไม่เริ่ม|รอดำเนินการ|กำลังดำเนินการ|เสร็จสิ้น/i.test(
        rest
      )
    ) {
      status = normalizeStatus(rest);
    } else {
      note = rest;
    }

    return {
      id: `sh-${idx}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      updatedAt,
      status,
      note,
      updatedBy: updatedBy || undefined,
    };
  });
}

export function parseCsvRows(csvText: string): string[][] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const next = cleanText[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        currentCell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && next === '\n') {
        i++;
      }
      currentRow.push(currentCell.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

interface ColumnMap {
  seq: number;
  itemCode: number;
  description: number;
  brand: number;
  category: number;
  type: number;
  concept: number;
  status: number;
  source: number;
  designer: number;
  purchaser: number;
  marketing: number;
  vendor: number;
  processCompleted: number;
  targetLaunch: number;
  remarks: number;
  imageUrl: number;
  createdAt: number;
  updatedAt: number;
  statusHistory: number;
}

const DEFAULT_COLUMN_MAP: ColumnMap = {
  seq: 0,
  itemCode: 1,
  description: 2,
  brand: 3,
  category: 4,
  type: 5,
  concept: 6,
  status: 7,
  source: 8,
  designer: 9,
  purchaser: 10,
  marketing: 11,
  vendor: 12,
  processCompleted: 13,
  targetLaunch: 14,
  remarks: 15,
  imageUrl: 16,
  createdAt: 17,
  updatedAt: 18,
  statusHistory: 19,
};

function detectColumnMap(headerRow: string[]): ColumnMap {
  const map: ColumnMap = {
    ...DEFAULT_COLUMN_MAP,
    imageUrl: -1,
    createdAt: -1,
    updatedAt: -1,
    statusHistory: -1,
  };
  const findCol = (keywords: string[]): number =>
    headerRow.findIndex((cell) => {
      const text = (cell || '').trim().toLowerCase();
      if (!text) return false;
      return keywords.some((kw) => text.includes(kw));
    });

  const seq = findCol(['ลำดับ', 'no.', 'seq', 'index']);
  const itemCode = findCol(['รหัสสินค้า', 'item code', 'sku', 'รหัส', '(item)']);
  const description = findCol([
    'รายละเอียดสินค้า',
    'ชื่อสินค้า',
    'รายละเอียด',
    'description',
    'product name',
    'item name',
  ]);
  const brand = findCol(['แบรนด์', 'ยี่ห้อ', 'brand']);
  const category = findCol(['หมวดหมู่', 'หมวด', 'category']);
  const type = findCol(['ประเภท', 'type']);
  const concept = findCol(['คอนเซปต์', 'รูปแบบ', 'concept', 'specification', 'spec']);
  const status = findCol(['สถานะ (status)', 'สถานะ', 'status']);
  const source = findCol(['แหล่งที่มา', 'ยกยอด', 'source', 'carry-over', 'carry']);
  const designer = findCol(['ดีไซเนอร์', 'ออกแบบ', 'designer']);
  const purchaser = findCol(['จัดซื้อ', 'purchaser', 'buyer']);
  const marketing = findCol(['การตลาด', 'marketing', 'mkt']);
  const vendor = findCol(['ผู้ผลิต', 'โรงงาน', 'vendor', 'supplier']);
  const processCompleted = findCol(['กำหนดเสร็จ', 'process completed', 'design due']);
  const targetLaunch = findCol(['เดือนเปิดตัว', 'target launch', 'launch', 'วันขาย']);
  const remarks = findCol(['หมายเหตุ', 'remark', 'note']);
  const imageUrl = findCol(['รูปสินค้า', 'product image', 'image']);
  const createdAt = findCol([
    'วันที่บันทึกครั้งแรก',
    'วันที่บันทึก',
    'created date',
    'created at',
  ]);
  const updatedAt = findCol([
    'อัปเดตสถานะล่าสุด',
    'อัปเดตล่าสุด',
    'last updated',
    'updated at',
  ]);
  const statusHistory = findCol([
    'ประวัติอัปเดตสถานะ',
    'status history',
    'status updates',
  ]);

  if (seq !== -1) map.seq = seq;
  if (itemCode !== -1) map.itemCode = itemCode;
  if (description !== -1) map.description = description;
  if (brand !== -1) map.brand = brand;
  if (category !== -1) map.category = category;
  if (type !== -1) map.type = type;
  if (concept !== -1) map.concept = concept;
  if (status !== -1) map.status = status;
  if (source !== -1) map.source = source;
  if (designer !== -1) map.designer = designer;
  if (purchaser !== -1) map.purchaser = purchaser;
  if (marketing !== -1) map.marketing = marketing;
  if (vendor !== -1) map.vendor = vendor;
  if (processCompleted !== -1) map.processCompleted = processCompleted;
  if (targetLaunch !== -1) map.targetLaunch = targetLaunch;
  if (remarks !== -1) map.remarks = remarks;
  if (imageUrl !== -1) map.imageUrl = imageUrl;
  if (createdAt !== -1) map.createdAt = createdAt;
  if (updatedAt !== -1) map.updatedAt = updatedAt;
  if (statusHistory !== -1) map.statusHistory = statusHistory;

  return map;
}

export function parseRowsToNpdItems(rows: string[][]): NpdItem[] {
  if (!rows || rows.length === 0) return [];

  // Locate header row (handles both row 1 headers and the 7-row sheet template, Thai or English)
  const detectedHeaderIdx = rows.findIndex(
    (r) =>
      r.some((cell) => (cell || '').includes('รายละเอียดสินค้า')) ||
      r.some((cell) => (cell || '').includes('ชื่อสินค้า')) ||
      r.some((cell) => (cell || '').includes('รหัสสินค้า')) ||
      r.some((cell) => {
        const lower = (cell || '').toLowerCase();
        return (
          lower.includes('description') ||
          lower.includes('product name') ||
          lower.includes('item code')
        );
      })
  );

  const hasHeader = detectedHeaderIdx !== -1;
  const colMap = hasHeader
    ? detectColumnMap(rows[detectedHeaderIdx])
    : DEFAULT_COLUMN_MAP;
  const dataRows = hasHeader ? rows.slice(detectedHeaderIdx + 1) : rows;
  const parsed: NpdItem[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (!row || row.length === 0) continue;

    const getCell = (idx: number) => (idx >= 0 && idx < row.length ? (row[idx] || '').trim() : '');

    const firstCell = getCell(colMap.seq);
    const codeCell = getCell(colMap.itemCode);
    const rawDesc = getCell(colMap.description);
    const brandCell = getCell(colMap.brand);
    const conceptCell = getCell(colMap.concept);

    // Skip summary/total footer rows and empty rows
    const rowJoined = row.map((c) => (c || '').trim()).join('');
    if (!rowJoined) continue;
    if (
      firstCell.includes('รวมทั้งสิ้น') ||
      (rawDesc.includes('รายการ') && !firstCell.match(/^\d+$/) && !codeCell && !brandCell)
    ) {
      continue;
    }

    // Fallback description if user sheet uses itemCode or concept without description column
    const descCell = rawDesc || codeCell || conceptCell;
    if (!descCell && !brandCell) continue;

    const status = normalizeStatus(getCell(colMap.status));
    const seqNum = Number.parseInt(firstCell, 10);
    parsed.push({
      id: `npd-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      seq: Number.isNaN(seqNum) ? parsed.length + 1 : seqNum,
      itemCode: codeCell,
      description: descCell,
      brand: brandCell,
      category: getCell(colMap.category),
      type: getCell(colMap.type),
      concept: conceptCell,
      status,
      source: getCell(colMap.source),
      designer: getCell(colMap.designer),
      purchaser: getCell(colMap.purchaser),
      marketing: getCell(colMap.marketing),
      vendor: getCell(colMap.vendor),
      processCompleted: normalizeDateInput(getCell(colMap.processCompleted)),
      targetLaunch: normalizeTargetMonth(getCell(colMap.targetLaunch)),
      remarks: getCell(colMap.remarks),
      imageUrl: getCell(colMap.imageUrl),
      createdAt: normalizeDateInput(getCell(colMap.createdAt)),
      updatedAt: normalizeDateTimeInput(getCell(colMap.updatedAt)),
      statusHistory: parseStatusHistory(getCell(colMap.statusHistory), status),
    });
  }

  return parsed.map((item, idx) => ({ ...item, seq: idx + 1 }));
}

export function areNpdListsEqual(a: NpdItem[], b: NpdItem[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (
      x.seq !== y.seq ||
      x.itemCode !== y.itemCode ||
      x.description !== y.description ||
      x.brand !== y.brand ||
      x.category !== y.category ||
      x.type !== y.type ||
      x.concept !== y.concept ||
      x.status !== y.status ||
      x.source !== y.source ||
      x.designer !== y.designer ||
      x.purchaser !== y.purchaser ||
      x.marketing !== y.marketing ||
      x.vendor !== y.vendor ||
      x.processCompleted !== y.processCompleted ||
      x.targetLaunch !== y.targetLaunch ||
      x.remarks !== y.remarks ||
      (x.imageUrl || '') !== (y.imageUrl || '') ||
      (x.createdAt || '') !== (y.createdAt || '') ||
      (x.updatedAt || '') !== (y.updatedAt || '') ||
      serializeStatusHistory(x.statusHistory) !==
        serializeStatusHistory(y.statusHistory)
    ) {
      return false;
    }
  }
  return true;
}

export function reconcilePulledItemIds(
  pulled: NpdItem[],
  existing: NpdItem[]
): NpdItem[] {
  const usedIds = new Set<string>();
  return pulled.map((item) => {
    const exactMatch = existing.find(
      (e) =>
        !usedIds.has(e.id) &&
        e.description === item.description &&
        e.itemCode === item.itemCode &&
        e.brand === item.brand
    );
    const descMatch =
      exactMatch ||
      existing.find(
        (e) => !usedIds.has(e.id) && e.description === item.description
      );
    const seqMatch =
      descMatch ||
      existing.find((e) => !usedIds.has(e.id) && e.seq === item.seq);

    if (seqMatch) {
      usedIds.add(seqMatch.id);
      return { ...item, id: seqMatch.id };
    }
    return item;
  });
}

export function parseCsvToNpdItems(csvText: string): NpdItem[] {
  const rows = parseCsvRows(csvText);
  return parseRowsToNpdItems(rows);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildStructuredSheetRows(items: NpdItem[]): (string | number)[][] {
  const metrics = computeMetrics(items);
  const rows: (string | number)[][] = [];

  rows.push(['NEW PRODUCT PLANNING 2027 • NPD TRACKER']);
  rows.push(['ระบบติดตามสถานะการพัฒนาผลิตภัณฑ์ใหม่และการวางแผนออกสู่ตลาด ประจำปี 2027']);
  rows.push([]);
  rows.push([
    'สินค้าทั้งหมด (Total NPD)',
    '',
    'ยกยอดจากปี 69 (Carry-over)',
    '',
    'กำลังดำเนินการ (In Progress)',
    '',
    '',
    'รอดำเนินการ (Pending)',
    '',
    'ยังไม่เริ่ม (Not Started)',
    '',
    '',
    'ระบุวันขายปี 2027 (Scheduled)',
  ]);
  rows.push([
    metrics.total,
    '',
    metrics.carryOver,
    '',
    metrics.inProgress,
    '',
    '',
    metrics.pending,
    '',
    metrics.notStarted,
    '',
    '',
    metrics.scheduled2027,
  ]);
  rows.push([]);
  rows.push([...NPD_COLUMNS]);

  items.forEach((item, index) => {
    rows.push([
      index + 1,
      item.itemCode,
      item.description,
      item.brand,
      item.category,
      item.type,
      item.concept,
      item.status,
      item.source,
      item.designer,
      item.purchaser,
      item.marketing,
      item.vendor,
      item.processCompleted,
      item.targetLaunch,
      item.remarks,
      item.imageUrl || '',
      item.createdAt || '',
      item.updatedAt || '',
      serializeStatusHistory(item.statusHistory),
    ]);
  });

  rows.push([
    'รวมทั้งสิ้น',
    '',
    `${items.length} รายการ`,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    `${metrics.scheduled2027} รายการเปิดตัว`,
    '',
    '',
    '',
    '',
    '',
  ]);

  return rows;
}

export function exportNpdItemsToCsv(items: NpdItem[]): string {
  const structuredRows = buildStructuredSheetRows(items);
  const bom = '\uFEFF';
  const body = structuredRows
    .map((row) => {
      const padded = [...row];
      while (padded.length < NPD_COLUMNS.length) padded.push('');
      return padded.map(escapeCsvCell).join(',');
    })
    .join('\r\n');
  return bom + body;
}
