import { useMemo, useState } from 'react';
import { Copy, CornerDownLeft, Delete, History, Trash2 } from 'lucide-react';
import type { CalcHistoryEntry } from '../types';
import {
  displayExpression,
  evaluateExpression,
  formatCalcNumber,
  rawCalcNumber,
} from '../utils/calcEngine';

interface CalculatorToolProps {
  history: CalcHistoryEntry[];
  onRecordHistory: (entry: CalcHistoryEntry) => void;
  onClearHistory: () => void;
  onInsertText: (text: string) => void;
  onCopyToClipboard: (text: string) => void;
}

export function CalculatorTool({
  history,
  onRecordHistory,
  onClearHistory,
  onInsertText,
  onCopyToClipboard,
}: CalculatorToolProps) {
  const [expression, setExpression] = useState('');
  const [evaluatedResult, setEvaluatedResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [memory, setMemory] = useState<number>(0);
  const [showHistory, setShowHistory] = useState(false);

  const liveEval = useMemo(() => {
    if (!expression.trim()) return null;
    return evaluateExpression(expression);
  }, [expression]);

  const currentOutputValue = useMemo(() => {
    if (evaluatedResult !== null) return evaluatedResult;
    if (liveEval?.ok) return liveEval.rawResult;
    return '';
  }, [evaluatedResult, liveEval]);

  const currentDisplayValue = useMemo(() => {
    if (error) return error;
    if (evaluatedResult !== null) return formatCalcNumber(Number(evaluatedResult));
    if (liveEval?.ok && expression.trim()) return liveEval.formatted;
    return '0';
  }, [error, evaluatedResult, expression, liveEval]);

  const appendToken = (token: string) => {
    setError(null);
    const isOperator = ['+', '-', '*', '/', '%'].includes(token);

    if (evaluatedResult !== null) {
      if (isOperator) {
        setExpression(evaluatedResult + token);
      } else {
        setExpression(token === '.' ? '0.' : token);
      }
      setEvaluatedResult(null);
      return;
    }

    setExpression((prev) => {
      // Prevent duplicate trailing operator (replace instead)
      if (['+', '-', '*', '/'].includes(token) && prev.length > 0 && ['+', '-', '*', '/'].includes(prev[prev.length - 1])) {
        return prev.slice(0, -1) + token;
      }
      if (token === '.') {
        const lastSegment = prev.split(/[+\-*/()]/).pop() ?? '';
        if (lastSegment.includes('.')) return prev;
        if (!lastSegment) return prev + '0.';
      }
      return prev + token;
    });
  };

  const handleBackspace = () => {
    setError(null);
    if (evaluatedResult !== null) {
      setEvaluatedResult(null);
      return;
    }
    setExpression((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setExpression('');
    setEvaluatedResult(null);
    setError(null);
  };

  const handleToggleSign = () => {
    setError(null);
    if (evaluatedResult !== null) {
      const flipped = rawCalcNumber(-Number(evaluatedResult));
      setEvaluatedResult(flipped);
      setExpression(flipped);
      return;
    }
    setExpression((prev) => {
      if (!prev) return '-';
      const match = prev.match(/^(.*?)(\(?-?\d*\.?\d+\)?)$/);
      if (!match) return `-(${prev})`;
      const prefix = match[1];
      const num = match[2];
      if (num.startsWith('(-') && num.endsWith(')')) {
        return prefix + num.slice(2, -1);
      }
      if (num.startsWith('-')) {
        return prefix + num.slice(1);
      }
      return `${prefix}(-${num})`;
    });
  };

  const handleEquals = () => {
    if (!expression.trim()) return;
    const res = evaluateExpression(expression);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setEvaluatedResult(res.rawResult);
    onRecordHistory({
      id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      expression: displayExpression(expression),
      result: res.formatted,
      numericValue: res.value,
      createdAt: Date.now(),
    });
  };

  const handleMemory = (op: 'MC' | 'MR' | 'M+' | 'M-') => {
    if (op === 'MC') {
      setMemory(0);
      return;
    }
    if (op === 'MR') {
      const m = rawCalcNumber(memory);
      setEvaluatedResult(null);
      setError(null);
      setExpression((prev) => (prev ? prev + m : m));
      return;
    }
    const activeVal = currentOutputValue ? Number(currentOutputValue) : 0;
    if (!Number.isFinite(activeVal)) return;
    setMemory((prev) => (op === 'M+' ? prev + activeVal : prev - activeVal));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      handleEquals();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      handleBackspace();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClear();
    } else if (/^[0-9.+\-*/()%]$/.test(e.key)) {
      e.preventDefault();
      appendToken(e.key);
    }
  };

  const handleInsertResult = () => {
    if (!currentOutputValue) return;
    onInsertText(currentOutputValue);
  };

  const handleInsertEquation = () => {
    if (!expression.trim() || !currentOutputValue) return;
    onInsertText(`${displayExpression(expression)} = ${formatCalcNumber(Number(currentOutputValue))}`);
  };

  const keyBase =
    'keycap h-10 rounded-lg border border-b-2 text-sm font-mono font-medium flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE]';
  const numKey = `${keyBase} bg-white dark:bg-[#1F2630] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-900 hover:bg-slate-50 dark:hover:bg-[#27303D]`;
  const fnKey = `${keyBase} bg-[#E4E8EE] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/70 dark:border-b-slate-900 hover:bg-[#D8DEE6] dark:hover:bg-[#313B49]`;
  const opKey = `${keyBase} bg-[#E8F0FE] dark:bg-[#1C2D4A] text-[#0F62FE] dark:text-[#78A9FF] border-[#C6DAFC] dark:border-[#2B4370] border-b-[#A5C5FA] dark:border-b-[#132036] hover:bg-[#DCE7FD] dark:hover:bg-[#22375B] text-base font-semibold`;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Calculator"
      className="p-3 space-y-2.5 focus:outline-none"
    >
      {/* Display */}
      <div className="rounded-xl bg-[#0F172A] dark:bg-[#090D12] border border-slate-800 px-3.5 py-2.5 text-right space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400 min-h-[18px]">
          <div className="flex items-center gap-2">
            {memory !== 0 && (
              <span className="text-[#78A9FF] tabular-nums">M: {formatCalcNumber(memory)}</span>
            )}
          </div>
          <span className="truncate">{expression ? displayExpression(expression) : 'Ready'}</span>
        </div>
        <div
          data-testid="calculator-display"
          className={`font-mono tabular-nums text-2xl sm:text-[26px] font-semibold leading-tight truncate ${
            error ? 'text-red-400 text-base' : 'text-white'
          }`}
        >
          {currentDisplayValue}
        </div>
      </div>

      {/* Insert / copy actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleInsertResult}
          disabled={!currentOutputValue}
          className="flex-1 h-8 px-2.5 rounded-lg bg-[#0F62FE] hover:bg-[#0B53DC] dark:bg-[#4C8DFF] dark:hover:bg-[#3A7DF0] text-white dark:text-[#0D1117] text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
          <span>Insert result</span>
        </button>
        <button
          type="button"
          onClick={handleInsertEquation}
          disabled={!currentOutputValue || !expression}
          className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] hover:bg-slate-50 dark:hover:bg-[#27303D] text-slate-700 dark:text-slate-200 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
        >
          Equation
        </button>
        <button
          type="button"
          onClick={() => currentOutputValue && onCopyToClipboard(currentOutputValue)}
          disabled={!currentOutputValue}
          aria-label="Copy calculator result"
          title="Copy result"
          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] hover:bg-slate-50 dark:hover:bg-[#27303D] text-slate-600 dark:text-slate-300 inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          aria-label={showHistory ? 'Show keypad' : 'Show calculator history'}
          aria-pressed={showHistory}
          title="History tape"
          className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer shrink-0 ${
            showHistory
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#27303D]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
        </button>
      </div>

      {showHistory ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161D] overflow-hidden">
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              History ({history.length})
            </span>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="text-xs text-slate-500 hover:text-red-600 dark:hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
          <div className="max-h-[216px] overflow-y-auto deck-scroll divide-y divide-slate-100 dark:divide-slate-800/70">
            {history.length === 0 ? (
              <p className="px-3 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Completed calculations will appear here.
              </p>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setExpression(rawCalcNumber(item.numericValue));
                    setEvaluatedResult(rawCalcNumber(item.numericValue));
                    setShowHistory(false);
                  }}
                  className="w-full px-3 py-2.5 text-right hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors cursor-pointer"
                >
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    {item.expression}
                  </div>
                  <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    = {item.result}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {/* Memory strip */}
          <div className="grid grid-cols-4 gap-1.5">
            {(['MC', 'MR', 'M+', 'M-'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleMemory(m)}
                className="h-7 rounded-md text-[11px] font-mono font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {m}
              </button>
            ))}
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-4 gap-1.5">
            <button type="button" onClick={handleClear} className={`${fnKey} text-red-600 dark:text-red-400`}>
              C
            </button>
            <button type="button" onClick={() => appendToken('(')} className={fnKey} aria-label="Open parenthesis">
              (
            </button>
            <button type="button" onClick={() => appendToken(')')} className={fnKey} aria-label="Close parenthesis">
              )
            </button>
            <button type="button" onClick={handleBackspace} className={fnKey} aria-label="Calculator backspace">
              <Delete className="w-4 h-4" />
            </button>

            <button type="button" onClick={() => appendToken('7')} className={numKey}>7</button>
            <button type="button" onClick={() => appendToken('8')} className={numKey}>8</button>
            <button type="button" onClick={() => appendToken('9')} className={numKey}>9</button>
            <button type="button" onClick={() => appendToken('/')} className={opKey} aria-label="Divide">÷</button>

            <button type="button" onClick={() => appendToken('4')} className={numKey}>4</button>
            <button type="button" onClick={() => appendToken('5')} className={numKey}>5</button>
            <button type="button" onClick={() => appendToken('6')} className={numKey}>6</button>
            <button type="button" onClick={() => appendToken('*')} className={opKey} aria-label="Multiply">×</button>

            <button type="button" onClick={() => appendToken('1')} className={numKey}>1</button>
            <button type="button" onClick={() => appendToken('2')} className={numKey}>2</button>
            <button type="button" onClick={() => appendToken('3')} className={numKey}>3</button>
            <button type="button" onClick={() => appendToken('-')} className={opKey} aria-label="Subtract">−</button>

            <button type="button" onClick={handleToggleSign} className={fnKey} aria-label="Toggle sign">±</button>
            <button type="button" onClick={() => appendToken('0')} className={numKey}>0</button>
            <button type="button" onClick={() => appendToken('.')} className={numKey} aria-label="Decimal point">.</button>
            <button type="button" onClick={() => appendToken('+')} className={opKey} aria-label="Add">+</button>

            <button type="button" onClick={() => appendToken('%')} className={`${fnKey} col-span-1`} aria-label="Percent">
              %
            </button>
            <button
              type="button"
              onClick={handleEquals}
              aria-label="Equals"
              className="keycap col-span-3 h-10 rounded-lg border border-b-2 bg-[#0F62FE] hover:bg-[#0B53DC] dark:bg-[#4C8DFF] dark:hover:bg-[#3A7DF0] text-white dark:text-[#0D1117] border-[#0B53DC] dark:border-[#3A7DF0] border-b-[#083EA3] dark:border-b-[#2B5BB0] text-lg font-mono font-semibold flex items-center justify-center cursor-pointer"
            >
              =
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
