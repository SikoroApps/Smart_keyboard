import { useMemo, useState } from 'react';
import { Copy, CornerDownLeft, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { SnippetItem } from '../types';

interface SnippetsToolProps {
  snippets: SnippetItem[];
  onInsert: (body: string) => void;
  onCopy: (body: string) => void;
  onAdd: (snippet: Omit<SnippetItem, 'id'>) => void;
  onUpdate: (snippet: SnippetItem) => void;
  onDelete: (id: string) => void;
  compact?: boolean;
}

const CATEGORIES: Array<'All' | SnippetItem['category']> = ['All', 'Work', 'Personal', 'Replies', 'Formatting'];

export function SnippetsTool({
  snippets,
  onInsert,
  onCopy,
  onAdd,
  onUpdate,
  onDelete,
  compact = false,
}: SnippetsToolProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | SnippetItem['category']>('All');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SnippetItem | null>(null);
  const [title, setTitle] = useState('');
  const [shortcut, setShortcut] = useState('');
  const [formCategory, setFormCategory] = useState<SnippetItem['category']>('Work');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snippets.filter((s) => {
      if (category !== 'All' && s.category !== category) return false;
      if (
        q &&
        !s.title.toLowerCase().includes(q) &&
        !s.body.toLowerCase().includes(q) &&
        !s.shortcut.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snippets, category, query]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setShortcut('');
    setFormCategory('Work');
    setBody('');
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (snippet: SnippetItem) => {
    setEditing(snippet);
    setTitle(snippet.title);
    setShortcut(snippet.shortcut);
    setFormCategory(snippet.category);
    setBody(snippet.body);
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setFormError('Title and text body are required.');
      return;
    }
    const cleanShortcut = shortcut.trim()
      ? shortcut.trim().startsWith('/')
        ? shortcut.trim()
        : `/${shortcut.trim()}`
      : '';

    if (editing) {
      onUpdate({
        ...editing,
        title: title.trim(),
        shortcut: cleanShortcut,
        category: formCategory,
        body,
      });
    } else {
      onAdd({
        title: title.trim(),
        shortcut: cleanShortcut,
        category: formCategory,
        body,
      });
    }
    setShowForm(false);
    setEditing(null);
    setFormError('');
  };

  return (
    <div className={`flex flex-col ${compact ? 'h-full' : 'max-h-[420px]'}`}>
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              aria-label="Search snippets"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search snippets or /shortcut..."
              className="w-full h-9 pl-8 pr-3 rounded-lg text-xs bg-[#F2F4F7] dark:bg-[#0D1117] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
            />
          </div>

          <button
            type="button"
            onClick={() => (showForm ? setShowForm(false) : openNew())}
            className="h-9 px-2.5 rounded-lg bg-[#0F62FE] hover:bg-[#0B53DC] dark:bg-[#4C8DFF] dark:hover:bg-[#3A7DF0] text-white dark:text-[#0D1117] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showForm ? 'Close' : 'New'}</span>
          </button>
        </div>

        {showForm ? (
          <form onSubmit={handleSubmit} className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Snippet title"
                placeholder="Title (e.g. Sign-off)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-8 px-2.5 rounded-lg text-xs bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
              />
              <input
                type="text"
                aria-label="Snippet shortcut trigger"
                placeholder="Trigger (e.g. /sig)"
                value={shortcut}
                onChange={(e) => setShortcut(e.target.value)}
                className="h-8 px-2.5 rounded-lg text-xs font-mono bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="snippet-category" className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                Category
              </label>
              <select
                id="snippet-category"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as SnippetItem['category'])}
                className="flex-1 h-8 px-2 rounded-lg text-xs bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
              >
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="Replies">Replies</option>
                <option value="Formatting">Formatting</option>
              </select>
            </div>

            <textarea
              aria-label="Snippet body text"
              rows={2}
              placeholder="Text to insert when clicked or expanded..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full p-2.5 rounded-lg text-xs bg-white dark:bg-[#0D1117] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F62FE] resize-none"
            />

            {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="h-8 px-3 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-3 rounded-lg text-xs font-semibold bg-[#0F62FE] text-white hover:bg-[#0B53DC] cursor-pointer"
              >
                {editing ? 'Update snippet' : 'Save snippet'}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-center gap-1 overflow-x-auto deck-scroll">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto deck-scroll divide-y divide-slate-100 dark:divide-slate-800/80">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No snippets found</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Save reusable replies or address blocks with a /shortcut trigger.
            </p>
          </div>
        ) : (
          filtered.map((snip) => (
            <div
              key={snip.id}
              className="px-3.5 py-3 hover:bg-slate-50 dark:hover:bg-[#1C232D] transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onInsert(snip.body)}
                  className="text-left min-w-0 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {snip.title}
                    </span>
                    {snip.shortcut && (
                      <span className="text-[11px] font-mono text-[#0F62FE] dark:text-[#78A9FF] shrink-0">
                        {snip.shortcut}
                      </span>
                    )}
                  </div>
                </button>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{snip.category}</span>
              </div>

              <button
                type="button"
                onClick={() => onInsert(snip.body)}
                className="w-full text-left cursor-pointer"
              >
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 whitespace-pre-wrap break-words">
                  {snip.body}
                </p>
              </button>

              <div className="flex items-center justify-end gap-0.5">
                <button
                  type="button"
                  onClick={() => onInsert(snip.body)}
                  aria-label={`Insert snippet ${snip.title}`}
                  className="h-7 px-2 rounded-md text-[11px] font-medium text-[#0F62FE] dark:text-[#4C8DFF] hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <CornerDownLeft className="w-3 h-3" />
                  <span>Insert</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCopy(snip.body)}
                  aria-label={`Copy snippet ${snip.title}`}
                  className="h-7 w-7 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 inline-flex items-center justify-center cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(snip)}
                  aria-label={`Edit snippet ${snip.title}`}
                  className="h-7 w-7 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 inline-flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(snip.id)}
                  aria-label={`Delete snippet ${snip.title}`}
                  className="h-7 w-7 rounded-md text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
