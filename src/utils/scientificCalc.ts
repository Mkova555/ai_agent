export type AngleMode = 'deg' | 'rad';

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenize(expr: string): Token[] {
  const cleaned = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/,/g, '.');

  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let seenDot = false;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === '.') {
          if (seenDot) throw new Error('Neispravan decimalni broj.');
          seenDot = true;
        }
        numStr += cleaned[i++];
      }
      // Scientific notation e.g. 1e-6 or 4.7e3
      if (
        i < cleaned.length &&
        (cleaned[i] === 'e' || cleaned[i] === 'E')
      ) {
        const nextChar = cleaned[i + 1];
        const nextNext = cleaned[i + 2];
        if (
          (nextChar && /[0-9]/.test(nextChar)) ||
          ((nextChar === '+' || nextChar === '-') &&
            nextNext &&
            /[0-9]/.test(nextNext))
        ) {
          numStr += cleaned[i++];
          if (cleaned[i] === '+' || cleaned[i] === '-') {
            numStr += cleaned[i++];
          }
          while (i < cleaned.length && /[0-9]/.test(cleaned[i])) {
            numStr += cleaned[i++];
          }
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error('Neispravan broj.');
      tokens.push({ type: 'num', value });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < cleaned.length && /[a-zA-Z0-9_]/.test(cleaned[i])) {
        ident += cleaned[i++];
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Nepoznat znak: ${ch}`);
  }

  return tokens;
}

export function evaluateMathExpression(
  expression: string,
  angleMode: AngleMode = 'deg'
): number {
  const tokens = tokenize(expression);
  if (tokens.length === 0) throw new Error('Prazan izraz.');

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const toRadians = (v: number) => (angleMode === 'deg' ? (v * Math.PI) / 180 : v);
  const fromRadians = (v: number) => (angleMode === 'deg' ? (v * 180) / Math.PI : v);

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parsePower();
      if (op === '/' && right === 0) {
        throw new Error('Dijeljenje s nulom nije dopušteno.');
      }
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume();
      const exponent = parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op') {
      const op = (peek() as { type: 'op'; value: string }).value;
      if (op === '+' || op === '-') {
        consume();
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Nedovršen izraz.');

    if (tok.type === 'num') {
      consume();
      return tok.value;
    }

    if (tok.type === 'ident') {
      consume();
      if (tok.value === 'pi') return Math.PI;
      if (tok.value === 'e') return Math.E;

      if (peek()?.type === 'lparen') {
        consume();
        const arg = parseExpression();
        if (peek()?.type !== 'rparen') {
          throw new Error('Nedostaje zatvorena zagrada.');
        }
        consume();
        switch (tok.value) {
          case 'sin':
            return Math.sin(toRadians(arg));
          case 'cos':
            return Math.cos(toRadians(arg));
          case 'tan':
            return Math.tan(toRadians(arg));
          case 'asin':
            return fromRadians(Math.asin(arg));
          case 'acos':
            return fromRadians(Math.acos(arg));
          case 'atan':
            return fromRadians(Math.atan(arg));
          case 'sqrt':
            if (arg < 0) throw new Error('Korijen negativnog broja.');
            return Math.sqrt(arg);
          case 'log':
          case 'log10':
            if (arg <= 0) throw new Error('Logaritam za broj <= 0 ne postoji.');
            return Math.log10(arg);
          case 'ln':
            if (arg <= 0) throw new Error('Prirodni logaritam za broj <= 0 ne postoji.');
            return Math.log(arg);
          case 'exp':
            return Math.exp(arg);
          case 'abs':
            return Math.abs(arg);
          case 'inv':
            if (arg === 0) throw new Error('Dijeljenje s nulom.');
            return 1 / arg;
          default:
            throw new Error(`Nepoznata funkcija: ${tok.value}`);
        }
      }
      throw new Error(`Nepoznata konstanta ili funkcija: ${tok.value}`);
    }

    if (tok.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'rparen') {
        throw new Error('Nedostaje zatvorena zagrada.');
      }
      consume();
      return val;
    }

    throw new Error('Neispravan izraz.');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Neočekivani znakovi na kraju izraza.');
  }
  if (!Number.isFinite(result)) {
    throw new Error('Rezultat je izvan raspona.');
  }
  return result;
}

export function formatCalcNumber(value: number): string {
  if (Math.abs(value) < 1e-12 && value !== 0) {
    return value.toExponential(6);
  }
  if (Math.abs(value) >= 1e9 || (Math.abs(value) > 0 && Math.abs(value) < 1e-4)) {
    return value.toExponential(6);
  }
  const rounded = Number(value.toPrecision(12));
  return String(rounded);
}

export function formatWithEngineeringPrefix(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  const prefixes = [
    { exp: 9, sym: 'G' },
    { exp: 6, sym: 'M' },
    { exp: 3, sym: 'k' },
    { exp: 0, sym: '' },
    { exp: -3, sym: 'm' },
    { exp: -6, sym: 'µ' },
    { exp: -9, sym: 'n' },
    { exp: -12, sym: 'p' },
  ];
  const abs = Math.abs(value);
  for (const p of prefixes) {
    const scale = Math.pow(10, p.exp);
    if (abs >= scale) {
      const scaled = value / scale;
      return `${Number(scaled.toPrecision(4))} ${p.sym}`.trim();
    }
  }
  return value.toExponential(3);
}
