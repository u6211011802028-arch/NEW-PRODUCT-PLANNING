import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Edit3, History, Plus, Search, X } from 'lucide-react';
import { NpdItem, NpdStatus } from '../types/npd';
import { NPD_STATUS_OPTIONS, isCarryOver, isScheduled2027 } from '../data/initialNpdData';
import { MetricFilterKey } from './NpdKpiStrip';
import { ProductThumbnail } from './ProductThumbnail';

interface NpdMasterTableProps {
  items: NpdItem[];
  availableBrands?: string[];
  availablePurchasers?: string[];
  metricFilter: MetricFilterKey;
  brandFilter: string;
  onBrandFilterChange: (brand: string) => void;
  onClearMetricFilter: () => void;
  onStatusChange: (id: string, status: NpdStatus) => void;
  onOpenStatusUpdate: (item: NpdItem) => void;
  onPreviewImage: (src: string, alt: string) => void;
  onSelectItem: (item: NpdItem) => void;
  onCreateNew: () => void;
}

type SortField = 'seq' | 'brand' | 'targetLaunch' | 'status' | 'createdAt';

const METRIC_LABELS: Record<MetricFilterKey, string> = {
  all: '',
  carryOver: 'ยกยอดจากปี 69',
  inProgress: 'กำลังดำเนินการ',
  pending: 'รอดำเนินการ',
  notStarted: 'ยังไม่เริ่ม',
  scheduled: 'ระบุวันขายปี 2027',
};

function getStatusSelectClasses(status: NpdStatus): string {
  switch (status) {
    case 'Completed (เสร็จสิ้น)':
      return 'border-emerald-300 bg-emerald-50 text-emerald-800';
    case 'In Progress (กำลังดำเนินการ)':
      return 'border-blue-300 bg-blue-50 text-blue-800';
    case 'Pending (รอดำเนินการ)':
      return 'border-amber-300 bg-amber-50 text-amber-800';
    case 'Not started (ยังไม่เริ่ม)':
    default:
      return 'border-slate-300 bg-slate-100/80 text-slate-700';
  }
}

