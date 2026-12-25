import type { ClipCategory } from '../types';

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  lines: number;
  readingSeconds: number;
}

export function getTextStats(text: string): TextStats {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
  const readingSeconds = words > 0 ? Math.max(1, Math.ceil((words / 220) * 60)) : 0;
  return { words, characters, charactersNoSpaces, lines, readingSeconds };
}

export function detectClipCategory(content: string): ClipCategory {
  const s = content.trim();
  if (/^https?:\/\/\S+$/i.test(s) || /^www\.\S+\.\S+$/i.test(s)) {
    return 'link';
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) {
    return 'email';
  }
  if (/^[$€£¥R]?\s*-?[\d,]+(\.\d+)?\s*%?$/.test(s)) {
    return 'number';
  }
  if (
    /[{};=>]|<\/?[a-z]+|^\s*(const|let|var|function|import|export|SELECT|npm |git )/im.test(s) ||
    /^#[0-9a-fA-F]{3,8}$/.test(s)
  ) {
    return 'code';
  }
  return 'text';
}

export type TextTransformId =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'snake'
  | 'kebab'
  | 'slug'
  | 'trim'
  | 'dedupe'
  | 'sortAsc'
  | 'reverseLines'
  | 'bullet'
  | 'numbered'
  | 'jsonPretty';

function splitWordsForCase(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

export function toTitleCase(input: string): string {
  const smallWords = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet']);
  return input.replace(/[A-Za-z0-9'’-]+/g, (word, offset: number) => {
    const lower = word.toLowerCase();
    const isStart = offset === 0 || /[.!?\n]\s*$/.test(input.slice(0, offset));
    if (!isStart && smallWords.has(lower)) {
      return lower;
    }
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });
}

export function toSentenceCase(input: string): string {
  const lowered = input.toLowerCase();
  return lowered.replace(/(^\s*[a-z]|[.!?\n]\s+[a-z])/g, (match) => match.toUpperCase());
}

export function toCamelCase(input: string): string {
  const words = splitWordsForCase(input);
  if (words.length === 0) return '';
  return words[0] + words.slice(1).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
}

export function toSnakeCase(input: string): string {
  return splitWordsForCase(input).join('_');
}

export function toKebabCase(input: string): string {
  return splitWordsForCase(input).join('-');
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function trimWhitespace(input: string): string {
  return input
    .split(/\r\n|\r|\n/)
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function dedupeLines(input: string): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of input.split(/\r\n|\r|\n/)) {
    const key = line.trim();
    if (key === '' || !seen.has(key)) {
      if (key !== '') seen.add(key);
      out.push(line);
    }
  }
  return out.join('\n');
}

export function sortLines(input: string): string {
  return input
    .split(/\r\n|\r|\n/)
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    .join('\n');
}

export function reverseLines(input: string): string {
  return input.split(/\r\n|\r|\n/).reverse().join('\n');
}

export function bulletList(input: string): string {
  return input
    .split(/\r\n|\r|\n/)
    .map((line) => {
      const clean = line.trim().replace(/^([-*•]|\d+[.)])\s+/, '');
      return clean ? `• ${clean}` : '';
    })
    .join('\n');
}

export function numberList(input: string): string {
  let idx = 1;
  return input
    .split(/\r\n|\r|\n/)
    .map((line) => {
      const clean = line.trim().replace(/^([-*•]|\d+[.)])\s+/, '');
      return clean ? `${idx++}. ${clean}` : '';
    })
    .join('\n');
}

export function formatJson(input: string): string {
  const parsed = JSON.parse(input);
  return JSON.stringify(parsed, null, 2);
}

export function applyTextTransform(input: string, id: TextTransformId): { ok: true; text: string } | { ok: false; error: string } {
  switch (id) {
    case 'upper':
      return { ok: true, text: input.toUpperCase() };
    case 'lower':
      return { ok: true, text: input.toLowerCase() };
    case 'title':
      return { ok: true, text: toTitleCase(input) };
    case 'sentence':
      return { ok: true, text: toSentenceCase(input) };
    case 'camel':
      return { ok: true, text: toCamelCase(input) };
    case 'snake':
      return { ok: true, text: toSnakeCase(input) };
    case 'kebab':
      return { ok: true, text: toKebabCase(input) };
    case 'slug':
      return { ok: true, text: slugify(input) };
    case 'trim':
      return { ok: true, text: trimWhitespace(input) };
    case 'dedupe':
      return { ok: true, text: dedupeLines(input) };
    case 'sortAsc':
      return { ok: true, text: sortLines(input) };
    case 'reverseLines':
      return { ok: true, text: reverseLines(input) };
    case 'bullet':
      return { ok: true, text: bulletList(input) };
    case 'numbered':
      return { ok: true, text: numberList(input) };
    case 'jsonPretty':
      try {
        return { ok: true, text: formatJson(input) };
      } catch {
        return { ok: false, error: 'Selected text is not valid JSON.' };
      }
  }
}

