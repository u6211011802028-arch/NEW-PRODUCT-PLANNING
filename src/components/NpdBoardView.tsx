import React, { useMemo, useState } from 'react';
import { NpdItem, NpdStatus } from '../types/npd';
import { NPD_STATUS_OPTIONS } from '../data/initialNpdData';

interface NpdBoardViewProps {
  items: NpdItem[];
  onStatusChange: (id: string, status: NpdStatus) => void;
  onSelectItem: (item: NpdItem) => void;
}

type GroupMode = 'status' | 'purchaser' | 'brand';

export const NpdBoardView: React.FC<NpdBoardViewProps> = ({
  items,
  onStatusChange,
  onSelectItem,
}) => {
  const [groupMode, setGroupMode] = useState<GroupMode>('status');

  const columns = useMemo(() => {
    if (groupMode === 'status') {
      return NPD_STATUS_OPTIONS.map((status) => ({
        key: status,
        title: status,
        items: items.filter((i) => i.status === status),
      }));
    }

    if (groupMode === 'purchaser') {
      const keys = Array.from(
        new Set(items.map((i) => i.purchaser || 'ยังไม่ระบุจัดซื้อ'))
      ).sort();
      return keys.map((k) => ({
        key: k,
        title: `จัดซื้อ: ${k}`,
        items: items.filter(
          (i) => (i.purchaser || 'ยังไม่ระบุจัดซื้อ') === k
        ),
      }));
    }

    const brandKeys = Array.from(
      new Set(items.map((i) => i.brand || 'ไม่ระบุแบรนด์'))
    ).sort();
    return brandKeys.map((k) => ({
      key: k,
      title: `แบรนด์: ${k}`,
      items: items.filter((i) => (i.brand || 'ไม่ระบุแบรนด์') === k),
    }));
  }, [items, groupMode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            บอร์ดติดตามความคืบหน้าและผู้รับผิดชอบ
          </h2>
          <p className="text-xs text-slate-500">
            เปลี่ยนมุมมองการจัดกลุ่มเพื่อตรวจสอบภาระงานและคอขวดของแต่ละทีม
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setGroupMode('status')}
            className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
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
            className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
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
            className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              groupMode === 'brand'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ตามแบรนด์
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => (
          <div
            key={col.key}
            className="flex flex-col rounded-lg border border-slate-200 bg-white"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
              <h3 className="truncate text-xs font-semibold text-slate-900">
                {col.title}
              </h3>
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                {col.items.length}
              </span>
            </div>

            <div className="flex-1 divide-y divide-slate-200">
              {col.items.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-slate-400">
                  ไม่มีรายการในกลุ่มนี้
                </div>
              ) : (
                col.items.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-2.5 p-3.5 transition-colors hover:bg-slate-50/70"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="text-left text-xs font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {item.description}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span>{item.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.type}</span>
                        {item.itemCode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{item.itemCode}</span>
                          </>
                        )}
                        {item.source && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.source}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {item.concept && (
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                        {item.concept}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {item.targetLaunch
                          ? `เปิดตัว ${item.targetLaunch}`
                          : 'ยังไม่ระบุวันขาย'}
                      </span>
                      <select
                        aria-label={`เปลี่ยนสถานะของ ${item.description}`}
                        value={item.status}
                        onChange={(e) =>
                          onStatusChange(item.id, e.target.value as NpdStatus)
                        }
                        className="max-w-[160px] rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                      >
                        {NPD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
