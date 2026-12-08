import React, { useMemo, useState } from 'react';
import { Calendar } from 'lucide-react';
import { NpdItem, NpdStatus } from '../types/npd';

interface NpdRoadmapViewProps {
  items: NpdItem[];
  onSelectItem: (item: NpdItem) => void;
}

const MONTHS_2027 = [
  { key: '2027-01', label: 'มกราคม 2027' },
  { key: '2027-02', label: 'กุมภาพันธ์ 2027' },
  { key: '2027-03', label: 'มีนาคม 2027' },
  { key: '2027-04', label: 'เมษายน 2027' },
  { key: '2027-05', label: 'พฤษภาคม 2027' },
  { key: '2027-06', label: 'มิถุนายน 2027' },
  { key: '2027-07', label: 'กรกฎาคม 2027' },
  { key: '2027-08', label: 'สิงหาคม 2027' },
  { key: '2027-09', label: 'กันยายน 2027' },
  { key: '2027-10', label: 'ตุลาคม 2027' },
  { key: '2027-11', label: 'พฤศจิกายน 2027' },
  { key: '2027-12', label: 'ธันวาคม 2027' },
];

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
      return 'text-slate-500';
  }
}

export const NpdRoadmapView: React.FC<NpdRoadmapViewProps> = ({
  items,
  onSelectItem,
}) => {
  const [brandFilter, setBrandFilter] = useState<string>('ALL');

  const brands = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => i.brand && set.add(i.brand));
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    if (brandFilter === 'ALL') return items;
    return items.filter((i) => i.brand === brandFilter);
  }, [items, brandFilter]);

  const grouped = useMemo(() => {
    const byMonth: Record<string, NpdItem[]> = {};
    MONTHS_2027.forEach((m) => {
      byMonth[m.key] = [];
    });
    const unscheduled: NpdItem[] = [];

    filteredItems.forEach((item) => {
      const m = (item.targetLaunch || '').trim();
      if (m && byMonth[m]) {
        byMonth[m].push(item);
      } else {
        unscheduled.push(item);
      }
    });

    return { byMonth, unscheduled };
  }, [filteredItems]);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              แผนการเปิดตัวสินค้ารายเดือน (2027 Launch Roadmap)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              คลิกที่รายการเพื่อกำหนดเดือนเปิดตัว วันที่ออกแบบเสร็จ หรือสถานะสินค้า
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setBrandFilter('ALL')}
                className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  brandFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ทุกแบรนด์
              </button>
              {brands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrandFilter(b)}
                  className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    brandFilter === b
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>

            <span className="font-mono text-xs text-slate-600 tabular-nums">
              กำหนดขายแล้ว {filteredItems.length - grouped.unscheduled.length}{' '}
              / {filteredItems.length} รายการ
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:divide-x">
          {MONTHS_2027.map((month) => {
            const monthItems = grouped.byMonth[month.key] || [];
            return (
              <div
                key={month.key}
                className="flex min-h-[168px] flex-col p-4"
              >
                <div className="mb-3 flex items-baseline justify-between border-b border-slate-100 pb-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {month.key}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      {month.label}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                    {monthItems.length}
                  </span>
                </div>

                {monthItems.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center text-xs text-slate-300">
                    ไม่มีรายการเปิดตัว
                  </div>
                ) : (
                  <div className="space-y-2">
                    {monthItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="w-full rounded-md border border-slate-200 bg-slate-50/70 p-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {item.description}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span>{item.brand || 'ไม่ระบุแบรนด์'}</span>
                          {item.itemCode && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{item.itemCode}</span>
                            </>
                          )}
                          {item.purchaser && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.purchaser}</span>
                            </>
                          )}
                        </div>
                        <div
                          className={`mt-1 text-[11px] font-medium ${getStatusToneText(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </div>
                        {item.processCompleted && (
                          <div className="mt-1 flex items-center gap-1 font-mono text-[11px] text-amber-700 tabular-nums">
                            <Calendar className="h-3 w-3" />
                            <span>ออกแบบเสร็จ: {item.processCompleted}</span>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Unscheduled Section */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              รายการที่ยังไม่ระบุเดือนเปิดตัว (Unscheduled)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              สินค้าที่รอวางกำหนดการ Target Launch ในปี 2027
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
            {grouped.unscheduled.length} รายการ
          </span>
        </div>

        {grouped.unscheduled.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500">
            ทุกรายการมีกำหนดเดือนเปิดตัวครบถ้วนแล้ว
          </div>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 lg:grid-cols-3">
            {grouped.unscheduled.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="flex flex-col justify-between p-4 text-left transition-colors hover:bg-slate-50"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {item.description}
                  </div>
                  {item.concept && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                      {item.concept}
                    </p>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  <span>{item.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.type}</span>
                  <span aria-hidden="true">·</span>
                  <span className={getStatusToneText(item.status)}>
                    {item.status}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-blue-700">คลิกเพื่อกำหนดเดือน</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
