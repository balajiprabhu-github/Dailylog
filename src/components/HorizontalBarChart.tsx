import React from 'react';

export interface BarChartItem {
  label: string;
  value: number;
  suffix?: string;
  secondaryLabel?: string;
  barClass: string;
}

interface HorizontalBarChartProps {
  items: BarChartItem[];
  maxValue?: number;
  emptyMessage?: string;
}

export const HorizontalBarChart: React.FC<HorizontalBarChartProps> = ({
  items,
  maxValue,
  emptyMessage = 'No logged hours yet.',
}) => {
  if (items.length === 0 || items.every((i) => i.value === 0)) {
    return (
      <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const computedMax =
    maxValue ?? Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const pct = Math.min(100, Math.round((item.value / computedMax) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate pr-2 font-medium text-slate-700 dark:text-slate-300">
                {item.label}
              </span>
              <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {item.value}
                  {item.suffix ?? 'h'}
                </strong>
                {item.secondaryLabel ? ` (${item.secondaryLabel})` : ''}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${item.barClass}`}
                style={{ width: `${item.value > 0 ? Math.max(pct, 3) : 0}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
