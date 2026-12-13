// unit-safe core: dimensional-analysis quantities.
// Every quantity carries a value in SI base units plus a dimension vector.
// Incompatible addition/subtraction/comparison is refused, never guessed.
// Runs in the browser and in Node (>=18) as an ES module. No dependencies.
//
// Dimension vector order: [length, mass, time, current, temperature, amount, luminous, data]
// Data (bytes) is its own dimension so bytes can never be added to metres.

export const DIM_NAMES = ['length', 'mass', 'time', 'current', 'temperature', 'amount', 'luminous intensity', 'data'];
const BASE_SYMBOLS = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd', 'B'];
const NDIM = 8;

const dims = (...v) => { const d = new Array(NDIM).fill(0); v.forEach((x, i) => { d[i] = x; }); return d; };
export const dimsEqual = (a, b) => a.every((x, i) => x === b[i]);
const dimsAdd = (a, b) => a.map((x, i) => x + b[i]);
const dimsSub = (a, b) => a.map((x, i) => x - b[i]);
const dimsScale = (a, k) => a.map((x) => x * k);

export function describeDims(d) {
  if (d.every((x) => x === 0)) return 'dimensionless';
  const parts = [];
  d.forEach((exp, i) => { if (exp !== 0) parts.push(exp === 1 ? DIM_NAMES[i] : `${DIM_NAMES[i]}^${exp}`); });
  return parts.join(' · ');
}

export class DimensionError extends Error {
  constructor(message) { super(message); this.name = 'DimensionError'; }
}
export class ParseError extends Error {
  constructor(message) { super(message); this.name = 'ParseError'; }
}

// factor: multiply a value in this unit by `factor` to get SI base value.
// offset: only for affine temperature scales (valueSI = (value + offset) * factor).
// Factors are exact definitions where they exist (NIST SP 811).
const U = (symbol, name, factor, d, aliases = [], offset = 0) => ({ symbol, name, factor, dims: d, aliases, offset });

const L = dims(1), M = dims(0, 1), T = dims(0, 0, 1), I = dims(0, 0, 0, 1),
  TH = dims(0, 0, 0, 0, 1), N = dims(0, 0, 0, 0, 0, 1), J = dims(0, 0, 0, 0, 0, 0, 1),
  DATA = dims(0, 0, 0, 0, 0, 0, 0, 1), NONE = dims();

