import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpDown, Download, Search } from 'lucide-react';
import { TrendBadge, AnomalyIndicator } from './AnomalyBadge';
import { formatCurrency, formatPercent, formatNumber, formatDate } from '../utils/formatters';

export function DataTable({
  data = [],
  columns = [],
  pageSize = 50,
  enableSearch = false,
  enableExport = false,
  exportFileName = 'marketlens_export.csv',
  title,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  // Filter
  const filteredData = useMemo(() => {
    if (!enableSearch || !searchTerm) return data;
    const term = searchTerm.toLowerCase();
    return data.filter((row) =>
      Object.values(row).some((val) =>
        String(val).toLowerCase().includes(term)
      )
    );
  }, [data, searchTerm, enableSearch]);

  // Sort
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortConfig.direction === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
  }, [filteredData, sortConfig]);

  // Pagination
  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  // CSV Export handler
  const handleExportCSV = () => {
    if (!data.length) return;
    const headers = columns.map((c) => c.label || c.key).join(',');
    const rows = sortedData.map((row) =>
      columns.map((c) => JSON.stringify(row[c.key] ?? '')).join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', exportFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Table Header Bar */}
      {(title || enableSearch || enableExport) && (
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50">
          <div>
            {title && (
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h4>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Showing {sortedData.length.toLocaleString()} total entries
            </p>
          </div>

          <div className="flex items-center gap-2">
            {enableSearch && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Filter table..."
                  className="pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-500 w-44"
                />
              </div>
            )}
            {enableExport && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
                title="Export filtered table as CSV"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table Content */}
      <div className="overflow-x-auto w-full">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-10">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                  className={`py-3 px-4 font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] select-none ${
                    col.sortable !== false ? 'cursor-pointer hover:text-brand-600 dark:hover:text-brand-400' : ''
                  } ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'}`}
                >
                  <div className={`inline-flex items-center gap-1 ${col.align === 'right' ? 'justify-end' : ''}`}>
                    <span>{col.label}</span>
                    {col.sortable !== false && (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {paginatedData.length > 0 ? (
              paginatedData.map((row, idx) => {
                const isAnomaly = row.isAnomaly || Math.abs(row.zScore || 0) > 2;
                return (
                  <tr
                    key={idx}
                    className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                      isAnomaly ? 'bg-rose-50/30 dark:bg-rose-950/10' : ''
                    }`}
                  >
                    {columns.map((col) => {
                      const val = row[col.key];
                      return (
                        <td
                          key={col.key}
                          className={`py-2.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300 ${
                            col.align === 'right' ? 'text-right font-mono' : col.align === 'center' ? 'text-center' : ''
                          }`}
                        >
                          {col.render ? (
                            col.render(val, row)
                          ) : col.type === 'currency' ? (
                            <span className="font-mono">{formatCurrency(val)}</span>
                          ) : col.type === 'percent' ? (
                            <span className={`font-mono font-medium ${val > 0 ? 'text-emerald-600 dark:text-emerald-400' : val < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}`}>
                              {formatPercent(val)}
                            </span>
                          ) : col.type === 'number' ? (
                            <span className="font-mono">{formatNumber(val)}</span>
                          ) : col.type === 'date' ? (
                            <span className="text-slate-600 dark:text-slate-400">{formatDate(val)}</span>
                          ) : col.type === 'trend' ? (
                            <TrendBadge trend={val} />
                          ) : col.type === 'zScore' ? (
                            <AnomalyIndicator zScore={val} />
                          ) : (
                            val ?? '—'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={columns.length} className="py-8 text-center text-slate-400 text-xs">
                  No records match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50/30 dark:bg-slate-900/30">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
