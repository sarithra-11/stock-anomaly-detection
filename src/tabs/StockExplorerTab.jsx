import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Brush,
} from 'recharts';
import { AlertCircle, TrendingUp, TrendingDown, Clock } from 'lucide-react';
import { SearchableSelect } from '../components/SearchableSelect';
import { ChartCard } from '../components/ChartCard';
import { DataTable } from '../components/DataTable';
import { CustomTooltip } from '../components/CustomTooltip';
import { formatCurrency, formatPercent } from '../utils/formatters';
import { downsampleTimeSeries } from '../utils/downsampler';

export function StockExplorerTab({ data }) {
  const { symbolsList = [], symbolsRecordMap = {}, anomaliesBySymbol = {} } = data;

  // Default to AAPL or first available symbol
  const [selectedSymbol, setSelectedSymbol] = useState(() => {
    if (symbolsList.some((s) => s.symbol === 'AAPL')) return 'AAPL';
    return symbolsList[0]?.symbol || '';
  });

  const selectedStockObj = symbolsRecordMap[selectedSymbol];
  const stockRecords = selectedStockObj?.records || [];
  const stockAnomalies = anomaliesBySymbol[selectedSymbol] || [];

  // Anomaly dates lookup map for fast tagging
  const anomalyDateMap = useMemo(() => {
    const map = new Map();
    stockAnomalies.forEach((a) => {
      map.set(a.date, a);
    });
    return map;
  }, [stockAnomalies]);

  // Combine records with anomaly tags
  const combinedSeries = useMemo(() => {
    return stockRecords.map((r) => ({
      ...r,
      anomaly: anomalyDateMap.get(r.date) || null,
    }));
  }, [stockRecords, anomalyDateMap]);

  // Downsample if over 1200 points
  const chartData = useMemo(() => {
    return downsampleTimeSeries(combinedSeries, 1000);
  }, [combinedSeries]);

  // Compute Header Strip stats
  const stats = useMemo(() => {
    if (!stockRecords.length) return null;
    const latest = stockRecords[stockRecords.length - 1];
    const first = stockRecords[0];
    const periodChangePct = first.close > 0 ? ((latest.close - first.close) / first.close) * 100 : 0;

    let periodHigh = -Infinity;
    let periodLow = Infinity;
    stockRecords.forEach((r) => {
      if (r.high > periodHigh) periodHigh = r.high;
      if (r.low < periodLow) periodLow = r.low;
    });

    return {
      latestClose: latest.close,
      latestDate: latest.date,
      periodChangePct,
      periodHigh,
      periodLow,
      anomalyCount: stockAnomalies.length,
      name: selectedStockObj?.name || selectedSymbol,
    };
  }, [stockRecords, stockAnomalies, selectedStockObj, selectedSymbol]);

  // Latest 10 records for table
  const latestTenRecords = useMemo(() => {
    return [...stockRecords].reverse().slice(0, 10);
  }, [stockRecords]);

  // Columns for latest 10 records
  const columns = [
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'open', label: 'Open', type: 'currency', align: 'right' },
    { key: 'high', label: 'High', type: 'currency', align: 'right' },
    { key: 'low', label: 'Low', type: 'currency', align: 'right' },
    { key: 'close', label: 'Close', type: 'currency', align: 'right' },
    { key: 'volume', label: 'Volume', type: 'number', align: 'right' },
  ];

  // Custom dot renderer for anomaly points
  const renderAnomalyDot = (props) => {
    const { cx, cy, payload } = props;
    if (!payload || !payload.anomaly) return null;
    return (
      <g key={`dot-${payload.date}`}>
        <circle cx={cx} cy={cy} r={8} fill="#f43f5e" fillOpacity={0.25} />
        <circle cx={cx} cy={cy} r={4.5} fill="#f43f5e" stroke="#ffffff" strokeWidth={1.5} />
      </g>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Selector & Stock Header Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 lg:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <SearchableSelect
            options={symbolsList}
            selectedSymbol={selectedSymbol}
            onSelect={setSelectedSymbol}
          />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>{selectedSymbol}</span>
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                {stats?.name}
              </span>
            </h2>
          </div>
        </div>

        {/* Header Stats Strip */}
        {stats && (
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[11px] text-slate-400 font-medium block">Latest Close</span>
              <span className="font-mono text-base font-bold text-slate-900 dark:text-slate-50">
                {formatCurrency(stats.latestClose)}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 font-medium block">Historical Return</span>
              <span
                className={`font-mono text-sm font-semibold flex items-center gap-1 ${
                  stats.periodChangePct >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {stats.periodChangePct >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                {formatPercent(stats.periodChangePct)}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 font-medium block">Period Range</span>
              <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
                {formatCurrency(stats.periodLow, 0)} – {formatCurrency(stats.periodHigh, 0)}
              </span>
            </div>

            <div className="border-l border-slate-200 dark:border-slate-700/60 pl-4">
              <span className="text-[11px] text-slate-400 font-medium block">Flagged Outliers</span>
              <span className="font-mono text-sm font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {stats.anomalyCount}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Main Chart with Anomalies Overlaid */}
      <ChartCard
        title={`${selectedSymbol} Price History & Anomaly Detection`}
        subtitle="Historical closing price with detected outlier sessions flagged as red markers"
        action={
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-200/50 dark:border-rose-500/20">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              Red Marker = Anomaly (|Z| &gt; 2.0)
            </span>
          </div>
        }
      >
        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 15, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.15} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={40}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickFormatter={(val) => val.slice(0, 4)}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickFormatter={(val) => `$${val}`}
                domain={['auto', 'auto']}
              />
              <Tooltip content={<CustomTooltip isCurrency={true} />} />
              <Area
                type="monotone"
                dataKey="close"
                name="Close Price"
                stroke="#4f46e5"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#priceGradient)"
                dot={renderAnomalyDot}
                activeDot={{ r: 5, fill: '#4f46e5', stroke: '#fff', strokeWidth: 2 }}
              />
              <Brush
                dataKey="date"
                height={26}
                stroke="#818cf8"
                fill="rgba(99, 102, 241, 0.08)"
                tickFormatter={(val) => val.slice(0, 7)}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Latest 10 Records Table */}
      <DataTable
        title={`Latest 10 Sessions for ${selectedSymbol}`}
        data={latestTenRecords}
        columns={columns}
        pageSize={10}
      />
    </div>
  );
}
