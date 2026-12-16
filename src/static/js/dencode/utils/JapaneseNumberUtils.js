import { BigDec, decimalPrecision, decimalScale, fractionalPart, integerPart, scaleByPowerOfTen } from './BigDec.js';

const UNIT_D2_NAMES = new Map([
  [0, ''],
  [4, '万'],
  [8, '億'],
  [12, '兆'],
  [16, '京'],
  [20, '垓'],
  [24, '秭'],
  [28, '穣'],
  [32, '溝'],
  [36, '澗'],
  [40, '正'],
  [44, '載'],
  [48, '極'],
  [52, '恒河沙'],
  [56, '阿僧祇'],
  [60, '那由他'],
  [64, '不可思議'],
  [68, '無量大数'],
]);

function digitToKanji(c, useDaiji, useObsoleteDaiji) {
  switch (c) {
    case '0': return useDaiji ? '零' : '〇';
    case '1': return useDaiji ? (useObsoleteDaiji ? '壹' : '壱') : '一';
    case '2': return useDaiji ? (useObsoleteDaiji ? '貳' : '弐') : '二';
    case '3': return useDaiji ? (useObsoleteDaiji ? '參' : '参') : '三';
    case '4': return useDaiji ? '肆' : '四';
    case '5': return useDaiji ? '伍' : '五';
    case '6': return useDaiji ? '陸' : '六';
    case '7': return useDaiji ? (useObsoleteDaiji ? '柒' : '漆') : '七';
    case '8': return useDaiji ? '捌' : '八';
    case '9': return useDaiji ? '玖' : '九';
    default: throw new Error(`Unsupported character: ${c}`);
  }
}

export function toJPNum(num, showOne = false, useDaiji = false, useObsoleteDaiji = false) {
  if (num === null || num === undefined) {
    return null;
  }
  const d = num instanceof BigDec ? num : new BigDec(num);
  useObsoleteDaiji = useDaiji && useObsoleteDaiji;

  let sb = '';
  if (d.isNegative()) {
    sb += '−';
  }

  const numInt = integerPart(d);
  if (numInt.isZero()) {
    sb += useDaiji ? '零' : '〇';
  } else {
    const strInt = numInt.abs().toFixed(0);
    const len = strInt.length;
    let hasD1Num = false;
    for (let i = 0; i < len; i++) {
      const c = strInt[i];
      const d2 = len - i - 1;
      const d1 = d2 % 4;

      if (c !== '0') {
        if (c !== '1' || showOne || d1 === 0 || d2 === 0) {
          sb += digitToKanji(c, useDaiji, useObsoleteDaiji);
        }
        if (d1 === 1) {
          sb += useDaiji ? '拾' : '十';
        } else if (d1 === 2) {
          sb += useDaiji ? '陌' : '百';
        } else if (d1 === 3) {
          sb += useDaiji ? '阡' : '千';
        }
        hasD1Num = true;
      }

      if (d1 === 0 && hasD1Num) {
        if (!UNIT_D2_NAMES.has(d2)) {
          throw new Error('Too big number');
        }
        if (d2 === 4) {
          sb += useDaiji ? '萬' : '万';
        } else if (d2 > 0) {
          sb += UNIT_D2_NAMES.get(d2);
        }
      }

      if (d1 === 0) {
        hasD1Num = false;
      }
    }
  }

  const scale = decimalScale(d);
  if (scale > 0) {
    const numDec = fractionalPart(d).abs();
    const strDec = numDec.toFixed(scale);
    sb += '・';
    for (let i = 2; i < strDec.length; i++) {
      sb += digitToKanji(strDec[i], useDaiji, useObsoleteDaiji);
    }
  }

  return sb;
}

function addAsDigits(baseNum, num, decimalPart) {
  const n = new BigDec(num);
  const intLen = decimalPrecision(n) - decimalScale(n);

  if (baseNum === null) {
    return decimalPart ? scaleByPowerOfTen(n, -intLen) : n;
  }

  if (decimalPart) {
    const baseDecLen = Math.max(decimalScale(baseNum), 0);
    return baseNum.plus(scaleByPowerOfTen(n, -baseDecLen - intLen));
  }
  return scaleByPowerOfTen(baseNum, intLen).plus(n);
}

