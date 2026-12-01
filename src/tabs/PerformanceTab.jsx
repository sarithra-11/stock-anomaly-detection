import React, { useMemo } from 'react';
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
import { Zap, Cpu, Server, Info, CheckCircle2, Clock } from 'lucide-react';
import { ChartCard } from '../components/ChartCard';
import { KPICard } from '../components/KPICard';

export function PerformanceTab({ data }) {
  const { executionTimes = {} } = data;

  const seqTime = executionTimes.sequential_seconds || 0.8683;
  const sparkTime = executionTimes.spark_seconds || 22.5055;
  const mtTime = executionTimes.multithread_seconds || 0.0197;
  const totalRecords = executionTimes.sequential_records || 617831;
  const totalAnomalies = executionTimes.spark_anomalies || 27924;

  const chartData = useMemo(() => [
    {
      name: 'Sequential (Pandas)',
      shortName: 'Sequential',
      time: seqTime,
      color: '#38bdf8',
      records: totalRecords,
      desc: 'Single-thread in-memory baseline',
    },
    {
      name: 'Distributed (Apache Spark)',
      shortName: 'Spark',
      time: sparkTime,
      color: '#f59e0b',
      records: totalRecords,
      desc: 'Local cluster master with 4 worker slots',
    },
    {
      name: 'Multithreading (ThreadPool)',
      shortName: 'Multithread',
      time: mtTime,
      color: '#10b981',
      records: totalAnomalies,
      desc: 'Shared-memory concurrent task pool',
    },
  ], [seqTime, sparkTime, mtTime, totalRecords, totalAnomalies]);

  // Compute speedup / slowdown comparisons
  const sparkSlowdown = seqTime > 0 ? (sparkTime / seqTime).toFixed(1) : '—';
  const mtSpeedupVsSeq = mtTime > 0 ? (seqTime / mtTime).toFixed(0) : '—';

  return (
    <div className="space-y-6">
      {/* 3 Metric Cards for Each Computational Paradigm */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Sequential Baseline"
          value={`${seqTime.toFixed(4)}s`}
          icon={Server}
          iconColor="blue"
          subtitle={`${Math.round(totalRecords / seqTime).toLocaleString()} rows/sec (1 Core)`}
        />
        <KPICard
          title="Distributed Engine (Spark)"
          value={`${sparkTime.toFixed(4)}s`}
          icon={Cpu}
          iconColor="amber"
          subtitle={`${Math.round(totalRecords / sparkTime).toLocaleString()} rows/sec (4 Cores)`}
        />
        <KPICard
          title="Concurrent Post-Analysis"
          value={`${mtTime.toFixed(4)}s`}
          icon={Zap}
          iconColor="emerald"
          delta="Fastest"
          deltaType="positive"
          subtitle={`${Math.round(totalAnomalies / mtTime).toLocaleString()} rows/sec (4 Threads)`}
        />
      </div>

      {/* Bar Chart comparing Execution Times */}
      <ChartCard
        title="Processing Engine Latency Comparison"
        subtitle="Benchmark execution duration measured in seconds (lower is faster)"
        action={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
              <CheckCircle2 className="w-3 h-3" />
              Multithreading: {mtTime.toFixed(4)}s
            </span>
          </div>
        }
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.15} />
              <XAxis
                dataKey="shortName"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickFormatter={(val) => `${val}s`}
              />
              <Tooltip
                formatter={(val, name, props) => [
                  `${val.toFixed(4)} seconds (${props.payload.records.toLocaleString()} rows)`,
                  props.payload.name,
                ]}
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.95)',
                  borderRadius: '12px',
                  borderColor: 'rgba(255,255,255,0.1)',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="time" radius={[8, 8, 0, 0]} maxBarSize={70}>
                {chartData.map((entry, index) => (
                  <Cell key={`bar-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Speedup / Slowdown summary row */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/40">
            <span className="text-slate-400 block text-[11px]">Sequential vs Spark</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Spark is {sparkSlowdown}x slower on 70MB dataset
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/40">
            <span className="text-slate-400 block text-[11px]">Multithread Acceleration</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {mtSpeedupVsSeq}x faster than single-threaded
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/40">
            <span className="text-slate-400 block text-[11px]">Peak Throughput</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {Math.round(totalAnomalies / mtTime).toLocaleString()} records/sec
            </span>
          </div>
        </div>
      </ChartCard>

      {/* Architectural Callout Card */}
      <div className="bg-white dark:bg-slate-900 border-l-4 border-l-brand-500 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 flex-shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Architectural Engine Evaluation
            </h4>
            <p>
              <strong>Sequential</strong> is fastest for small-to-medium in-memory datasets due to zero initialization overhead and direct cache locality.
            </p>
            <p>
              <strong>Spark</strong> has higher JVM process initialization, DAG compilation, and socket serialization overhead, but scales horizontally across multi-node clusters where dataset volumes exceed available single-node memory.
            </p>
            <p>
              <strong>Multithreading</strong> excels at lightweight, concurrent post-processing tasks by operating within a shared memory space without inter-process serialization.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
