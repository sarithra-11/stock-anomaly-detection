import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { RotateCcw, Filter, TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';
import { ChartCard } from '../components/ChartCard';
import { DataTable } from '../components/DataTable';
import { formatPercent } from '../utils/formatters';

export function AnomaliesTab({ data }) {
  const { anomalies = [], topDrops = [], topGains = [] } = data;

  // Filter states
  const [trendFilter, setTrendFilter] = useState('All');
  const [minZScore, setMinZScore] = useState(2.0);
  const [symbolQuery, setSymbolQuery] = useState('');

  // Reset filters
  const handleResetFilters = () => {
    setTrendFilter('All');
    setMinZScore(2.0);
    setSymbolQuery('');
  };

  // Filtered dataset
  const filteredAnomalies = useMemo(() => {
    return anomalies.filter((item) => {
      if (trendFilter !== 'All' && item.trend !== trendFilter) return false;
      if (Math.abs(item.zScore) < minZScore) return false;
      if (symbolQuery) {
        const query = symbolQuery.toLowerCase();
        const matchesSymbol = item.symbol.toLowerCase().includes(query);
        const matchesName = item.name.toLowerCase().includes(query);
        if (!matchesSymbol && !matchesName) return false;
      }
      return true;
    });
  }, [anomalies, trendFilter, minZScore, symbolQuery]);

  // Table Columns
  const columns = [
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'symbol', label: 'Symbol' },
    { key: 'name', label: 'Company Name' },
    { key: 'close', label: 'Close', type: 'currency', align: 'right' },
    { key: 'pctChange', label: 'Change %', type: 'percent', align: 'right' },
    { key: 'zScore', label: 'Z-Score', type: 'zScore', align: 'center' },
    { key: 'trend', label: 'Trend', type: 'trend', align: 'center' },
  ];

  return (
    <div className="space-y-6">
      {/* Top 5 Drops & Top 5 Spikes Side-by-Side Horizontal Bar Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Drops */}
        <ChartCard
          title="Top 5 Market Drops"
          subtitle="Largest single-day price contractions"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topDrops}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#94a3b8" strokeOpacity={0.15} />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(val) => `${val}%`}
                  domain={['dataMin', 0]}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 500 }}
                  width={110}
                />
                <Tooltip
                  formatter={(val) => [`${val.toFixed(2)}%`, 'Price Change']}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderRadius: '12px',
                    borderColor: 'rgba(255,255,255,0.1)',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="pctChange" fill="#f43f5e" radius={[0, 6, 6, 0]}>
                  {topDrops.map((entry, index) => (
                    <Cell key={`drop-cell-${index}`} fill="#f43f5e" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Top 5 Gains */}
        <ChartCard
          title="Top 5 Market Surges"
          subtitle="Largest single-day price expansions"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topGains}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#94a3b8" strokeOpacity={0.15} />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(val) => `+${val}%`}
                  domain={[0, 'dataMax']}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 500 }}
                  width={110}
                />
                <Tooltip
                  formatter={(val) => [`+${val.toFixed(2)}%`, 'Price Gain']}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderRadius: '12px',
                    borderColor: 'rgba(255,255,255,0.1)',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="pctChange" fill="#10b981" radius={[0, 6, 6, 0]}>
                  {topGains.map((entry, index) => (
                    <Cell key={`gain-cell-${index}`} fill="#10b981" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 lg:p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Trend Filter Dropdown */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Trend:
              </label>
              <select
                value={trendFilter}
                onChange={(e) => setTrendFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="All">All Trends</option>
                <option value="Downward">Downward (&lt;-1%)</option>
                <option value="Upward">Upward (&gt;1%)</option>
              </select>
            </div>

            {/* Min |Z-Score| Slider */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Min |Z-Score|: <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{minZScore.toFixed(1)}σ</span>
              </label>
              <input
                type="range"
                min="2.0"
                max="10.0"
                step="0.5"
                value={minZScore}
                onChange={(e) => setMinZScore(parseFloat(e.target.value))}
                className="w-28 sm:w-36 accent-brand-600 cursor-pointer"
              />
            </div>

            {/* Symbol text search */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search ticker or name..."
                value={symbolQuery}
                onChange={(e) => setSymbolQuery(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-500 w-44"
              />
            </div>
          </div>

          {/* Right Action: Result Count and Reset Button */}
          <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Showing <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredAnomalies.length.toLocaleString()}</span> of {anomalies.length.toLocaleString()}
            </span>

            {(trendFilter !== 'All' || minZScore !== 2.0 || symbolQuery) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700/60 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Paginated Data Table with CSV Export */}
      <DataTable
        title="Detected Outliers Registry"
        data={filteredAnomalies}
        columns={columns}
        pageSize={50}
        enableExport={true}
        exportFileName="marketlens_anomalies.csv"
      />
    </div>
  );
}