export function parseJPNum(jpNum) {
  if (jpNum === null || jpNum === undefined) {
    return null;
  }
  if (jpNum.length === 0) {
    throw new Error(`Invalid value: ${jpNum}`);
  }

  const len = jpNum.length;
  let negative = false;
  let startIdx = 0;
  if (jpNum.startsWith('−')) {
    negative = true;
    startIdx = 1;
    if (len === 1) {
      throw new Error(`Invalid format: ${jpNum}`);
    }
  }

  let num = new BigDec(0);
  let n = new BigDec(0);
  let n1 = null;
  let d1 = -1;
  let d2 = -1;
  let prevD1 = -1;
  let prevD2 = -1;
  let decimalPart = false;

  for (let i = startIdx; i < len; i++) {
    const c = jpNum[i];
    switch (c) {
      case '0': case '０': case '〇': case '零': n1 = addAsDigits(n1, 0, decimalPart); break;
      case '1': case '１': case '一': case '壱': case '壹': case '弌': n1 = addAsDigits(n1, 1, decimalPart); break;
      case '2': case '２': case '二': case '弐': case '貳': case '弍': case '贰': n1 = addAsDigits(n1, 2, decimalPart); break;
      case '3': case '３': case '三': case '参': case '參': case '弎': case '叁': case '叄': n1 = addAsDigits(n1, 3, decimalPart); break;
      case '4': case '４': case '四': case '肆': case '亖': n1 = addAsDigits(n1, 4, decimalPart); break;
      case '5': case '５': case '五': case '伍': n1 = addAsDigits(n1, 5, decimalPart); break;
      case '6': case '６': case '六': case '陸': case '陆': n1 = addAsDigits(n1, 6, decimalPart); break;
      case '7': case '７': case '七': case '漆': case '柒': case '質': n1 = addAsDigits(n1, 7, decimalPart); break;
      case '8': case '８': case '八': case '捌': n1 = addAsDigits(n1, 8, decimalPart); break;
      case '9': case '９': case '九': case '玖': n1 = addAsDigits(n1, 9, decimalPart); break;
      case '十': case '拾': case '什': d1 = 1; break;
      case '廿': case '念':
        if (n1 !== null) {
          throw new Error(`Invalid format around '${c}'`);
        }
        n1 = new BigDec(2);
        d1 = 1;
        break;
      case '卅': case '丗':
        if (n1 !== null) {
          throw new Error(`Invalid format around '${c}'`);
        }
        n1 = new BigDec(3);
        d1 = 1;
        break;
      case '百': case '佰': case '陌': d1 = 2; break;
      case '千': case '仟': case '阡': d1 = 3; break;
      case '万': case '萬': d2 = 4; break;
      case '億': d2 = 8; break;
      case '兆': d2 = 12; break;
      case '京': d2 = 16; break;
      case '垓': d2 = 20; break;
      case '杼': case '秭': d2 = 24; break;
      case '穣': d2 = 28; break;
      case '溝': d2 = 32; break;
      case '澗': d2 = 36; break;
      case '正': d2 = 40; break;
      case '載': d2 = 44; break;
      case '極': d2 = 48; break;
      case '･': case '.': case '・': case '．': decimalPart = true; break;
      default:
        if (jpNum.startsWith('恒河沙', i)) {
          d2 = 52;
          i += 2;
        } else if (jpNum.startsWith('阿僧祇', i)) {
          d2 = 56;
          i += 2;
        } else if (jpNum.startsWith('那由他', i) || jpNum.startsWith('那由多', i)) {
          d2 = 60;
          i += 2;
        } else if (jpNum.startsWith('不可思議', i)) {
          d2 = 64;
          i += 3;
        } else if (jpNum.startsWith('無量大数', i)) {
          d2 = 68;
          i += 3;
        } else {
          throw new Error(`Unsupported character: ${c}`);
        }
        break;
    }

    const isLast = i + 1 === len;
    if (isLast && d2 === -1) {
      d2 = 0;
      if (d1 === -1) {
        d1 = 0;
      }
    }

    if (prevD1 !== -1 && prevD1 < d1) {
      throw new Error(`Invalid format: ${jpNum}`);
    }
    prevD1 = d1;

    if (prevD2 !== -1 && prevD2 < d2) {
      throw new Error(`Invalid format: ${jpNum}`);
    }
    prevD2 = d2;

    if (d1 !== -1) {
      if (n1 === null) {
        n1 = new BigDec(1);
      }
      if (d1 === 0) {
        n = n.plus(n1);
      } else {
        n = n.plus(scaleByPowerOfTen(n1, d1));
      }
      n1 = null;
      d1 = -1;
      decimalPart = false;
    }

    if (d2 !== -1) {
      if (d1 === -1 && n1 !== null) {
        n = n.plus(n1);
      }
      if (d2 === 0) {
        num = num.plus(n);
      } else {
        num = num.plus(scaleByPowerOfTen(n, d2));
      }
      n = new BigDec(0);
      n1 = null;
      d1 = -1;
      d2 = -1;
      prevD1 = -1;
      decimalPart = false;
    }
  }

  return negative ? num.negated() : num;
}
