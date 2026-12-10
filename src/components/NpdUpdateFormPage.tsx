import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Edit3,
  FileSpreadsheet,
  History,
  Plus,
  RotateCcw,
  Save,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import { NpdItem, NpdStatus, PersonRole, SheetConnection, StatusUpdateEntry } from '../types/npd';
import { NPD_STATUS_OPTIONS } from '../data/initialNpdData';
import {
  getCurrentDateTimeString,
  getTodayDateString,
} from '../utils/npdHelpers';
import { EMPTY_DRAFT } from './NpdItemDrawer';
import { ProductImageField } from './ProductImageField';
import { ProductThumbnail } from './ProductThumbnail';

interface NpdUpdateFormPageProps {
  items: NpdItem[];
  initialSelectedId?: string | null;
  onConsumeInitialSelection?: () => void;
  connection: SheetConnection | null;
  hasGoogleToken: boolean;
  isSyncing: boolean;
  customBrands: string[];
  customCategories: string[];
  customDesigners: string[];
  customPurchasers: string[];
  customMarketing: string[];
  onAddBrand: (brand: string) => void;
  onAddCategory: (category: string) => void;
  onAddPerson: (role: PersonRole, name: string) => void;
  onRemoveBrand: (brand: string) => void;
  onRemoveCategory: (category: string) => void;
  onRemovePerson: (role: PersonRole, name: string) => void;
  onEditingModalChange?: (isOpen: boolean) => void;
  onSaveItem: (item: NpdItem, isNew: boolean) => void;
  onRequestDeleteItem: (item: NpdItem) => void;
  onRequestPushToSheet: () => void;
}

type QueueFilter = 'all' | 'incomplete' | 'notStarted' | 'pending';

function getMissingFields(item: NpdItem): string[] {
  const missing: string[] = [];
  if (!item.itemCode.trim()) missing.push('รหัสสินค้า');
  if (!item.vendor.trim()) missing.push('ผู้ผลิต');
  if (!item.targetLaunch.trim()) missing.push('เดือนเปิดตัว');
  return missing;
}

function getStatusToneText(status: NpdStatus): string {
  switch (status) {
    case 'Completed (เสร็จสิ้น)':
      return 'text-emerald-700';
    case 'In Progress (กำลังดำเนินการ)':
      return 'text-blue-700';
    case 'Pending (รอดำเนินการ)':
      return 'text-amber-700';
    case 'Not started (ยังไม่เริ่ม)':
    default:
      return 'text-slate-600';
  }
}

