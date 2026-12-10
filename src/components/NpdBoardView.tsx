import React, { useMemo, useState } from 'react';
import { History, Search, X } from 'lucide-react';
import { NpdItem, NpdStatus } from '../types/npd';
import { NPD_STATUS_OPTIONS } from '../data/initialNpdData';
import { ProductThumbnail } from './ProductThumbnail';

interface NpdBoardViewProps {
  items: NpdItem[];
  onStatusChange: (id: string, status: NpdStatus) => void;
  onOpenStatusUpdate: (item: NpdItem) => void;
  onPreviewImage: (src: string, alt: string) => void;
  onSelectItem: (item: NpdItem) => void;
}

type GroupMode = 'status' | 'purchaser' | 'brand';

function getColumnHeaderClasses(key: string, mode: GroupMode): string {
  if (mode !== 'status') {
    return 'border-slate-200 bg-slate-100/80 text-slate-900';
  }
  switch (key as NpdStatus) {
    case 'Completed (เสร็จสิ้น)':
      return 'border-emerald-200 bg-emerald-50/90 text-emerald-900';
    case 'In Progress (กำลังดำเนินการ)':
      return 'border-blue-200 bg-blue-50/90 text-blue-900';
    case 'Pending (รอดำเนินการ)':
      return 'border-amber-200 bg-amber-50/90 text-amber-900';
    case 'Not started (ยังไม่เริ่ม)':
    default:
      return 'border-slate-200 bg-slate-100/90 text-slate-800';
  }
}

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

export const NpdBoardView: React.FC<NpdBoardViewProps> = ({
  items,
  onStatusChange,
  onOpenStatusUpdate,
  onPreviewImage,
  onSelectItem,
}) => {
  const [groupMode, setGroupMode] = useState<GroupMode>('status');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        item.description,
        item.itemCode,
        item.brand,
        item.purchaser,
        item.vendor,
        item.concept,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [items, searchQuery]);

  const columns = useMemo(() => {
    if (groupMode === 'status') {
      return NPD_STATUS_OPTIONS.map((status) => ({
        key: status,
        title: status,
        items: filteredItems.filter((i) => i.status === status),
      }));
    }

    if (groupMode === 'purchaser') {
      const keys = Array.from(
        new Set(filteredItems.map((i) => i.purchaser || 'ยังไม่ระบุจัดซื้อ'))
      ).sort();
      return keys.map((k) => ({
        key: k,
        title: `จัดซื้อ: ${k}`,
        items: filteredItems.filter(
          (i) => (i.purchaser || 'ยังไม่ระบุจัดซื้อ') === k
        ),
      }));
    }

    const brandKeys = Array.from(
      new Set(filteredItems.map((i) => i.brand || 'ไม่ระบุแบรนด์'))
    ).sort();
    return brandKeys.map((k) => ({
      key: k,
      title: `แบรนด์: ${k}`,
      items: filteredItems.filter((i) => (i.brand || 'ไม่ระบุแบรนด์') === k),
    }));
  }, [filteredItems, groupMode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            บอร์ดติดตามความคืบหน้าและผู้รับผิดชอบ
          </h2>
          <p className="text-xs text-slate-500">
            คลิกที่การ์ดใดก็ได้เพื่อเปิดแก้ไข หรือเปลี่ยนสถานะได้ทันทีจากเมนูในการ์ด
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:w-56 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาในบอร์ด..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="ล้างคำค้นหา"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setGroupMode('status')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                groupMode === 'status'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ตามสถานะ
            </button>
            <button
              type="button"
              onClick={() => setGroupMode('purchaser')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                groupMode === 'purchaser'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ตามผู้จัดซื้อ
            </button>
            <button
              type="button"
              onClick={() => setGroupMode('brand')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                groupMode === 'brand'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ตามแบรนด์
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => (
          <div
            key={col.key}
            className="flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white"
          >
            <div
              className={`flex items-center justify-between border-b px-4 py-3 ${getColumnHeaderClasses(
                col.key,
                groupMode
              )}`}
            >
              <h3 className="truncate text-xs font-semibold">{col.title}</h3>
              <span className="font-mono text-xs font-bold tabular-nums opacity-80">
                {col.items.length}
              </span>
            </div>

            <div className="flex-1 divide-y divide-slate-200/80">
              {col.items.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-slate-400">
                  ไม่มีรายการในกลุ่มนี้
                </div>
              ) : (
                col.items.map((item) => {
                  const latestUpdate = item.statusHistory?.[0];
                  return (
                    <div
                      key={item.id}
                      onClick={() => onSelectItem(item)}
                      className="cursor-pointer space-y-2.5 p-3.5 transition-colors hover:bg-blue-50/45"
                    >
                      <div className="flex items-start gap-2.5">
                        {item.imageUrl && (
                          <div onClick={(e) => e.stopPropagation()}>
                            <ProductThumbnail
                              src={item.imageUrl}
                              alt={item.description}
                              size="sm"
                              onPreview={onPreviewImage}
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectItem(item);
                            }}
                            className="text-left text-xs font-semibold text-slate-900 hover:text-blue-700"
                          >
                            <span className="mr-1.5 font-mono text-slate-400 tabular-nums">
                              {String(item.seq).padStart(2, '0')}
                            </span>
                            {item.description}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span className="font-medium text-slate-700">
                              {item.brand || 'ไม่ระบุแบรนด์'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.type}</span>
                            {item.itemCode && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono font-medium text-indigo-800">
                                  {item.itemCode}
                                </span>
                              </>
                            )}
                            {item.createdAt && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-slate-400 tabular-nums">
                                  {item.createdAt}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {item.concept && (
                        <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                          {item.concept}
                        </p>
                      )}

                      {latestUpdate?.note && (
                        <p className="line-clamp-1 text-[11px] text-blue-800">
                          อัปเดต: {latestUpdate.note}
                        </p>
                      )}

                      <div
                        className="flex items-center justify-between gap-2 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            item.targetLaunch
                              ? 'font-semibold text-emerald-700'
                              : 'text-slate-400'
                          }`}
                        >
                          {item.targetLaunch
                            ? `เปิดตัว ${item.targetLaunch}`
                            : 'ยังไม่ระบุวันขาย'}
                        </span>
                        <div className="flex items-center gap-1">
                          <select
                            aria-label={`เปลี่ยนสถานะของ ${item.description}`}
                            value={item.status}
                            onChange={(e) =>
                              onStatusChange(item.id, e.target.value as NpdStatus)
                            }
                            className={`max-w-[145px] cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium focus:border-blue-600 focus:outline-none ${getStatusSelectClasses(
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
                            title="อัปเดตสถานะและดูประวัติ"
                            aria-label={`อัปเดตสถานะของ ${item.description}`}
                            className="shrink-0 rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
