// Bounded arithmetic parser: no eval, variables, arbitrary functions or symbolic proofs.
export function arithmetic(input: string): number | null {
  if (input.length > 250) return null;
  let s = input
    .replace(/\s+/g, '')
    .replace(/−/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/\\pi/g, 'pi')
    .replace(/\\times|\\cdot/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\left|\\right/g, '')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  // Expand innermost TeX fractions and radicals without executing input.
  for (let i = 0; i < 24; i++) {
    const next = s
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))')
      .replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)')
      .replace(/\^\{([^{}]+)\}/g, '^($1)');
    if (next === s) break;
    s = next;
  }
  s = s.replace(/√/g, 'sqrt').replace(/sqrt(?=\d)(\d+(?:\.\d+)?)/g, 'sqrt($1)');
  const tokens = s.match(/(?:\d+(?:\.\d*)?|\.\d+)|sqrt|pi|[()+\-*/^]/g) ?? [];
  if (tokens.join('') !== s || !tokens.length || tokens.length > 180) return null;
  let p = 0,
    depth = 0;
  const take = (t: string) => (tokens[p] === t ? (p++, true) : false);
  function checked(n: number) {
    if (!Number.isFinite(n) || (Number.isInteger(n) && !Number.isSafeInteger(n)))
      throw Error('range');
    return n;
  }
  function atom(): number {
    if (++depth > 40) throw Error('depth');
    let v: number;
    if (take('(')) {
      v = expr();
      if (!take(')')) throw Error('paren');
    } else if (take('sqrt')) {
      if (!take('(')) throw Error('sqrt');
      v = Math.sqrt(expr());
      if (!take(')')) throw Error('paren');
    } else if (take('pi')) v = Math.PI;
    else {
      const t = tokens[p++];
      if (!t || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)) throw Error('number');
      v = Number(t);
    }
    depth--;
    return checked(v);
  }
  function power(): number {
    const v = atom();
    return take('^') ? checked(Math.pow(v, unary())) : v;
  }
  function unary(): number {
    if (take('+')) return unary();
    if (take('-')) return -unary();
    return power();
  }
  function term(): number {
    let v = unary();
    for (;;) {
      if (take('*')) v *= unary();
      else if (take('/')) {
        v /= unary();
        if (['(', 'sqrt', 'pi'].includes(tokens[p] ?? '')) throw Error('ambiguous division');
      } else if (['(', 'sqrt', 'pi'].includes(tokens[p] ?? '')) v *= unary();
      else break;
      checked(v);
    }
    return v;
  }
  // Add ordinary decimal operands as scaled integers when both round-trip exactly.
  // This keeps 0.1 + 0.2 - 0.3 at zero without treating tiny literals as zero.
  function add(a: number, b: number) {
    if (Number.isInteger(a) && Number.isInteger(b)) return a + b;
    const places = Math.max(...[a, b].map((n) => String(n).split('.')[1]?.length ?? 0));
    if (places > 15) return a + b;
    const scale = 10 ** places;
    const x = Math.round(a * scale),
      y = Math.round(b * scale);
    if ([x, y, x + y].every(Number.isSafeInteger) && x / scale === a && y / scale === b)
      return (x + y) / scale;
    return a + b;
  }
  function expr(): number {
    let v = term();
    for (;;) {
      if (take('+')) v = add(v, term());
      else if (take('-')) v = add(v, -term());
      else return v;
      checked(v);
    }
  }
  try {
    const v = expr();
    return p === tokens.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
export function numericEqual(x: number, y: number) {
  if (Number.isInteger(x) && Number.isInteger(y)) return x === y;
  return (
    Math.abs(x - y) <= Math.min(1e-10, 16 * Number.EPSILON * Math.max(Math.abs(x), Math.abs(y)))
  );
}
export function equivalent(a: string, b: string): boolean {
  const x = arithmetic(a),
    y = arithmetic(b);
  return x !== null && y !== null && numericEqual(x, y);
}
