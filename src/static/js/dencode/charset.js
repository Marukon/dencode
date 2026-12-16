import { Buffer } from 'buffer';
import iconv from 'iconv-lite';

if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer;
}

const CHARSET_ALIASES = {
  'shift_jis': 'cp932',
  'shift-jis': 'cp932',
  'sjis': 'cp932',
  'windows-31j': 'cp932',
  'gb2312': 'euc-cn',
  'big5-hkscs': 'big5-hkscs',
  'x-windows-874': 'windows-874',
  'us-ascii': 'ascii',
  'utf-16be': 'utf-16be',
  'utf-16le': 'utf-16le',
};

// ISCII-91 (Devanagari / InScript) 1-byte table for 0xA1..0xFE -> Unicode U+0900..U+097F
const ISCII91_MAP = {
  0xA1: 0x0901, 0xA2: 0x0902, 0xA3: 0x0903, 0xA4: 0x0905, 0xA5: 0x0906,
  0xA6: 0x0907, 0xA7: 0x0908, 0xA8: 0x0909, 0xA9: 0x090A, 0xAA: 0x090B,
  0xAB: 0x090E, 0xAC: 0x090F, 0xAD: 0x0910, 0xAE: 0x090D, 0xAF: 0x0912,
  0xB0: 0x0913, 0xB1: 0x0914, 0xB2: 0x0911, 0xB3: 0x0915, 0xB4: 0x0916,
  0xB5: 0x0917, 0xB6: 0x0918, 0xB7: 0x0919, 0xB8: 0x091A, 0xB9: 0x091B,
  0xBA: 0x091C, 0xBB: 0x091D, 0xBC: 0x091E, 0xBD: 0x091F, 0xBE: 0x0920,
  0xBF: 0x0921, 0xC0: 0x0922, 0xC1: 0x0923, 0xC2: 0x0924, 0xC3: 0x0925,
  0xC4: 0x0926, 0xC5: 0x0927, 0xC6: 0x0928, 0xC7: 0x0929, 0xC8: 0x092A,
  0xC9: 0x092B, 0xCA: 0x092C, 0xCB: 0x092D, 0xCC: 0x092E, 0xCD: 0x092F,
  0xCE: 0x095F, 0xCF: 0x0930, 0xD0: 0x0931, 0xD1: 0x0932, 0xD2: 0x0933,
  0xD3: 0x0934, 0xD4: 0x0935, 0xD5: 0x0936, 0xD6: 0x0937, 0xD7: 0x0938,
  0xD8: 0x0939, 0xDA: 0x093E, 0xDB: 0x093F, 0xDC: 0x0940, 0xDD: 0x0941,
  0xDE: 0x0942, 0xDF: 0x0943, 0xE0: 0x0946, 0xE1: 0x0947, 0xE2: 0x0948,
  0xE3: 0x0945, 0xE4: 0x094A, 0xE5: 0x094B, 0xE6: 0x094C, 0xE7: 0x0949,
  0xE8: 0x094D, 0xE9: 0x093C, 0xEA: 0x0964,
  0xF1: 0x0966, 0xF2: 0x0967, 0xF3: 0x0968, 0xF4: 0x0969, 0xF5: 0x096A,
  0xF6: 0x096B, 0xF7: 0x096C, 0xF8: 0x096D, 0xF9: 0x096E, 0xFA: 0x096F,
};

const ISCII91_REV = new Map();
for (const [b, cp] of Object.entries(ISCII91_MAP)) {
  ISCII91_REV.set(cp, Number(b));
}

export function normalizeCharsetName(name) {
  if (!name || typeof name !== 'string') {
    return 'utf-8';
  }
  const lower = name.trim().toLowerCase();
  return CHARSET_ALIASES[lower] || lower;
}

export function isCharsetSupported(name) {
  const cs = normalizeCharsetName(name);
  if (
    cs === 'utf-32' ||
    cs === 'utf-32be' ||
    cs === 'utf-32le' ||
    cs === 'iso-2022-jp' ||
    cs === 'x-windows-iso2022jp' ||
    cs === 'iso-2022-kr' ||
    cs === 'iscii91'
  ) {
    return true;
  }
  return iconv.encodingExists(cs);
}

