import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock, History, Trash2, X } from 'lucide-react';
import { NpdItem, NpdStatus, StatusUpdateEntry } from '../types/npd';
import { NPD_STATUS_OPTIONS } from '../data/initialNpdData';
import { getCurrentDateTimeString } from '../utils/npdHelpers';
import { ProductThumbnail } from './ProductThumbnail';

interface NpdStatusUpdateModalProps {
  item: NpdItem | null;
  availableTeam?: string[];
  onClose: () => void;
  onSaveStatusUpdate: (
    itemId: string,
    nextStatus: NpdStatus,
    entry: StatusUpdateEntry
  ) => void;
  onDeleteHistoryEntry?: (itemId: string, entryId: string) => void;
}

const QUICK_NOTES = [
  'ส่งบรีฟให้ทีมออกแบบแล้ว',
  'รอใบเสนอราคา / ตัวอย่างจากผู้ผลิต',
  'กำลังปรับแก้แบบบรรจุภัณฑ์',
  'อนุมัติแบบอาร์ตเวิร์คแล้ว',
  'เข้าสู่ขั้นตอนผลิต / รอเปิดขาย',
];

function getStatusCardClasses(status: NpdStatus, active: boolean): string {
  if (!active) {
    return 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50';
  }
  switch (status) {
    case 'Completed (เสร็จสิ้น)':
      return 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-500/30';
    case 'In Progress (กำลังดำเนินการ)':
      return 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-inset ring-blue-600/30';
    case 'Pending (รอดำเนินการ)':
      return 'border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-500/30';
    case 'Not started (ยังไม่เริ่ม)':
    default:
      return 'border-slate-500 bg-slate-100 text-slate-900 ring-1 ring-inset ring-slate-500/25';
  }
}

function getStatusToneClass(status: NpdStatus): string {
  switch (status) {
    case 'Completed (เสร็จสิ้น)':
      return 'text-emerald-700';
    case 'In Progress (กำลังดำเนินการ)':
      return 'text-blue-700';
    case 'Pending (รอดำเนินการ)':
      return 'text-amber-700';
    case 'Not started (ยังไม่เริ่ม)':
    default:
      return 'text-slate-700';
  }
}

export const NpdStatusUpdateModal: React.FC<NpdStatusUpdateModalProps> = ({
  item,
  availableTeam = [],
  onClose,
  onSaveStatusUpdate,
  onDeleteHistoryEntry,
}) => {
  const [nextStatus, setNextStatus] = useState<NpdStatus>(
    item?.status || 'Not started (ยังไม่เริ่ม)'
  );
  const [note, setNote] = useState('');
  const [updatedBy, setUpdatedBy] = useState('');

  useEffect(() => {
    if (!item) return;
    setNextStatus(item.status);
    setNote('');
    setUpdatedBy(item.purchaser || item.designer || item.marketing || '');
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  const teamOptions = useMemo(() => {
    const set = new Set<string>(availableTeam);
    if (item?.designer?.trim()) set.add(item.designer.trim());
    if (item?.purchaser?.trim()) set.add(item.purchaser.trim());
    if (item?.marketing?.trim()) set.add(item.marketing.trim());
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [availableTeam, item]);

  if (!item) return null;

  const history = item.statusHistory || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nowTs = getCurrentDateTimeString();
    const entry: StatusUpdateEntry = {
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: nowTs,
      status: nextStatus,
      note: note.trim() || `อัปเดตสถานะเป็น ${nextStatus}`,
      updatedBy: updatedBy.trim() || undefined,
    };
    onSaveStatusUpdate(item.id, nextStatus, entry);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-update-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50/75 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <ProductThumbnail
              src={item.imageUrl}
              alt={item.description}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                <span className="font-mono">
                  ลำดับ {String(item.seq).padStart(2, '0')}
                </span>
                {item.brand && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-700">
                      {item.brand}
                    </span>
                  </>
                )}
                {item.itemCode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-indigo-800">
                      {item.itemCode}
                    </span>
                  </>
                )}
              </div>
              <h3
                id="status-update-modal-title"
                className="truncate text-sm font-semibold text-slate-900 sm:text-base"
              >
                {item.description}
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
                <span>
                  บันทึกครั้งแรก: {item.createdAt || 'ยังไม่ระบุ'}
                </span>
                {item.updatedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>อัปเดตล่าสุด: {item.updatedAt}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดหน้าต่างอัปเดตสถานะ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-900">
                เลือกสถานะล่าสุด (Status)
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {NPD_STATUS_OPTIONS.map((opt) => {
                  const active = nextStatus === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setNextStatus(opt)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${getStatusCardClasses(
                        opt,
                        active
                      )}`}
                    >
                      <span>{opt}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  รายละเอียดการอัปเดตสถานะ (Progress Note)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ระบุความคืบหน้า เช่น ส่งแบบให้โรงงานแล้ว, รออนุมัติตัวอย่าง"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {QUICK_NOTES.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNote(preset)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  ผู้อัปเดต (Updated By)
                </label>
                <select
                  value={updatedBy}
                  onChange={(e) => setUpdatedBy(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">-- ไม่ระบุชื่อ --</option>
                  {teamOptions.map((person) => (
                    <option key={person} value={person}>
                      {person}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 flex items-center gap-1 font-mono text-[11px] text-slate-400 tabular-nums">
                  <Clock className="h-3 w-3 shrink-0" />
                  <span>บันทึกเวลาอัตโนมัติ</span>
                </p>
              </div>
            </div>

            {/* History Timeline */}
            <div className="border-t border-slate-200 pt-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <History className="h-3.5 w-3.5 text-slate-500" />
                  ประวัติการอัปเดตสถานะ
                </h4>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {history.length} รายการ
                </span>
              </div>

              {history.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-500">
                  ยังไม่มีประวัติการอัปเดตสถานะสำหรับรายการนี้ — บันทึกการอัปเดตครั้งแรกด้านบนได้เลย
                </div>
              ) : (
                <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                  {history.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span
                            className={`font-semibold ${getStatusToneClass(
                              entry.status
                            )}`}
                          >
                            {entry.status}
                          </span>
                          {entry.updatedAt && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className="font-mono text-slate-500 tabular-nums">
                                {entry.updatedAt}
                              </span>
                            </>
                          )}
                          {entry.updatedBy && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className="text-slate-600">
                                โดย {entry.updatedBy}
                              </span>
                            </>
                          )}
                        </div>
                        {entry.note && (
                          <p className="text-xs leading-relaxed text-slate-700">
                            {entry.note}
                          </p>
                        )}
                      </div>
                      {onDeleteHistoryEntry && (
                        <button
                          type="button"
                          onClick={() => onDeleteHistoryEntry(item.id, entry.id)}
                          className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          title="ลบประวัตินี้"
                          aria-label="ลบประวัตินี้"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              บันทึกอัปเดตสถานะ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