export type UnitCategory = 'length' | 'weight' | 'temperature' | 'volume' | 'data';

export interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  /** Factor to convert 1 unit into category base unit (ignored for temperature) */
  toBase: number;
}

export const UNIT_CATEGORIES: Record<UnitCategory, { label: string; units: UnitDef[] }> = {
  length: {
    label: 'Length',
    units: [
      { id: 'km', label: 'Kilometers', symbol: 'km', toBase: 1000 },
      { id: 'm', label: 'Meters', symbol: 'm', toBase: 1 },
      { id: 'cm', label: 'Centimeters', symbol: 'cm', toBase: 0.01 },
      { id: 'mi', label: 'Miles', symbol: 'mi', toBase: 1609.344 },
      { id: 'ft', label: 'Feet', symbol: 'ft', toBase: 0.3048 },
      { id: 'in', label: 'Inches', symbol: 'in', toBase: 0.0254 },
    ],
  },
  weight: {
    label: 'Weight',
    units: [
      { id: 'kg', label: 'Kilograms', symbol: 'kg', toBase: 1 },
      { id: 'g', label: 'Grams', symbol: 'g', toBase: 0.001 },
      { id: 'lb', label: 'Pounds', symbol: 'lb', toBase: 0.45359237 },
      { id: 'oz', label: 'Ounces', symbol: 'oz', toBase: 0.028349523125 },
    ],
  },
  temperature: {
    label: 'Temp',
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C', toBase: 1 },
      { id: 'f', label: 'Fahrenheit', symbol: '°F', toBase: 1 },
      { id: 'k', label: 'Kelvin', symbol: 'K', toBase: 1 },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { id: 'l', label: 'Liters', symbol: 'L', toBase: 1 },
      { id: 'ml', label: 'Milliliters', symbol: 'mL', toBase: 0.001 },
      { id: 'gal', label: 'US Gallons', symbol: 'gal', toBase: 3.785411784 },
      { id: 'cup', label: 'US Cups', symbol: 'cup', toBase: 0.2365882365 },
      { id: 'floz', label: 'Fluid Oz', symbol: 'fl oz', toBase: 0.0295735296 },
    ],
  },
  data: {
    label: 'Data',
    units: [
      { id: 'b', label: 'Bytes', symbol: 'B', toBase: 1 },
      { id: 'kb', label: 'Kilobytes', symbol: 'KB', toBase: 1024 },
      { id: 'mb', label: 'Megabytes', symbol: 'MB', toBase: 1024 ** 2 },
      { id: 'gb', label: 'Gigabytes', symbol: 'GB', toBase: 1024 ** 3 },
      { id: 'tb', label: 'Terabytes', symbol: 'TB', toBase: 1024 ** 4 },
    ],
  },
};

export function convertUnit(value: number, fromId: string, toId: string, category: UnitCategory): number | null {
  if (!Number.isFinite(value)) return null;
  if (fromId === toId) return value;

  if (category === 'temperature') {
    let celsius: number;
    if (fromId === 'c') celsius = value;
    else if (fromId === 'f') celsius = ((value - 32) * 5) / 9;
    else if (fromId === 'k') celsius = value - 273.15;
    else return null;

    if (toId === 'c') return celsius;
    if (toId === 'f') return (celsius * 9) / 5 + 32;
    if (toId === 'k') return celsius + 273.15;
    return null;
  }

  const units = UNIT_CATEGORIES[category].units;
  const from = units.find((u) => u.id === fromId);
  const to = units.find((u) => u.id === toId);
  if (!from || !to) return null;

  const base = value * from.toBase;
  return base / to.toBase;
}

export function formatConvertedValue(value: number): string {
  const abs = Math.abs(value);
  if (abs === 0) return '0';
  if (abs >= 1000) return Number(value.toFixed(2)).toLocaleString('en-US');
  if (abs >= 1) return String(Number(value.toFixed(4)));
  return String(Number(value.toPrecision(4)));
}

export function getQuickDateStamps(now: Date = new Date()): Array<{ label: string; value: string }> {
  const pad = (n: number) => String(n).padStart(2, '0');
  const isoDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time24 = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const longDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowIso = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`;
  return [
    { label: 'ISO Date', value: isoDate },
    { label: 'Long Date', value: longDate },
    { label: 'Time', value: time24 },
    { label: 'Tomorrow', value: tomorrowIso },
    { label: 'ISO Timestamp', value: now.toISOString() },
    { label: 'Unix (s)', value: String(Math.floor(now.getTime() / 1000)) },
  ];
}
