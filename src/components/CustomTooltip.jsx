import React from 'react';
import { formatDate, formatCurrency, formatNumber } from '../utils/formatters';

export function CustomTooltip({ active, payload, label, valuePrefix = '', valueSuffix = '', isCurrency = false, isVolume = false }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200/90 dark:border-slate-800 shadow-xl rounded-xl p-3 min-w-[180px] pointer-events-none transition-all text-xs">
      {label && (
        <div className="font-medium text-slate-500 dark:text-slate-400 mb-1.5 pb-1 border-b border-slate-100 dark:border-slate-800">
          {formatDate(label)}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((item, idx) => {
          let formattedValue = item.value;
          if (isCurrency) {
            formattedValue = formatCurrency(item.value);
          } else if (isVolume) {
            formattedValue = `${formatNumber(item.value)} shares`;
          } else if (typeof item.value === 'number') {
            formattedValue = `${valuePrefix}${item.value.toLocaleString()}${valueSuffix}`;
          }

          return (
            <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color || item.fill || '#6366f1' }}
                />
                <span className="truncate max-w-[120px]">{item.name || 'Value'}</span>
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>
      {/* If payload has anomaly metadata */}
      {payload[0]?.payload?.anomaly && (
        <div className="mt-2 pt-1.5 border-t border-rose-100 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 text-[11px] font-medium flex items-center justify-between">
          <span>Outlier Alert</span>
          <span className="font-mono">{payload[0].payload.anomaly.zScore > 0 ? `+${payload[0].payload.anomaly.zScore.toFixed(2)}σ` : `${payload[0].payload.anomaly.zScore.toFixed(2)}σ`}</span>
        </div>
      )}
    </div>
  );
}
