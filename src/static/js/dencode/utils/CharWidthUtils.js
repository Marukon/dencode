export const CharType = Object.freeze({
  ALPHABET: 'ALPHABET',
  NUMBER: 'NUMBER',
  SYMBOL: 'SYMBOL',
  SPACE: 'SPACE',
  KANA: 'KANA',
  HANGUL: 'HANGUL',
});

export const TYPE_ALL = new Set(Object.values(CharType));

const HALF_WIDTH_KANA = [
  '｡', '｢', '｣', '､', '･',
  'ｦ', 'ｧ', 'ｨ', 'ｩ', 'ｪ', 'ｫ', 'ｬ', 'ｭ', 'ｮ', 'ｯ', 'ｰ',
  'ｱ', 'ｲ', 'ｳ', 'ｴ', 'ｵ', 'ｶ', 'ｷ', 'ｸ', 'ｹ', 'ｺ',
  'ｻ', 'ｼ', 'ｽ', 'ｾ', 'ｿ', 'ﾀ', 'ﾁ', 'ﾂ', 'ﾃ', 'ﾄ',
  'ﾅ', 'ﾆ', 'ﾇ', 'ﾈ', 'ﾉ', 'ﾊ', 'ﾋ', 'ﾌ',
  'ﾍ', 'ﾎ', 'ﾏ', 'ﾐ', 'ﾑ', 'ﾒ', 'ﾓ', 'ﾔ', 'ﾕ', 'ﾖ',
  'ﾗ', 'ﾘ', 'ﾙ', 'ﾚ', 'ﾛ', 'ﾜ', 'ﾝ',
];

const FULL_WIDTH_KANA = [
  '。', '「', '」', '、', '・',
  'ヲ', 'ァ', 'ィ', 'ゥ', 'ェ', 'ォ', 'ャ', 'ュ', 'ョ', 'ッ', 'ー',
  'ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク', 'ケ', 'コ',
  'サ', 'シ', 'ス', 'セ', 'ソ', 'タ', 'チ', 'ツ', 'テ', 'ト',
  'ナ', 'ニ', 'ヌ', 'ネ', 'ノ', 'ハ', 'ヒ', 'フ',
  'ヘ', 'ホ', 'マ', 'ミ', 'ム', 'メ', 'モ', 'ヤ', 'ユ', 'ヨ',
  'ラ', 'リ', 'ル', 'レ', 'ロ', 'ワ', 'ン',
];

const FULL_TO_HALF_KANA = new Map(FULL_WIDTH_KANA.map((c, i) => [c, HALF_WIDTH_KANA[i]]));
const HALF_TO_FULL_KANA = new Map(HALF_WIDTH_KANA.map((c, i) => [c, FULL_WIDTH_KANA[i]]));

const VOICED_KANA_TO_HALF = new Map([
  ['ガ', 'ｶﾞ'], ['ギ', 'ｷﾞ'], ['グ', 'ｸﾞ'], ['ゲ', 'ｹﾞ'], ['ゴ', 'ｺﾞ'],
  ['ザ', 'ｻﾞ'], ['ジ', 'ｼﾞ'], ['ズ', 'ｽﾞ'], ['ゼ', 'ｾﾞ'], ['ゾ', 'ｿﾞ'],
  ['ダ', 'ﾀﾞ'], ['ヂ', 'ﾁﾞ'], ['ヅ', 'ﾂﾞ'], ['デ', 'ﾃﾞ'], ['ド', 'ﾄﾞ'],
  ['バ', 'ﾊﾞ'], ['ビ', 'ﾋﾞ'], ['ブ', 'ﾌﾞ'], ['ベ', 'ﾍﾞ'], ['ボ', 'ﾎﾞ'],
  ['ヴ', 'ｳﾞ'],
  ['パ', 'ﾊﾟ'], ['ピ', 'ﾋﾟ'], ['プ', 'ﾌﾟ'], ['ペ', 'ﾍﾟ'], ['ポ', 'ﾎﾟ'],
  ['゛', 'ﾞ'], ['゜', 'ﾟ'],
]);

