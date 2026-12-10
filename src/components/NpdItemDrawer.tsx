import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, History, Plus, Trash2, X } from 'lucide-react';
import { NpdItem, NpdStatus, PersonRole, StatusUpdateEntry } from '../types/npd';
import { NPD_STATUS_OPTIONS } from '../data/initialNpdData';
import {
  getCurrentDateTimeString,
  getTodayDateString,
} from '../utils/npdHelpers';
import { ProductImageField } from './ProductImageField';

interface NpdItemDrawerProps {
  item: NpdItem | null;
  isNew: boolean;
  availableBrands?: string[];
  availableCategories?: string[];
  availableDesigners?: string[];
  availablePurchasers?: string[];
  availableMarketing?: string[];
  onAddBrand?: (brand: string) => void;
  onAddCategory?: (category: string) => void;
  onAddPerson?: (role: PersonRole, name: string) => void;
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
  imageUrl: '',
  createdAt: getTodayDateString(),
  updatedAt: getCurrentDateTimeString(),
  statusHistory: [],
});

export const NpdItemDrawer: React.FC<NpdItemDrawerProps> = ({
  item,
  isNew,
  availableBrands = ['SAKURA', 'I-PAINT'],
  availableCategories = ['ART'],
  availableDesigners = ['Bo'],
  availablePurchasers = ['Dew', 'Faii'],
  availableMarketing = ['Terdkwan'],
  onAddBrand,
  onAddCategory,
  onAddPerson,
  onClose,
  onSave,
  onRequestDelete,
  onOpenFullPage,
  onDuplicateItem,
}) => {
  const [draft, setDraft] = useState<NpdItem | null>(item);
  const [originalSnapshot, setOriginalSnapshot] = useState<NpdItem | null>(
    item ? { ...item } : null
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const [addingBrand, setAddingBrand] = useState(false);
  const [newBrandInput, setNewBrandInput] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [addingPersonField, setAddingPersonField] = useState<
    'designer' | 'purchaser' | 'marketing' | null
  >(null);
  const [newPersonInput, setNewPersonInput] = useState('');
  const [statusUpdateNote, setStatusUpdateNote] = useState('');

  const itemId = item?.id ?? null;

  useEffect(() => {
    setDraft(item ? { ...item } : null);
    setOriginalSnapshot(item ? { ...item } : null);
    setError(null);
    setConfirmDiscard(false);
    setAddingBrand(false);
    setNewBrandInput('');
    setAddingCategory(false);
    setNewCategoryInput('');
    setAddingPersonField(null);
    setNewPersonInput('');
    setStatusUpdateNote('');
    // Only reset draft when opening a different item or toggling new/edit mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId, isNew]);

  const isDirty = useMemo(() => {
    if (!draft || !originalSnapshot) return false;
    return (
      statusUpdateNote.trim() !== '' ||
      JSON.stringify(draft) !== JSON.stringify(originalSnapshot)
    );
  }, [draft, originalSnapshot, statusUpdateNote]);

  const requestClose = () => {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    onClose();
  };

  useEffect(() => {
    if (!itemId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDirty) {
          setConfirmDiscard(true);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [itemId, isDirty, onClose]);

  const brandOptions = useMemo(() => {
    const set = new Set<string>(availableBrands);
    if (draft?.brand) set.add(draft.brand);
    return Array.from(set).sort();
  }, [availableBrands, draft?.brand]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>(availableCategories);
    if (draft?.category) set.add(draft.category);
    return Array.from(set).sort();
  }, [availableCategories, draft?.category]);

  const optionsByRole = useMemo(() => {
    const build = (base: string[], currentVal?: string) => {
      const set = new Set<string>(base);
      if (currentVal?.trim()) set.add(currentVal.trim());
      return Array.from(set).sort((a, b) => a.localeCompare(b));
    };
    return {
      designer: build(availableDesigners, draft?.designer),
      purchaser: build(availablePurchasers, draft?.purchaser),
      marketing: build(availableMarketing, draft?.marketing),
    };
  }, [
    availableDesigners,
    availablePurchasers,
    availableMarketing,
    draft?.designer,
    draft?.purchaser,
    draft?.marketing,
  ]);

  if (!draft) return null;

  const updateField = <K extends keyof NpdItem>(key: K, value: NpdItem[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    if (confirmDiscard) setConfirmDiscard(false);
  };

  const handleConfirmAddBrand = () => {
    const trimmed = newBrandInput.trim();
    if (!trimmed) return;
    onAddBrand?.(trimmed);
    updateField('brand', trimmed);
    setNewBrandInput('');
    setAddingBrand(false);
  };

  const handleConfirmAddCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    onAddCategory?.(trimmed);
    updateField('category', trimmed);
    setNewCategoryInput('');
    setAddingCategory(false);
  };

  const handleConfirmAddPerson = () => {
    if (!addingPersonField) return;
    const trimmed = newPersonInput.trim();
    if (!trimmed) return;
    onAddPerson?.(addingPersonField, trimmed);
    updateField(addingPersonField, trimmed);
    setNewPersonInput('');
    setAddingPersonField(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.description.trim()) {
      setError('กรุณาระบุรายละเอียดสินค้า (Description)');
      return;
    }
    const finalBrand = draft.brand.trim();
    const finalCategory = draft.category.trim();
    const finalDesigner = draft.designer.trim();
    const finalPurchaser = draft.purchaser.trim();
    const finalMarketing = draft.marketing.trim();

    if (finalBrand) onAddBrand?.(finalBrand);
    if (finalCategory) onAddCategory?.(finalCategory);
    if (finalDesigner) onAddPerson?.('designer', finalDesigner);
    if (finalPurchaser) onAddPerson?.('purchaser', finalPurchaser);
    if (finalMarketing) onAddPerson?.('marketing', finalMarketing);

    const nowTs = getCurrentDateTimeString();
    const existingHistory = draft.statusHistory || [];
    const statusChanged =
      !isNew &&
      originalSnapshot &&
      draft.status !== originalSnapshot.status;
    const noteText = statusUpdateNote.trim();

    let nextHistory: StatusUpdateEntry[] = existingHistory;
    if (isNew) {
      const entry: StatusUpdateEntry = {
        id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: nowTs,
        status: draft.status,
        note: noteText || 'บันทึกรายการสินค้าครั้งแรก',
        updatedBy: finalPurchaser || finalDesigner || finalMarketing || undefined,
      };
      nextHistory = [entry, ...existingHistory];
    } else if (statusChanged || noteText) {
      const entry: StatusUpdateEntry = {
        id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: nowTs,
        status: draft.status,
        note: noteText || `อัปเดตสถานะเป็น ${draft.status}`,
        updatedBy: finalPurchaser || finalDesigner || finalMarketing || undefined,
      };
      nextHistory = [entry, ...existingHistory];
    }

    onSave({
      ...draft,
      itemCode: draft.itemCode.trim(),
      description: draft.description.trim(),
      brand: finalBrand,
      category: finalCategory,
      type: draft.type.trim(),
      concept: draft.concept.trim(),
      source: draft.source.trim(),
      designer: finalDesigner,
      purchaser: finalPurchaser,
      marketing: finalMarketing,
      vendor: draft.vendor.trim(),
      processCompleted: draft.processCompleted.trim(),
      targetLaunch: draft.targetLaunch.trim(),
      remarks: draft.remarks.trim(),
      imageUrl: (draft.imageUrl || '').trim(),
      createdAt:
        (draft.createdAt || '').trim() || (isNew ? getTodayDateString() : ''),
      updatedAt: nowTs,
      statusHistory: nextHistory,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="npd-drawer-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/75 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span>{isNew ? 'เพิ่มรายการใหม่' : `ลำดับที่ ${draft.seq}`}</span>
              {isDirty && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700">ยังไม่ได้บันทึก</span>
                </>
              )}
            </div>
            <h2
              id="npd-drawer-title"
              className="truncate text-base font-semibold text-slate-900"
            >
              {isNew
                ? 'เพิ่มผลิตภัณฑ์ใหม่ (NPD 2027)'
                : draft.description || 'แก้ไขรายละเอียดสินค้า'}
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดหน้าต่างแก้ไข"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmDiscard && isDirty && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-900">
            <span className="font-medium">
              มีการแก้ไขที่ยังไม่ได้บันทึก ต้องการปิดหน้าต่างหรือไม่?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="whitespace-nowrap rounded border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                พิมพ์ต่อ
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  onClose();
                }}
                className="whitespace-nowrap rounded bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
              >
                ทิ้งการแก้ไขและปิด
              </button>
            </div>
          </div>
        )}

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
                  รายละเอียดสินค้า (Description){' '}
                  <span className="text-red-600">*</span>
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

            <ProductImageField
              value={draft.imageUrl}
              onChange={(nextUrl) => updateField('imageUrl', nextUrl)}
              productLabel={draft.description || 'รูปสินค้า'}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <label className="block text-xs font-medium text-slate-700">
                    แบรนด์ (Brand)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingBrand((prev) => !prev);
                      setNewBrandInput('');
                    }}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-medium text-blue-700 hover:text-blue-800"
                  >
                    <Plus className="h-3 w-3" />
                    เพิ่มแบรนด์
                  </button>
                </div>
                {addingBrand ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      autoFocus
                      value={newBrandInput}
                      onChange={(e) => setNewBrandInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleConfirmAddBrand();
                        } else if (e.key === 'Escape') {
                          e.stopPropagation();
                          setAddingBrand(false);
                        }
                      }}
                      placeholder="ชื่อแบรนด์ใหม่"
                      className="min-w-0 flex-1 rounded-md border border-blue-500 px-2.5 py-2 text-xs text-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmAddBrand}
                      className="shrink-0 rounded-md bg-blue-700 p-2 text-white hover:bg-blue-800"
                      title="เพิ่มแบรนด์"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingBrand(false)}
                      className="shrink-0 rounded-md border border-slate-300 bg-white p-2 text-slate-500 hover:bg-slate-50"
                      title="ยกเลิก"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={draft.brand}
                    onChange={(e) => updateField('brand', e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {!draft.brand && <option value="">-- เลือกแบรนด์ --</option>}
                    {brandOptions.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <label className="block text-xs font-medium text-slate-700">
                    หมวดหมู่ (Category)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCategory((prev) => !prev);
                      setNewCategoryInput('');
                    }}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-medium text-blue-700 hover:text-blue-800"
                  >
                    <Plus className="h-3 w-3" />
                    เพิ่มหมวด
                  </button>
                </div>
                {addingCategory ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      autoFocus
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleConfirmAddCategory();
                        } else if (e.key === 'Escape') {
                          e.stopPropagation();
                          setAddingCategory(false);
                        }
                      }}
                      placeholder="ชื่อหมวดสินค้าใหม่"
                      className="min-w-0 flex-1 rounded-md border border-blue-500 px-2.5 py-2 text-xs text-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmAddCategory}
                      className="shrink-0 rounded-md bg-blue-700 p-2 text-white hover:bg-blue-800"
                      title="เพิ่มหมวดสินค้า"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingCategory(false)}
                      className="shrink-0 rounded-md border border-slate-300 bg-white p-2 text-slate-500 hover:bg-slate-50"
                      title="ยกเลิก"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={draft.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {!draft.category && (
                      <option value="">-- เลือกหมวดหมู่ --</option>
                    )}
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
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
                  className={`w-full rounded-md border px-3 py-2 text-sm font-medium focus:border-blue-600 focus:outline-none ${
                    draft.status === 'Completed (เสร็จสิ้น)'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : draft.status === 'In Progress (กำลังดำเนินการ)'
                        ? 'border-blue-300 bg-blue-50 text-blue-900'
                        : draft.status === 'Pending (รอดำเนินการ)'
                          ? 'border-amber-300 bg-amber-50 text-amber-900'
                          : 'border-slate-300 bg-slate-50 text-slate-800'
                  }`}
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

            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-800">
                  บันทึกอัปเดตสถานะความคืบหน้า
                </label>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  ประวัติ {(draft.statusHistory || []).length} ครั้ง
                </span>
              </div>
              <input
                type="text"
                value={statusUpdateNote}
                onChange={(e) => setStatusUpdateNote(e.target.value)}
                placeholder="พิมพ์สิ่งที่อัปเดตล่าสุด (เช่น ส่งแบบให้ผู้ผลิต, รอตัวอย่างสินค้า)..."
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              {(draft.statusHistory || []).length > 0 && (
                <ul className="max-h-36 divide-y divide-slate-200 overflow-y-auto rounded-md border border-slate-200 bg-white">
                  {(draft.statusHistory || []).map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-start justify-between gap-2 px-3 py-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-800">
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
                              <span className="text-slate-500">
                                {entry.updatedBy}
                              </span>
                            </>
                          )}
                        </div>
                        {entry.note && (
                          <p className="mt-0.5 text-slate-600">{entry.note}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'statusHistory',
                            (draft.statusHistory || []).filter(
                              (h) => h.id !== entry.id
                            )
                          )
                        }
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="ลบประวัตินี้"
                        aria-label="ลบประวัตินี้"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {(draft.statusHistory || []).length === 0 && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <History className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    เมื่อเปลี่ยนสถานะหรือพิมพ์ข้อความด้านบนและบันทึก ระบบจะเก็บประวัติพร้อมเวลาให้อัตโนมัติ
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                [
                  { key: 'designer', label: 'ดีไซเนอร์ (Designer)' },
                  { key: 'purchaser', label: 'จัดซื้อ (Purchaser)' },
                  { key: 'marketing', label: 'การตลาด (Marketing)' },
                ] as const
              ).map(({ key, label }) => {
                const isAddingThis = addingPersonField === key;
                return (
                  <div key={key}>
                    <div className="mb-1.5 flex items-center justify-between gap-1">
                      <label className="block text-xs font-medium text-slate-700">
                        {label}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingPersonField(isAddingThis ? null : key);
                          setNewPersonInput('');
                        }}
                        className="inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-medium text-blue-700 hover:text-blue-800"
                      >
                        <Plus className="h-3 w-3" />
                        เพิ่มชื่อ
                      </button>
                    </div>
                    {isAddingThis ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          autoFocus
                          value={newPersonInput}
                          onChange={(e) => setNewPersonInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleConfirmAddPerson();
                            } else if (e.key === 'Escape') {
                              e.stopPropagation();
                              setAddingPersonField(null);
                            }
                          }}
                          placeholder="พิมพ์ชื่อผู้รับผิดชอบ"
                          className="min-w-0 flex-1 rounded-md border border-blue-500 px-2.5 py-2 text-xs text-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleConfirmAddPerson}
                          className="shrink-0 rounded-md bg-blue-700 p-2 text-white hover:bg-blue-800"
                          title="เพิ่มรายชื่อ"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddingPersonField(null)}
                          className="shrink-0 rounded-md border border-slate-300 bg-white p-2 text-slate-500 hover:bg-slate-50"
                          title="ยกเลิก"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <select
                        value={draft[key]}
                        onChange={(e) => updateField(key, e.target.value)}
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      >
                        <option value="">-- ไม่ระบุ --</option>
                        {optionsByRole[key].map((person) => (
                          <option key={person} value={person}>
                            {person}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  ผู้ผลิต (Vendor)
                </label>
                <input
                  type="text"
                  value={draft.vendor}
                  onChange={(e) => updateField('vendor', e.target.value)}
                  placeholder="ระบุชื่อโรงงาน/ซัพพลายเออร์"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <label className="block text-xs font-medium text-slate-700">
                    วันที่บันทึกครั้งแรก
                  </label>
                  {!draft.createdAt && (
                    <button
                      type="button"
                      onClick={() =>
                        updateField('createdAt', getTodayDateString())
                      }
                      className="text-[11px] font-medium text-blue-700 hover:underline"
                    >
                      ใช้วันนี้
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={draft.createdAt || ''}
                  onChange={(e) => updateField('createdAt', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  กำหนดเสร็จออกแบบ
                </label>
                <input
                  type="date"
                  value={draft.processCompleted}
                  onChange={(e) =>
                    updateField('processCompleted', e.target.value)
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  เดือนเปิดตัว (Launch)
                </label>
                <input
                  type="month"
                  value={draft.targetLaunch}
                  onChange={(e) => updateField('targetLaunch', e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            {draft.updatedAt && (
              <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                อัปเดตข้อมูลล่าสุด: {draft.updatedAt}
              </div>
            )}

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
                onClick={requestClose}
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