export const UNITS = [
  // length (SI base: metre)
  U('m', 'metre', 1, L, ['metre', 'metres', 'meter', 'meters']),
  U('km', 'kilometre', 1000, L, ['kilometre', 'kilometres', 'kilometer', 'kilometers']),
  U('cm', 'centimetre', 0.01, L, ['centimetre', 'centimetres', 'centimeter', 'centimeters']),
  U('mm', 'millimetre', 0.001, L, ['millimetre', 'millimetres', 'millimeter', 'millimeters']),
  U('um', 'micrometre', 1e-6, L, ['µm', 'micrometre', 'micrometer', 'micron', 'microns']),
  U('nm', 'nanometre', 1e-9, L, ['nanometre', 'nanometer']),
  U('in', 'inch', 0.0254, L, ['inch', 'inches']),
  U('ft', 'foot', 0.3048, L, ['foot', 'feet']),
  U('yd', 'yard', 0.9144, L, ['yard', 'yards']),
  U('mi', 'mile', 1609.344, L, ['mile', 'miles']),
  U('nmi', 'nautical mile', 1852, L, ['nauticalmile']),
  // mass (SI base: kilogram)
  U('kg', 'kilogram', 1, M, ['kilogram', 'kilograms', 'kilo', 'kilos']),
  U('g', 'gram', 0.001, M, ['gram', 'grams', 'gramme']),
  U('mg', 'milligram', 1e-6, M, ['milligram', 'milligrams']),
  U('t', 'tonne', 1000, M, ['tonne', 'tonnes', 'metricton']),
  U('lb', 'pound', 0.45359237, M, ['pound', 'pounds', 'lbs']),
  U('oz', 'ounce', 0.028349523125, M, ['ounce', 'ounces']),
  U('q', 'quintal', 100, M, ['quintal', 'quintals']),
  // time (SI base: second)
  U('s', 'second', 1, T, ['sec', 'second', 'seconds']),
  U('ms', 'millisecond', 0.001, T, ['millisecond', 'milliseconds']),
  U('min', 'minute', 60, T, ['minute', 'minutes']),
  U('h', 'hour', 3600, T, ['hr', 'hrs', 'hour', 'hours']),
  U('day', 'day', 86400, T, ['days']),
  U('week', 'week', 604800, T, ['weeks']),
  U('yr', 'year (Julian)', 31557600, T, ['year', 'years']),
  // area / volume
  U('ha', 'hectare', 10000, dims(2), ['hectare', 'hectares']),
  U('acre', 'acre', 4046.8564224, dims(2), ['acres']),
  U('L', 'litre', 0.001, dims(3), ['litre', 'litres', 'liter', 'liters', 'l']),
  U('mL', 'millilitre', 1e-6, dims(3), ['ml', 'millilitre', 'milliliter']),
  U('gal', 'US gallon', 0.003785411784, dims(3), ['gallon', 'gallons']),
  // speed
  U('knot', 'knot', 1852 / 3600, dims(1, 0, -1), ['knots', 'kn']),
  // force (newton = kg·m/s²)
  U('N', 'newton', 1, dims(1, 1, -2), ['newton', 'newtons']),
  U('kN', 'kilonewton', 1000, dims(1, 1, -2), ['kilonewton']),
  U('lbf', 'pound-force', 4.4482216152605, dims(1, 1, -2), ['poundforce']),
  U('dyn', 'dyne', 1e-5, dims(1, 1, -2), ['dyne', 'dynes']),
  U('kgf', 'kilogram-force', 9.80665, dims(1, 1, -2), ['kilogramforce']),
  // energy (joule = kg·m²/s²)
  U('J', 'joule', 1, dims(2, 1, -2), ['joule', 'joules']),
  U('kJ', 'kilojoule', 1000, dims(2, 1, -2), ['kilojoule']),
  U('cal', 'calorie', 4.184, dims(2, 1, -2), ['calorie', 'calories']),
  U('kcal', 'kilocalorie', 4184, dims(2, 1, -2), ['kilocalorie']),
  U('kWh', 'kilowatt-hour', 3.6e6, dims(2, 1, -2), ['kilowatthour']),
  U('eV', 'electronvolt', 1.602176634e-19, dims(2, 1, -2), ['electronvolt']),
  U('BTU', 'British thermal unit', 1055.05585262, dims(2, 1, -2), ['btu']),
  // power (watt = kg·m²/s³)
  U('W', 'watt', 1, dims(2, 1, -3), ['watt', 'watts']),
  U('kW', 'kilowatt', 1000, dims(2, 1, -3), ['kilowatt']),
  U('MW', 'megawatt', 1e6, dims(2, 1, -3), ['megawatt']),
  U('hp', 'horsepower (mechanical)', 745.6998715822702, dims(2, 1, -3), ['horsepower']),
  // pressure (pascal = kg/(m·s²))
  U('Pa', 'pascal', 1, dims(-1, 1, -2), ['pascal', 'pascals']),
  U('kPa', 'kilopascal', 1000, dims(-1, 1, -2), ['kilopascal']),
  U('bar', 'bar', 1e5, dims(-1, 1, -2), ['bars']),
  U('atm', 'standard atmosphere', 101325, dims(-1, 1, -2), ['atmosphere', 'atmospheres']),
  U('psi', 'pound per square inch', 6894.757293168, dims(-1, 1, -2), []),
  U('mmHg', 'millimetre of mercury', 133.322387415, dims(-1, 1, -2), []),
  // electrical
  U('A', 'ampere', 1, I, ['ampere', 'amperes', 'amp', 'amps']),
  U('mA', 'milliampere', 0.001, I, ['milliampere']),
  U('C', 'coulomb', 1, dims(0, 0, 1, 1), ['coulomb', 'coulombs']),
  U('V', 'volt', 1, dims(2, 1, -3, -1), ['volt', 'volts']),
  U('mV', 'millivolt', 0.001, dims(2, 1, -3, -1), ['millivolt']),
  U('kV', 'kilovolt', 1000, dims(2, 1, -3, -1), ['kilovolt']),
  U('ohm', 'ohm', 1, dims(2, 1, -3, -2), ['Ω', 'ohms']),
  U('Hz', 'hertz', 1, dims(0, 0, -1), ['hertz']),
  U('kHz', 'kilohertz', 1000, dims(0, 0, -1), ['kilohertz']),
  U('MHz', 'megahertz', 1e6, dims(0, 0, -1), ['megahertz']),
  U('GHz', 'gigahertz', 1e9, dims(0, 0, -1), ['gigahertz']),
  U('F', 'farad', 1, dims(-2, -1, 4, 2), ['farad', 'farads']),
  U('H', 'henry', 1, dims(2, 1, -2, -2), ['henry', 'henries']),
  // temperature (affine scales handled with offset)
  U('K', 'kelvin', 1, TH, ['kelvin']),
  U('degC', 'degree Celsius', 1, TH, ['°C', 'celsius'], 273.15),
  U('degF', 'degree Fahrenheit', 5 / 9, TH, ['°F', 'fahrenheit'], 459.67),
  // amount / luminous
  U('mol', 'mole', 1, N, ['mole', 'moles']),
  U('cd', 'candela', 1, J, ['candela']),
  U('lm', 'lumen', 1, J, ['lumen', 'lumens']),
  // data (own dimension)
  U('B', 'byte', 1, DATA, ['byte', 'bytes']),
  U('KB', 'kilobyte (1000 B)', 1000, DATA, ['kilobyte']),
  U('MB', 'megabyte (1000² B)', 1e6, DATA, ['megabyte']),
  U('GB', 'gigabyte (1000³ B)', 1e9, DATA, ['gigabyte']),
  U('TB', 'terabyte (1000⁴ B)', 1e12, DATA, ['terabyte']),
  U('KiB', 'kibibyte (1024 B)', 1024, DATA, ['kibibyte']),
  U('MiB', 'mebibyte (1024² B)', 1048576, DATA, ['mebibyte']),
  U('GiB', 'gibibyte (1024³ B)', 1073741824, DATA, ['gibibyte']),
  U('bit', 'bit', 0.125, DATA, ['bits']),
  // dimensionless
  U('rad', 'radian', 1, NONE, ['radian', 'radians']),
  U('deg', 'degree (angle)', Math.PI / 180, NONE, ['°', 'degree', 'degrees']),
  U('percent', 'percent', 0.01, NONE, ['%']),
  U('ppm', 'parts per million', 1e-6, NONE, []),
];

