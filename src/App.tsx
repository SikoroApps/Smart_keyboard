import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Calculator,
  ClipboardList,
  Keyboard,
  Moon,
  SlidersHorizontal,
  Smile,
  Sun,
  Wand2,
} from 'lucide-react';
import type {
  CalcHistoryEntry,
  ClipboardItem,
  DeckTool,
  DraftNote,
  KeyboardSettings,
  SidePanelTool,
  SnippetItem,
  SuggestionItem,
} from './types';
import {
  COMMON_WORDS,
  INITIAL_CLIPS,
  INITIAL_DRAFTS,
  INITIAL_SNIPPETS,
} from './data/seedData';
import { applyTextTransform, detectClipCategory, type TextTransformId } from './utils/textTools';
import { getSuggestions, shouldAutoCapitalize } from './utils/keyboardSuggestions';
import { TopBar } from './components/TopBar';
import { EditorPanel } from './components/EditorPanel';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { ClipboardTool } from './components/ClipboardTool';
import { CalculatorTool } from './components/CalculatorTool';
import { SnippetsTool } from './components/SnippetsTool';
import { TransformTool } from './components/TransformTool';
import { ConvertTool } from './components/ConvertTool';
import { SymbolsTool } from './components/SymbolsTool';
import { KeyboardSettingsPopover } from './components/KeyboardSettingsPopover';

const STORAGE_KEYS = {
  drafts: 'keydeck_drafts_v1',
  activeDraft: 'keydeck_active_draft_v1',
  clips: 'keydeck_clips_v1',
  snippets: 'keydeck_snippets_v1',
  calcHistory: 'keydeck_calc_history_v1',
  settings: 'keydeck_settings_v1',
  theme: 'keydeck_theme_v1',
};

