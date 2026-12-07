import React from 'react';
import { NpdMetrics } from '../types/npd';

export type MetricFilterKey =
  | 'all'
  | 'carryOver'
  | 'inProgress'
  | 'pending'
  | 'notStarted'
  | 'scheduled';

interface NpdKpiStripProps {
  metrics: NpdMetrics;
  activeMetric: MetricFilterKey;
  onSelectMetric: (key: MetricFilterKey) => void;
}

export const NpdKpiStrip: React.FC<NpdKpiStripProps> = ({
  metrics,
  activeMetric,
  onSelectMetric,
}) => {
  const cells: Array<{
    key: MetricFilterKey;
    label: string;
    sublabel: string;
    value: number;
    toneClass: string;
  }> = [
    {
      key: 'all',
      label: 'สินค้าทั้งหมด',
      sublabel: 'Total NPD',
      value: metrics.total,
      toneClass: 'text-slate-900',
    },
    {
      key: 'carryOver',
      label: 'ยกยอดจากปี 69',
      sublabel: 'Carry-over',
      value: metrics.carryOver,
      toneClass: 'text-slate-900',
    },
    {
      key: 'inProgress',
      label: 'กำลังดำเนินการ',
      sublabel: 'In Progress',
      value: metrics.inProgress,
      toneClass: 'text-blue-700',
    },
    {
      key: 'pending',
      label: 'รอดำเนินการ',
      sublabel: 'Pending',
      value: metrics.pending,
      toneClass: 'text-amber-700',
    },
    {
      key: 'notStarted',
      label: 'ยังไม่เริ่ม',
      sublabel: 'Not Started',
      value: metrics.notStarted,
      toneClass: 'text-slate-600',
    },
    {
      key: 'scheduled',
      label: 'ระบุวันขายปี 2027',
      sublabel: 'Scheduled',
      value: metrics.scheduled2027,
      toneClass: 'text-emerald-700',
    },
  ];

  return (
    <section
      aria-label="สรุปสถานะผลิตภัณฑ์ใหม่ 2027"
      className="grid grid-cols-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0"
    >
      {cells.map((cell) => {
        const isActive = activeMetric === cell.key;
        return (
          <button
            key={cell.key}
            type="button"
            onClick={() =>
              onSelectMetric(
                activeMetric === cell.key && cell.key !== 'all' ? 'all' : cell.key
              )
            }
            className={`group flex flex-col items-start justify-between px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${
              isActive ? 'bg-slate-50' : 'hover:bg-slate-50/70'
            }`}
          >
            <div className="flex w-full items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                {cell.label}
              </span>
              {isActive && cell.key !== 'all' && (
                <span className="text-[11px] font-medium text-blue-700">
                  กำลังกรอง
                </span>
              )}
            </div>
            <div className="mt-2 flex w-full items-baseline justify-between gap-2">
              <span
                className={`font-mono text-2xl font-semibold tracking-tight tabular-nums ${cell.toneClass}`}
              >
                {cell.value}
              </span>
              <span className="text-[11px] text-slate-400">{cell.sublabel}</span>
            </div>
          </button>
        );
      })}
    </section>
  );
};