function encodeUtf32(str, littleEndian) {
  const cps = [];
  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i);
    cps.push(cp);
    i += cp > 0xffff ? 2 : 1;
  }
  const out = new Uint8Array(cps.length * 4);
  const view = new DataView(out.buffer);
  for (let i = 0; i < cps.length; i++) {
    view.setUint32(i * 4, cps[i], littleEndian);
  }
  return out;
}

function decodeUtf32(bytes, littleEndian) {
  const len = bytes.length;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let out = '';
  for (let i = 0; i + 3 < len; i += 4) {
    const cp = view.getUint32(i, littleEndian);
    if (cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff)) {
      out += String.fromCodePoint(cp);
    } else {
      out += '\uFFFD';
    }
  }
  if (len % 4 !== 0) {
    out += '\uFFFD';
  }
  return out;
}

function encodeIso2022Jp(str) {
  const out = [];
  let inJis = false;
  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i);
    const ch = String.fromCodePoint(cp);
    i += cp > 0xffff ? 2 : 1;

    if (cp <= 0x7f) {
      if (inJis) {
        out.push(0x1b, 0x28, 0x42); // ESC ( B
        inJis = false;
      }
      out.push(cp);
      continue;
    }

    // Half-width katakana (FF61..FF9F) or JIS X 0208 via EUC-JP
    const euc = iconv.encode(ch, 'euc-jp');
    if (euc.length === 2 && euc[0] >= 0xa1 && euc[0] <= 0xfe && euc[1] >= 0xa1 && euc[1] <= 0xfe) {
      if (!inJis) {
        out.push(0x1b, 0x24, 0x42); // ESC $ B
        inJis = true;
      }
      out.push(euc[0] & 0x7f, euc[1] & 0x7f);
    } else if (euc.length === 1 && euc[0] === 0x3f && ch !== '?') {
      if (inJis) {
        out.push(0x1b, 0x28, 0x42);
        inJis = false;
      }
      out.push(0x3f);
    } else {
      if (inJis) {
        out.push(0x1b, 0x28, 0x42);
        inJis = false;
      }
      if (euc.length === 2 && euc[0] === 0x8e) {
        // Half-width katakana fallback in x-windows-iso2022jp: ESC ( I + (byte & 0x7F)
        out.push(0x1b, 0x28, 0x49, euc[1] & 0x7f, 0x1b, 0x28, 0x42);
      } else {
        out.push(0x3f);
      }
    }
  }
  if (inJis) {
    out.push(0x1b, 0x28, 0x42);
  }
  return new Uint8Array(out);
}

function decodeIso2022Jp(bytes) {
  if (typeof TextDecoder !== 'undefined') {
    try {
      return new TextDecoder('iso-2022-jp').decode(bytes);
    } catch {
      // fallback below
    }
  }
  const euc = [];
  let mode = 'ascii'; // ascii | jis | kana
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0x1b) {
      if (i + 2 < bytes.length && bytes[i + 1] === 0x24 && (bytes[i + 2] === 0x42 || bytes[i + 2] === 0x40)) {
        mode = 'jis';
        i += 2;
        continue;
      }
      if (i + 2 < bytes.length && bytes[i + 1] === 0x28 && (bytes[i + 2] === 0x42 || bytes[i + 2] === 0x4a)) {
        mode = 'ascii';
        i += 2;
        continue;
      }
      if (i + 2 < bytes.length && bytes[i + 1] === 0x28 && bytes[i + 2] === 0x49) {
        mode = 'kana';
        i += 2;
        continue;
      }
    }
    if (mode === 'jis' && b >= 0x21 && b <= 0x7e && i + 1 < bytes.length) {
      euc.push(b | 0x80, bytes[++i] | 0x80);
    } else if (mode === 'kana' && b >= 0x21 && b <= 0x5f) {
      euc.push(0x8e, b | 0x80);
    } else {
      euc.push(b);
    }
  }
  return iconv.decode(Buffer.from(euc), 'euc-jp');
}

function encodeIso2022Kr(str) {
  const out = [];
  let announced = false;
  let inSo = false;
  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i);
    const ch = String.fromCodePoint(cp);
    i += cp > 0xffff ? 2 : 1;

    if (cp <= 0x7f) {
      if (inSo) {
        out.push(0x0f); // SI
        inSo = false;
      }
      out.push(cp);
      continue;
    }

    const euc = iconv.encode(ch, 'euc-kr');
    if (euc.length === 2 && euc[0] >= 0xa1 && euc[0] <= 0xfe && euc[1] >= 0xa1 && euc[1] <= 0xfe) {
      if (!announced) {
        out.push(0x1b, 0x24, 0x29, 0x43); // ESC $ ) C
        announced = true;
      }
      if (!inSo) {
        out.push(0x0e); // SO
        inSo = true;
      }
      out.push(euc[0] & 0x7f, euc[1] & 0x7f);
    } else {
      if (inSo) {
        out.push(0x0f);
        inSo = false;
      }
      out.push(0x3f);
    }
  }
  if (inSo) {
    out.push(0x0f);
  }
  return new Uint8Array(out);
}