const DEFAULT_SETTINGS: KeyboardSettings = {
  showNumberRow: true,
  soundEnabled: false,
  autoCapitalize: true,
  oneHandedMode: 'full',
  compactHeight: false,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DECK_TABS: Array<{ id: DeckTool; label: string; icon: typeof Keyboard }> = [
  { id: 'keys', label: 'Keys', icon: Keyboard },
  { id: 'clipboard', label: 'Clipboard', icon: ClipboardList },
  { id: 'calculator', label: 'Calculator', icon: Calculator },
  { id: 'snippets', label: 'Snippets', icon: Bookmark },
  { id: 'transform', label: 'Transform', icon: Wand2 },
  { id: 'convert', label: 'Convert', icon: ArrowLeftRight },
  { id: 'symbols', label: 'Symbols', icon: Smile },
];

export default function App() {
  const [drafts, setDrafts] = useState<DraftNote[]>(() => {
    const loaded = loadJson<DraftNote[]>(STORAGE_KEYS.drafts, INITIAL_DRAFTS);
    return loaded.length > 0 ? loaded : INITIAL_DRAFTS;
  });
  const [activeDraftId, setActiveDraftId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.activeDraft);
    return saved || INITIAL_DRAFTS[0].id;
  });
  const [clips, setClips] = useState<ClipboardItem[]>(() =>
    loadJson<ClipboardItem[]>(STORAGE_KEYS.clips, INITIAL_CLIPS)
  );
  const [snippets, setSnippets] = useState<SnippetItem[]>(() =>
    loadJson<SnippetItem[]>(STORAGE_KEYS.snippets, INITIAL_SNIPPETS)
  );
  const [calcHistory, setCalcHistory] = useState<CalcHistoryEntry[]>(() =>
    loadJson<CalcHistoryEntry[]>(STORAGE_KEYS.calcHistory, [])
  );
  const [settings, setSettings] = useState<KeyboardSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<KeyboardSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved === 'dark';
  });

  const [deckTool, setDeckTool] = useState<DeckTool>('keys');
  const [sideTool, setSideTool] = useState<SidePanelTool>('clipboard');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pressedPhysicalKey, setPressedPhysicalKey] = useState<string | null>(null);

  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [selection, setSelection] = useState<{ start: number; end: number }>({ start: 0, end: 0 });

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const selectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const noticeTimerRef = useRef<number | null>(null);

  const activeDraft = useMemo(
    () => drafts.find((d) => d.id === activeDraftId) ?? drafts[0],
    [drafts, activeDraftId]
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist app state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(drafts));
    } catch { /* ignore */ }
  }, [drafts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeDraft, activeDraft.id);
    } catch { /* ignore */ }
  }, [activeDraft.id]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.clips, JSON.stringify(clips));
    } catch { /* ignore */ }
  }, [clips]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.snippets, JSON.stringify(snippets));
    } catch { /* ignore */ }
  }, [snippets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.calcHistory, JSON.stringify(calcHistory));
    } catch { /* ignore */ }
  }, [calcHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch { /* ignore */ }
  }, [settings]);

  // Sync initial cursor to end of active draft when switching drafts
  useEffect(() => {
    const end = activeDraft.content.length;
    selectionRef.current = { start: end, end };
    setSelection({ start: end, end });
    setUndoStack([]);
    setRedoStack([]);
  }, [activeDraft.id]);

  // Physical keyboard press visual feedback
  useEffect(() => {
    let timer: number | undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key;
      if (key.length === 1 || key === 'Backspace' || key === 'Enter') {
        setPressedPhysicalKey(key);
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => setPressedPhysicalKey(null), 130);
      }
    };
    const onKeyUp = () => setPressedPhysicalKey(null);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const flashNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2600);
  }, []);

  const updateDraftContent = useCallback(
    (nextContent: string, pushUndo = true) => {
      setDrafts((prev) =>
        prev.map((d) => {
          if (d.id !== activeDraft.id) return d;
          if (pushUndo && d.content !== nextContent) {
            setUndoStack((u) => [...u.slice(-39), d.content]);
            setRedoStack([]);
          }
          return { ...d, content: nextContent, updatedAt: Date.now() };
        })
      );
    },
    [activeDraft.id]
  );

  const restoreCaret = useCallback((pos: number, endPos: number = pos) => {
    selectionRef.current = { start: pos, end: endPos };
    setSelection({ start: pos, end: endPos });
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      try {
        el.setSelectionRange(pos, endPos);
      } catch {
        // ignore
      }
    });
  }, []);

  const insertAtCursor = useCallback(
    (snippet: string, noticeMsg?: string) => {
      const el = textareaRef.current;
      const isFocused = el !== null && document.activeElement === el;
      const start = isFocused ? (el.selectionStart ?? selectionRef.current.start) : selectionRef.current.start;
      const end = isFocused ? (el.selectionEnd ?? selectionRef.current.end) : selectionRef.current.end;
      const current = activeDraft.content;
      const safeStart = Math.min(Math.max(0, start), current.length);
      const safeEnd = Math.min(Math.max(safeStart, end), current.length);
      const next = current.slice(0, safeStart) + snippet + current.slice(safeEnd);
      const newPos = safeStart + snippet.length;
      updateDraftContent(next, true);
      restoreCaret(newPos);
      if (noticeMsg) flashNotice(noticeMsg);
    },
    [activeDraft.content, flashNotice, restoreCaret, updateDraftContent]
  );

  const handleBackspace = useCallback(() => {
    const el = textareaRef.current;
    const isFocused = el !== null && document.activeElement === el;
    const start = isFocused ? (el.selectionStart ?? selectionRef.current.start) : selectionRef.current.start;
    const end = isFocused ? (el.selectionEnd ?? selectionRef.current.end) : selectionRef.current.end;
    const current = activeDraft.content;
    if (start !== end) {
      const next = current.slice(0, start) + current.slice(end);
      updateDraftContent(next, true);
      restoreCaret(start);
      return;
    }
    if (start <= 0) return;
    const next = current.slice(0, start - 1) + current.slice(start);
    updateDraftContent(next, true);
    restoreCaret(start - 1);
  }, [activeDraft.content, restoreCaret, updateDraftContent]);

  const handleMoveCursor = useCallback(
    (delta: -1 | 1) => {
      const pos = Math.min(
        Math.max(0, selectionRef.current.start + delta),
        activeDraft.content.length
      );
      restoreCaret(pos);
    },
    [activeDraft.content.length, restoreCaret]
  );

  const addClip = useCallback(
    (content: string, source: ClipboardItem['source'] = 'editor') => {
      const cleaned = content;
      if (!cleaned.trim()) return;
      setClips((prev) => {
        const existing = prev.find((c) => c.content === cleaned);
        if (existing) {
          return [{ ...existing, createdAt: Date.now() }, ...prev.filter((c) => c.id !== existing.id)];
        }
        const entry: ClipboardItem = {
          id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          content: cleaned,
          createdAt: Date.now(),
          pinned: false,
          category: detectClipCategory(cleaned),
          source,
        };
        return [entry, ...prev].slice(0, 60);
      });
    },
    []
  );

  const copyTextToBoth = useCallback(
    (content: string, source: ClipboardItem['source'] = 'editor', label = 'Copied to clipboard') => {
      if (!content) return;
      addClip(content, source);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(content).catch(() => {
          // Graceful fallback: internal clipboard still captured it
        });
      }
      flashNotice(label);
    },
    [addClip, flashNotice]
  );

  const handleEditorCopy = () => {
    const { start, end } = selectionRef.current;
    const selected = start !== end ? activeDraft.content.slice(start, end) : activeDraft.content;
    if (!selected.trim()) {
      flashNotice('Nothing to copy');
      return;
    }
    copyTextToBoth(selected, 'editor', start !== end ? 'Copied selection' : 'Copied note to clipboard');
  };

  const handleEditorCut = () => {
    const { start, end } = selectionRef.current;
    if (start === end) {
      if (!activeDraft.content.trim()) {
        flashNotice('Nothing to cut');
        return;
      }
      copyTextToBoth(activeDraft.content, 'editor', 'Cut note to clipboard');
      updateDraftContent('', true);
      restoreCaret(0);
      return;
    }
    const selected = activeDraft.content.slice(start, end);
    copyTextToBoth(selected, 'editor', 'Cut selection to clipboard');
    const next = activeDraft.content.slice(0, start) + activeDraft.content.slice(end);
    updateDraftContent(next, true);
    restoreCaret(start);
  };

  const handlePasteFromSystem = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error('Unavailable');
      }
      const text = await navigator.clipboard.readText();
      if (!text) {
        flashNotice('System clipboard is empty');
        return;
      }
      addClip(text, 'system');
      insertAtCursor(text, 'Pasted from system clipboard');
    } catch {
      setDeckTool('clipboard');
      flashNotice('Browser blocked clipboard read — choose a clip below');
    }
  };

  const handleImportFromSystemToList = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error('Unavailable');
      }
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        flashNotice('System clipboard is empty');
        return;
      }
      addClip(text, 'system');
      flashNotice('Imported clip from system clipboard');
    } catch {
      flashNotice('Use Add to paste manually (browser blocked auto-read)');
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r.slice(-39), activeDraft.content]);
    setDrafts((prev) =>
      prev.map((d) => (d.id === activeDraft.id ? { ...d, content: previous, updatedAt: Date.now() } : d))
    );
    restoreCaret(previous.length);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u.slice(-39), activeDraft.content]);
    setDrafts((prev) =>
      prev.map((d) => (d.id === activeDraft.id ? { ...d, content: next, updatedAt: Date.now() } : d))
    );
    restoreCaret(next.length);
  };

  const handleDownload = () => {
    const blob = new Blob([activeDraft.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDraft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'note'}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flashNotice('Exported note as .txt');
  };

  const handleNewDraft = () => {
    const num = drafts.length + 1;
    const newDraft: DraftNote = {
      id: `draft-${Date.now()}`,
      title: `Note ${num}`,
      content: '',
      updatedAt: Date.now(),
    };
    setDrafts((prev) => [...prev, newDraft]);
    setActiveDraftId(newDraft.id);
    flashNotice(`Created ${newDraft.title}`);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleDeleteDraft = (id: string) => {
    if (drafts.length <= 1) return;
    const nextList = drafts.filter((d) => d.id !== id);
    setDrafts(nextList);
    if (activeDraftId === id) {
      setActiveDraftId(nextList[0].id);
    }
  };

  const handleApplyTransform = (transformId: TextTransformId, label: string) => {
    const { start, end } = selectionRef.current;
    const hasSel = start !== end;
    const target = hasSel ? activeDraft.content.slice(start, end) : activeDraft.content;
    if (!target) return;
    const res = applyTextTransform(target, transformId);
    if (!res.ok) {
      flashNotice(res.error);
      return;
    }
    if (hasSel) {
      const next = activeDraft.content.slice(0, start) + res.text + activeDraft.content.slice(end);
      updateDraftContent(next, true);
      restoreCaret(start, start + res.text.length);
      flashNotice(`Applied ${label} to selection`);
    } else {
      updateDraftContent(res.text, true);
      restoreCaret(res.text.length);
      flashNotice(`Applied ${label}`);
    }
  };

  const handleSaveClipAsSnippet = (content: string) => {
    const firstLine = content.trim().split('\n')[0].slice(0, 26);
    const entry: SnippetItem = {
      id: `snip-${Date.now()}`,
      title: firstLine || 'Saved snippet',
      shortcut: '',
      category: 'Work',
      body: content,
    };
    setSnippets((prev) => [entry, ...prev]);
    setSideTool('snippets');
    flashNotice('Saved clip as snippet');
  };

  const suggestions = useMemo(
    () => getSuggestions(activeDraft.content, selection.end, COMMON_WORDS, snippets, 4),
    [activeDraft.content, selection.end, snippets]
  );

  const autoShiftHint = useMemo(
    () => shouldAutoCapitalize(activeDraft.content, selection.end),
    [activeDraft.content, selection.end]
  );

  const applySuggestion = (s: SuggestionItem) => {
    const current = activeDraft.content;
    const next = current.slice(0, s.replaceStart) + s.value + current.slice(s.replaceEnd);
    const newPos = s.replaceStart + s.value.length;
    updateDraftContent(next, true);
    restoreCaret(newPos);
    if (s.kind === 'math') flashNotice(`Calculated ${s.label}`);
    if (s.kind === 'snippet') flashNotice(`Expanded ${s.label}`);
  };

  const handleNavSelect = (section: 'keyboard' | 'clipboard' | 'calculator' | 'snippets' | 'tools') => {
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    if (section === 'keyboard') {
      setDeckTool('keys');
    } else if (section === 'clipboard') {
      setSideTool('clipboard');
      if (!isDesktop) setDeckTool('clipboard');
      else setDeckTool('keys');
    } else if (section === 'calculator') {
      setSideTool('calculator');
      if (!isDesktop) setDeckTool('calculator');
      else setDeckTool('keys');
    } else if (section === 'snippets') {
      setSideTool('snippets');
      if (!isDesktop) setDeckTool('snippets');
      else setDeckTool('keys');
    } else {
      setDeckTool('transform');
    }
  };

  const selectionLength = Math.max(0, selection.end - selection.start);

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F4F7] dark:bg-[#0D1117] text-slate-900 dark:text-slate-100">
      <TopBar activeTool={deckTool} sideTool={sideTool} onSelectSection={handleNavSelect} onNewDraft={handleNewDraft} />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 md:px-6 py-4 md:py-5">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_400px] gap-4 md:gap-5 items-start">
          {/* Primary Column: Writing Pad + Integrated Smart Keyboard Deck */}
          <div className="flex flex-col gap-3.5 min-w-0">
            <EditorPanel
              drafts={drafts}
              activeDraftId={activeDraft.id}
              text={activeDraft.content}
              textareaRef={textareaRef}
              canUndo={undoStack.length > 0}
              canRedo={redoStack.length > 0}
              selectionLength={selectionLength}
              onSelectDraft={setActiveDraftId}
              onRenameDraft={(id, title) =>
                setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, title } : d)))
              }
              onDeleteDraft={handleDeleteDraft}
              onChangeText={(value, start, end) => {
                updateDraftContent(value, true);
                selectionRef.current = { start, end };
                setSelection({ start, end });
              }}
              onSelectionChange={(start, end) => {
                selectionRef.current = { start, end };
                setSelection({ start, end });
              }}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onCopy={handleEditorCopy}
              onCut={handleEditorCut}
              onPaste={handlePasteFromSystem}
              onClear={() => {
                updateDraftContent('', true);
                restoreCaret(0);
                flashNotice('Cleared note');
              }}
              onSelectAll={() => {
                restoreCaret(0, activeDraft.content.length);
              }}
              onDownload={handleDownload}
            />

            {/* Smart Keyboard Deck */}
            <section
              aria-label="Smart keyboard deck"
              className="relative bg-[#E6E9EF] dark:bg-[#11161D] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
            >
              {/* Smart Toolbar Strip */}
              <div className="flex items-center justify-between gap-2 px-2 sm:px-3 py-2 bg-white dark:bg-[#161B22] border-b border-slate-200 dark:border-slate-800">
                <div
                  role="tablist"
                  aria-label="Keyboard tools"
                  className="flex items-center gap-1 overflow-x-auto deck-scroll min-w-0"
                >
                  {DECK_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = deckTool === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setDeckTool(tab.id)}
                        className={`inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F62FE] ${
                          active
                            ? 'bg-[#0F62FE] text-white dark:bg-[#4C8DFF] dark:text-[#0D1117]'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsDark((v) => !v)}
                    aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                    title={isDark ? 'Light mode' : 'Dark mode'}
                    className="h-8 w-8 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                  >
                    {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen((v) => !v)}
                    aria-label="Keyboard preferences"
                    aria-expanded={settingsOpen}
                    title="Preferences"
                    className={`h-8 w-8 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                      settingsOpen
                        ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {settingsOpen && (
                <KeyboardSettingsPopover
                  settings={settings}
                  isDark={isDark}
                  onChange={setSettings}
                  onToggleDark={() => setIsDark((v) => !v)}
                  onClose={() => setSettingsOpen(false)}
                />
              )}

              {/* Live Suggestion & Inline Math Bar */}
              {deckTool === 'keys' && (
                <div
                  aria-label="Smart suggestions"
                  className="flex items-center justify-between gap-2 px-2.5 sm:px-3 min-h-[38px] bg-[#EEF1F5] dark:bg-[#141A22] border-b border-slate-200/80 dark:border-slate-800 overflow-x-auto deck-scroll"
                >
                  {suggestions.length > 0 ? (
                    <div className="flex items-center gap-1.5 py-1">
                      {suggestions.map((item, idx) => (
                        <button
                          key={`${item.kind}-${item.label}-${idx}`}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applySuggestion(item)}
                          className={`h-7 px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            item.kind === 'math'
                              ? 'bg-[#0F62FE] text-white dark:bg-[#4C8DFF] dark:text-[#0D1117] font-mono tabular-nums'
                              : item.kind === 'snippet'
                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                                : 'text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-[#1F2630]'
                          }`}
                        >
                          {item.kind === 'snippet' ? (
                            <span>
                              <span className="font-mono">{item.label}</span> · {item.subtitle}
                            </span>
                          ) : item.kind === 'math' ? (
                            <span>
                              {item.expression} {item.label}
                            </span>
                          ) : (
                            item.label
                          )}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400 py-1 whitespace-nowrap">
                      Type a word, math like 24*15, or /sig for a snippet
                    </span>
                  )}

                  {notice && (
                    <span
                      role="status"
                      className="text-xs font-medium text-[#0F62FE] dark:text-[#78A9FF] whitespace-nowrap shrink-0 pl-2"
                    >
                      {notice}
                    </span>
                  )}
                </div>
              )}

              {/* Active non-keys notice line */}
              {deckTool !== 'keys' && notice && (
                <div
                  role="status"
                  className="px-3.5 py-1.5 bg-[#E8F0FE] dark:bg-[#1C2D4A] border-b border-[#C6DAFC] dark:border-[#2B4370] text-xs font-medium text-[#0F62FE] dark:text-[#78A9FF]"
                >
                  {notice}
                </div>
              )}

              {/* Deck Body */}
              {deckTool === 'keys' && (
                <VirtualKeyboard
                  settings={settings}
                  autoShiftHint={autoShiftHint}
                  pressedPhysicalKey={pressedPhysicalKey}
                  onInsertText={(val) => insertAtCursor(val)}
                  onBackspace={handleBackspace}
                  onMoveCursor={handleMoveCursor}
                  onSwitchToSymbols={() => setDeckTool('symbols')}
                />
              )}

              {deckTool === 'clipboard' && (
                <div className="bg-white dark:bg-[#161B22]">
                  <ClipboardTool
                    clips={clips}
                    onInsert={(txt) => insertAtCursor(txt, 'Inserted clip')}
                    onCopy={(txt) => copyTextToBoth(txt, 'editor', 'Copied clip')}
                    onAddManual={(txt) => {
                      addClip(txt, 'manual');
                      flashNotice('Saved clip');
                    }}
                    onPasteFromSystem={handleImportFromSystemToList}
                    onTogglePin={(id) =>
                      setClips((prev) => prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)))
                    }
                    onDelete={(id) => setClips((prev) => prev.filter((c) => c.id !== id))}
                    onEdit={(id, content) =>
                      setClips((prev) =>
                        prev.map((c) =>
                          c.id === id ? { ...c, content, category: detectClipCategory(content) } : c
                        )
                      )
                    }
                    onClearUnpinned={() => {
                      setClips((prev) => prev.filter((c) => c.pinned));
                      flashNotice('Cleared unpinned clips');
                    }}
                    onSaveAsSnippet={handleSaveClipAsSnippet}
                  />
                </div>
              )}

              {deckTool === 'calculator' && (
                <div className="max-w-md mx-auto">
                  <CalculatorTool
                    history={calcHistory}
                    onRecordHistory={(entry) => setCalcHistory((prev) => [entry, ...prev].slice(0, 30))}
                    onClearHistory={() => setCalcHistory([])}
                    onInsertText={(txt) => insertAtCursor(txt, `Inserted ${txt}`)}
                    onCopyToClipboard={(txt) => copyTextToBoth(txt, 'calculator', `Copied ${txt}`)}
                  />
                </div>
              )}

              {deckTool === 'snippets' && (
                <div className="bg-white dark:bg-[#161B22]">
                  <SnippetsTool
                    snippets={snippets}
                    onInsert={(body) => insertAtCursor(body, 'Inserted snippet')}
                    onCopy={(body) => copyTextToBoth(body, 'manual', 'Copied snippet')}
                    onAdd={(data) => {
                      setSnippets((prev) => [{ ...data, id: `snip-${Date.now()}` }, ...prev]);
                      flashNotice(`Saved snippet "${data.title}"`);
                    }}
                    onUpdate={(updated) => {
                      setSnippets((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
                      flashNotice(`Updated "${updated.title}"`);
                    }}
                    onDelete={(id) => setSnippets((prev) => prev.filter((s) => s.id !== id))}
                  />
                </div>
              )}

              {deckTool === 'transform' && (
                <TransformTool
                  hasSelection={selectionLength > 0}
                  selectionLength={selectionLength}
                  hasText={activeDraft.content.length > 0}
                  onApply={handleApplyTransform}
                />
              )}

              {deckTool === 'convert' && (
                <ConvertTool
                  onInsert={(txt) => insertAtCursor(txt, `Inserted ${txt}`)}
                  onCopy={(txt) => copyTextToBoth(txt, 'converter', `Copied ${txt}`)}
                />
              )}

              {deckTool === 'symbols' && (
                <SymbolsTool
                  onInsert={(char) => insertAtCursor(char, `Inserted ${char}`)}
                />
              )}
            </section>
          </div>

          {/* Desktop Companion Quick Access Rail: Clipboard | Calculator | Snippets always 1 tap away */}
          <aside
            aria-label="Quick tools panel"
            className="hidden lg:flex flex-col bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden sticky top-[76px] h-[618px] max-h-[calc(100vh-96px)]"
          >
            <div
              role="tablist"
              aria-label="Side panel tool"
              className="grid grid-cols-3 p-1.5 gap-1 bg-[#F8FAFC] dark:bg-[#11161D] border-b border-slate-200 dark:border-slate-800 shrink-0"
            >
              {(
                [
                  { id: 'clipboard', label: `Clipboard`, count: clips.length },
                  { id: 'calculator', label: 'Calculator', count: null },
                  { id: 'snippets', label: `Snippets`, count: snippets.length },
                ] as const
              ).map((item) => {
                const active = sideTool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSideTool(item.id)}
                    className={`h-9 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1 ${
                      active
                        ? 'bg-white dark:bg-[#1F2630] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.count !== null && (
                      <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {sideTool === 'clipboard' && (
                <ClipboardTool
                  compact
                  clips={clips}
                  onInsert={(txt) => insertAtCursor(txt, 'Inserted clip')}
                  onCopy={(txt) => copyTextToBoth(txt, 'editor', 'Copied clip')}
                  onAddManual={(txt) => {
                    addClip(txt, 'manual');
                    flashNotice('Saved clip');
                  }}
                  onPasteFromSystem={handleImportFromSystemToList}
                  onTogglePin={(id) =>
                    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)))
                  }
                  onDelete={(id) => setClips((prev) => prev.filter((c) => c.id !== id))}
                  onEdit={(id, content) =>
                    setClips((prev) =>
                      prev.map((c) =>
                        c.id === id ? { ...c, content, category: detectClipCategory(content) } : c
                      )
                    )
                  }
                  onClearUnpinned={() => {
                    setClips((prev) => prev.filter((c) => c.pinned));
                    flashNotice('Cleared unpinned clips');
                  }}
                  onSaveAsSnippet={handleSaveClipAsSnippet}
                />
              )}

              {sideTool === 'calculator' && (
                <div className="overflow-y-auto deck-scroll">
                  <CalculatorTool
                    history={calcHistory}
                    onRecordHistory={(entry) => setCalcHistory((prev) => [entry, ...prev].slice(0, 30))}
                    onClearHistory={() => setCalcHistory([])}
                    onInsertText={(txt) => insertAtCursor(txt, `Inserted ${txt}`)}
                    onCopyToClipboard={(txt) => copyTextToBoth(txt, 'calculator', `Copied ${txt}`)}
                  />
                </div>
              )}

              {sideTool === 'snippets' && (
                <SnippetsTool
                  compact
                  snippets={snippets}
                  onInsert={(body) => insertAtCursor(body, 'Inserted snippet')}
                  onCopy={(body) => copyTextToBoth(body, 'manual', 'Copied snippet')}
                  onAdd={(data) => {
                    setSnippets((prev) => [{ ...data, id: `snip-${Date.now()}` }, ...prev]);
                    flashNotice(`Saved snippet "${data.title}"`);
                  }}
                  onUpdate={(updated) => {
                    setSnippets((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
                    flashNotice(`Updated "${updated.title}"`);
                  }}
                  onDelete={(id) => setSnippets((prev) => prev.filter((s) => s.id !== id))}
                />
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
