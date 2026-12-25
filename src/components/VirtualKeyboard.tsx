import { useEffect, useRef, useState } from 'react';
import {
  ArrowBigUp,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Delete,
  Lock,
} from 'lucide-react';
import type { KeyboardSettings } from '../types';
import { playKeyClick } from '../utils/sound';

type KeyLayer = 'alpha' | 'num' | 'sym';
type ShiftMode = 'off' | 'once' | 'caps';

interface VirtualKeyboardProps {
  settings: KeyboardSettings;
  autoShiftHint: boolean;
  pressedPhysicalKey: string | null;
  onInsertText: (value: string) => void;
  onBackspace: () => void;
  onMoveCursor: (delta: -1 | 1) => void;
  onSwitchToSymbols: () => void;
}

const NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

const ALPHA_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const NUM_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
  ['.', ',', '?', '!', "'", '+', '=', '*'],
];

const SYM_ROWS = [
  ['[', ']', '{', '}', '#', '%', '^', '*', '+', '='],
  ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'],
  ['.', ',', '?', '!', "'", '°', '—', '…'],
];

export function VirtualKeyboard({
  settings,
  autoShiftHint,
  pressedPhysicalKey,
  onInsertText,
  onBackspace,
  onMoveCursor,
  onSwitchToSymbols,
}: VirtualKeyboardProps) {
  const [layer, setLayer] = useState<KeyLayer>('alpha');
  const [manualShift, setManualShift] = useState<ShiftMode>('off');
  const lastShiftTapRef = useRef(0);
  const repeatTimerRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);

  const isShifted = manualShift === 'caps' || manualShift === 'once' || (settings.autoCapitalize && autoShiftHint);

  useEffect(() => {
    return () => {
      if (repeatTimerRef.current) window.clearTimeout(repeatTimerRef.current);
      if (repeatIntervalRef.current) window.clearInterval(repeatIntervalRef.current);
    };
  }, []);

  const stopBackspaceRepeat = () => {
    if (repeatTimerRef.current) {
      window.clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    if (repeatIntervalRef.current) {
      window.clearInterval(repeatIntervalRef.current);
      repeatIntervalRef.current = null;
    }
  };

  const startBackspaceRepeat = () => {
    stopBackspaceRepeat();
    if (settings.soundEnabled) playKeyClick('mod');
    onBackspace();
    repeatTimerRef.current = window.setTimeout(() => {
      repeatIntervalRef.current = window.setInterval(() => {
        onBackspace();
      }, 65);
    }, 360);
  };

  const handleChar = (char: string) => {
    if (settings.soundEnabled) playKeyClick(char === ' ' ? 'space' : 'alpha');
    const output = layer === 'alpha' && isShifted ? char.toUpperCase() : char;
    onInsertText(output);
    if (manualShift === 'once') {
      setManualShift('off');
    }
  };

  const handleShiftPress = () => {
    if (settings.soundEnabled) playKeyClick('mod');
    const now = Date.now();
    if (now - lastShiftTapRef.current < 320 && manualShift !== 'caps') {
      setManualShift('caps');
    } else if (manualShift === 'caps') {
      setManualShift('off');
    } else if (manualShift === 'once') {
      setManualShift('off');
    } else {
      setManualShift('once');
    }
    lastShiftTapRef.current = now;
  };

  const keyHeightClass = settings.compactHeight ? 'h-10 md:h-11' : 'h-11 md:h-12';
  const rows = layer === 'alpha' ? ALPHA_ROWS : layer === 'num' ? NUM_ROWS : SYM_ROWS;

  const isKeyHighlighted = (keyLabel: string) => {
    if (!pressedPhysicalKey) return false;
    return pressedPhysicalKey.toLowerCase() === keyLabel.toLowerCase();
  };

  const oneHandedWrapper =
    settings.oneHandedMode === 'left'
      ? 'max-w-[360px] mr-auto'
      : settings.oneHandedMode === 'right'
        ? 'max-w-[360px] ml-auto'
        : 'w-full';

  return (
    <div
      data-testid="virtual-keyboard"
      className="select-none px-1.5 sm:px-2.5 pb-2.5 pt-1.5"
      onMouseDown={(e) => {
        // Keep focus inside the editor when pressing keys
        if ((e.target as HTMLElement).closest('button')) {
          e.preventDefault();
        }
      }}
    >
      <div className={`${oneHandedWrapper} flex flex-col gap-1.5 md:gap-2`}>
        {/* Optional number row */}
        {settings.showNumberRow && layer === 'alpha' && (
          <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
            {NUMBER_ROW.map((num) => (
              <button
                key={num}
                type="button"
                data-pressed={isKeyHighlighted(num)}
                onClick={() => handleChar(num)}
                className={`keycap ${settings.compactHeight ? 'h-8 md:h-9' : 'h-9 md:h-10'} rounded-lg bg-white dark:bg-[#1F2630] border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 dark:border-b-slate-900 text-xs sm:text-sm font-mono font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#27303D] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE]`}
              >
                {num}
              </button>
            ))}
          </div>
        )}

        {/* Row 1 */}
        <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
          {rows[0].map((ch) => {
            const label = layer === 'alpha' && isShifted ? ch.toUpperCase() : ch;
            const active = isKeyHighlighted(ch);
            return (
              <button
                key={ch}
                type="button"
                data-pressed={active}
                onClick={() => handleChar(ch)}
                className={`keycap ${keyHeightClass} rounded-lg border border-b-2 font-medium text-sm sm:text-base flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] ${
                  active
                    ? 'bg-[#0F62FE] text-white border-[#0B53DC] dark:bg-[#4C8DFF] dark:text-[#0D1117]'
                    : 'bg-white dark:bg-[#1F2630] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-900 hover:bg-slate-50 dark:hover:bg-[#27303D]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Row 2 */}
        <div
          className={`grid gap-1 sm:gap-1.5 ${
            layer === 'alpha' ? 'grid-cols-9 px-[4%] sm:px-[5%]' : 'grid-cols-10'
          }`}
        >
          {rows[1].map((ch) => {
            const label = layer === 'alpha' && isShifted ? ch.toUpperCase() : ch;
            const active = isKeyHighlighted(ch);
            return (
              <button
                key={ch}
                type="button"
                data-pressed={active}
                onClick={() => handleChar(ch)}
                className={`keycap ${keyHeightClass} rounded-lg border border-b-2 font-medium text-sm sm:text-base flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] ${
                  active
                    ? 'bg-[#0F62FE] text-white border-[#0B53DC] dark:bg-[#4C8DFF] dark:text-[#0D1117]'
                    : 'bg-white dark:bg-[#1F2630] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-900 hover:bg-slate-50 dark:hover:bg-[#27303D]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Row 3 */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {layer === 'alpha' ? (
            <button
              type="button"
              onClick={handleShiftPress}
              aria-label={
                manualShift === 'caps'
                  ? 'Caps lock on'
                  : manualShift === 'once'
                    ? 'Shift on'
                    : isShifted
                      ? 'Auto-capitalize active'
                      : 'Shift'
              }
              aria-pressed={isShifted}
              className={`keycap ${keyHeightClass} flex-[1.45] rounded-lg border border-b-2 flex items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] ${
                manualShift === 'caps'
                  ? 'bg-[#0F62FE] text-white border-[#0B53DC] dark:bg-[#4C8DFF] dark:text-[#0D1117]'
                  : manualShift === 'once'
                    ? 'bg-slate-800 text-white border-slate-900 dark:bg-slate-200 dark:text-slate-900'
                    : isShifted
                      ? 'bg-[#E8F0FE] dark:bg-[#1C2D4A] text-[#0F62FE] dark:text-[#78A9FF] border-[#B4CEFC] dark:border-[#2E4A7A] border-b-[#92B8FA] dark:border-b-[#15243E]'
                      : 'bg-[#DCE1E8] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49]'
              }`}
            >
              {manualShift === 'caps' ? (
                <Lock className="w-4 h-4" />
              ) : (
                <ArrowBigUp className={`w-5 h-5 ${manualShift === 'once' ? 'fill-current' : ''}`} />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (settings.soundEnabled) playKeyClick('mod');
                setLayer(layer === 'num' ? 'sym' : 'num');
              }}
              className={`keycap ${keyHeightClass} flex-[1.45] rounded-lg border border-b-2 text-xs sm:text-sm font-semibold bg-[#DCE1E8] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49] cursor-pointer`}
            >
              {layer === 'num' ? '=\\<' : '123'}
            </button>
          )}

          {rows[2].map((ch) => {
            const label = layer === 'alpha' && isShifted ? ch.toUpperCase() : ch;
            const active = isKeyHighlighted(ch);
            return (
              <button
                key={ch}
                type="button"
                data-pressed={active}
                onClick={() => handleChar(ch)}
                className={`keycap ${keyHeightClass} flex-1 rounded-lg border border-b-2 font-medium text-sm sm:text-base flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] ${
                  active
                    ? 'bg-[#0F62FE] text-white border-[#0B53DC] dark:bg-[#4C8DFF] dark:text-[#0D1117]'
                    : 'bg-white dark:bg-[#1F2630] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-900 hover:bg-slate-50 dark:hover:bg-[#27303D]'
                }`}
              >
                {label}
              </button>
            );
          })}

          <button
            type="button"
            aria-label="Backspace"
            data-pressed={isKeyHighlighted('Backspace')}
            onPointerDown={startBackspaceRepeat}
            onPointerUp={stopBackspaceRepeat}
            onPointerLeave={stopBackspaceRepeat}
            onPointerCancel={stopBackspaceRepeat}
            className={`keycap ${keyHeightClass} flex-[1.45] rounded-lg border border-b-2 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] ${
              isKeyHighlighted('Backspace')
                ? 'bg-[#0F62FE] text-white border-[#0B53DC]'
                : 'bg-[#DCE1E8] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49]'
            }`}
          >
            <Delete className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Bottom row */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (settings.soundEnabled) playKeyClick('mod');
              setLayer((prev) => (prev === 'alpha' ? 'num' : 'alpha'));
            }}
            className={`keycap ${keyHeightClass} flex-[1.3] rounded-lg border border-b-2 text-xs sm:text-sm font-semibold bg-[#DCE1E8] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49] cursor-pointer whitespace-nowrap`}
          >
            {layer === 'alpha' ? '?123' : 'ABC'}
          </button>

          <button
            type="button"
            onClick={() => handleChar(',')}
            aria-label="Comma"
            className={`keycap ${keyHeightClass} w-9 sm:w-11 rounded-lg border border-b-2 text-base font-medium bg-[#DCE1E8] dark:bg-[#28313D] text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49] cursor-pointer shrink-0`}
          >
            ,
          </button>

          <button
            type="button"
            onClick={onSwitchToSymbols}
            aria-label="Open symbols and emoji"
            className={`keycap hidden sm:flex ${keyHeightClass} w-11 rounded-lg border border-b-2 text-sm font-medium bg-[#DCE1E8] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49] items-center justify-center cursor-pointer shrink-0`}
          >
            ☺
          </button>

          <button
            type="button"
            onClick={() => handleChar(' ')}
            aria-label="Space"
            data-pressed={isKeyHighlighted(' ')}
            className={`keycap ${keyHeightClass} flex-[4] rounded-lg border border-b-2 text-xs font-medium tracking-wide cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] ${
              isKeyHighlighted(' ')
                ? 'bg-[#0F62FE] text-white border-[#0B53DC]'
                : 'bg-white dark:bg-[#1F2630] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-900 hover:bg-slate-50 dark:hover:bg-[#27303D]'
            }`}
          >
            space
          </button>

          <button
            type="button"
            onClick={() => onMoveCursor(-1)}
            aria-label="Move cursor left"
            className={`keycap hidden sm:flex ${keyHeightClass} w-10 rounded-lg border border-b-2 bg-[#DCE1E8] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49] items-center justify-center cursor-pointer shrink-0`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMoveCursor(1)}
            aria-label="Move cursor right"
            className={`keycap hidden sm:flex ${keyHeightClass} w-10 rounded-lg border border-b-2 bg-[#DCE1E8] dark:bg-[#28313D] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49] items-center justify-center cursor-pointer shrink-0`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleChar('.')}
            aria-label="Period"
            className={`keycap ${keyHeightClass} w-9 sm:w-11 rounded-lg border border-b-2 text-base font-medium bg-[#DCE1E8] dark:bg-[#28313D] text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 border-b-slate-400/80 dark:border-b-slate-900 hover:bg-[#D1D7E0] dark:hover:bg-[#313B49] cursor-pointer shrink-0`}
          >
            .
          </button>

          <button
            type="button"
            onClick={() => {
              if (settings.soundEnabled) playKeyClick('mod');
              onInsertText('\n');
            }}
            aria-label="Enter"
            data-pressed={isKeyHighlighted('Enter')}
            className={`keycap ${keyHeightClass} flex-[1.55] rounded-lg border border-b-2 bg-[#0F62FE] hover:bg-[#0B53DC] dark:bg-[#4C8DFF] dark:hover:bg-[#3A7DF0] text-white dark:text-[#0D1117] border-[#0B53DC] dark:border-[#3A7DF0] border-b-[#083EA3] dark:border-b-[#2B5BB0] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#0F62FE]`}
          >
            <CornerDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