function decodeIso2022Kr(bytes) {
  const euc = [];
  let inSo = false;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0x1b && i + 3 < bytes.length && bytes[i + 1] === 0x24 && bytes[i + 2] === 0x29 && bytes[i + 3] === 0x43) {
      i += 3;
      continue;
    }
    if (b === 0x0e) {
      inSo = true;
      continue;
    }
    if (b === 0x0f) {
      inSo = false;
      continue;
    }
    if (inSo && b >= 0x21 && b <= 0x7e && i + 1 < bytes.length) {
      euc.push(b | 0x80, bytes[++i] | 0x80);
    } else {
      euc.push(b);
    }
  }
  return iconv.decode(Buffer.from(euc), 'euc-kr');
}

function encodeIscii91(str) {
  const out = [];
  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i);
    i += cp > 0xffff ? 2 : 1;
    if (cp <= 0x7f) {
      out.push(cp);
    } else if (cp === 0x0904) {
      out.push(0xa4);
    } else if (cp === 0x0965) {
      out.push(0xea, 0xea);
    } else if (ISCII91_REV.has(cp)) {
      out.push(ISCII91_REV.get(cp));
    } else {
      out.push(0x3f);
    }
  }
  return new Uint8Array(out);
}

function decodeIscii91(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b <= 0x7f) {
      out += String.fromCharCode(b);
    } else if (b === 0xea && i + 1 < bytes.length && bytes[i + 1] === 0xea) {
      out += '\u0965';
      i++;
    } else if (b === 0xe8 && i + 1 < bytes.length && bytes[i + 1] === 0xe8) {
      out += '\u094D\u200C';
      i++;
    } else if (b === 0xef && i + 1 < bytes.length) {
      i++; // ATR + code
    } else if (ISCII91_MAP[b] !== undefined) {
      out += String.fromCharCode(ISCII91_MAP[b]);
    } else {
      out += '\uFFFD';
    }
  }
  return out;
}

export function encodeString(str, charsetName = 'UTF-8') {
  if (str == null) {
    return new Uint8Array(0);
  }
  const cs = normalizeCharsetName(charsetName);
  if (cs === 'utf-8') {
    return new TextEncoder().encode(str);
  }
  if (cs === 'utf-32' || cs === 'utf-32be') {
    return encodeUtf32(str, false);
  }
  if (cs === 'utf-32le') {
    return encodeUtf32(str, true);
  }
  if (cs === 'iso-2022-jp' || cs === 'x-windows-iso2022jp') {
    return encodeIso2022Jp(str);
  }
  if (cs === 'iso-2022-kr') {
    return encodeIso2022Kr(str);
  }
  if (cs === 'iscii91') {
    return encodeIscii91(str);
  }
  if (iconv.encodingExists(cs)) {
    return new Uint8Array(iconv.encode(str, cs));
  }
  return new TextEncoder().encode(str);
}

export function decodeBytes(bytes, charsetName = 'UTF-8') {
  if (!bytes || bytes.length === 0) {
    return '';
  }
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const cs = normalizeCharsetName(charsetName);
  if (cs === 'utf-8') {
    return new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }).decode(u8);
  }
  if (cs === 'utf-32' || cs === 'utf-32be') {
    return decodeUtf32(u8, false);
  }
  if (cs === 'utf-32le') {
    return decodeUtf32(u8, true);
  }
  if (cs === 'iso-2022-jp' || cs === 'x-windows-iso2022jp') {
    return decodeIso2022Jp(u8);
  }
  if (cs === 'iso-2022-kr') {
    return decodeIso2022Kr(u8);
  }
  if (cs === 'iscii91') {
    return decodeIscii91(u8);
  }
  if (iconv.encodingExists(cs)) {
    return iconv.decode(Buffer.from(u8), cs, { stripBOM: false });
  }
  return new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }).decode(u8);
}
