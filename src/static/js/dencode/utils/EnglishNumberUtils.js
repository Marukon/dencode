import { BigDec, decimalPrecision, decimalScale, fractionalPart, integerPart, scaleByPowerOfTen } from './BigDec.js';

export const DecimalNotation = Object.freeze({
  POINT: 'POINT',
  FRACTION: 'FRACTION',
});

export const EnglishNumberSystem = Object.freeze({
  CONWAY_WECHSLER: 'CONWAY_WECHSLER',
  CW4EN: 'CW4EN',
});

export const Scale = Object.freeze({
  SHORT_SCALE: 'SHORT_SCALE',
  LONG_SCALE: 'LONG_SCALE',
});

const EN_NUM_DECIMAL_POINT_PATTERN = /^(.+)\s+point\s+(.+)$/;
const EN_NUM_DECIMAL_AND_PATTERN = /^(.+)\s+and\s+([0-9]+)\s*\/\s*([0-9]+)$/;
const EN_NUM_MULTI_ILLI_PATTERN = /(.+?)lli(on$|ard$)?/g;
const EN_NUM_MULTI_ILLI_PART_PATTERN = /^(ni|mi|bi|tri|quadri|quinti|sexti|septi|octi|noni|un|duo|tre(?!centi)(?:s)?|quattuor|quin(?:qua)?|se(?:s(?!centi)|x)?|septe(?:n|m)?|octo|nove(?:n|m)?)?(deci|viginti|trigint(?:a|i)|quadragint(?:a|i)|quinquagint(?:a|i)|sexagint(?:a|i)|septuagint(?:a|i)|octogint(?:a|i)|nonagint(?:a|i))?(centi|ducenti|trecenti|quadringenti|quingenti|sescenti|septingenti|octingenti|nongenti)?$/;

