export type DeckTool =
  | 'keys'
  | 'clipboard'
  | 'calculator'
  | 'snippets'
  | 'transform'
  | 'convert'
  | 'symbols';

export type SidePanelTool = 'clipboard' | 'calculator' | 'snippets';

export type ClipCategory = 'text' | 'link' | 'number' | 'code' | 'email';

export interface ClipboardItem {
  id: string;
  content: string;
  createdAt: number;
  pinned: boolean;
  category: ClipCategory;
  source: 'editor' | 'system' | 'calculator' | 'manual' | 'converter';
}

export interface SnippetItem {
  id: string;
  title: string;
  shortcut: string;
  body: string;
  category: 'Work' | 'Personal' | 'Replies' | 'Formatting';
}

export interface DraftNote {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface CalcHistoryEntry {
  id: string;
  expression: string;
  result: string;
  numericValue: number;
  createdAt: number;
}

export interface KeyboardSettings {
  showNumberRow: boolean;
  soundEnabled: boolean;
  autoCapitalize: boolean;
  oneHandedMode: 'full' | 'left' | 'right';
  compactHeight: boolean;
}

export type SuggestionItem =
  | { kind: 'word'; label: string; value: string; replaceStart: number; replaceEnd: number }
  | { kind: 'snippet'; label: string; subtitle: string; value: string; replaceStart: number; replaceEnd: number }
  | { kind: 'math'; label: string; expression: string; value: string; replaceStart: number; replaceEnd: number };
