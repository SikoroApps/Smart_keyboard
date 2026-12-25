export interface EvalSuccess {
  ok: true;
  value: number;
  formatted: string;
  rawResult: string;
}

export interface EvalError {
  ok: false;
  error: string;
}

export type EvalResult = EvalSuccess | EvalError;

interface Token {
  type: 'number' | 'op' | 'paren' | 'percent';
  value: string;
}

export function normalizeExpression(input: string): string {
  return input
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replaceAll('–', '-')
    .replaceAll(',', '')
    .replace(/\s+/g, '');
}

function tokenize(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let num = '';
      let dotCount = 0;
      while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
        if (expr[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) return null;
        }
        num += expr[i];
        i += 1;
      }
      if (num === '.') return null;
      tokens.push({ type: 'number', value: num });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i += 1;
      continue;
    }

    if (ch === '%') {
      tokens.push({ type: 'percent', value: ch });
      i += 1;
      continue;
    }

    return null;
  }

  return tokens;
}

export function formatCalcNumber(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  // Eliminate floating-point artifacts like 0.30000000000000004
  const rounded = Number(value.toPrecision(12));
  const abs = Math.abs(rounded);
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-7)) {
    return rounded.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const str = String(rounded);
  const [intPart, decPart] = str.split('.');
  const formattedInt = Number(intPart).toLocaleString('en-US');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function rawCalcNumber(value: number): string {
  if (!Number.isFinite(value)) return '';
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Evaluates a basic arithmetic expression safely without eval/Function.
 * Supports +, -, *, /, parentheses, decimals, unary +/-, and percentage
 * semantics (e.g., 200+10% = 220, 200*10% = 20, 50% = 0.5).
 */
export function evaluateExpression(input: string): EvalResult {
  const normalized = normalizeExpression(input);
  if (!normalized) {
    return { ok: false, error: 'Empty expression' };
  }

  const maybeTokens = tokenize(normalized);
  if (!maybeTokens || maybeTokens.length === 0) {
    return { ok: false, error: 'Invalid expression' };
  }
  const tokenList: Token[] = maybeTokens;

  let pos = 0;

  const peek = () => tokenList[pos];
  const consume = () => tokenList[pos++];

  function parseExpression(): number {
    let left = parseTerm();

    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume().value;
      const rightStartPos = pos;
      let right = parseTerm();

      // Standard calculator % behavior: A + B% => A + (A * B / 100)
      const prevToken = tokenList[pos - 1];
      if (prevToken?.type === 'percent' && pos - rightStartPos === 2) {
        right = left * right;
      }

      left = op === '+' ? left + right : left - right;
    }

    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();

    while (
      peek() &&
      ((peek()!.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) ||
        (peek()!.type === 'paren' && peek()!.value === '('))
    ) {
      const next = peek()!;
      if (next.type === 'paren') {
        // Implicit multiplication: 2(3+4)
        const right = parseUnary();
        left = left * right;
      } else {
        const op = consume().value;
        const right = parseUnary();
        if (op === '/') {
          if (right === 0) {
            throw new Error('Cannot divide by zero');
          }
          left = left / right;
        } else {
          left = left * right;
        }
      }
    }

    return left;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && peek()!.value === '-') {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === 'op' && peek()!.value === '+') {
      consume();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    while (peek()?.type === 'percent') {
      consume();
      value = value / 100;
    }
    return value;
  }

  function parsePrimary(): number {
    const token = peek();
    if (!token) {
      throw new Error('Incomplete expression');
    }

    if (token.type === 'number') {
      consume();
      return Number(token.value);
    }

    if (token.type === 'paren' && token.value === '(') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'paren' || peek()!.value !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return val;
    }

    throw new Error('Unexpected token');
  }

  try {
    const result = parseExpression();
    if (pos !== tokenList.length) {
      return { ok: false, error: 'Invalid syntax' };
    }
    if (!Number.isFinite(result)) {
      return { ok: false, error: 'Result out of range' };
    }
    const clean = Object.is(Number(result.toPrecision(12)), -0) ? 0 : Number(result.toPrecision(12));
    return {
      ok: true,
      value: clean,
      formatted: formatCalcNumber(clean),
      rawResult: rawCalcNumber(clean),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}

export function displayExpression(expr: string): string {
  return expr
    .replaceAll('*', ' × ')
    .replaceAll('/', ' ÷ ')
    .replaceAll('+', ' + ')
    .replaceAll('-', ' − ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface InlineMathMatch {
  expression: string;
  formatted: string;
  rawResult: string;
  start: number;
  end: number;
}

/**
 * Detects an arithmetic expression immediately before the cursor,
 * such as "12*8", "250+15%", or "(19+6)*4=".
 */
export function detectInlineMath(text: string, cursor: number): InlineMathMatch | null {
  const before = text.slice(0, cursor);
  const match = before.match(/([0-9(][0-9+\-*/×÷−.,()% ]{0,48}[0-9)%])=?$/);
  if (!match) return null;

  const fullMatch = match[0];
  const rawExpr = match[1].trim();
  const trailingEquals = fullMatch.endsWith('=');

  // Require at least one operator or percent so plain numbers don't trigger math bar
  if (!/[+\-*/×÷−%]/.test(rawExpr)) return null;
  // Require at least one operator between tokens or trailing %
  if (/^\s*-\d+(\.\d+)?$/.test(rawExpr)) return null;

  // Reject partial strings like "12+" or "12* "
  if (/[+\-*/×÷−(]\s*$/.test(rawExpr)) return null;

  const evaluated = evaluateExpression(rawExpr);
  if (!evaluated.ok) return null;

  const matchStart = cursor - fullMatch.length;
  // Avoid matching mid-word like "item12+3"
  if (matchStart > 0 && /[A-Za-z]/.test(before[matchStart - 1])) return null;

  if (!trailingEquals && evaluated.rawResult === normalizeExpression(rawExpr)) {
    return null;
  }

  return {
    expression: rawExpr,
    formatted: evaluated.formatted,
    rawResult: evaluated.rawResult,
    start: matchStart,
    end: cursor,
  };
}
