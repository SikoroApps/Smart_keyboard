import { useState, type RefObject } from 'react';
import {
  ClipboardCopy,
  ClipboardPaste,
  Download,
  Pencil,
  Redo2,
  Scissors,
  Trash2,
  Undo2,
  X,
  Check,
} from 'lucide-react';
import type { DraftNote } from '../types';
import { getTextStats } from '../utils/textTools';

interface EditorPanelProps {
  drafts: DraftNote[];
  activeDraftId: string;
  text: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  canUndo: boolean;
  canRedo: boolean;
  selectionLength: number;
  onSelectDraft: (id: string) => void;
  onRenameDraft: (id: string, title: string) => void;
  onDeleteDraft: (id: string) => void;
  onChangeText: (value: string, selectionStart: number, selectionEnd: number) => void;
  onSelectionChange: (start: number, end: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onClear: () => void;
  onSelectAll: () => void;
  onDownload: () => void;
}

export function EditorPanel({
  drafts,
  activeDraftId,
  text,
  textareaRef,
  canUndo,
  canRedo,
  selectionLength,
  onSelectDraft,
  onRenameDraft,
  onDeleteDraft,
  onChangeText,
  onSelectionChange,
  onUndo,
  onRedo,
  onCopy,
  onCut,
  onPaste,
  onClear,
  onSelectAll,
  onDownload,
}: EditorPanelProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const stats = getTextStats(text);

  const startRename = (draft: DraftNote) => {
    setRenamingId(draft.id);
    setRenameValue(draft.title);
  };

  const commitRename = () => {
    if (renamingId && renameValue.trim()) {
      onRenameDraft(renamingId, renameValue.trim());
    }
    setRenamingId(null);
  };

  const syncSelection = (el: HTMLTextAreaElement) => {
    onSelectionChange(el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length);
  };

  return (
    <section
      aria-label="Writing pad"
      className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col overflow-hidden"
    >
      {/* Draft tabs row */}
      <div className="flex items-center justify-between gap-2 px-3 pt-2.5 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#11161D]">
        <div className="flex items-center gap-1 overflow-x-auto deck-scroll min-w-0 pb-2">
          {drafts.map((draft) => {
            const active = draft.id === activeDraftId;
            if (renamingId === draft.id) {
              return (
                <form
                  key={draft.id}
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitRename();
                  }}
                  className="flex items-center gap-1 bg-white dark:bg-[#1F2630] border border-[#0F62FE] rounded-lg px-2 py-1 shrink-0"
                >
                  <input
                    aria-label="Rename note"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={commitRename}
                    autoFocus
                    className="w-28 text-xs font-medium bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Confirm rename"
                    className="text-[#0F62FE] dark:text-[#4C8DFF] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </form>
              );
            }

            return (
              <div
                key={draft.id}
                className={`group flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#1F2630] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectDraft(draft.id)}
                  onDoubleClick={() => startRename(draft)}
                  className="whitespace-nowrap truncate max-w-[140px] cursor-pointer focus-visible:outline-none"
                >
                  {draft.title}
                </button>
                {active && (
                  <button
                    type="button"
                    aria-label={`Rename ${draft.title}`}
                    onClick={() => startRename(draft)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                )}
                {drafts.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Delete ${draft.title}`}
                    onClick={() => onDeleteDraft(draft.id)}
                    className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Unboxed inline text stats */}
        <div className="hidden sm:flex items-center gap-1.5 pb-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0">
          <span>{stats.words}w</span>
          <span aria-hidden="true">·</span>
          <span>{stats.characters}c</span>
          {selectionLength > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#0F62FE] dark:text-[#4C8DFF]">{selectionLength} sel</span>
            </>
          )}
        </div>
      </div>

      {/* Textarea */}
      <div className="relative flex-1 min-h-[180px] md:min-h-[210px] flex flex-col">
        <label htmlFor="keydeck-editor" className="sr-only">
          Active note text editor
        </label>
        <textarea
          id="keydeck-editor"
          ref={textareaRef}
          value={text}
          placeholder="Start typing with your physical keyboard or the keys below. Try typing 24*15 for live math or /sig for a quick snippet..."
          onChange={(e) =>
            onChangeText(
              e.target.value,
              e.target.selectionStart ?? e.target.value.length,
              e.target.selectionEnd ?? e.target.value.length
            )
          }
          onSelect={(e) => syncSelection(e.currentTarget)}
          onKeyUp={(e) => syncSelection(e.currentTarget)}
          onClick={(e) => syncSelection(e.currentTarget)}
          className="w-full flex-1 resize-none bg-transparent px-4 py-3.5 md:px-5 md:py-4 text-[15px] md:text-base leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none min-h-[180px] md:min-h-[210px]"
          spellCheck
        />
      </div>

      {/* Editor Action Bar */}
      <div className="flex items-center justify-between gap-1.5 px-2.5 sm:px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#11161D] overflow-x-auto deck-scroll">
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span aria-hidden="true" className="mx-0.5 sm:mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-1 h-8 px-2 sm:px-2.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardCopy className="w-3.5 h-3.5" />
            <span>Copy</span>
          </button>
          <button
            type="button"
            onClick={onCut}
            className="inline-flex items-center gap-1 h-8 px-2 sm:px-2.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Cut</span>
          </button>
          <button
            type="button"
            onClick={onPaste}
            className="inline-flex items-center gap-1 h-8 px-2 sm:px-2.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Paste</span>
          </button>
          <button
            type="button"
            onClick={onSelectAll}
            className="hidden sm:inline-flex items-center h-8 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Select all
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onDownload}
            aria-label="Download note as text file"
            title="Download .txt"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setConfirmClear(false);
                }}
                className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear note
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-8 px-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (text.length > 0) setConfirmClear(true);
              }}
              disabled={text.length === 0}
              aria-label="Clear note"
              title="Clear note"
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
