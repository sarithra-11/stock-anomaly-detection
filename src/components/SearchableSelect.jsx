import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';

export function SearchableSelect({ options = [], selectedSymbol, onSelect, placeholder = 'Search stock symbol...' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedItem = options.find((opt) => opt.symbol === selectedSymbol);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(
    (opt) =>
      opt.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      opt.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            setTimeout(() => inputRef.current?.focus(), 50);
          }
        }}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-left shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
      >
        <div className="flex items-center gap-2.5 truncate">
          <div className="w-6 h-6 rounded-md bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-mono text-xs font-bold flex items-center justify-center flex-shrink-0 border border-brand-200/50 dark:border-brand-500/20">
            {selectedSymbol?.slice(0, 2) || 'ST'}
          </div>
          <span className="font-mono font-semibold text-sm text-slate-900 dark:text-slate-100">
            {selectedSymbol}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {selectedItem?.name}
          </span>
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          <div className="p-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0 ml-1.5" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-transparent border-none text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none py-1"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto p-1 divide-y divide-slate-50 dark:divide-slate-800/40">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected = opt.symbol === selectedSymbol;
                return (
                  <button
                    key={opt.symbol}
                    type="button"
                    onClick={() => {
                      onSelect(opt.symbol);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 font-medium'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {opt.symbol}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                        {opt.name}
                      </span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="p-4 text-center text-xs text-slate-400">
                No stocks match "{searchQuery}"
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
