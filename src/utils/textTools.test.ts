import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTextTransform,
  convertUnit,
  detectClipCategory,
  formatConvertedValue,
  getTextStats,
} from './textTools';

test('computes accurate text statistics', () => {
  const stats = getTextStats('Hello world\nSecond line here');
  assert.equal(stats.words, 5);
  assert.equal(stats.lines, 2);
  assert.equal(stats.characters, 28);
  assert.equal(stats.charactersNoSpaces, 24);
});

test('categorizes clipboard items accurately', () => {
  assert.equal(detectClipCategory('https://example.com/path'), 'link');
  assert.equal(detectClipCategory('hello@example.com'), 'email');
  assert.equal(detectClipCategory('$1,240.50'), 'number');
  assert.equal(detectClipCategory('#0F62FE'), 'code');
  assert.equal(detectClipCategory('Meet at noon tomorrow'), 'text');
});

test('applies case, list, cleanup, and JSON transforms', () => {
  const title = applyTextTransform('notes for the team meeting', 'title');
  assert.deepEqual(title, { ok: true, text: 'Notes for the Team Meeting' });

  const camel = applyTextTransform('hello world_example', 'camel');
  assert.deepEqual(camel, { ok: true, text: 'helloWorldExample' });

  const snake = applyTextTransform('helloWorld Example', 'snake');
  assert.deepEqual(snake, { ok: true, text: 'hello_world_example' });

  const deduped = applyTextTransform('apple\nbanana\napple\ncherry', 'dedupe');
  assert.deepEqual(deduped, { ok: true, text: 'apple\nbanana\ncherry' });

  const bullets = applyTextTransform('one\n- two\n3. three', 'bullet');
  assert.deepEqual(bullets, { ok: true, text: '• one\n• two\n• three' });

  const badJson = applyTextTransform('{bad', 'jsonPretty');
  assert.equal(badJson.ok, false);
});

test('converts units including temperature', () => {
  const miles = convertUnit(10, 'km', 'mi', 'length');
  assert.ok(miles !== null);
  assert.equal(formatConvertedValue(miles), '6.2137');

  const f = convertUnit(100, 'c', 'f', 'temperature');
  assert.ok(f !== null);
  assert.equal(Math.round(f), 212);

  const mb = convertUnit(2, 'gb', 'mb', 'data');
  assert.equal(mb, 2048);
});
