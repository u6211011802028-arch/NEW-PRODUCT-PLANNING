import React, { useEffect, useState } from 'react';
import { Copy, Trash2, X } from 'lucide-react';
import { NpdItem, NpdStatus } from '../types/npd';
import { NPD_STATUS_OPTIONS } from '../data/initialNpdData';

interface NpdItemDrawerProps {
  item: NpdItem | null;
  isNew: boolean;
  onClose: () => void;
  onSave: (item: NpdItem) => void;
  onRequestDelete: (item: NpdItem) => void;
  onOpenFullPage?: (item: NpdItem) => void;
  onDuplicateItem?: (item: NpdItem) => void;
}

const EMPTY_DRAFT = (nextSeq: number): NpdItem => ({
  id: `npd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  seq: nextSeq,
  itemCode: '',
  description: '',
  brand: 'I-PAINT',
  category: 'ART',
  type: 'NEW ITEM',
  concept: '',
  status: 'Not started (ยังไม่เริ่ม)',
  source: '',
  designer: 'Bo',
  purchaser: 'Dew',
  marketing: 'Terdkwan',
  vendor: '',
  processCompleted: '',
  targetLaunch: '',
  remarks: '',
});

export const NpdItemDrawer: React.FC<NpdItemDrawerProps> = ({
  item,
  isNew,
  onClose,
  onSave,
  onRequestDelete,
  onOpenFullPage,
  onDuplicateItem,
}) => {
  const [draft, setDraft] = useState<NpdItem | null>(item);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(item ? { ...item } : null);
    setError(null);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!draft) return null;

  const updateField = <K extends keyof NpdItem>(key: K, value: NpdItem[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.description.trim()) {
      setError('กรุณาระบุรายละเอียดสินค้า (Description)');
      return;
    }
    onSave({
      ...draft,
      itemCode: draft.itemCode.trim(),
      description: draft.description.trim(),
      brand: draft.brand.trim(),
      category: draft.category.trim(),
      type: draft.type.trim(),
      concept: draft.concept.trim(),
      source: draft.source.trim(),
      designer: draft.designer.trim(),
      purchaser: draft.purchaser.trim(),
      marketing: draft.marketing.trim(),
      vendor: draft.vendor.trim(),
      processCompleted: draft.processCompleted.trim(),
      targetLaunch: draft.targetLaunch.trim(),
      remarks: draft.remarks.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="npd-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {isNew ? 'เพิ่มรายการใหม่' : `ลำดับที่ ${draft.seq}`}
            </p>
            <h2
              id="npd-drawer-title"
              className="text-base font-semibold text-slate-900"
            >
              {isNew
                ? 'เพิ่มผลิตภัณฑ์ใหม่ (NPD 2027)'
                : draft.description || 'แก้ไขรายละเอียดสินค้า'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดหน้าต่างแก้ไข"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  รหัสสินค้า (Item)
                </label>
                <input
                  type="text"
                  value={draft.itemCode}
                  onChange={(e) => updateField('itemCode', e.target.value)}
                  placeholder="เช่น PACK, GP29"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  รายละเอียดสินค้า (Description) <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={draft.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="ระบุชื่อหรือรายละเอียดสินค้า"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  แบรนด์ (Brand)
                </label>
                <input
                  type="text"
                  list="brand-suggestions"
                  value={draft.brand}
                  onChange={(e) => updateField('brand', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <datalist id="brand-suggestions">
                  <option value="SAKURA" />
                  <option value="I-PAINT" />
                </datalist>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  หมวดหมู่ (Category)
                </label>
                <input
                  type="text"
                  value={draft.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  ประเภท (Type)
                </label>
                <select
                  value={draft.type}
                  onChange={(e) => updateField('type', e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="NEW ITEM">NEW ITEM</option>
                  <option value="NEW LOOK">NEW LOOK</option>
                  <option value="OTHER">OTHER</option>
                  {draft.type &&
                    !['NEW ITEM', 'NEW LOOK', 'OTHER'].includes(draft.type) && (
                      <option value={draft.type}>{draft.type}</option>
                    )}
                  {!draft.type && <option value="">ไม่ระบุ</option>}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                คอนเซปต์ / รูปแบบ (Concept / Specification)
              </label>
              <textarea
                rows={3}
                value={draft.concept}
                onChange={(e) => updateField('concept', e.target.value)}
                placeholder="รายละเอียดบรรจุภัณฑ์ สเปค หรือแนวคิดพัฒนา"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  สถานะ (Status)
                </label>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    updateField('status', e.target.value as NpdStatus)
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {NPD_STATUS_OPTIONS.map((statusOpt) => (
                    <option key={statusOpt} value={statusOpt}>
                      {statusOpt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  แหล่งที่มา / ยกยอด (Source)
                </label>
                <input
                  type="text"
                  list="source-suggestions"
                  value={draft.source}
                  onChange={(e) => updateField('source', e.target.value)}
                  placeholder="เช่น ย้ายมาจากปี69"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <datalist id="source-suggestions">
                  <option value="ย้ายมาจากปี69" />
                  <option value="แผนใหม่ปี 2027" />
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  ดีไซเนอร์
                </label>
                <input
                  type="text"
                  value={draft.designer}
                  onChange={(e) => updateField('designer', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  จัดซื้อ
                </label>
                <input
                  type="text"
                  value={draft.purchaser}
                  onChange={(e) => updateField('purchaser', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  การตลาด
                </label>
                <input
                  type="text"
                  value={draft.marketing}
                  onChange={(e) => updateField('marketing', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  ผู้ผลิต (Vendor)
                </label>
                <input
                  type="text"
                  value={draft.vendor}
                  onChange={(e) => updateField('vendor', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  กำหนดเสร็จออกแบบ (Process Completed)
                </label>
                <input
                  type="date"
                  value={draft.processCompleted}
                  onChange={(e) =>
                    updateField('processCompleted', e.target.value)
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  เดือนเปิดตัว (Target Launch)
                </label>
                <input
                  type="month"
                  value={draft.targetLaunch}
                  onChange={(e) => updateField('targetLaunch', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                หมายเหตุ (Remarks)
              </label>
              <textarea
                rows={2}
                value={draft.remarks}
                onChange={(e) => updateField('remarks', e.target.value)}
                placeholder="บันทึกเพิ่มเติมหรือข้อควรระวัง"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
            <div className="flex items-center gap-2">
              {!isNew && (
                <>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(draft)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    ลบรายการนี้
                  </button>
                  {onDuplicateItem && (
                    <button
                      type="button"
                      onClick={() => onDuplicateItem(draft)}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70"
                      title="สร้างรายการใหม่โดยคัดลอกข้อมูลนี้"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      ทำสำเนา
                    </button>
                  )}
                  {onOpenFullPage && (
                    <button
                      type="button"
                      onClick={() => onOpenFullPage(draft)}
                      className="whitespace-nowrap rounded-md px-2.5 py-2 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50"
                    >
                      เปิดหน้ากรอกเต็ม
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
              >
                {isNew ? 'เพิ่มรายการ' : 'บันทึกการแก้ไข'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export { EMPTY_DRAFT };