const BY_NAME = new Map();
for (const u of UNITS) {
  BY_NAME.set(u.symbol, u);
  for (const a of u.aliases) if (!BY_NAME.has(a)) BY_NAME.set(a, u);
}
export const lookupUnit = (name) => BY_NAME.get(name) || null;

// Derived SI names for display, keyed by dimension vector.
const DERIVED = new Map([
  ['1,1,-2,0,0,0,0,0', 'N'], ['2,1,-2,0,0,0,0,0', 'J'], ['2,1,-3,0,0,0,0,0', 'W'],
  ['-1,1,-2,0,0,0,0,0', 'Pa'], ['0,0,-1,0,0,0,0,0', 'Hz'], ['0,0,1,1,0,0,0,0', 'C'],
  ['2,1,-3,-1,0,0,0,0', 'V'], ['2,1,-3,-2,0,0,0,0', 'ohm'],
  ['1,0,-1,0,0,0,0,0', 'm/s'], ['1,0,-2,0,0,0,0,0', 'm/s^2'],
  ['2,0,0,0,0,0,0,0', 'm^2'], ['3,0,0,0,0,0,0,0', 'm^3'],
  ['-3,1,0,0,0,0,0,0', 'kg/m^3'], ['1,1,-1,0,0,0,0,0', 'N·s'],
]);

