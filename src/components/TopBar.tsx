import type { DeckTool, SidePanelTool } from '../types';

interface TopBarProps {
  activeTool: DeckTool;
  sideTool: SidePanelTool;
  onSelectSection: (section: 'keyboard' | 'clipboard' | 'calculator' | 'snippets' | 'tools') => void;
  onNewDraft: () => void;
}

const NAV_ITEMS: Array<{ id: 'keyboard' | 'clipboard' | 'calculator' | 'snippets' | 'tools'; label: string }> = [
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'clipboard', label: 'Clipboard' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'snippets', label: 'Snippets' },
  { id: 'tools', label: 'Tools' },
];

export function TopBar({ activeTool, sideTool: _sideTool, onSelectSection, onNewDraft }: TopBarProps) {
  const isNavActive = (id: (typeof NAV_ITEMS)[number]['id']) => {
    if (id === 'keyboard') return activeTool === 'keys';
    if (id === 'tools') return activeTool === 'transform' || activeTool === 'convert' || activeTool === 'symbols';
    return activeTool === id;
  };

  return (
    <header className="sticky top-0 z-30 h-[52px] md:h-[58px] bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1440px] h-full mx-auto px-4 md:px-6 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectSection('keyboard')}
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] rounded"
        >
          Keydeck
        </button>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] rounded ${
                  active
                    ? 'text-[#0F62FE] dark:text-[#4C8DFF]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#0F62FE] dark:bg-[#4C8DFF]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewDraft}
            className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-[#0F62FE] hover:bg-[#0B53DC] dark:bg-[#4C8DFF] dark:hover:bg-[#3A7DF0] dark:text-[#0D1117] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F62FE]"
          >
            New Note
          </button>
        </div>
      </div>
    </header>
  );
}
