import React from 'react';
import { Menu, Database, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

export function Header({ currentTab, onOpenMobile, theme, toggleTheme, totalRecords = 617831 }) {
  const tabTitles = {
    overview: 'Executive Market Overview',
    explorer: 'Stock Price & Outlier Explorer',
    anomalies: 'Anomaly Detection Registry',
    performance: 'Processing Engine Performance',
  };

  const breadcrumbs = {
    overview: 'Overview',
    explorer: 'Stock Explorer',
    anomalies: 'Anomalies',
    performance: 'Performance',
  };

  return (
    <header className="h-16 px-4 sm:px-8 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between">
      {/* Left: Mobile Toggle & Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
            <span>MarketLens</span>
            <span>/</span>
            <span className="text-slate-600 dark:text-slate-400 font-medium">{breadcrumbs[currentTab] || 'Overview'}</span>
          </div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight leading-none mt-0.5">
            {tabTitles[currentTab] || 'Market Analytics'}
          </h1>
        </div>
      </div>

      {/* Right: Dataset Badge & Theme Toggle */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 text-xs font-mono text-slate-600 dark:text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>{totalRecords ? `${totalRecords.toLocaleString()} records` : '617,831 records'}</span>
        </div>

        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </div>
    </header>
  );
}
