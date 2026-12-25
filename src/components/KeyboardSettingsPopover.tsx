import { Moon, Sun, Volume2, VolumeX, X } from 'lucide-react';
import type { KeyboardSettings } from '../types';

interface KeyboardSettingsPopoverProps {
  settings: KeyboardSettings;
  isDark: boolean;
  onChange: (next: KeyboardSettings) => void;
  onToggleDark: () => void;
  onClose: () => void;
}

export function KeyboardSettingsPopover({
  settings,
  isDark,
  onChange,
  onToggleDark,
  onClose,
}: KeyboardSettingsPopoverProps) {
  return (
    <div
      role="dialog"
      aria-label="Keyboard settings"
      className="absolute right-2 top-11 z-40 w-72 rounded-xl bg-white dark:bg-[#1C232D] border border-slate-200 dark:border-slate-700 shadow-lg p-3.5 space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Keyboard preferences</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="h-6 w-6 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 inline-flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-2.5 text-xs">
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-slate-700 dark:text-slate-200">Number row</span>
          <input
            type="checkbox"
            checked={settings.showNumberRow}
            onChange={(e) => onChange({ ...settings, showNumberRow: e.target.checked })}
            className="accent-[#0F62FE] w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-slate-700 dark:text-slate-200">Auto-capitalize</span>
          <input
            type="checkbox"
            checked={settings.autoCapitalize}
            onChange={(e) => onChange({ ...settings, autoCapitalize: e.target.checked })}
            className="accent-[#0F62FE] w-4 h-4 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="text-slate-700 dark:text-slate-200">Compact key height</span>
          <input
            type="checkbox"
            checked={settings.compactHeight}
            onChange={(e) => onChange({ ...settings, compactHeight: e.target.checked })}
            className="accent-[#0F62FE] w-4 h-4 cursor-pointer"
          />
        </label>

        <button
          type="button"
          onClick={() => onChange({ ...settings, soundEnabled: !settings.soundEnabled })}
          className="w-full flex items-center justify-between py-1 text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <span>Key click sound</span>
          <span className="inline-flex items-center gap-1 font-medium text-[#0F62FE] dark:text-[#78A9FF]">
            {settings.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {settings.soundEnabled ? 'On' : 'Off'}
          </span>
        </button>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">One-handed layout</span>
          <div className="grid grid-cols-3 gap-1 bg-[#F2F4F7] dark:bg-[#0D1117] p-1 rounded-lg">
            {(['left', 'full', 'right'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChange({ ...settings, oneHandedMode: mode })}
                className={`py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer ${
                  settings.oneHandedMode === mode
                    ? 'bg-white dark:bg-[#27303D] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#11161D] hover:bg-slate-100 dark:hover:bg-[#252E3B] text-slate-800 dark:text-slate-100 font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>Switch to {isDark ? 'light' : 'dark'} mode</span>
        </button>
      </div>
    </div>
  );
}
