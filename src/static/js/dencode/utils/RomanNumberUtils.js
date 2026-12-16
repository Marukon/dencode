import Decimal from 'decimal.js';

const MIN_ROMAN_NUMBER = 1;
const MAX_ROMAN_NUMBER = 3999;
const MAX_ROMAN_INPUT_LENGTH = 64;
const MAX_ROMAN_LENGTH = 15;

const ROMAN_SYMBOLS = [
  { value: 1000, symbols: ['M', 'm', 'Ⅿ', 'ⅿ'] },
  { value: 900, symbols: ['CM', 'cm', 'ⅭⅯ', 'ⅽⅿ'] },
  { value: 500, symbols: ['D', 'd', 'Ⅾ', 'ⅾ'] },
  { value: 400, symbols: ['CD', 'cd', 'ⅭⅮ', 'ⅽⅾ'] },
  { value: 100, symbols: ['C', 'c', 'Ⅽ', 'ⅽ'] },
  { value: 90, symbols: ['XC', 'xc', 'ⅩⅭ', 'ⅹⅽ'] },
  { value: 50, symbols: ['L', 'l', 'Ⅼ', 'ⅼ'] },
  { value: 40, symbols: ['XL', 'xl', 'ⅩⅬ', 'ⅹⅼ'] },
  { value: 10, symbols: ['X', 'x', 'Ⅹ', 'ⅹ'] },
  { value: 9, symbols: ['IX', 'ix', 'ⅠⅩ', 'ⅰⅹ'] },
  { value: 5, symbols: ['V', 'v', 'Ⅴ', 'ⅴ'] },
  { value: 4, symbols: ['IV', 'iv', 'ⅠⅤ', 'ⅰⅴ'] },
  { value: 1, symbols: ['I', 'i', 'Ⅰ', 'ⅰ'] },
];

const ROMAN_COMPOSITE_SYMBOLS = [
  { value: 12, symbols: ['Ⅻ', 'ⅻ'] },
  { value: 11, symbols: ['Ⅺ', 'ⅺ'] },
  { value: 9, symbols: ['Ⅸ', 'ⅸ'] },
  { value: 8, symbols: ['Ⅷ', 'ⅷ'] },
  { value: 7, symbols: ['Ⅶ', 'ⅶ'] },
  { value: 6, symbols: ['Ⅵ', 'ⅵ'] },
  { value: 4, symbols: ['Ⅳ', 'ⅳ'] },
  { value: 3, symbols: ['Ⅲ', 'ⅲ'] },
  { value: 2, symbols: ['Ⅱ', 'ⅱ'] },
];

function findSymbol(roman, idx, symbols) {
  for (const symbol of symbols) {
    for (const s of symbol.symbols) {
      if (roman.startsWith(s, idx)) {
        return symbol;
      }
    }
  }
  return null;
}

export function toRomanNum(num) {
  if (num === null || num === undefined) {
    return null;
  }
  const d = num instanceof Decimal ? num : new Decimal(num);
  if (!d.isInteger()) {
    throw new Error('Roman numerals support only integers from 1 to 3999.');
  }
  const val = d.toNumber();
  if (!Number.isSafeInteger(val) || val < MIN_ROMAN_NUMBER || val > MAX_ROMAN_NUMBER) {
    throw new Error('Roman numerals support only 1 to 3999.');
  }
  let rem = val;
  let sb = '';
  for (const rs of ROMAN_SYMBOLS) {
    while (rs.value <= rem) {
      sb += rs.symbols[0];
      rem -= rs.value;
    }
  }
  return sb;
}

export function parseRomanNum(roman) {
  if (roman === null || roman === undefined) {
    return null;
  }
  if (roman.length > MAX_ROMAN_INPUT_LENGTH) {
    throw new Error('Roman numeral is too long.');
  }

  const trimmed = roman.trim();
  if (trimmed.length === 0) {
    throw new Error('Empty roman numeral.');
  }
  if (trimmed.length > MAX_ROMAN_LENGTH) {
    throw new Error('Roman numeral is too long.');
  }

  if (trimmed.length === 1) {
    const comp = findSymbol(trimmed, 0, ROMAN_COMPOSITE_SYMBOLS);
    if (comp !== null) {
      return new Decimal(comp.value);
    }
  }

  let val = 0;
  let idx = 0;
  let canonical = '';
  while (idx < trimmed.length) {
    const sym = findSymbol(trimmed, idx, ROMAN_SYMBOLS);
    if (sym === null) {
      throw new Error(`Unsupported roman numeral: ${roman}`);
    }
    val += sym.value;
    idx += sym.symbols[0].length;
    canonical += sym.symbols[0];
  }

  if (canonical !== toRomanNum(val)) {
    throw new Error(`Non-standard roman numeral: ${roman}`);
  }

  return new Decimal(val);
}
