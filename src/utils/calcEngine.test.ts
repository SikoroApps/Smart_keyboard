import test from 'node:test';
import assert from 'node:assert/strict';
import { detectInlineMath, evaluateExpression, formatCalcNumber } from './calcEngine';

test('respects operator precedence and parentheses', () => {
  const r1 = evaluateExpression('2+3*4');
  assert.equal(r1.ok, true);
  if (r1.ok) assert.equal(r1.value, 14);

  const r2 = evaluateExpression('(2+3)*4');
  assert.equal(r2.ok, true);
  if (r2.ok) assert.equal(r2.value, 20);
});

test('handles Unicode operators, decimals, and unary minus', () => {
  const r1 = evaluateExpression('19 × 7.5');
  assert.equal(r1.ok, true);
  if (r1.ok) assert.equal(r1.value, 142.5);

  const r2 = evaluateExpression('0.1 + 0.2');
  assert.equal(r2.ok, true);
  if (r2.ok) assert.equal(r2.rawResult, '0.3');

  const r3 = evaluateExpression('-5 + 12');
  assert.equal(r3.ok, true);
  if (r3.ok) assert.equal(r3.value, 7);
});

test('handles calculator percentage semantics', () => {
  const addPct = evaluateExpression('200 + 10%');
  assert.equal(addPct.ok, true);
  if (addPct.ok) assert.equal(addPct.value, 220);

  const subPct = evaluateExpression('200 - 15%');
  assert.equal(subPct.ok, true);
  if (subPct.ok) assert.equal(subPct.value, 170);

  const plainPct = evaluateExpression('50%');
  assert.equal(plainPct.ok, true);
  if (plainPct.ok) assert.equal(plainPct.value, 0.5);
});

test('rejects division by zero and malformed input', () => {
  const divZero = evaluateExpression('12 / 0');
  assert.equal(divZero.ok, false);

  const bad = evaluateExpression('12 + * 3');
  assert.equal(bad.ok, false);
});

test('formats numbers with commas cleanly', () => {
  assert.equal(formatCalcNumber(1234567.89), '1,234,567.89');
  assert.equal(formatCalcNumber(0), '0');
});

test('detects inline arithmetic expressions before cursor', () => {
  const m1 = detectInlineMath('Total is 24*15', 'Total is 24*15'.length);
  assert.ok(m1);
  assert.equal(m1.rawResult, '360');
  assert.equal(m1.start, 9);

  const m2 = detectInlineMath('Amount 100+25%=', 'Amount 100+25%='.length);
  assert.ok(m2);
  assert.equal(m2.rawResult, '125');

  const none = detectInlineMath('Order #4821', 'Order #4821'.length);
  assert.equal(none, null);
});