export class Quantity {
  constructor(valueSI, dimsVec, displayUnit = null) {
    this.valueSI = valueSI; this.dims = dimsVec; this.displayUnit = displayUnit;
  }
  get isDimensionless() { return this.dims.every((x) => x === 0); }
  #checkCompatible(other, verb) {
    if (!dimsEqual(this.dims, other.dims)) {
      throw new DimensionError(
        `Cannot ${verb} ${describeDims(this.dims)} and ${describeDims(other.dims)} — dimensions must match.`);
    }
  }
  add(other) { this.#checkCompatible(other, 'add'); return new Quantity(this.valueSI + other.valueSI, this.dims, this.displayUnit); }
  sub(other) { this.#checkCompatible(other, 'subtract'); return new Quantity(this.valueSI - other.valueSI, this.dims, this.displayUnit); }
  mul(other) { return new Quantity(this.valueSI * other.valueSI, dimsAdd(this.dims, other.dims)); }
  div(other) {
    if (other.valueSI === 0) throw new DimensionError('Division by zero.');
    return new Quantity(this.valueSI / other.valueSI, dimsSub(this.dims, other.dims));
  }
  pow(k) {
    if (!Number.isFinite(k)) throw new DimensionError('Exponent must be a finite number.');
    return new Quantity(Math.pow(this.valueSI, k), dimsScale(this.dims, k));
  }
  sqrt() {
    if (this.valueSI < 0) throw new DimensionError('Square root of a negative quantity.');
    return this.pow(0.5);
  }
  neg() { return new Quantity(-this.valueSI, this.dims, this.displayUnit); }
  compare(other) { // -1 | 0 | 1, refuses incompatible dimensions
    this.#checkCompatible(other, 'compare');
    const d = this.valueSI - other.valueSI;
    const tol = 1e-12 * Math.max(1, Math.abs(this.valueSI), Math.abs(other.valueSI));
    return Math.abs(d) <= tol ? 0 : (d > 0 ? 1 : -1);
  }
  // Convert to a target unit expression result {factor, dims, offset, label}.
  to(target) {
    if (!dimsEqual(this.dims, target.dims)) {
      throw new DimensionError(
        `Cannot convert ${describeDims(this.dims)} to ${target.label} (${describeDims(target.dims)}).`);
    }
    const value = this.valueSI / target.factor - (target.offset || 0);
    return { value, unit: target.label, dims: this.dims };
  }
  format() {
    if (this.displayUnit) {
      const { value, unit } = this.to(this.displayUnit);
      return `${fmtNum(value)} ${unit}`.trim();
    }
    const derived = DERIVED.get(this.dims.join(','));
    if (derived) return `${fmtNum(this.valueSI)} ${derived}`;
    if (this.isDimensionless) return fmtNum(this.valueSI);
    const num = [], den = [];
    this.dims.forEach((exp, i) => {
      if (exp > 0) num.push(exp === 1 ? BASE_SYMBOLS[i] : `${BASE_SYMBOLS[i]}^${exp}`);
      if (exp < 0) den.push(exp === -1 ? BASE_SYMBOLS[i] : `${BASE_SYMBOLS[i]}^${-exp}`);
    });
    const unit = (num.join('·') || '1') + (den.length ? `/${den.join('·')}` : '');
    return `${fmtNum(this.valueSI)} ${unit}`;
  }
}

export function fmtNum(x) {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e-4 && ax < 1e7) return String(parseFloat(x.toPrecision(10)));
  return x.toExponential(6).replace(/\.?0+e/, 'e');
}

// ---------- Parser (recursive descent, no eval) ----------
// Grammar:
//   input      := comparison (('to'|'in'|'->') unitExpr)?
//   comparison := expr (('>'|'<'|'>='|'<='|'=='|'!=') expr)?
//   expr       := term (('+'|'-') term)*
//   term       := factor (('*'|'/'|implicit) factor)*
//   factor     := ('-'|'+') factor | primary ('^' number)?
//   primary    := number unitExpr? | '(' expr ')' | ('sqrt'|'abs') '(' expr ')'
//   unitExpr   := unit ('^' int)? (('*'|'/') unit ('^' int)?)*   -- only when a unit follows

