import React from 'react';
import { Activity } from 'lucide-react';

export function LoadingScreen({ progress = 0, stage = 'Loading market dataset...' }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-soft-lg flex flex-col items-center">
        {/* Logo Icon */}
        <div className="w-14 h-14 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-lg shadow-brand-500/25 mb-5 animate-pulse">
          <Activity className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          MarketLens
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-6">
          High-Frequency Market Analytics & Outlier Detection
        </p>

        {/* Determinate Progress Bar */}
        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden mb-3 relative">
          <div
            className="bg-brand-600 dark:bg-brand-500 h-2.5 rounded-full transition-all duration-300 ease-out shadow-sm"
            style={{ width: `${Math.min(100, Math.max(2, progress))}%` }}
          />
        </div>

        {/* Progress details */}
        <div className="w-full flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono mb-2">
          <span className="truncate max-w-[280px] text-left">{stage}</span>
          <span className="font-semibold text-brand-600 dark:text-brand-400 ml-2">
            {Math.round(progress)}%
          </span>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 w-full flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
          <span>Web Worker streaming in background</span>
        </div>
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24" />
        <div className="h-8 w-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>
      <div className="h-7 bg-slate-200 dark:bg-slate-800 rounded w-36 mb-2" />
      <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded w-20" />
    </div>
  );
}

export function SkeletonChart({ height = 'h-72' }) {
  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm animate-pulse flex flex-col justify-between ${height}`}>
      <div className="flex items-center justify-between">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-48" />
        <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded w-24" />
      </div>
      <div className="w-full h-40 bg-slate-100 dark:bg-slate-800/40 rounded-xl my-4" />
      <div className="flex justify-between">
        <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded w-16" />
        <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded w-16" />
        <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded w-16" />
      </div>
    </div>
  );
}
