import test from 'node:test';
import assert from 'node:assert/strict';
import { getActiveToken, getSuggestions, shouldAutoCapitalize } from './keyboardSuggestions';
import type { SnippetItem } from '../types';

const snippets: SnippetItem[] = [
  { id: '1', title: 'Sign-off', shortcut: '/sig', category: 'Work', body: 'Best,\nJordan' },
  { id: '2', title: 'Address', shortcut: '/addr', category: 'Work', body: '482 Mercer St' },
];

const dict = ['hello', 'help', 'helpful', 'header', 'world', 'meeting'];

test('extracts word and snippet tokens before cursor', () => {
  assert.deepEqual(getActiveToken('say hel', 7), { token: 'hel', start: 4, end: 7 });
  assert.deepEqual(getActiveToken('type /si', 8), { token: '/si', start: 5, end: 8 });
  assert.deepEqual(getActiveToken('hello ', 6), { token: '', start: 6, end: 6 });
});

test('returns word prefix suggestions matching casing', () => {
  const list = getSuggestions('Hel', 3, dict, snippets);
  assert.equal(list[0].kind, 'word');
  assert.equal(list[0].label, 'Help');
  assert.ok(list.some((item) => item.label === 'Hello'));
});

test('prioritizes snippet triggers and inline math', () => {
  const snipResults = getSuggestions('Bye /si', 7, dict, snippets);
  assert.equal(snipResults[0].kind, 'snippet');
  assert.equal(snipResults[0].value, 'Best,\nJordan');

  const mathResults = getSuggestions('Total 15*4', 10, dict, snippets);
  assert.equal(mathResults[0].kind, 'math');
  assert.equal(mathResults[0].value, '60');
});

test('detects sentence auto-capitalization boundaries', () => {
  assert.equal(shouldAutoCapitalize('', 0), true);
  assert.equal(shouldAutoCapitalize('Hello. ', 7), true);
  assert.equal(shouldAutoCapitalize('Hello ', 6), false);
});
