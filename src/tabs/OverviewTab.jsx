import React, { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Brush,
} from 'recharts';
import { Database, TrendingUp, AlertTriangle, Activity, BarChart2 } from 'lucide-react';
import { KPICard } from '../components/KPICard';
import { ChartCard } from '../components/ChartCard';
import { CustomTooltip } from '../components/CustomTooltip';
import { formatCompactNumber, formatNumber } from '../utils/formatters';
import { downsampleTimeSeries } from '../utils/downsampler';

export function OverviewTab({ data }) {
  const { kpis, trendDistribution, dailyVolume } = data;

  // Downsample volume series for Recharts if needed (> 1000 points)
  const chartVolumeData = useMemo(() => {
    return downsampleTimeSeries(dailyVolume, 900);
  }, [dailyVolume]);

  const totalTrends = useMemo(() => {
    return trendDistribution?.reduce((acc, curr) => acc + curr.value, 0) || 617831;
  }, [trendDistribution]);

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Records"
          numericValue={kpis?.totalRecords || 617831}
          icon={Database}
          iconColor="brand"
          subtitle="Processed 15-Year Market Dataset"
        />
        <KPICard
          title="Tracked Stocks"
          numericValue={kpis?.uniqueStocks || 172}
          icon={TrendingUp}
          iconColor="blue"
          subtitle="S&P 500 Equities Across 11 Sectors"
        />
        <KPICard
          title="Anomalies Flagged"
          numericValue={kpis?.anomaliesDetected || 27924}
          delta="4.52% Outlier Rate"
          deltaType="negative"
          icon={AlertTriangle}
          iconColor="rose"
          subtitle="Outliers with |Z-Score| > 2.0"
        />
        <KPICard
          title="Mean Volatility"
          numericValue={kpis?.avgVolatility || 6.41}
          isPercent={true}
          decimals={2}
          icon={Activity}
          iconColor="emerald"
          subtitle="Cross-Symbol Returns Standard Deviation"
        />
      </div>

      {/* Row with Donut Chart and Daily Volume Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Distribution Donut Chart */}
        <ChartCard
          title="Trend Distribution"
          subtitle="Categorization of daily market sessions"
          className="lg:col-span-1"
        >
          <div className="h-72 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={trendDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {trendDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name) => [
                    `${val.toLocaleString()} (${((val / totalTrends) * 100).toFixed(1)}%)`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderRadius: '12px',
                    borderColor: 'rgba(255,255,255,0.1)',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100">
                {formatCompactNumber(totalTrends)}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                Sessions
              </span>
            </div>
          </div>

          {/* Clean Legend with Percentages */}
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
            {trendDistribution.map((item) => {
              const percent = ((item.value / totalTrends) * 100).toFixed(1);
              return (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-slate-400 text-[11px]">{item.value.toLocaleString()}</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 w-11 text-right">
                      {percent}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>

        {/* Aggregate Daily Market Volume Area Chart */}
        <ChartCard
          title="Daily Market Trading Volume"
          subtitle="Cumulative daily shares traded (2010 – 2024)"
          className="lg:col-span-2"
          action={
            <span className="text-xs font-mono text-slate-400">
              Drag bottom brush to zoom
            </span>
          }
        >
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartVolumeData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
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
                  tickFormatter={(val) => formatCompactNumber(val)}
                  domain={['auto', 'auto']}
                />
                <Tooltip content={<CustomTooltip isVolume={true} />} />
                <Area
                  type="monotone"
                  dataKey="volume"
                  name="Volume"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#volumeGradient)"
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
      </div>
    </div>
  );
}
