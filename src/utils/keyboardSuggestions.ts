import type { SnippetItem, SuggestionItem } from '../types';
import { detectInlineMath } from './calcEngine';

export interface ActiveToken {
  token: string;
  start: number;
  end: number;
}

export function getActiveToken(text: string, cursor: number): ActiveToken {
  const before = text.slice(0, cursor);
  const match = before.match(/(\/[A-Za-z0-9_-]*|[A-Za-z']+)$/);
  if (!match) {
    return { token: '', start: cursor, end: cursor };
  }
  const token = match[1];
  return { token, start: cursor - token.length, end: cursor };
}

function matchCasing(suggestion: string, typed: string): string {
  if (typed.length > 1 && typed === typed.toUpperCase()) {
    return suggestion.toUpperCase();
  }
  if (typed.length > 0 && typed[0] === typed[0].toUpperCase() && typed[0] !== typed[0].toLowerCase()) {
    return suggestion.charAt(0).toUpperCase() + suggestion.slice(1);
  }
  return suggestion;
}

export function getSuggestions(
  text: string,
  cursor: number,
  dictionary: string[],
  snippets: SnippetItem[],
  maxCount = 4
): SuggestionItem[] {
  const results: SuggestionItem[] = [];

  // 1. Live inline math evaluation (e.g. "24*15" or "200+10%=")
  const mathMatch = detectInlineMath(text, cursor);
  if (mathMatch) {
    results.push({
      kind: 'math',
      label: `= ${mathMatch.formatted}`,
      expression: mathMatch.expression,
      value: mathMatch.rawResult,
      replaceStart: mathMatch.start,
      replaceEnd: mathMatch.end,
    });
  }

  const active = getActiveToken(text, cursor);
  if (!active.token) {
    return results.slice(0, maxCount);
  }

  // 2. Snippet shortcut triggers (e.g. "/sig")
  if (active.token.startsWith('/')) {
    const query = active.token.toLowerCase();
    for (const snip of snippets) {
      if (snip.shortcut && snip.shortcut.toLowerCase().startsWith(query)) {
        results.push({
          kind: 'snippet',
          label: snip.shortcut,
          subtitle: snip.title,
          value: snip.body,
          replaceStart: active.start,
          replaceEnd: active.end,
        });
        if (results.length >= maxCount) break;
      }
    }
    return results.slice(0, maxCount);
  }

  // 3. Dictionary + words already in the document
  const lower = active.token.toLowerCase();
  const seen = new Set<string>();
  const docWords = text.match(/[A-Za-z']{3,}/g) ?? [];
  const candidates = [...new Set([...docWords.map((w) => w.toLowerCase()), ...dictionary])];

  // Exact match exclusion so suggestions feel genuinely helpful
  const exact = candidates.filter((w) => w === lower && w.length >= 2);
  const prefixes = candidates
    .filter((w) => w.startsWith(lower) && w !== lower)
    .sort((a, b) => a.length - b.length);

  for (const word of [...prefixes, ...exact]) {
    if (seen.has(word)) continue;
    seen.add(word);
    const formatted = matchCasing(word, active.token);
    results.push({
      kind: 'word',
      label: formatted,
      value: formatted + ' ',
      replaceStart: active.start,
      replaceEnd: active.end,
    });
    if (results.length >= maxCount) break;
  }

  return results.slice(0, maxCount);
}

export function shouldAutoCapitalize(text: string, cursor: number): boolean {
  const before = text.slice(0, cursor);
  if (before.trim().length === 0) return true;
  return /[.!?]\s+$/.test(before) || /\n$/.test(before);
}
