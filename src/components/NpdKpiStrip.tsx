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
    activeBg: string;
    topAccent: string;
  }> = [
    {
      key: 'all',
      label: 'สินค้าทั้งหมด',
      sublabel: 'Total NPD',
      value: metrics.total,
      toneClass: 'text-slate-900',
      activeBg: 'bg-slate-100/80 ring-1 ring-inset ring-slate-300',
      topAccent: 'bg-slate-700',
    },
    {
      key: 'carryOver',
      label: 'ยกยอดจากปี 69',
      sublabel: 'Carry-over',
      value: metrics.carryOver,
      toneClass: 'text-indigo-700',
      activeBg: 'bg-indigo-50/70 ring-1 ring-inset ring-indigo-300',
      topAccent: 'bg-indigo-600',
    },
    {
      key: 'inProgress',
      label: 'กำลังดำเนินการ',
      sublabel: 'In Progress',
      value: metrics.inProgress,
      toneClass: 'text-blue-700',
      activeBg: 'bg-blue-50/80 ring-1 ring-inset ring-blue-300',
      topAccent: 'bg-blue-600',
    },
    {
      key: 'pending',
      label: 'รอดำเนินการ',
      sublabel: 'Pending',
      value: metrics.pending,
      toneClass: 'text-amber-700',
      activeBg: 'bg-amber-50/80 ring-1 ring-inset ring-amber-300',
      topAccent: 'bg-amber-500',
    },
    {
      key: 'notStarted',
      label: 'ยังไม่เริ่ม',
      sublabel: 'Not Started',
      value: metrics.notStarted,
      toneClass: 'text-slate-600',
      activeBg: 'bg-slate-100/90 ring-1 ring-inset ring-slate-300',
      topAccent: 'bg-slate-400',
    },
    {
      key: 'scheduled',
      label: 'ระบุวันขายปี 2027',
      sublabel: 'Scheduled',
      value: metrics.scheduled2027,
      toneClass: 'text-emerald-700',
      activeBg: 'bg-emerald-50/80 ring-1 ring-inset ring-emerald-300',
      topAccent: 'bg-emerald-600',
    },
  ];

  return (
    <section
      aria-label="สรุปสถานะผลิตภัณฑ์ใหม่ 2027"
      className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200/90 bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0"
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
            className={`group relative flex flex-col items-start justify-between px-4 py-3.5 text-left transition-colors ${
              isActive ? cell.activeBg : 'hover:bg-slate-50/90'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-0.5 transition-opacity ${
                cell.topAccent
              } ${isActive ? 'opacity-100' : 'opacity-40 group-hover:opacity-80'}`}
            />
            <div className="flex w-full items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                {cell.label}
              </span>
              {isActive && cell.key !== 'all' && (
                <span className="text-[11px] font-semibold text-blue-700">
                  กำลังกรอง
                </span>
              )}
            </div>
            <div className="mt-2 flex w-full items-baseline justify-between gap-2">
              <span
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums ${cell.toneClass}`}
              >
                {cell.value}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                {cell.sublabel}
              </span>
            </div>
          </button>
        );
      })}
    </section>
  );
};