const HALF_VOICED_TO_FULL = new Map([
  ['ｶ', 'ガ'], ['ｷ', 'ギ'], ['ｸ', 'グ'], ['ｹ', 'ゲ'], ['ｺ', 'ゴ'],
  ['ｻ', 'ザ'], ['ｼ', 'ジ'], ['ｽ', 'ズ'], ['ｾ', 'ゼ'], ['ｿ', 'ゾ'],
  ['ﾀ', 'ダ'], ['ﾁ', 'ヂ'], ['ﾂ', 'ヅ'], ['ﾃ', 'デ'], ['ﾄ', 'ド'],
  ['ﾊ', 'バ'], ['ﾋ', 'ビ'], ['ﾌ', 'ブ'], ['ﾍ', 'ベ'], ['ﾎ', 'ボ'],
  ['ｳ', 'ヴ'],
]);

const HALF_SEMI_VOICED_TO_FULL = new Map([
  ['ﾊ', 'パ'], ['ﾋ', 'ピ'], ['ﾌ', 'プ'], ['ﾍ', 'ペ'], ['ﾎ', 'ポ'],
]);

const SYMBOL_FULL_TO_HALF = new Map([
  ['€', '€'], ['￠', '¢'], ['￡', '£'], ['￣', '¯'], ['￤', '¦'], ['￢', '¬'],
  ['￥', '¥'], ['￦', '₩'], ['│', '￨'], ['←', '￩'], ['↑', '￪'], ['→', '￫'],
  ['↓', '￬'], ['■', '￭'], ['○', '￮'],
]);

const SYMBOL_HALF_TO_FULL = new Map([
  ['€', '€'], ['¢', '￠'], ['£', '￡'], ['¯', '￣'], ['¦', '￤'], ['¬', '￢'],
  ['¥', '￥'], ['₩', '￦'], ['￨', '│'], ['￩', '←'], ['￪', '↑'], ['￫', '→'],
  ['￬', '↓'], ['￭', '■'], ['￮', '○'],
]);

const CODE_OFFSET = 'Ａ'.charCodeAt(0) - 'A'.charCodeAt(0);

export function toHalfWidth(str, typeSet = TYPE_ALL) {
  if (!str) {
    return str;
  }

  let out = '';
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    const code = c.charCodeAt(0);
    let rep = null;

    if (typeSet.has(CharType.ALPHABET)) {
      if ((c >= 'Ａ' && c <= 'Ｚ') || (c >= 'ａ' && c <= 'ｚ')) {
        rep = String.fromCharCode(code - CODE_OFFSET);
      }
    }

    if (rep === null && typeSet.has(CharType.NUMBER)) {
      if (c >= '０' && c <= '９') {
        rep = String.fromCharCode(code - CODE_OFFSET);
      }
    }

    if (rep === null && typeSet.has(CharType.SYMBOL)) {
      if (
        (c >= '！' && c <= '／') ||
        (c >= '：' && c <= '＠') ||
        (c >= '［' && c <= '｀') ||
        (c >= '｛' && c <= '～')
      ) {
        rep = String.fromCharCode(code - CODE_OFFSET);
      } else if (SYMBOL_FULL_TO_HALF.has(c)) {
        rep = SYMBOL_FULL_TO_HALF.get(c);
      }
    }

    if (rep === null && typeSet.has(CharType.SPACE)) {
      if (c === '\u3000') {
        rep = '\u0020';
      }
    }

    if (rep === null && typeSet.has(CharType.KANA)) {
      if (FULL_TO_HALF_KANA.has(c)) {
        rep = FULL_TO_HALF_KANA.get(c);
      } else if (VOICED_KANA_TO_HALF.has(c)) {
        rep = VOICED_KANA_TO_HALF.get(c);
      }
    }

    if (rep === null && typeSet.has(CharType.HANGUL)) {
      if (c === 'ㅤ') {
        rep = '\uFFA0';
      } else if (c >= 'ㄱ' && c <= 'ㅎ') {
        rep = String.fromCharCode(code - ('ㄱ'.charCodeAt(0) - 0xFFA1));
      } else if (c >= 'ㅏ' && c <= 'ㅔ') {
        rep = String.fromCharCode(code - ('ㅏ'.charCodeAt(0) - 0xFFC2));
      } else if (c >= 'ㅕ' && c <= 'ㅚ') {
        rep = String.fromCharCode(code - ('ㅕ'.charCodeAt(0) - 0xFFCA));
      } else if (c >= 'ㅛ' && c <= 'ㅠ') {
        rep = String.fromCharCode(code - ('ㅛ'.charCodeAt(0) - 0xFFD2));
      } else if (c >= 'ㅡ' && c <= 'ㅣ') {
        rep = String.fromCharCode(code - ('ㅡ'.charCodeAt(0) - 0xFFDA));
      }
    }

    out += rep !== null ? rep : c;
  }

  return out;
}

