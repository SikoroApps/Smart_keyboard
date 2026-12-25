import type { TextTransformId } from '../utils/textTools';

interface TransformToolProps {
  hasSelection: boolean;
  selectionLength: number;
  hasText: boolean;
  onApply: (id: TextTransformId, label: string) => void;
}

const GROUPS: Array<{ title: string; items: Array<{ id: TextTransformId; label: string; sample: string }> }> = [
  {
    title: 'Case',
    items: [
      { id: 'upper', label: 'UPPERCASE', sample: 'ABC' },
      { id: 'lower', label: 'lowercase', sample: 'abc' },
      { id: 'title', label: 'Title Case', sample: 'Abc' },
      { id: 'sentence', label: 'Sentence case', sample: 'A..' },
      { id: 'camel', label: 'camelCase', sample: 'aB' },
      { id: 'snake', label: 'snake_case', sample: 'a_b' },
      { id: 'kebab', label: 'kebab-case', sample: 'a-b' },
      { id: 'slug', label: 'URL slug', sample: 'a-1' },
    ],
  },
  {
    title: 'Cleanup & lists',
    items: [
      { id: 'trim', label: 'Trim spaces', sample: '␣' },
      { id: 'dedupe', label: 'Remove dupes', sample: '≡' },
      { id: 'sortAsc', label: 'Sort lines A–Z', sample: '↓' },
      { id: 'reverseLines', label: 'Reverse lines', sample: '⇅' },
      { id: 'bullet', label: 'Bullet list', sample: '•' },
      { id: 'numbered', label: 'Numbered list', sample: '1.' },
      { id: 'jsonPretty', label: 'Pretty JSON', sample: '{}' },
    ],
  },
];

export function TransformTool({ hasSelection, selectionLength, hasText, onApply }: TransformToolProps) {
  return (
    <div className="p-3 sm:p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Target:{' '}
          <strong className="font-semibold text-slate-800 dark:text-slate-200">
            {hasSelection ? `Selected text (${selectionLength} chars)` : 'Entire active note'}
          </strong>
        </span>
        {!hasText && <span>Add text above to transform</span>}
      </div>

      {GROUPS.map((group) => (
        <div key={group.title} className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">{group.title}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!hasText}
                onClick={() => onApply(item.id, item.label)}
                className="keycap h-11 px-3 rounded-lg border border-b-2 bg-white dark:bg-[#1F2630] border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-900 hover:bg-slate-50 dark:hover:bg-[#27303D] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE]"
              >
                <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {item.label}
                </span>
                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
                  {item.sample}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
