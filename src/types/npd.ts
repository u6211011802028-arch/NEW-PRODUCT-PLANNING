export type NpdStatus =
  | 'Not started (ยังไม่เริ่ม)'
  | 'Pending (รอดำเนินการ)'
  | 'In Progress (กำลังดำเนินการ)'
  | 'Completed (เสร็จสิ้น)';

export interface NpdItem {
  id: string;
  seq: number;
  itemCode: string;
  description: string;
  brand: string;
  category: string;
  type: string;
  concept: string;
  status: NpdStatus;
  source: string;
  designer: string;
  purchaser: string;
  marketing: string;
  vendor: string;
  processCompleted: string;
  targetLaunch: string;
  remarks: string;
}

export interface NpdMetrics {
  total: number;
  carryOver: number;
  inProgress: number;
  pending: number;
  notStarted: number;
  completed: number;
  scheduled2027: number;
}

export interface SheetTabInfo {
  sheetId: number;
  title: string;
}

export interface SheetConnection {
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetTitle: string;
  spreadsheetUrl: string;
  lastSyncedAt: string | null;
}

export type ActiveView = 'table' | 'roadmap' | 'board' | 'update' | 'sheets';