function getStatusOptionButtonClasses(
  status: NpdStatus,
  active: boolean
): string {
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

export const NpdUpdateFormPage: React.FC<NpdUpdateFormPageProps> = ({
  items,
  initialSelectedId,
  onConsumeInitialSelection,
  connection,
  hasGoogleToken,
  isSyncing,
  customBrands,
  customCategories,
  customDesigners,
  customPurchasers,
  customMarketing,
  onAddBrand,
  onAddCategory,
  onAddPerson,
  onRemoveBrand,
  onRemoveCategory,
  onRemovePerson,
  onEditingModalChange,
  onSaveItem,
  onRequestDeleteItem,
  onRequestPushToSheet,
}) => {
  const [queueSearch, setQueueSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isManagerOpen, setIsManagerOpen] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNewMode, setIsNewMode] = useState<boolean>(false);
  const [draft, setDraft] = useState<NpdItem>(() => EMPTY_DRAFT(items.length + 1));
  const [formError, setFormError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState<boolean>(false);

  // Inline brand / category / person creator state inside the item popup
  const [addingBrand, setAddingBrand] = useState<boolean>(false);
  const [newBrandInput, setNewBrandInput] = useState<string>('');
  const [addingCategory, setAddingCategory] = useState<boolean>(false);
  const [newCategoryInput, setNewCategoryInput] = useState<string>('');
  const [addingPersonField, setAddingPersonField] = useState<PersonRole | null>(
    null
  );
  const [newPersonInput, setNewPersonInput] = useState<string>('');
  const [statusUpdateNote, setStatusUpdateNote] = useState<string>('');

  // Manager modal input state
  const [managerBrandInput, setManagerBrandInput] = useState<string>('');
  const [managerCategoryInput, setManagerCategoryInput] = useState<string>('');
  const [managerPersonRole, setManagerPersonRole] =
    useState<PersonRole>('designer');
  const [managerPersonInput, setManagerPersonInput] = useState<string>('');

  // Notify parent when popup or manager modal is open so background sync pauses
  useEffect(() => {
    onEditingModalChange?.(isModalOpen || isManagerOpen);
  }, [isModalOpen, isManagerOpen, onEditingModalChange]);

  useEffect(() => {
    return () => {
      onEditingModalChange?.(false);
    };
  }, [onEditingModalChange]);

  // Open popup automatically once if navigated with a specific item ID
  useEffect(() => {
    if (initialSelectedId) {
      const target = items.find((i) => i.id === initialSelectedId);
      if (target) {
        setSelectedId(target.id);
        setIsNewMode(false);
        setDraft({ ...target });
        setFormError(null);
        setSavedFeedback(null);
        setConfirmDiscard(false);
        setAddingBrand(false);
        setAddingCategory(false);
        setAddingPersonField(null);
        setNewPersonInput('');
        setStatusUpdateNote('');
        setIsModalOpen(true);
      }
      onConsumeInitialSelection?.();
    }
  }, [initialSelectedId, items, onConsumeInitialSelection]);

  const suggestions = useMemo(() => {
    const brands = new Set<string>(['SAKURA', 'I-PAINT', ...customBrands]);
    const categories = new Set<string>(['ART', ...customCategories]);
    const designers = new Set<string>(['Bo', ...customDesigners]);
    const purchasers = new Set<string>(['Dew', 'Faii', ...customPurchasers]);
    const marketing = new Set<string>(['Terdkwan', ...customMarketing]);
    const vendors = new Set<string>();

    items.forEach((item) => {
      if (item.brand) brands.add(item.brand);
      if (item.category) categories.add(item.category);
      if (item.designer?.trim()) designers.add(item.designer.trim());
      if (item.purchaser?.trim()) purchasers.add(item.purchaser.trim());
      if (item.marketing?.trim()) marketing.add(item.marketing.trim());
      if (item.vendor) vendors.add(item.vendor);
    });

    return {
      brands: Array.from(brands).sort(),
      categories: Array.from(categories).sort(),
      designer: Array.from(designers).sort((a, b) => a.localeCompare(b)),
      purchaser: Array.from(purchasers).sort((a, b) => a.localeCompare(b)),
      marketing: Array.from(marketing).sort((a, b) => a.localeCompare(b)),
      vendors: Array.from(vendors).sort(),
    };
  }, [
    items,
    customBrands,
    customCategories,
    customDesigners,
    customPurchasers,
    customMarketing,
  ]);

  const usageCounts = useMemo(() => {
    const brandMap = new Map<string, number>();
    const categoryMap = new Map<string, number>();
    const designerMap = new Map<string, number>();
    const purchaserMap = new Map<string, number>();
    const marketingMap = new Map<string, number>();

    items.forEach((item) => {
      if (item.brand) {
        brandMap.set(item.brand, (brandMap.get(item.brand) || 0) + 1);
      }
      if (item.category) {
        categoryMap.set(
          item.category,
          (categoryMap.get(item.category) || 0) + 1
        );
      }
      const d = item.designer?.trim();
      if (d) designerMap.set(d, (designerMap.get(d) || 0) + 1);
      const p = item.purchaser?.trim();
      if (p) purchaserMap.set(p, (purchaserMap.get(p) || 0) + 1);
      const m = item.marketing?.trim();
      if (m) marketingMap.set(m, (marketingMap.get(m) || 0) + 1);
    });
    return { brandMap, categoryMap, designerMap, purchaserMap, marketingMap };
  }, [items]);

  const incompleteCount = useMemo(
    () => items.filter((item) => getMissingFields(item).length > 0).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (brandFilter !== 'ALL' && item.brand !== brandFilter) {
        return false;
      }
      if (queueFilter === 'incomplete' && getMissingFields(item).length === 0) {
        return false;
      }
      if (
        queueFilter === 'notStarted' &&
        item.status !== 'Not started (ยังไม่เริ่ม)'
      ) {
        return false;
      }
      if (queueFilter === 'pending' && item.status !== 'Pending (รอดำเนินการ)') {
        return false;
      }
      if (q) {
        const text = [
          item.seq,
          item.itemCode,
          item.description,
          item.brand,
          item.category,
          item.vendor,
          item.purchaser,
          item.concept,
        ]
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [items, brandFilter, queueFilter, queueSearch]);

  const originalItem = useMemo(
    () => (isNewMode ? null : items.find((i) => i.id === selectedId) || null),
    [items, selectedId, isNewMode]
  );

  const isDirty = useMemo(() => {
    if (!isModalOpen) return false;
    if (statusUpdateNote.trim() !== '') return true;
    if (isNewMode) {
      return (
        draft.description.trim() !== '' ||
        draft.itemCode.trim() !== '' ||
        draft.concept.trim() !== '' ||
        draft.remarks.trim() !== '' ||
        (draft.imageUrl || '').trim() !== ''
      );
    }
    if (!originalItem) return false;
    return JSON.stringify(draft) !== JSON.stringify(originalItem);
  }, [draft, originalItem, isNewMode, isModalOpen, statusUpdateNote]);

  // Close popup ONLY if currently edited item was deleted AND user hasn't made unsaved edits
  useEffect(() => {
    if (!isModalOpen || isNewMode || isDirty) return;
    if (selectedId && !items.some((i) => i.id === selectedId)) {
      setIsModalOpen(false);
      setSelectedId(null);
      setConfirmDiscard(false);
    }
  }, [items, selectedId, isModalOpen, isNewMode, isDirty]);

  // Escape key closes popup (guards unsaved edits)
  useEffect(() => {
    if (!isModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDirty) {
          setConfirmDiscard(true);
        } else {
          setIsModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isModalOpen, isDirty]);

  useEffect(() => {
    if (!isManagerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsManagerOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isManagerOpen]);

  const openItemPopup = (item: NpdItem) => {
    setSelectedId(item.id);
    setIsNewMode(false);
    setDraft({ ...item });
    setFormError(null);
    setSavedFeedback(null);
    setConfirmDiscard(false);
    setAddingBrand(false);
    setNewBrandInput('');
    setAddingCategory(false);
    setNewCategoryInput('');
    setAddingPersonField(null);
    setNewPersonInput('');
    setStatusUpdateNote('');
    setIsModalOpen(true);
  };

  const openNewPopup = () => {
    setSelectedId(null);
    setIsNewMode(true);
    setDraft(EMPTY_DRAFT(items.length + 1));
    setFormError(null);
    setSavedFeedback(null);
    setConfirmDiscard(false);
    setAddingBrand(false);
    setNewBrandInput('');
    setAddingCategory(false);
    setNewCategoryInput('');
    setAddingPersonField(null);
    setNewPersonInput('');
    setStatusUpdateNote('');
    setIsModalOpen(true);
  };

  const updateField = <K extends keyof NpdItem>(key: K, value: NpdItem[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (savedFeedback) setSavedFeedback(null);
    if (confirmDiscard) setConfirmDiscard(false);
  };

  const handleConfirmInlineBrand = () => {
    const trimmed = newBrandInput.trim();
    if (!trimmed) return;
    onAddBrand(trimmed);
    updateField('brand', trimmed);
    setNewBrandInput('');
    setAddingBrand(false);
  };

  const handleConfirmInlineCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    updateField('category', trimmed);
    setNewCategoryInput('');
    setAddingCategory(false);
  };

  const handleConfirmInlinePerson = () => {
    if (!addingPersonField) return;
    const trimmed = newPersonInput.trim();
    if (!trimmed) return;
    onAddPerson(addingPersonField, trimmed);
    updateField(addingPersonField, trimmed);
    setNewPersonInput('');
    setAddingPersonField(null);
  };

  const buildCleanedDraft = (): NpdItem => {
    const nowTs = getCurrentDateTimeString();
    const existingHistory = draft.statusHistory || [];
    const statusChanged =
      !isNewMode && originalItem && draft.status !== originalItem.status;
    const noteText = statusUpdateNote.trim();
    const updater =
      draft.purchaser.trim() ||
      draft.designer.trim() ||
      draft.marketing.trim() ||
      undefined;

    let nextHistory: StatusUpdateEntry[] = existingHistory;
    if (isNewMode) {
      const entry: StatusUpdateEntry = {
        id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: nowTs,
        status: draft.status,
        note: noteText || 'บันทึกรายการสินค้าครั้งแรก',
        updatedBy: updater,
      };
      nextHistory = [entry, ...existingHistory];
    } else if (statusChanged || noteText) {
      const entry: StatusUpdateEntry = {
        id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: nowTs,
        status: draft.status,
        note: noteText || `อัปเดตสถานะเป็น ${draft.status}`,
        updatedBy: updater,
      };
      nextHistory = [entry, ...existingHistory];
    }

    return {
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
      imageUrl: (draft.imageUrl || '').trim(),
      createdAt:
        (draft.createdAt || '').trim() || (isNewMode ? getTodayDateString() : ''),
      updatedAt: nowTs,
      statusHistory: nextHistory,
    };
  };

  const handleSave = (mode: 'close' | 'next') => {
    setFormError(null);
    const cleaned = buildCleanedDraft();
    if (!cleaned.description) {
      setFormError('กรุณาระบุรายละเอียดสินค้า (Description)');
      return;
    }

    if (cleaned.brand) onAddBrand(cleaned.brand);
    if (cleaned.category) onAddCategory(cleaned.category);
    if (cleaned.designer) onAddPerson('designer', cleaned.designer);
    if (cleaned.purchaser) onAddPerson('purchaser', cleaned.purchaser);
    if (cleaned.marketing) onAddPerson('marketing', cleaned.marketing);

    onSaveItem(cleaned, isNewMode);
    setStatusUpdateNote('');

    if (mode === 'close') {
      setConfirmDiscard(false);
      setIsModalOpen(false);
      return;
    }

    if (isNewMode) {
      setDraft(EMPTY_DRAFT(items.length + 2));
      setConfirmDiscard(false);
      setSavedFeedback(`เพิ่ม "${cleaned.description}" แล้ว พร้อมกรอกรายการถัดไป`);
    } else {
      const currentIndex = filteredItems.findIndex((i) => i.id === cleaned.id);
      const nextItem =
        currentIndex >= 0 && currentIndex + 1 < filteredItems.length
          ? filteredItems[currentIndex + 1]
          : null;
      if (nextItem) {
        setSelectedId(nextItem.id);
        setDraft({ ...nextItem });
        setConfirmDiscard(false);
        setSavedFeedback(
          `บันทึก "${cleaned.description}" แล้ว — เปิดรายการลำดับที่ ${nextItem.seq}`
        );
      } else {
        setDraft(cleaned);
        setConfirmDiscard(false);
        setSavedFeedback(
          `บันทึก "${cleaned.description}" แล้ว (เป็นรายการสุดท้ายในรายการที่กรอง)`
        );
      }
    }
  };

  const handleRevert = () => {
    setFormError(null);
    setSavedFeedback(null);
    setConfirmDiscard(false);
    setStatusUpdateNote('');
    if (originalItem) {
      setDraft({ ...originalItem });
    } else {
      setDraft(EMPTY_DRAFT(items.length + 1));
    }
  };

  const requestCloseModal = () => {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    setIsModalOpen(false);
  };

  const handleDuplicateCurrent = () => {
    setSelectedId(null);
    setIsNewMode(true);
    setConfirmDiscard(false);
    setFormError(null);
    setDraft({
      ...draft,
      id: `npd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      seq: items.length + 1,
      itemCode: '',
      description: `${draft.description} (สำเนา)`,
      createdAt: getTodayDateString(),
      updatedAt: getCurrentDateTimeString(),
      statusHistory: [],
    });
    setStatusUpdateNote('');
    setSavedFeedback('คัดลอกข้อมูลเป็นรายการใหม่แล้ว แก้ไขชื่อ/รหัสแล้วกดบันทึกได้เลย');
  };

  return (
    <div className="space-y-4">
      {/* Header & Filter Bar */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              เลือกรายการเพื่อกรอกและอัปเดตข้อมูล
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              คลิกที่รายการใดก็ได้เพื่อเปิดหน้าต่างอัปเดตข้อมูล · ทั้งหมด{' '}
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                {items.length}
              </span>{' '}
              รายการ (รอเติมข้อมูล{' '}
              <span className="font-mono font-semibold text-amber-700 tabular-nums">
                {incompleteCount}
              </span>{' '}
              รายการ)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsManagerOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Tags className="h-3.5 w-3.5 text-indigo-600" />
              จัดการแบรนด์ / หมวด / รายชื่อทีม
            </button>
            {connection && hasGoogleToken && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={onRequestPushToSheet}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                ซิงค์ขึ้น Google Sheets
              </button>
            )}
            <button
              type="button"
              onClick={openNewPopup}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" />
              เพิ่มรายการใหม่
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="ค้นหาชื่อสินค้า, รหัส, แบรนด์, ผู้ผลิต..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              {queueSearch && (
                <button
                  type="button"
                  onClick={() => setQueueSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="ล้างคำค้นหา"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label="กรองตามแบรนด์"
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">แบรนด์: ทั้งหมด</option>
              {suggestions.brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            {(queueSearch.trim() !== '' ||
              brandFilter !== 'ALL' ||
              queueFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQueueSearch('');
                  setBrandFilter('ALL');
                  setQueueFilter('all');
                }}
                className="whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setQueueFilter('all')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                queueFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('incomplete')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                queueFilter === 'incomplete'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ข้อมูลยังไม่ครบ
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('notStarted')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                queueFilter === 'notStarted'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ยังไม่เริ่ม
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('pending')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                queueFilter === 'pending'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              รอดำเนินการ
            </button>
          </div>
        </div>
      </div>

      {/* Item Selector Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200/90 bg-white px-6 py-16 text-center">
          <p className="text-sm font-semibold text-slate-900">
            ไม่พบรายการที่ตรงกับตัวกรอง
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ลองเปลี่ยนคำค้นหา ล้างตัวกรอง หรือกดเพิ่มรายการสินค้าใหม่
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const missing = getMissingFields(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openItemPopup(item)}
                className={`group flex flex-col justify-between rounded-xl border bg-white p-4 text-left transition-colors ${
                  missing.length > 0
                    ? 'border-slate-200 hover:border-amber-400 hover:bg-amber-50/25'
                    : 'border-slate-200 hover:border-blue-400 hover:bg-blue-50/25'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <ProductThumbnail
                        src={item.imageUrl}
                        alt={item.description}
                        size="sm"
                      />
                      <div className="min-w-0 text-xs font-semibold text-slate-900 group-hover:text-blue-800">
                        <span className="mr-1.5 font-mono text-slate-400 tabular-nums">
                          {String(item.seq).padStart(2, '0')}
                        </span>
                        {item.description}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-blue-700">
                      <Edit3 className="h-3 w-3" />
                      อัปเดต
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-800">
                      {item.brand || 'ไม่ระบุแบรนด์'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.type}</span>
                    {item.itemCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-indigo-800">
                          {item.itemCode}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-medium ${getStatusToneText(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {item.createdAt && (
                    <div className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                      บันทึกครั้งแรก: {item.createdAt}
                    </div>
                  )}

                  {item.concept && (
                    <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                      {item.concept}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                  <div className="truncate text-slate-500">
                    {[
                      item.purchaser ? `จัดซื้อ: ${item.purchaser}` : '',
                      item.vendor ? `ผู้ผลิต: ${item.vendor}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'ยังไม่ระบุผู้รับผิดชอบ'}
                  </div>
                  <div className="shrink-0 font-mono tabular-nums">
                    {missing.length > 0 ? (
                      <span className="font-sans font-semibold text-amber-700">
                        ขาด {missing.length} ช่อง
                      </span>
                    ) : (
                      <span className="font-semibold text-emerald-700">
                        {item.targetLaunch || 'ครบถ้วน'}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Popup Update Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="update-popup-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) requestCloseModal();
          }}
        >
          <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>
                    {isNewMode
                      ? 'เพิ่มรายการสินค้าใหม่'
                      : `อัปเดตรายการลำดับที่ ${String(draft.seq).padStart(
                          2,
                          '0'
                        )}`}
                  </span>
                  {isDirty && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-700">
                        มีการแก้ไขที่ยังไม่ได้บันทึก
                      </span>
                    </>
                  )}
                </div>
                <h3
                  id="update-popup-title"
                  className="mt-0.5 truncate text-base font-semibold text-slate-900"
                >
                  {isNewMode
                    ? 'กรอกข้อมูลผลิตภัณฑ์ใหม่ (New NPD Entry)'
                    : draft.description || 'อัปเดตข้อมูลรายการสินค้า'}
                </h3>
              </div>

              <button
                type="button"
                onClick={requestCloseModal}
                className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                aria-label="ปิดป็อปอัพ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmDiscard && isDirty && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900 sm:px-6">
                <span className="font-medium">
                  คุณมีการแก้ไขที่ยังไม่ได้บันทึก ต้องการทิ้งการแก้ไขหรือไม่?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="rounded border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    แก้ไขต่อ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDiscard(false);
                      setIsModalOpen(false);
                    }}
                    className="rounded bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
                  >
                    ทิ้งการแก้ไขและปิด
                  </button>
                </div>
              </div>
            )}

            {/* Modal Form Body & Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSave('close');
              }}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 divide-y divide-slate-200 overflow-y-auto">
                {(formError || savedFeedback) && (
                  <div className="px-5 pt-4 sm:px-6">
                    {formError && (
                      <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                        {formError}
                      </div>
                    )}
                    {savedFeedback && (
                      <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{savedFeedback}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Section 1: Product Identity */}
                <div className="space-y-4 px-5 py-4 sm:px-6 sm:py-5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    1. ข้อมูลหลักสินค้า (Product Identity)
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-700">
                        รหัสสินค้า (Item Code)
                      </label>
                      <input
                        type="text"
                        value={draft.itemCode}
                        onChange={(e) => updateField('itemCode', e.target.value)}
                        placeholder="เช่น PACK, GP29"
                        className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1.5 block text-xs font-medium text-slate-700">
                        รายละเอียดสินค้า (Description){' '}
                        <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={draft.description}
                        onChange={(e) =>
                          updateField('description', e.target.value)
                        }
                        placeholder="ระบุชื่อสินค้า ขนาด หรือรายละเอียดหลัก"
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
                                handleConfirmInlineBrand();
                              } else if (e.key === 'Escape') {
                                e.stopPropagation();
                                setAddingBrand(false);
                              }
                            }}
                            placeholder="ระบุชื่อแบรนด์ใหม่"
                            className="min-w-0 flex-1 rounded-md border border-blue-500 px-2.5 py-2 text-xs text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleConfirmInlineBrand}
                            className="shrink-0 rounded-md bg-blue-700 p-2 text-white hover:bg-blue-800"
                            title="ยืนยันเพิ่มแบรนด์"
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
                          {!draft.brand && (
                            <option value="">-- เลือกแบรนด์ --</option>
                          )}
                          {Array.from(
                            new Set([
                              ...suggestions.brands,
                              ...(draft.brand ? [draft.brand] : []),
                            ])
                          )
                            .sort()
                            .map((b) => (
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
                          หมวดหมู่สินค้า (Category)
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
                          เพิ่มหมวดสินค้า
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
                                handleConfirmInlineCategory();
                              } else if (e.key === 'Escape') {
                                e.stopPropagation();
                                setAddingCategory(false);
                              }
                            }}
                            placeholder="ระบุชื่อหมวดสินค้าใหม่"
                            className="min-w-0 flex-1 rounded-md border border-blue-500 px-2.5 py-2 text-xs text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleConfirmInlineCategory}
                            className="shrink-0 rounded-md bg-blue-700 p-2 text-white hover:bg-blue-800"
                            title="ยืนยันเพิ่มหมวดสินค้า"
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
                          onChange={(e) =>
                            updateField('category', e.target.value)
                          }
                          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                        >
                          {!draft.category && (
                            <option value="">-- เลือกหมวดสินค้า --</option>
                          )}
                          {Array.from(
                            new Set([
                              ...suggestions.categories,
                              ...(draft.category ? [draft.category] : []),
                            ])
                          )
                            .sort()
                            .map((c) => (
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
                          !['NEW ITEM', 'NEW LOOK', 'OTHER'].includes(
                            draft.type
                          ) && <option value={draft.type}>{draft.type}</option>}
                        {!draft.type && <option value="">ไม่ระบุ</option>}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      คอนเซปต์ / รูปแบบ (Concept / Specification)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.concept}
                      onChange={(e) => updateField('concept', e.target.value)}
                      placeholder="รายละเอียดบรรจุภัณฑ์ ขนาดหัวปากกา เงื่อนไขการพัฒนา หรือแนวคิด"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Section 2: Status & Source */}
                <div className="space-y-4 px-5 py-4 sm:px-6 sm:py-5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    2. สถานะและแหล่งที่มา (Status & Source)
                  </h4>

                  <div>
                    <span className="mb-2 block text-xs font-medium text-slate-700">
                      สถานะปัจจุบัน (Status)
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {NPD_STATUS_OPTIONS.map((statusOption) => {
                        const active = draft.status === statusOption;
                        return (
                          <button
                            key={statusOption}
                            type="button"
                            onClick={() =>
                              updateField('status', statusOption as NpdStatus)
                            }
                            className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${getStatusOptionButtonClasses(
                              statusOption,
                              active
                            )}`}
                          >
                            {statusOption}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      แหล่งที่มา / ยกยอด (Source / Carry-over)
                    </label>
                    <input
                      type="text"
                      list="popup-source-list"
                      value={draft.source}
                      onChange={(e) => updateField('source', e.target.value)}
                      placeholder="เช่น ย้ายมาจากปี69 หรือ แผนใหม่ปี 2027"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none sm:max-w-sm"
                    />
                    <datalist id="popup-source-list">
                      <option value="ย้ายมาจากปี69" />
                      <option value="แผนใหม่ปี 2027" />
                    </datalist>
                  </div>

                  <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-900">
                        อัปเดตความคืบหน้า & ประวัติสถานะ
                      </label>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        ประวัติ {(draft.statusHistory || []).length} ครั้ง
                      </span>
                    </div>
                    <input
                      type="text"
                      value={statusUpdateNote}
                      onChange={(e) => setStatusUpdateNote(e.target.value)}
                      placeholder="พิมพ์สิ่งที่อัปเดตในครั้งนี้ (เช่น ส่งแบบให้ผู้ผลิต, รอตัวอย่างสินค้า)..."
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />
                    {(draft.statusHistory || []).length > 0 ? (
                      <ul className="max-h-40 divide-y divide-slate-200 overflow-y-auto rounded-md border border-slate-200 bg-white">
                        {(draft.statusHistory || []).map((entry) => (
                          <li
                            key={entry.id}
                            className="flex items-start justify-between gap-2 px-3 py-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`font-semibold ${getStatusToneText(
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
                                    <span className="text-slate-500">
                                      โดย {entry.updatedBy}
                                    </span>
                                  </>
                                )}
                              </div>
                              {entry.note && (
                                <p className="mt-0.5 text-slate-700">
                                  {entry.note}
                                </p>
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
                    ) : (
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <History className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          เมื่อเปลี่ยนสถานะหรือกรอกข้อความอัปเดตด้านบนแล้วบันทึก ระบบจะเก็บประวัติให้โดยอัตโนมัติ
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Team & Vendor */}
                <div className="space-y-4 px-5 py-4 sm:px-6 sm:py-5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    3. ทีมผู้รับผิดชอบและผู้ผลิต (Team & Vendor)
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {(
                      [
                        { key: 'designer', label: 'ดีไซเนอร์ (Designer)' },
                        { key: 'purchaser', label: 'จัดซื้อ (Purchaser)' },
                        { key: 'marketing', label: 'การตลาด (Marketing)' },
                      ] as const
                    ).map(({ key, label }) => {
                      const isAddingThis = addingPersonField === key;
                      const options = Array.from(
                        new Set([
                          ...suggestions[key],
                          ...(draft[key]?.trim() ? [draft[key].trim()] : []),
                        ])
                      ).sort((a, b) => a.localeCompare(b));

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
                                onChange={(e) =>
                                  setNewPersonInput(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleConfirmInlinePerson();
                                  } else if (e.key === 'Escape') {
                                    e.stopPropagation();
                                    setAddingPersonField(null);
                                  }
                                }}
                                placeholder="ระบุชื่อผู้รับผิดชอบใหม่"
                                className="min-w-0 flex-1 rounded-md border border-blue-500 px-2.5 py-2 text-xs text-slate-900 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={handleConfirmInlinePerson}
                                className="shrink-0 rounded-md bg-blue-700 p-2 text-white hover:bg-blue-800"
                                title="ยืนยันเพิ่มชื่อ"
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
                              {options.map((person) => (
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
                        list="popup-vendor-list"
                        value={draft.vendor}
                        onChange={(e) => updateField('vendor', e.target.value)}
                        placeholder="ระบุชื่อโรงงาน/ซัพพลายเออร์"
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <datalist id="popup-vendor-list">
                        {suggestions.vendors.map((v) => (
                          <option key={v} value={v} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>

                {/* Section 4: Schedule & Remarks */}
                <div className="space-y-4 px-5 py-4 sm:px-6 sm:py-5">
                  <h4 className="text-xs font-semibold text-slate-900">
                    4. กำหนดการเปิดตัวและหมายเหตุ (Schedule & Remarks)
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                        onChange={(e) =>
                          updateField('createdAt', e.target.value)
                        }
                        className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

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
                        className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-700">
                        เดือนเปิดตัว (Target Launch)
                      </label>
                      <input
                        type="month"
                        value={draft.targetLaunch}
                        onChange={(e) =>
                          updateField('targetLaunch', e.target.value)
                        }
                        className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  {draft.updatedAt && (
                    <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                      อัปเดตสถานะ / ข้อมูลล่าสุด: {draft.updatedAt}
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
                      placeholder="บันทึกความคืบหน้า ปัญหาที่พบ หรือข้อตกลงเพิ่มเติม"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Sticky Footer */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  {!isNewMode && originalItem && (
                    <>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteItem(originalItem)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        ลบรายการ
                      </button>
                      <button
                        type="button"
                        onClick={handleDuplicateCurrent}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        ทำสำเนา
                      </button>
                    </>
                  )}
                  {isDirty && (
                    <button
                      type="button"
                      onClick={handleRevert}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      คืนค่าเดิม
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={requestCloseModal}
                    className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    ปิด
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-blue-700 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    บันทึกและปิด
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave('next')}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
                  >
                    <span>
                      {isNewMode
                        ? 'บันทึก & เพิ่มต่อ'
                        : 'บันทึก & รายการถัดไป'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Brand & Category Manager Modal */}
      {isManagerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brand-category-manager-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsManagerOpen(false);
          }}
        >
          <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <h3
                  id="brand-category-manager-title"
                  className="text-base font-semibold text-slate-900"
                >
                  จัดการแบรนด์ หมวดหมู่ และรายชื่อทีม
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  เพิ่มชื่อแบรนด์ หมวดสินค้า และรายชื่อผู้รับผิดชอบไว้ใช้งานทันทีในตัวเลือกและตัวกรอง
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                aria-label="ปิดหน้าต่างจัดการข้อมูลตัวเลือก"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 divide-y divide-slate-200 overflow-y-auto md:grid-cols-3 md:divide-x md:divide-y-0">
              {/* Brands Column */}
              <div className="space-y-4 p-5">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">
                    แบรนด์สินค้า (Brands)
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    ทั้งหมด {suggestions.brands.length} แบรนด์
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = managerBrandInput.trim();
                    if (!trimmed) return;
                    onAddBrand(trimmed);
                    setManagerBrandInput('');
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={managerBrandInput}
                    onChange={(e) => setManagerBrandInput(e.target.value)}
                    placeholder="เช่น PENTEL, STAEDTLER"
                    className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    เพิ่ม
                  </button>
                </form>

                <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                  {suggestions.brands.map((brand) => {
                    const count = usageCounts.brandMap.get(brand) || 0;
                    const isCustomSaved = customBrands.includes(brand);
                    return (
                      <li
                        key={brand}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">
                            {brand}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {count > 0
                              ? `ใช้ใน ${count} รายการ`
                              : 'พร้อมใช้งาน'}
                          </div>
                        </div>
                        {isCustomSaved && count === 0 && (
                          <button
                            type="button"
                            onClick={() => onRemoveBrand(brand)}
                            className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            title={`ลบแบรนด์ ${brand}`}
                            aria-label={`ลบแบรนด์ ${brand}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Categories Column */}
              <div className="space-y-4 p-5">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">
                    หมวดหมู่สินค้า (Categories)
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    ทั้งหมด {suggestions.categories.length} หมวดหมู่
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = managerCategoryInput.trim();
                    if (!trimmed) return;
                    onAddCategory(trimmed);
                    setManagerCategoryInput('');
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={managerCategoryInput}
                    onChange={(e) => setManagerCategoryInput(e.target.value)}
                    placeholder="เช่น WRITING, PAPER, MARKER"
                    className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    เพิ่ม
                  </button>
                </form>

                <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                  {suggestions.categories.map((category) => {
                    const count = usageCounts.categoryMap.get(category) || 0;
                    const isCustomSaved = customCategories.includes(category);
                    return (
                      <li
                        key={category}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">
                            {category}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {count > 0
                              ? `ใช้ใน ${count} รายการ`
                              : 'พร้อมใช้งาน'}
                          </div>
                        </div>
                        {isCustomSaved && count === 0 && (
                          <button
                            type="button"
                            onClick={() => onRemoveCategory(category)}
                            className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            title={`ลบหมวด ${category}`}
                            aria-label={`ลบหมวด ${category}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Team Members Column (Separated by Role) */}
              <div className="space-y-4 p-5">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">
                    รายชื่อทีมงานแยกตามหมวด
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    แยกเฉพาะชื่อของดีไซเนอร์ จัดซื้อ และการตลาด
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="เลือกหมวดรายชื่อทีม"
                  className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
                >
                  {(
                    [
                      {
                        role: 'designer',
                        label: 'ดีไซเนอร์',
                        count: suggestions.designer.length,
                      },
                      {
                        role: 'purchaser',
                        label: 'จัดซื้อ',
                        count: suggestions.purchaser.length,
                      },
                      {
                        role: 'marketing',
                        label: 'การตลาด',
                        count: suggestions.marketing.length,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = managerPersonRole === tab.role;
                    return (
                      <button
                        key={tab.role}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setManagerPersonRole(tab.role);
                          setManagerPersonInput('');
                        }}
                        className={`whitespace-nowrap rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-white text-blue-800 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label} ({tab.count})
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = managerPersonInput.trim();
                    if (!trimmed) return;
                    onAddPerson(managerPersonRole, trimmed);
                    setManagerPersonInput('');
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={managerPersonInput}
                    onChange={(e) => setManagerPersonInput(e.target.value)}
                    placeholder={
                      managerPersonRole === 'designer'
                        ? 'เพิ่มชื่อดีไซเนอร์ใหม่'
                        : managerPersonRole === 'purchaser'
                          ? 'เพิ่มชื่อจัดซื้อใหม่'
                          : 'เพิ่มชื่อการตลาดใหม่'
                    }
                    className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    เพิ่ม
                  </button>
                </form>

                <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                  {suggestions[managerPersonRole].map((person) => {
                    const roleUsageMap =
                      managerPersonRole === 'designer'
                        ? usageCounts.designerMap
                        : managerPersonRole === 'purchaser'
                          ? usageCounts.purchaserMap
                          : usageCounts.marketingMap;
                    const customRoleList =
                      managerPersonRole === 'designer'
                        ? customDesigners
                        : managerPersonRole === 'purchaser'
                          ? customPurchasers
                          : customMarketing;
                    const count = roleUsageMap.get(person) || 0;
                    const isCustomSaved = customRoleList.includes(person);
                    return (
                      <li
                        key={`${managerPersonRole}-${person}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">
                            {person}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {count > 0
                              ? `ใช้ใน ${count} รายการ`
                              : 'พร้อมใช้งาน'}
                          </div>
                        </div>
                        {isCustomSaved && count === 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onRemovePerson(managerPersonRole, person)
                            }
                            className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            title={`ลบรายชื่อ ${person}`}
                            aria-label={`ลบรายชื่อ ${person}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                className="whitespace-nowrap rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                เสร็จสิ้น
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