export function toFullWidth(str, typeSet = TYPE_ALL) {
  if (!str) {
    return str;
  }

  let out = '';
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    const nc = i + 1 < str.length ? str[i + 1] : '';
    const code = c.charCodeAt(0);
    let rep = null;

    if (typeSet.has(CharType.ALPHABET)) {
      if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z')) {
        rep = String.fromCharCode(code + CODE_OFFSET);
      }
    }

    if (rep === null && typeSet.has(CharType.NUMBER)) {
      if (c >= '0' && c <= '9') {
        rep = String.fromCharCode(code + CODE_OFFSET);
      }
    }

    if (rep === null && typeSet.has(CharType.SYMBOL)) {
      if (
        (c >= '!' && c <= '/') ||
        (c >= ':' && c <= '@') ||
        (c >= '[' && c <= '`') ||
        (c >= '{' && c <= '~')
      ) {
        rep = String.fromCharCode(code + CODE_OFFSET);
      } else if (SYMBOL_HALF_TO_FULL.has(c)) {
        rep = SYMBOL_HALF_TO_FULL.get(c);
      }
    }

    if (rep === null && typeSet.has(CharType.SPACE)) {
      if (c === '\u0020') {
        rep = '\u3000';
      }
    }

    if (rep === null && typeSet.has(CharType.KANA)) {
      if (nc === 'ﾞ' && HALF_VOICED_TO_FULL.has(c)) {
        rep = HALF_VOICED_TO_FULL.get(c);
        i++;
      } else if (nc === 'ﾟ' && HALF_SEMI_VOICED_TO_FULL.has(c)) {
        rep = HALF_SEMI_VOICED_TO_FULL.get(c);
        i++;
      } else if (HALF_TO_FULL_KANA.has(c)) {
        rep = HALF_TO_FULL_KANA.get(c);
      } else if (c === 'ﾞ') {
        rep = '\u3099';
      } else if (c === 'ﾟ') {
        rep = '\u309A';
      }
    }

    if (rep === null && typeSet.has(CharType.HANGUL)) {
      if (c === '\uFFA0') {
        rep = 'ㅤ';
      } else if (c >= '\uFFA1' && c <= '\uFFBE') {
        rep = String.fromCharCode(code + ('ㄱ'.charCodeAt(0) - 0xFFA1));
      } else if (c >= '\uFFC2' && c <= '\uFFC7') {
        rep = String.fromCharCode(code + ('ㅏ'.charCodeAt(0) - 0xFFC2));
      } else if (c >= '\uFFCA' && c <= '\uFFCF') {
        rep = String.fromCharCode(code + ('ㅕ'.charCodeAt(0) - 0xFFCA));
      } else if (c >= '\uFFD2' && c <= '\uFFD7') {
        rep = String.fromCharCode(code + ('ㅛ'.charCodeAt(0) - 0xFFD2));
      } else if (c >= '\uFFDA' && c <= '\uFFDC') {
        rep = String.fromCharCode(code + ('ㅡ'.charCodeAt(0) - 0xFFDA));
      }
    }

    out += rep !== null ? rep : c;
  }

  return out;
}
