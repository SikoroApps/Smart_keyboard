import { useMemo, useState } from 'react';
import { ArrowLeftRight, Calendar, Copy, CornerDownLeft } from 'lucide-react';
import {
  UNIT_CATEGORIES,
  convertUnit,
  formatConvertedValue,
  getQuickDateStamps,
  type UnitCategory,
} from '../utils/textTools';

interface ConvertToolProps {
  onInsert: (text: string) => void;
  onCopy: (text: string) => void;
}

const CATEGORY_ORDER: UnitCategory[] = ['length', 'weight', 'temperature', 'volume', 'data'];

export function ConvertTool({ onInsert, onCopy }: ConvertToolProps) {
  const [category, setCategory] = useState<UnitCategory>('length');
  const [amount, setAmount] = useState('10');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('mi');

  const currentUnits = UNIT_CATEGORIES[category].units;

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    const units = UNIT_CATEGORIES[next].units;
    setFromUnit(units[0].id);
    setToUnit(units[Math.min(3, units.length - 1)].id);
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const result = useMemo(() => {
    const num = Number(amount);
    if (amount.trim() === '' || Number.isNaN(num)) return null;
    const converted = convertUnit(num, fromUnit, toUnit, category);
    if (converted === null) return null;
    const fromDef = currentUnits.find((u) => u.id === fromUnit);
    const toDef = currentUnits.find((u) => u.id === toUnit);
    if (!fromDef || !toDef) return null;
    const formatted = formatConvertedValue(converted);
    return {
      formatted,
      shortText: `${formatted} ${toDef.symbol}`,
      equationText: `${amount} ${fromDef.symbol} = ${formatted} ${toDef.symbol}`,
    };
  }, [amount, category, currentUnits, fromUnit, toUnit]);

  const dateStamps = useMemo(() => getQuickDateStamps(new Date()), []);

  return (
    <div className="p-3 sm:p-4 space-y-4">
      {/* Category tabs */}
      <div className="flex items-center gap-1 overflow-x-auto deck-scroll">
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            {UNIT_CATEGORIES[cat].label}
          </button>
        ))}
      </div>

      {/* Converter controls */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="conv-value" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Value
            </label>
            <input
              id="conv-value"
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-10 px-3 rounded-lg font-mono tabular-nums text-sm bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
            />
          </div>
          <div className="w-36 sm:w-32 shrink-0">
            <label htmlFor="conv-from" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              From
            </label>
            <select
              id="conv-from"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="w-full h-10 px-2 rounded-lg text-xs bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
            >
              {currentUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap units"
          className="h-10 w-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] hover:bg-slate-50 dark:hover:bg-[#27303D] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center justify-self-center cursor-pointer"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Result
            </span>
            <div
              data-testid="converter-result"
              className="h-10 px-3 rounded-lg font-mono tabular-nums text-sm font-semibold bg-[#E8F0FE] dark:bg-[#1C2D4A] text-[#0F62FE] dark:text-[#78A9FF] flex items-center truncate"
            >
              {result ? result.shortText : '—'}
            </div>
          </div>
          <div className="w-36 sm:w-32 shrink-0">
            <label htmlFor="conv-to" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              To
            </label>
            <select
              id="conv-to"
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className="w-full h-10 px-2 rounded-lg text-xs bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
            >
              {currentUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Insert result buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!result}
          onClick={() => result && onInsert(result.shortText)}
          className="h-9 px-3.5 rounded-lg bg-[#0F62FE] hover:bg-[#0B53DC] dark:bg-[#4C8DFF] dark:hover:bg-[#3A7DF0] text-white dark:text-[#0D1117] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
          <span>Insert {result ? result.shortText : 'value'}</span>
        </button>
        <button
          type="button"
          disabled={!result}
          onClick={() => result && onInsert(result.equationText)}
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] hover:bg-slate-50 dark:hover:bg-[#27303D] text-slate-700 dark:text-slate-200 text-xs font-medium disabled:opacity-40 cursor-pointer"
        >
          Insert equation
        </button>
        <button
          type="button"
          disabled={!result}
          onClick={() => result && onCopy(result.equationText)}
          aria-label="Copy conversion"
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] hover:bg-slate-50 dark:hover:bg-[#27303D] text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Copy</span>
        </button>
      </div>

      {/* Quick Date & Time Stamps */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Calendar className="w-3.5 h-3.5" />
          <span>Quick date & time stamps</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {dateStamps.map((stamp) => (
            <button
              key={stamp.label}
              type="button"
              onClick={() => onInsert(stamp.value)}
              className="keycap px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] hover:bg-slate-50 dark:hover:bg-[#27303D] text-left cursor-pointer"
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{stamp.label}</div>
              <div className="text-xs font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 truncate">
                {stamp.value}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