const TOKEN_RE = /\s*(?:(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-zµΩ°%]+)|(\*\*|->|>=|<=|==|!=|[+\-*/^()<>]))/y;

function tokenize(input) {
  const tokens = []; let pos = 0;
  while (pos < input.length) {
    if (/^\s+$/.test(input.slice(pos))) break;
    TOKEN_RE.lastIndex = pos;
    const m = TOKEN_RE.exec(input);
    if (!m || m.index !== pos) throw new ParseError(`Unexpected character at position ${pos + 1}: "${input[pos]}"`);
    pos = TOKEN_RE.lastIndex;
    if (m[1] !== undefined) tokens.push({ type: 'num', value: parseFloat(m[1]) });
    else if (m[2] !== undefined) tokens.push({ type: 'word', value: m[2] });
    else tokens.push({ type: 'op', value: m[3] === '**' ? '^' : m[3] });
  }
  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

class Parser {
  constructor(tokens) { this.tokens = tokens; this.i = 0; }
  peek(k = 0) { return this.tokens[Math.min(this.i + k, this.tokens.length - 1)]; }
  next() { return this.tokens[this.i++]; }
  expectOp(op) {
    const t = this.next();
    if (t.type !== 'op' || t.value !== op) throw new ParseError(`Expected "${op}".`);
  }
  isOp(...ops) { const t = this.peek(); return t.type === 'op' && ops.includes(t.value); }

  // Parse a unit expression starting at a unit word. Returns {factor, dims, offset, label} or null.
  tryUnitExpr() {
    const first = this.peek();
    if (first.type !== 'word' || !lookupUnit(first.value)) return null;
    let factor = 1, d = dims(), offset = 0, single = true;
    const labelParts = [];
    let sign = 1;
    for (;;) {
      const word = this.next().value;
      const unit = lookupUnit(word);
      let exp = 1;
      if (this.isOp('^')) {
        this.next();
        let neg = false;
        if (this.isOp('-')) { this.next(); neg = true; }
        const e = this.next();
        if (e.type !== 'num' || !Number.isInteger(e.value)) throw new ParseError('Unit exponent must be an integer, e.g. m^2.');
        exp = (neg ? -1 : 1) * e.value;
      }
      const totalExp = sign * exp;
      factor *= Math.pow(unit.factor, totalExp);
      d = dimsAdd(d, dimsScale(unit.dims, totalExp));
      if (unit.offset) {
        if (!single || totalExp !== 1) throw new ParseError(`${unit.symbol} is an affine scale; use it on its own, e.g. "20 degC to degF".`);
        offset = unit.offset;
      }
      labelParts.push((sign < 0 ? '/' : (labelParts.length ? '·' : '')) + unit.symbol + (exp !== 1 ? `^${exp}` : ''));
      // Continue only if * or / is followed by another unit word.
      if (this.isOp('*', '/')) {
        const after = this.peek(1);
        if (after.type === 'word' && lookupUnit(after.value)) {
          sign = this.next().value === '/' ? -1 : 1;
          single = false;
          continue;
        }
      }
      break;
    }
    return { factor, dims: d, offset, label: labelParts.join('') };
  }

  primary() {
    const t = this.peek();
    if (t.type === 'num') {
      this.next();
      const unit = this.tryUnitExpr();
      if (!unit) return new Quantity(t.value, dims());
      const valueSI = (t.value + (unit.offset || 0)) * unit.factor;
      return new Quantity(valueSI, unit.dims, unit);
    }
    if (t.type === 'word' && (t.value === 'sqrt' || t.value === 'abs')) {
      const fn = this.next().value;
      this.expectOp('(');
      const q = this.expr();
      this.expectOp(')');
      return fn === 'sqrt' ? q.sqrt() : new Quantity(Math.abs(q.valueSI), q.dims, q.displayUnit);
    }
    if (this.isOp('(')) {
      this.next();
      const q = this.expr();
      this.expectOp(')');
      return q;
    }
    if (t.type === 'word') {
      const unit = this.tryUnitExpr();
      if (unit) return new Quantity((1 + (unit.offset || 0)) * unit.factor, unit.dims, unit);
      throw new ParseError(`Unknown unit or name: "${t.value}". Check the unit list below.`);
    }
    throw new ParseError(t.type === 'eof' ? 'Expression is incomplete.' : `Unexpected "${t.value}".`);
  }

  factor() {
    if (this.isOp('-')) {
      // Affine scales: -40 degC means (-40 + 273.15) K, not -(40 degC in K).
      const num = this.peek(1), word = this.peek(2);
      const unit = word.type === 'word' ? lookupUnit(word.value) : null;
      if (num.type === 'num' && unit && unit.offset) {
        this.next(); this.next();
        const u = this.tryUnitExpr();
        return new Quantity((-num.value + u.offset) * u.factor, u.dims, u);
      }
      this.next(); return this.factor().neg();
    }
    if (this.isOp('+')) { this.next(); return this.factor(); }
    let q = this.primary();
    if (this.isOp('^')) {
      this.next();
      let neg = false;
      if (this.isOp('-')) { this.next(); neg = true; }
      const e = this.peek();
      if (e.type === 'num') { this.next(); q = q.pow((neg ? -1 : 1) * e.value); }
      else if (this.isOp('(')) { this.next(); const ex = this.expr(); this.expectOp(')'); q = q.pow((neg ? -1 : 1) * ex.valueSI); }
      else throw new ParseError('Expected an exponent after ^.');
    }
    return q;
  }

  term() {
    let q = this.factor();
    for (;;) {
      if (this.isOp('*')) { this.next(); q = q.mul(this.factor()); }
      else if (this.isOp('/')) { this.next(); q = q.div(this.factor()); }
      else if (this.peek().type === 'num' || this.isOp('(')) { q = q.mul(this.factor()); } // implicit, e.g. 2 (3 m)
      else break;
    }
    return q;
  }

  expr() {
    let q = this.term();
    for (;;) {
      if (this.isOp('+')) { this.next(); q = q.add(this.term()); }
      else if (this.isOp('-')) { this.next(); q = q.sub(this.term()); }
      else break;
    }
    return q;
  }
}

// Evaluate an expression string.
// Returns { kind:'quantity', quantity, text } or { kind:'comparison', result, text }.
export function evaluate(input) {
  if (typeof input !== 'string' || !input.trim()) throw new ParseError('Type an expression, e.g. "72 km/h to m/s".');
  const p = new Parser(tokenize(input.trim()));
  const left = p.expr();
  if (p.isOp('>', '<', '>=', '<=', '==', '!=')) {
    const op = p.next().value;
    const right = p.expr();
    const cmp = left.compare(right); // throws DimensionError when incompatible
    const result = { '>': cmp > 0, '<': cmp < 0, '>=': cmp >= 0, '<=': cmp <= 0, '==': cmp === 0, '!=': cmp !== 0 }[op];
    if (p.peek().type !== 'eof') throw new ParseError(`Unexpected "${p.peek().value}" at the end.`);
    return { kind: 'comparison', result, text: `${left.format()} ${op} ${right.format()} → ${result ? 'true' : 'false'}` };
  }
  const t = p.peek();
  if ((t.type === 'word' && (t.value === 'to' || t.value === 'in')) || (t.type === 'op' && t.value === '->')) {
    p.next();
    const target = p.tryUnitExpr();
    if (!target) throw new ParseError('Expected a target unit after "to", e.g. "5 km to mi".');
    if (p.peek().type !== 'eof') throw new ParseError(`Unexpected "${p.peek().value}" at the end.`);
    const conv = left.to(target); // throws DimensionError when incompatible
    return { kind: 'quantity', quantity: new Quantity(left.valueSI, left.dims, target), value: conv.value, unit: conv.unit, text: `${fmtNum(conv.value)} ${conv.unit}` };
  }
  if (p.peek().type !== 'eof') throw new ParseError(`Unexpected "${p.peek().value}" at the end.`);
  return { kind: 'quantity', quantity: left, value: left.valueSI, text: left.format() };
}