export const NpdMasterTable: React.FC<NpdMasterTableProps> = ({
  items,
  availableBrands = [],
  availablePurchasers = [],
  metricFilter,
  brandFilter,
  onBrandFilterChange,
  onClearMetricFilter,
  onStatusChange,
  onOpenStatusUpdate,
  onPreviewImage,
  onSelectItem,
  onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [purchaserFilter, setPurchaserFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('seq');
  const [sortAsc, setSortAsc] = useState(true);

  const brands = useMemo(() => {
    const set = new Set<string>(availableBrands);
    items.forEach((i) => i.brand && set.add(i.brand));
    return Array.from(set).sort();
  }, [items, availableBrands]);

  const purchasers = useMemo(() => {
    const set = new Set<string>(availablePurchasers);
    items.forEach((i) => i.purchaser && set.add(i.purchaser));
    return Array.from(set).sort();
  }, [items, availablePurchasers]);

  const itemTypes = useMemo(() => {
    const set = new Set<string>(['NEW ITEM', 'NEW LOOK']);
    items.forEach((i) => i.type && set.add(i.type));
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (metricFilter === 'carryOver' && !isCarryOver(item.source)) return false;
      if (
        metricFilter === 'inProgress' &&
        item.status !== 'In Progress (กำลังดำเนินการ)'
      )
        return false;
      if (metricFilter === 'pending' && item.status !== 'Pending (รอดำเนินการ)')
        return false;
      if (
        metricFilter === 'notStarted' &&
        item.status !== 'Not started (ยังไม่เริ่ม)'
      )
        return false;
      if (metricFilter === 'scheduled' && !isScheduled2027(item.targetLaunch))
        return false;

      if (brandFilter !== 'ALL' && item.brand !== brandFilter) return false;
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (purchaserFilter !== 'ALL' && item.purchaser !== purchaserFilter)
        return false;

      if (q) {
        const haystack = [
          item.itemCode,
          item.description,
          item.brand,
          item.concept,
          item.vendor,
          item.designer,
          item.purchaser,
          item.marketing,
          item.remarks,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'seq') {
        cmp = a.seq - b.seq;
      } else if (sortField === 'brand') {
        cmp = a.brand.localeCompare(b.brand);
      } else if (sortField === 'targetLaunch') {
        const av = a.targetLaunch || '9999-99';
        const bv = b.targetLaunch || '9999-99';
        cmp = av.localeCompare(bv);
      } else if (sortField === 'status') {
        cmp = a.status.localeCompare(b.status);
      } else if (sortField === 'createdAt') {
        const ac = a.createdAt || '0000-00-00';
        const bc = b.createdAt || '0000-00-00';
        cmp = ac.localeCompare(bc);
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [
    items,
    metricFilter,
    brandFilter,
    typeFilter,
    statusFilter,
    purchaserFilter,
    searchQuery,
    sortField,
    sortAsc,
  ]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    brandFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    purchaserFilter !== 'ALL' ||
    metricFilter !== 'all';

  const resetAllFilters = () => {
    setSearchQuery('');
    onBrandFilterChange('ALL');
    setTypeFilter('ALL');
    setStatusFilter('ALL');
    setPurchaserFilter('ALL');
    onClearMetricFilter();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหารหัสสินค้า, ชื่อ, คอนเซปต์, ผู้ผลิต..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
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
            onChange={(e) => onBrandFilterChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">แบรนด์: ทั้งหมด</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            aria-label="กรองตามสถานะ"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">สถานะ: ทั้งหมด</option>
            {NPD_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="กรองตามประเภท"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">ประเภท: ทั้งหมด</option>
            {itemTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="กรองตามผู้จัดซื้อ"
            value={purchaserFilter}
            onChange={(e) => setPurchaserFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">จัดซื้อ: ทั้งหมด</option>
            {purchasers.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50"
            >
              ล้างตัวกรอง
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          {metricFilter !== 'all' && (
            <button
              type="button"
              onClick={onClearMetricFilter}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
            >
              <span>กลุ่ม: {METRIC_LABELS[metricFilter]}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            แสดง {filteredItems.length} / {items.length} รายการ
          </span>
        </div>
      </div>

      {/* Data Grid */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-sm font-semibold text-slate-900">
            ไม่พบรายการที่ตรงกับตัวกรอง
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ลองเปลี่ยนคำค้นหา ล้างตัวกรอง หรือเพิ่มรายการพัฒนาผลิตภัณฑ์ใหม่
          </p>
          <div className="mt-4 flex items-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            )}
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              เพิ่มรายการสินค้า
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile App Card List */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filteredItems.map((item) => {
              const latestUpdate = item.statusHistory?.[0];
              return (
                <div key={item.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <ProductThumbnail
                        src={item.imageUrl}
                        alt={item.description}
                        size="md"
                        onPreview={item.imageUrl ? onPreviewImage : undefined}
                      />
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="min-w-0 text-left text-sm font-semibold text-slate-900 hover:text-blue-700"
                      >
                        <span className="mr-1.5 font-mono text-xs text-slate-400 tabular-nums">
                          {String(item.seq).padStart(2, '0')}
                        </span>
                        {item.description}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="shrink-0 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      แก้ไข
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {item.brand || 'ไม่ระบุแบรนด์'}
                    </span>
                    {item.type && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.type}</span>
                      </>
                    )}
                    {item.itemCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-700">
                          {item.itemCode}
                        </span>
                      </>
                    )}
                    {item.createdAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          บันทึก {item.createdAt}
                        </span>
                      </>
                    )}
                  </div>

                  {item.concept && (
                    <p className="line-clamp-2 text-xs text-slate-600">
                      {item.concept}
                    </p>
                  )}

                  {latestUpdate?.note && (
                    <p className="line-clamp-1 text-[11px] text-blue-800">
                      อัปเดตล่าสุด: {latestUpdate.note}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`เปลี่ยนสถานะของ ${item.description}`}
                        value={item.status}
                        onChange={(e) =>
                          onStatusChange(item.id, e.target.value as NpdStatus)
                        }
                        className={`rounded border px-2.5 py-1.5 text-xs font-medium focus:border-blue-600 focus:outline-none ${getStatusSelectClasses(
                          item.status
                        )}`}
                      >
                        {NPD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onOpenStatusUpdate(item)}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <History className="h-3.5 w-3.5 text-blue-700" />
                        อัปเดต
                      </button>
                    </div>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {item.targetLaunch || 'ยังไม่ระบุวันขาย'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Data Grid */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1320px] border-collapse text-left">
              <thead>
              <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-semibold text-slate-700">
                <th className="w-14 px-3.5 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('seq')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    ลำดับ
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-14 px-2 py-3 text-center">รูป</th>
                <th className="w-28 px-3 py-3">รหัสสินค้า</th>
                <th className="min-w-[230px] px-3 py-3">
                  รายละเอียดสินค้า & คอนเซปต์
                </th>
                <th className="w-28 px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('brand')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    แบรนด์ / ประเภท
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-56 px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    สถานะ & อัปเดต
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-32 px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('createdAt')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    วันที่บันทึก
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-36 px-3 py-3">ทีมผู้รับผิดชอบ</th>
                <th className="w-24 px-3 py-3">ผู้ผลิต</th>
                <th className="w-28 px-3 py-3">เสร็จออกแบบ</th>
                <th className="w-28 px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('targetLaunch')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    เดือนเปิดตัว
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-20 px-3 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-xs">
              {filteredItems.map((item) => {
                const latestUpdate = item.statusHistory?.[0];
                const historyCount = item.statusHistory?.length || 0;
                return (
                  <tr
                    key={item.id}
                    onClick={() => onSelectItem(item)}
                    className="cursor-pointer transition-colors even:bg-slate-50/45 hover:bg-blue-50/50"
                  >
                    <td className="px-3.5 py-3 font-mono text-slate-400 tabular-nums">
                      {String(item.seq).padStart(2, '0')}
                    </td>
                    <td
                      className="px-2 py-2.5"
                      onClick={(e) => {
                        if (item.imageUrl) e.stopPropagation();
                      }}
                    >
                      <ProductThumbnail
                        src={item.imageUrl}
                        alt={item.description}
                        size="sm"
                        onPreview={item.imageUrl ? onPreviewImage : undefined}
                      />
                    </td>
                    <td className="px-3 py-3 font-mono font-semibold text-indigo-900">
                      {item.itemCode || (
                        <span className="font-normal text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectItem(item);
                        }}
                        className="text-left font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {item.description}
                      </button>
                      {item.concept && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                          {item.concept}
                        </p>
                      )}
                      {item.remarks && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-amber-700">
                          หมายเหตุ: {item.remarks}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-900">
                        {item.brand || '—'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {[item.category, item.type].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td
                      className="px-3 py-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label={`เปลี่ยนสถานะของ ${item.description}`}
                          value={item.status}
                          onChange={(e) =>
                            onStatusChange(item.id, e.target.value as NpdStatus)
                          }
                          className={`min-w-0 flex-1 cursor-pointer rounded-md border px-2 py-1.5 text-[11px] font-medium focus:border-blue-600 focus:outline-none ${getStatusSelectClasses(
                            item.status
                          )}`}
                        >
                          {NPD_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onOpenStatusUpdate(item)}
                          title="อัปเดตสถานะและความคืบหน้า"
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                        >
                          <History className="h-3 w-3 text-blue-700" />
                          <span>{historyCount > 0 ? historyCount : 'อัปเดต'}</span>
                        </button>
                      </div>
                      {latestUpdate?.note && (
                        <button
                          type="button"
                          onClick={() => onOpenStatusUpdate(item)}
                          className="mt-1 line-clamp-1 text-left text-[11px] text-slate-500 hover:text-blue-700"
                        >
                          {latestUpdate.note}
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                        {item.createdAt || (
                          <span className="font-sans text-slate-300">—</span>
                        )}
                      </div>
                      {item.updatedAt && (
                        <div className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                          อัปเดต {item.updatedAt}
                        </div>
                      )}
                      {item.source && (
                        <div className="mt-0.5 text-[10px] text-slate-500">
                          {item.source}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-[11px] font-medium text-slate-700">
                        {[
                          item.designer ? `D: ${item.designer}` : '',
                          item.purchaser ? `P: ${item.purchaser}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </div>
                      {item.marketing && (
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          MKT: {item.marketing}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {item.vendor || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-slate-600 tabular-nums">
                      {item.processCompleted || (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] tabular-nums">
                      {item.targetLaunch ? (
                        <span className="font-semibold text-emerald-700">
                          {item.targetLaunch}
                        </span>
                      ) : (
                        <span className="font-sans font-normal text-amber-700/80">
                          ยังไม่ระบุ
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectItem(item);
                        }}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Edit3 className="h-3 w-3" />
                        แก้ไข
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
};
