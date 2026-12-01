import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useData } from './hooks/useData';
import { useTheme } from './hooks/useTheme';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { LoadingScreen } from './components/Skeletons';
import { OverviewTab } from './tabs/OverviewTab';
import { StockExplorerTab } from './tabs/StockExplorerTab';
import { AnomaliesTab } from './tabs/AnomaliesTab';
import { PerformanceTab } from './tabs/PerformanceTab';

export default function App() {
  const { loading, progress, stage, data, error, retry } = useData();
  const { theme, toggleTheme } = useTheme();
  const [currentTab, setCurrentTab] = useState('overview');
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Loading State
  if (loading) {
    return <LoadingScreen progress={progress} stage={stage} />;
  }

  // Error State
  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-8 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Failed to Load Dataset
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 mb-6">
            {error || 'Unable to stream and parse market CSV data.'}
          </p>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Ingestion</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        datasetStats={{ records: data?.kpis?.totalRecords }}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <Header
          currentTab={currentTab}
          onOpenMobile={() => setIsMobileOpen(true)}
          theme={theme}
          toggleTheme={toggleTheme}
          totalRecords={data?.kpis?.totalRecords}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {currentTab === 'overview' && <OverviewTab data={data} />}
              {currentTab === 'explorer' && <StockExplorerTab data={data} />}
              {currentTab === 'anomalies' && <AnomaliesTab data={data} />}
              {currentTab === 'performance' && <PerformanceTab data={data} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
