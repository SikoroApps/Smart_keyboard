import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SYMBOL_GROUPS } from '../data/seedData';

interface SymbolsToolProps {
  onInsert: (char: string) => void;
}

export function SymbolsTool({ onInsert }: SymbolsToolProps) {
  const [groupId, setGroupId] = useState<string>('all');
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups = groupId === 'all' ? SYMBOL_GROUPS : SYMBOL_GROUPS.filter((g) => g.id === groupId);
    return groups.flatMap((g) =>
      g.items
        .filter((item) => !q || item.name.toLowerCase().includes(q) || item.char.includes(q))
        .map((item) => ({ ...item, group: g.label }))
    );
  }, [groupId, query]);

  return (
    <div className="p-3 sm:p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="relative sm:w-56 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            aria-label="Search symbols and emoji"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search arrow, euro, check..."
            className="w-full h-9 pl-8 pr-3 rounded-lg text-xs bg-white dark:bg-[#0D1117] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto deck-scroll">
          <button
            type="button"
            onClick={() => setGroupId('all')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              groupId === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            All
          </button>
          {SYMBOL_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupId(g.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                groupId === g.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          No symbols match “{query}”.
        </p>
      ) : (
        <div className="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-12 gap-1.5 max-h-[210px] overflow-y-auto deck-scroll pr-0.5">
          {items.map((item, idx) => (
            <button
              key={`${item.char}-${idx}`}
              type="button"
              onClick={() => onInsert(item.char)}
              title={item.name}
              aria-label={`Insert ${item.name}`}
              className="keycap min-h-[40px] rounded-lg border border-b-2 bg-white dark:bg-[#1F2630] border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-900 hover:bg-slate-50 dark:hover:bg-[#27303D] text-base sm:text-lg flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE]"
            >
              {item.char}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