const TEENS = ['Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const ONES = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine '];
const DIGITS_WORD = ['Zero ', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine '];

function appendIlliPart(n, system) {
  let sb = '';
  const n1 = n % 10;

  if (n < 10) {
    switch (n1) {
      case 0: sb += 'n'; break;
      case 1: sb += 'm'; break;
      case 2: sb += 'b'; break;
      case 3: sb += 'tr'; break;
      case 4: sb += 'quadr'; break;
      case 5: sb += 'quint'; break;
      case 6: sb += 'sext'; break;
      case 7: sb += 'sept'; break;
      case 8: sb += 'oct'; break;
      case 9: sb += 'non'; break;
    }
  } else {
    const n2 = Math.floor(n / 10) % 10;
    const n3 = Math.floor(n / 100);

    if (system === EnglishNumberSystem.CONWAY_WECHSLER) {
      switch (n1) {
        case 0: break;
        case 1: sb += 'un'; break;
        case 2: sb += 'duo'; break;
        case 3:
          sb += 'tre';
          if (n2 === 0) {
            if ((3 <= n3 && n3 <= 5) || n3 === 1 || n3 === 8) sb += 's';
          } else {
            if ((2 <= n2 && n2 <= 5) || n2 === 8) sb += 's';
          }
          break;
        case 4: sb += 'quattuor'; break;
        case 5: sb += 'quin'; break;
        case 6:
          sb += 'se';
          if (n2 === 0) {
            if (3 <= n3 && n3 <= 5) sb += 's';
            else if (n3 === 1 || n3 === 8) sb += 'x';
          } else {
            if (2 <= n2 && n2 <= 5) sb += 's';
            else if (n2 === 8) sb += 'x';
          }
          break;
        case 7:
          sb += 'septe';
          if (n2 === 0) {
            if (1 <= n3 && n3 <= 7) sb += 'n';
            else if (n3 === 8) sb += 'm';
          } else {
            if (n2 === 1 || (3 <= n2 && n2 <= 7)) sb += 'n';
            else if (n2 === 2 || n2 === 8) sb += 'm';
          }
          break;
        case 8: sb += 'octo'; break;
        case 9:
          sb += 'nove';
          if (n2 === 0) {
            if (1 <= n3 && n3 <= 7) sb += 'n';
            else if (n3 === 8) sb += 'm';
          } else {
            if (n2 === 1 || (3 <= n2 && n2 <= 7)) sb += 'n';
            else if (n2 === 2 || n2 === 8) sb += 'm';
          }
          break;
      }
    } else {
      switch (n1) {
        case 0: break;
        case 1: sb += 'un'; break;
        case 2: sb += 'duo'; break;
        case 3:
          sb += 'tre';
          if (n2 === 0 && n3 === 1) sb += 's';
          break;
        case 4: sb += 'quattuor'; break;
        case 5: sb += 'quin'; break;
        case 6: sb += 'sex'; break;
        case 7: sb += 'septen'; break;
        case 8: sb += 'octo'; break;
        case 9: sb += 'novem'; break;
      }
    }

    switch (n2) {
      case 0: break;
      case 1: sb += n3 === 0 ? 'dec' : 'deci'; break;
      case 2: sb += n3 === 0 ? 'vigint' : 'viginti'; break;
      case 3: sb += n3 === 0 ? 'trigint' : 'triginta'; break;
      case 4: sb += n3 === 0 ? 'quadragint' : 'quadraginta'; break;
      case 5: sb += n3 === 0 ? 'quinquagint' : 'quinquaginta'; break;
      case 6: sb += n3 === 0 ? 'sexagint' : 'sexaginta'; break;
      case 7: sb += n3 === 0 ? 'septuagint' : 'septuaginta'; break;
      case 8: sb += n3 === 0 ? 'octogint' : 'octoginta'; break;
      case 9: sb += n3 === 0 ? 'nonagint' : 'nonaginta'; break;
    }

    switch (n3) {
      case 0: break;
      case 1: sb += 'cent'; break;
      case 2: sb += 'ducent'; break;
      case 3: sb += 'trecent'; break;
      case 4: sb += 'quadringent'; break;
      case 5: sb += 'quingent'; break;
      case 6: sb += 'sescent'; break;
      case 7: sb += 'septingent'; break;
      case 8: sb += 'octingent'; break;
      case 9: sb += 'nongent'; break;
    }
  }

  return sb + 'illi';
}

function buildIlli(n, system, illiard) {
  let part = '';
  if (n <= 999) {
    part = appendIlliPart(n, system);
  } else {
    let num = n;
    do {
      part = appendIlliPart(num % 1000, system) + part;
      num = Math.floor(num / 1000);
    } while (num !== 0);
  }
  part = part[0].toUpperCase() + part.slice(1);
  return part + (illiard ? 'ard' : 'on');
}

export function toEnNum(num, decimalNotation = DecimalNotation.POINT, system = EnglishNumberSystem.CW4EN, scale = Scale.SHORT_SCALE, useIlliard = false) {
  if (num === null || num === undefined) {
    return null;
  }
  const d = num instanceof BigDec ? num : new BigDec(num);
  const longScale = scale === Scale.LONG_SCALE;

  let sb = '';
  if (d.isNegative()) {
    sb += 'Negative ';
  }

  const numInt = integerPart(d);
  if (numInt.isZero()) {
    sb += 'Zero ';
  } else {
    const strInt = numInt.abs().toFixed(0);
    const len = strInt.length;
    let hasD1Num = false;
    for (let i = 0; i < len; i++) {
      const c = strInt[i];
      let d2 = len - i - 1;
      let d1 = d2 % 3;

      if (c !== '0') {
        if (d1 === 1) {
          const cn = i + 1 < len ? strInt[i + 1] : '\0';
          if (c === '1') {
            const idx = cn.charCodeAt(0) - 48;
            if (idx < 0 || idx > 9) {
              throw new Error(`Unsupported character: ${c}`);
            }
            sb += TEENS[idx];
            i++;
            d2--;
            d1 = d2 % 3;
          } else {
            const idx = c.charCodeAt(0) - 48;
            sb += TENS[idx] + (cn === '0' ? ' ' : '-');
          }
        } else {
          sb += ONES[c.charCodeAt(0) - 48];
        }

        if (d1 === 2) {
          sb += 'Hundred ';
        }
        hasD1Num = true;
      }

      if (hasD1Num && d1 === 0) {
        if (d2 === 0) {
          // NOP
        } else if (d2 === 3) {
          sb += 'Thousand ';
          hasD1Num = false;
        } else {
          const n = longScale ? Math.floor(d2 / 6) : Math.floor(d2 / 3) - 1;
          const illiardDigit = longScale && d2 % 6 === 3;
          if (illiardDigit && !useIlliard) {
            sb += 'Thousand ';
            hasD1Num = true;
          } else {
            sb += buildIlli(n, system, illiardDigit && useIlliard) + ' ';
            hasD1Num = false;
          }
        }
      }
    }
  }

  const decScale = decimalScale(d);
  if (decScale > 0) {
    const numDec = fractionalPart(d).abs();
    const strDecFull = numDec.toFixed(decScale); // "0.xxxx"
    const fracDigits = strDecFull.slice(2);
    const unscaledTrimmed = fracDigits.replace(/^0+/, '') || '0';

    if (decimalNotation === DecimalNotation.FRACTION) {
      sb += 'and ' + unscaledTrimmed + '/1' + '0'.repeat(decScale);
    } else {
      sb += 'point ';
      for (let i = 0; i < fracDigits.length; i++) {
        const idx = fracDigits.charCodeAt(i) - 48;
        if (idx < 0 || idx > 9) {
          throw new Error(`Unsupported character: ${fracDigits[i]}`);
        }
        sb += DIGITS_WORD[idx];
      }
    }
  }

  if (sb.endsWith(' ')) {
    sb = sb.slice(0, -1);
  }
  return sb;
}

function addAsDigits(baseNum, num) {
  if (baseNum === null || baseNum.isZero()) {
    return num;
  }
  const intLen = decimalPrecision(num) - decimalScale(num);
  if (decimalScale(baseNum) >= 1) {
    const baseDecLen = Math.max(decimalScale(baseNum), 0);
    return baseNum.plus(scaleByPowerOfTen(num, -baseDecLen - intLen));
  }
  return scaleByPowerOfTen(baseNum, intLen).plus(num);
}

function add(baseNum, num, asDigit) {
  const b = num instanceof BigDec ? num : new BigDec(num);
  if (baseNum === null || baseNum.isZero()) {
    return b;
  }
  return asDigit ? addAsDigits(baseNum, b) : baseNum.plus(b);
}

function illiToN(illi, illiard) {
  EN_NUM_MULTI_ILLI_PATTERN.lastIndex = 0;
  let m = EN_NUM_MULTI_ILLI_PATTERN.exec(illi);
  if (!m) {
    return -1;
  }

  let n = 0;
  let suffix = null;
  do {
    const d = m[1];
    suffix = m[2] ?? null;
    n *= 1000;

    const mp = EN_NUM_MULTI_ILLI_PART_PATTERN.exec(d);
    if (!mp) {
      return -1;
    }

    const [, d1, d2, d3] = mp;
    if (d1) {
      if (!d2 && !d3) {
        switch (d1) {
          case 'ni': if (n === 0) return -1; break;
          case 'mi': n += 1; break;
          case 'bi': n += 2; break;
          case 'tri': n += 3; break;
          case 'quadri': n += 4; break;
          case 'quinti': n += 5; break;
          case 'sexti': n += 6; break;
          case 'septi': n += 7; break;
          case 'octi': n += 8; break;
          case 'noni': n += 9; break;
        }
      } else {
        switch (d1) {
          case 'un': n += 1; break;
          case 'duo': n += 2; break;
          case 'tre': case 'tres': n += 3; break;
          case 'quattuor': n += 4; break;
          case 'quin': case 'quinqua': n += 5; break;
          case 'se': case 'ses': case 'sex': n += 6; break;
          case 'septe': case 'septen': case 'septem': n += 7; break;
          case 'octo': n += 8; break;
          case 'nove': case 'noven': case 'novem': n += 9; break;
        }
      }
    }

    if (d2) {
      switch (d2) {
        case 'deci': n += 10; break;
        case 'viginti': n += 20; break;
        case 'triginta': case 'triginti': n += 30; break;
        case 'quadraginta': case 'quadraginti': n += 40; break;
        case 'quinquaginta': case 'quinquaginti': n += 50; break;
        case 'sexaginta': case 'sexaginti': n += 60; break;
        case 'septuaginta': case 'septuaginti': n += 70; break;
        case 'octoginta': case 'octoginti': n += 80; break;
        case 'nonaginta': case 'nonaginti': n += 90; break;
      }
    }

    if (d3) {
      switch (d3) {
        case 'centi': n += 100; break;
        case 'ducenti': n += 200; break;
        case 'trecenti': n += 300; break;
        case 'quadringenti': n += 400; break;
        case 'quingenti': n += 500; break;
        case 'sescenti': n += 600; break;
        case 'septingenti': n += 700; break;
        case 'octingenti': n += 800; break;
        case 'nongenti': n += 900; break;
      }
    }

    if (suffix !== null) {
      if ((illiard && suffix === 'on') || (!illiard && suffix === 'ard')) {
        return -1;
      }
    }
  } while ((m = EN_NUM_MULTI_ILLI_PATTERN.exec(illi)) !== null);

  if (suffix === null) {
    return -1;
  }
  return n;
}

function illionToDigit(illion, longScale) {
  const n = illiToN(illion, false);
  if (n < 0) return -1;
  return longScale ? 6 * n : 3 * n + 3;
}

function illiardToDigit(illiard, longScale) {
  if (!longScale) return -1;
  const n = illiToN(illiard, true);
  if (n < 0) return -1;
  return 6 * n + 3;
}

function parseEnNumPart(uEnNum, asDecimalPart, longScale) {
  if (uEnNum == null) {
    return null;
  }
  const cleaned = uEnNum.replace(/,/g, '');

  let num = new BigDec(0);
  let n = new BigDec(0);
  let n2 = new BigDec(0);
  let d = -1;
  let zeros = 0;
  let prevZeros = 0;
  let zeroPrefixCount = 0;

  const tokens = cleaned.split(/\s+|\-|\s+and\s+/);
  for (const token of tokens) {
    if (!token) continue;

    prevZeros = zeros;
    zeros = 0;

    let parsed = false;
    const c0 = token[0];
    if (c0 >= '0' && c0 <= '9') {
      try {
        n = add(n, new BigDec(token), true);
        parsed = true;
      } catch {
        // NOP
      }
    }

    if (!parsed) {
      switch (token) {
        case 'zero':
          n = add(n, 0, prevZeros < 1);
          if (n.isZero()) zeroPrefixCount++;
          break;
        case 'one': n = add(n, 1, prevZeros < 1); break;
        case 'two': n = add(n, 2, prevZeros < 1); break;
        case 'three': n = add(n, 3, prevZeros < 1); break;
        case 'four': n = add(n, 4, prevZeros < 1); break;
        case 'five': n = add(n, 5, prevZeros < 1); break;
        case 'six': n = add(n, 6, prevZeros < 1); break;
        case 'seven': n = add(n, 7, prevZeros < 1); break;
        case 'eight': n = add(n, 8, prevZeros < 1); break;
        case 'nine': n = add(n, 9, prevZeros < 1); break;
        case 'ten': n = add(n, 10, prevZeros < 1); break;
        case 'eleven': n = add(n, 11, prevZeros < 2); break;
        case 'twelve': n = add(n, 12, prevZeros < 2); break;
        case 'thirteen': n = add(n, 13, prevZeros < 2); break;
        case 'fourteen': n = add(n, 14, prevZeros < 2); break;
        case 'fifteen': n = add(n, 15, prevZeros < 2); break;
        case 'sixteen': n = add(n, 16, prevZeros < 2); break;
        case 'seventeen': n = add(n, 17, prevZeros < 2); break;
        case 'eighteen': n = add(n, 18, prevZeros < 2); break;
        case 'nineteen': n = add(n, 19, prevZeros < 2); break;
        case 'twenty': n = add(n, 20, prevZeros < 2); zeros = 1; break;
        case 'thirty': n = add(n, 30, prevZeros < 2); zeros = 1; break;
        case 'forty': n = add(n, 40, prevZeros < 2); zeros = 1; break;
        case 'fifty': n = add(n, 50, prevZeros < 2); zeros = 1; break;
        case 'sixty': n = add(n, 60, prevZeros < 2); zeros = 1; break;
        case 'seventy': n = add(n, 70, prevZeros < 2); zeros = 1; break;
        case 'eighty': n = add(n, 80, prevZeros < 2); zeros = 1; break;
        case 'ninety': n = add(n, 90, prevZeros < 2); zeros = 1; break;
        case 'hundred': n = scaleByPowerOfTen(n, 2); zeros = 2; break;
        case 'thousand': n2 = scaleByPowerOfTen(n, 3); n = new BigDec(0); break;
        default: {
          d = illionToDigit(token, longScale);
          if (d < 0) {
            d = illiardToDigit(token, longScale);
            if (d < 0) {
              throw new Error(`Unsupported word: ${token}`);
            }
          }
          num = num.plus(scaleByPowerOfTen(n2.plus(n), d));
          n = new BigDec(0);
          n2 = new BigDec(0);
          d = -1;
          break;
        }
      }
    }
  }

  num = num.plus(n2).plus(n);
  if (asDecimalPart) {
    const s = zeroPrefixCount > 0 && num.isZero()
      ? zeroPrefixCount
      : zeroPrefixCount + decimalPrecision(num) - decimalScale(num);
    num = scaleByPowerOfTen(num, -s);
  }
  return num;
}

export function parseEnNum(enNum, scale = Scale.SHORT_SCALE) {
  if (enNum === null || enNum === undefined) {
    return null;
  }
  if (enNum.length === 0) {
    throw new Error(`Invalid value: ${enNum}`);
  }
  const longScale = scale === Scale.LONG_SCALE;

  let negative = false;
  let uEnNum = enNum.toLowerCase().trim();
  if (uEnNum.startsWith('negative ')) {
    negative = true;
    uEnNum = uEnNum.slice('negative '.length);
  } else if (uEnNum.startsWith('minus ')) {
    negative = true;
    uEnNum = uEnNum.slice('minus '.length);
  } else if (uEnNum.startsWith('-')) {
    negative = true;
    uEnNum = uEnNum.slice(1);
  }

  uEnNum = uEnNum.trim();
  if (uEnNum.length === 0) {
    throw new Error(`Invalid format: ${enNum}`);
  }

  let num = null;
  const matcherDecPoint = EN_NUM_DECIMAL_POINT_PATTERN.exec(uEnNum);
  if (matcherDecPoint) {
    const iNum = parseEnNumPart(matcherDecPoint[1], false, longScale);
    const dNum = parseEnNumPart(matcherDecPoint[2], true, longScale);
    num = iNum.plus(dNum);
  } else {
    const matcherDecAnd = EN_NUM_DECIMAL_AND_PATTERN.exec(uEnNum);
    if (matcherDecAnd) {
      const iNum = parseEnNumPart(matcherDecAnd[1], false, longScale);
      const dn = new BigDec(matcherDecAnd[2]);
      const dd = new BigDec(matcherDecAnd[3]);
      const dNumScale = matcherDecAnd[3].length - 1;
      const dNum = dn.div(dd).toDecimalPlaces(dNumScale, BigDec.ROUND_HALF_UP);
      num = iNum.plus(dNum);
    } else {
      num = parseEnNumPart(uEnNum, false, longScale);
    }
  }

  return negative && num !== null ? num.negated() : num;
}
