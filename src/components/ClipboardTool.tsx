import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ClipboardPaste,
  Copy,
  CornerDownLeft,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { ClipCategory, ClipboardItem } from '../types';

interface ClipboardToolProps {
  clips: ClipboardItem[];
  onInsert: (content: string) => void;
  onCopy: (content: string) => void;
  onAddManual: (content: string) => void;
  onPasteFromSystem: () => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, content: string) => void;
  onClearUnpinned: () => void;
  onSaveAsSnippet: (content: string) => void;
  compact?: boolean;
}

const FILTER_OPTIONS: Array<{ id: 'all' | 'pinned' | ClipCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'link', label: 'Links' },
  { id: 'number', label: 'Numbers' },
  { id: 'code', label: 'Code' },
  { id: 'email', label: 'Email' },
];

const CATEGORY_LABELS: Record<ClipCategory, string> = {
  text: 'Text',
  link: 'Link',
  number: 'Number',
  code: 'Code',
  email: 'Email',
};

function relativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function ClipboardTool({
  clips,
  onInsert,
  onCopy,
  onAddManual,
  onPasteFromSystem,
  onTogglePin,
  onDelete,
  onEdit,
  onClearUnpinned,
  onSaveAsSnippet,
  compact = false,
}: ClipboardToolProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pinned' | ClipCategory>('all');
  const [adding, setAdding] = useState(false);
  const [newClipText, setNewClipText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...clips]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt - a.createdAt;
      })
      .filter((clip) => {
        if (filter === 'pinned' && !clip.pinned) return false;
        if (filter !== 'all' && filter !== 'pinned' && clip.category !== filter) return false;
        if (q && !clip.content.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [clips, filter, query]);

  const unpinnedCount = clips.filter((c) => !c.pinned).length;

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClipText.trim()) return;
    onAddManual(newClipText.trim());
    setNewClipText('');
    setAdding(false);
  };

  const commitEdit = () => {
    if (editingId && editValue.trim()) {
      onEdit(editingId, editValue.trim());
    }
    setEditingId(null);
  };

  return (
    <div className={`flex flex-col ${compact ? 'h-full' : 'max-h-[420px]'}`}>
      {/* Search + quick actions */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              aria-label="Search clipboard"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clipboard..."
              className="w-full h-9 pl-8 pr-3 rounded-lg text-xs bg-[#F2F4F7] dark:bg-[#0D1117] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
            />
          </div>

          <button
            type="button"
            onClick={onPasteFromSystem}
            title="Import from system clipboard"
            aria-label="Import from system clipboard"
            className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1F2630] hover:bg-slate-50 dark:hover:bg-[#27303D] text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Import</span>
          </button>

          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            aria-label={adding ? 'Close add clip form' : 'Add clip manually'}
            className="h-9 px-2.5 rounded-lg bg-[#0F62FE] hover:bg-[#0B53DC] dark:bg-[#4C8DFF] dark:hover:bg-[#3A7DF0] text-white dark:text-[#0D1117] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {adding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{adding ? 'Cancel' : 'Add'}</span>
          </button>
        </div>

        {/* Add clip form */}
        {adding && (
          <form onSubmit={submitManual} className="space-y-2 pt-1">
            <textarea
              aria-label="New clipboard item"
              value={newClipText}
              onChange={(e) => setNewClipText(e.target.value)}
              rows={2}
              autoFocus
              placeholder="Paste or type text to store in clipboard..."
              className="w-full rounded-lg p-2.5 text-xs bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE] resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="h-8 px-3 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newClipText.trim()}
                className="h-8 px-3 rounded-lg text-xs font-semibold bg-[#0F62FE] text-white disabled:opacity-40 cursor-pointer"
              >
                Save clip
              </button>
            </div>
          </form>
        )}

        {/* Filter bar */}
        <div className="flex items-center gap-1 overflow-x-auto deck-scroll">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Quiet count & Clear unpinned row */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
          <span className="font-mono tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            {query || filter !== 'all' ? ' shown' : ''}
          </span>
          {unpinnedCount > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClearUnpinned();
                    setConfirmClear(false);
                  }}
                  className="font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Confirm clear
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="hover:text-slate-700 dark:hover:text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear unpinned
              </button>
            )
          )}
        </div>
      </div>

      {/* Clip rows */}
      <div className="flex-1 overflow-y-auto deck-scroll divide-y divide-slate-100 dark:divide-slate-800/80">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {query || filter !== 'all' ? 'No matching clips' : 'Clipboard is empty'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              {query || filter !== 'all'
                ? 'Try a different search term or filter.'
                : 'Copy text from the editor or add a clip manually to reuse it later.'}
            </p>
          </div>
        ) : (
          filtered.map((clip) => (
            <div
              key={clip.id}
              className="group px-3.5 py-3 hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors"
            >
              {editingId === clip.id ? (
                <div className="space-y-2">
                  <textarea
                    aria-label="Edit clip text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    rows={2}
                    autoFocus
                    className="w-full rounded-lg p-2 text-xs bg-white dark:bg-[#0D1117] border border-[#0F62FE] text-slate-900 dark:text-slate-100 focus:outline-none resize-none"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="h-7 px-2.5 rounded text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={commitEdit}
                      className="h-7 px-2.5 rounded text-xs font-semibold bg-[#0F62FE] text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onInsert(clip.content)}
                    className="w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] rounded"
                  >
                    <p
                      className={`text-xs sm:text-[13px] leading-snug text-slate-800 dark:text-slate-100 line-clamp-2 break-words ${
                        clip.category === 'code' || clip.category === 'number' ? 'font-mono tabular-nums' : ''
                      }`}
                    >
                      {clip.content}
                    </p>
                  </button>

                  <div className="flex items-center justify-between gap-2">
                    {/* Clean unboxed metadata */}
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0 truncate">
                      {clip.pinned && (
                        <>
                          <span className="font-medium text-amber-700 dark:text-amber-400">Pinned</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{CATEGORY_LABELS[clip.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{relativeTime(clip.createdAt)}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInsert(clip.content)}
                        aria-label={`Insert clip ${clip.content.slice(0, 24)}`}
                        title="Insert at cursor"
                        className="h-7 px-2 rounded-md text-[11px] font-medium text-[#0F62FE] dark:text-[#4C8DFF] hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CornerDownLeft className="w-3 h-3" />
                        <span>Insert</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopy(clip.content)}
                        aria-label={`Copy clip ${clip.content.slice(0, 24)}`}
                        title="Copy"
                        className="h-7 w-7 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePin(clip.id)}
                        aria-label={clip.pinned ? `Unpin clip ${clip.content.slice(0, 20)}` : `Pin clip ${clip.content.slice(0, 20)}`}
                        title={clip.pinned ? 'Unpin' : 'Pin'}
                        className={`h-7 w-7 rounded-md inline-flex items-center justify-center cursor-pointer ${
                          clip.pinned
                            ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70'
                        }`}
                      >
                        <Pin className={`w-3.5 h-3.5 ${clip.pinned ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(clip.id);
                          setEditValue(clip.content);
                        }}
                        aria-label={`Edit clip ${clip.content.slice(0, 20)}`}
                        title="Edit"
                        className="h-7 w-7 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveAsSnippet(clip.content)}
                        aria-label={`Save clip as snippet ${clip.content.slice(0, 20)}`}
                        title="Save as snippet"
                        className="h-7 w-7 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 inline-flex items-center justify-center cursor-pointer"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(clip.id)}
                        aria-label={`Delete clip ${clip.content.slice(0, 20)}`}
                        title="Delete"
                        className="h-7 w-7 rounded-md text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
