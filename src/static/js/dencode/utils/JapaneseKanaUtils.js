const HIRAGANA_KATAKANA_DIFF = 'ァ'.charCodeAt(0) - 'ぁ'.charCodeAt(0);

export const KanaScript = Object.freeze({
  HIRAGANA: 'HIRAGANA',
  KATAKANA: 'KATAKANA',
  ROMAJI_HEPBURN: 'ROMAJI_HEPBURN',
  ROMAJI_KUNREI: 'ROMAJI_KUNREI',
});

function makeSyllable(hiragana, hepburn, kunrei, ...extra) {
  const aliases = [hepburn];
  if (hepburn !== kunrei) aliases.push(kunrei);
  for (const e of extra) {
    if (Array.isArray(e)) aliases.push(...e);
    else aliases.push(e);
  }
  const romajis = aliases.map((value) => ({ hiragana, hepburn, kunrei, value }));
  const maxRomajiLength = Math.max(...aliases.map((a) => a.length));
  return { hiragana, hepburn, kunrei, romajis, maxRomajiLength };
}

const SYLLABLES = [
  makeSyllable('きゃ', 'kya', 'kya'),
  makeSyllable('きゅ', 'kyu', 'kyu'),
  makeSyllable('きょ', 'kyo', 'kyo'),
  makeSyllable('ぎゃ', 'gya', 'gya'),
  makeSyllable('ぎゅ', 'gyu', 'gyu'),
  makeSyllable('ぎょ', 'gyo', 'gyo'),
  makeSyllable('しゃ', 'sha', 'sya'),
  makeSyllable('しゅ', 'shu', 'syu'),
  makeSyllable('しょ', 'sho', 'syo'),
  makeSyllable('じゃ', 'ja', 'zya', 'jya'),
  makeSyllable('じゅ', 'ju', 'zyu', 'jyu'),
  makeSyllable('じょ', 'jo', 'zyo', 'jyo'),
  makeSyllable('ちゃ', 'cha', 'tya', 'cya'),
  makeSyllable('ちゅ', 'chu', 'tyu', 'cyu'),
  makeSyllable('ちょ', 'cho', 'tyo', 'cyo'),
  makeSyllable('ぢゃ', 'ja', 'zya', 'dya'),
  makeSyllable('ぢゅ', 'ju', 'zyu', 'dyu'),
  makeSyllable('ぢょ', 'jo', 'zyo', 'dyo'),
  makeSyllable('にゃ', 'nya', 'nya'),
  makeSyllable('にゅ', 'nyu', 'nyu'),
  makeSyllable('にょ', 'nyo', 'nyo'),
  makeSyllable('ひゃ', 'hya', 'hya'),
  makeSyllable('ひゅ', 'hyu', 'hyu'),
  makeSyllable('ひょ', 'hyo', 'hyo'),
  makeSyllable('びゃ', 'bya', 'bya'),
  makeSyllable('びゅ', 'byu', 'byu'),
  makeSyllable('びょ', 'byo', 'byo'),
  makeSyllable('ぴゃ', 'pya', 'pya'),
  makeSyllable('ぴゅ', 'pyu', 'pyu'),
  makeSyllable('ぴょ', 'pyo', 'pyo'),
  makeSyllable('みゃ', 'mya', 'mya'),
  makeSyllable('みゅ', 'myu', 'myu'),
  makeSyllable('みょ', 'myo', 'myo'),
  makeSyllable('りゃ', 'rya', 'rya'),
  makeSyllable('りゅ', 'ryu', 'ryu'),
  makeSyllable('りょ', 'ryo', 'ryo'),
  makeSyllable('ふぁ', 'fa', 'fa', 'fwa'),
  makeSyllable('ふぃ', 'fi', 'fi', 'fyi'),
  makeSyllable('ふぇ', 'fe', 'fe', 'fye'),
  makeSyllable('ふぉ', 'fo', 'fo', 'fwo'),
  makeSyllable('てぃ', 'ti', 'ti', ['thi']),
  makeSyllable('でぃ', 'di', 'di', ['dhi']),
  makeSyllable('ちぇ', 'che', 'tye', 'cye'),
  makeSyllable('じぇ', 'je', 'zye', 'jye'),
  makeSyllable('うぃ', 'wi', 'wi', 'whi'),
  makeSyllable('うぇ', 'we', 'we', 'whe'),
  makeSyllable('うぉ', 'wo', 'wo', 'who'),
  makeSyllable('ゔぁ', 'va', 'va'),
  makeSyllable('ゔぃ', 'vi', 'vi'),
  makeSyllable('ゔぇ', 've', 've'),
  makeSyllable('ゔぉ', 'vo', 'vo'),

  makeSyllable('あ', 'a', 'a'),
  makeSyllable('い', 'i', 'i'),
  makeSyllable('う', 'u', 'u'),
  makeSyllable('え', 'e', 'e'),
  makeSyllable('お', 'o', 'o'),
  makeSyllable('か', 'ka', 'ka'),
  makeSyllable('き', 'ki', 'ki'),
  makeSyllable('く', 'ku', 'ku'),
  makeSyllable('け', 'ke', 'ke'),
  makeSyllable('こ', 'ko', 'ko'),
  makeSyllable('が', 'ga', 'ga'),
  makeSyllable('ぎ', 'gi', 'gi'),
  makeSyllable('ぐ', 'gu', 'gu'),
  makeSyllable('げ', 'ge', 'ge'),
  makeSyllable('ご', 'go', 'go'),
  makeSyllable('さ', 'sa', 'sa'),
  makeSyllable('し', 'shi', 'si'),
  makeSyllable('す', 'su', 'su'),
  makeSyllable('せ', 'se', 'se'),
  makeSyllable('そ', 'so', 'so'),
  makeSyllable('ざ', 'za', 'za'),
  makeSyllable('じ', 'ji', 'zi'),
  makeSyllable('ず', 'zu', 'zu'),
  makeSyllable('ぜ', 'ze', 'ze'),
  makeSyllable('ぞ', 'zo', 'zo'),
  makeSyllable('た', 'ta', 'ta'),
  makeSyllable('ち', 'chi', 'ti', 'ci'),
  makeSyllable('つ', 'tsu', 'tu'),
  makeSyllable('て', 'te', 'te'),
  makeSyllable('と', 'to', 'to'),
  makeSyllable('だ', 'da', 'da'),
  makeSyllable('ぢ', 'ji', 'zi', 'di'),
  makeSyllable('づ', 'zu', 'zu', 'du'),
  makeSyllable('で', 'de', 'de'),
  makeSyllable('ど', 'do', 'do'),
  makeSyllable('な', 'na', 'na'),
  makeSyllable('に', 'ni', 'ni'),
  makeSyllable('ぬ', 'nu', 'nu'),
  makeSyllable('ね', 'ne', 'ne'),
  makeSyllable('の', 'no', 'no'),
  makeSyllable('は', 'ha', 'ha'),
  makeSyllable('ひ', 'hi', 'hi'),
  makeSyllable('ふ', 'fu', 'hu'),
  makeSyllable('へ', 'he', 'he'),
  makeSyllable('ほ', 'ho', 'ho'),
  makeSyllable('ば', 'ba', 'ba'),
  makeSyllable('び', 'bi', 'bi'),
  makeSyllable('ぶ', 'bu', 'bu'),
  makeSyllable('べ', 'be', 'be'),
  makeSyllable('ぼ', 'bo', 'bo'),
  makeSyllable('ぱ', 'pa', 'pa'),
  makeSyllable('ぴ', 'pi', 'pi'),
  makeSyllable('ぷ', 'pu', 'pu'),
  makeSyllable('ぺ', 'pe', 'pe'),
  makeSyllable('ぽ', 'po', 'po'),
  makeSyllable('ま', 'ma', 'ma'),
  makeSyllable('み', 'mi', 'mi'),
  makeSyllable('む', 'mu', 'mu'),
  makeSyllable('め', 'me', 'me'),
  makeSyllable('も', 'mo', 'mo'),
  makeSyllable('や', 'ya', 'ya'),
  makeSyllable('ゆ', 'yu', 'yu'),
  makeSyllable('よ', 'yo', 'yo'),
  makeSyllable('ら', 'ra', 'ra'),
  makeSyllable('り', 'ri', 'ri'),
  makeSyllable('る', 'ru', 'ru'),
  makeSyllable('れ', 're', 're'),
  makeSyllable('ろ', 'ro', 'ro'),
  makeSyllable('わ', 'wa', 'wa'),
  makeSyllable('ゐ', 'wi', 'wi'),
  makeSyllable('ゑ', 'we', 'we'),
  makeSyllable('を', 'wo', 'wo'),
  makeSyllable('ゔ', 'vu', 'vu'),
  makeSyllable('ぁ', 'xa', 'xa'),
  makeSyllable('ぃ', 'xi', 'xi'),
  makeSyllable('ぅ', 'xu', 'xu'),
  makeSyllable('ぇ', 'xe', 'xe'),
  makeSyllable('ぉ', 'xo', 'xo'),
  makeSyllable('ゃ', 'xya', 'xya'),
  makeSyllable('ゅ', 'xyu', 'xyu'),
  makeSyllable('ょ', 'xyo', 'xyo'),
  makeSyllable('ゎ', 'xwa', 'xwa'),
  makeSyllable('っ', 'xtsu', 'xtu'),
].sort((s1, s2) => {
  if (s2.maxRomajiLength !== s1.maxRomajiLength) {
    return s2.maxRomajiLength - s1.maxRomajiLength;
  }
  return s2.hiragana.length - s1.hiragana.length;
});

const ROMAJI_MAP = new Map();
const KANA_SYLLABLE_MAP = new Map();

for (const s of SYLLABLES) {
  for (const r of s.romajis) {
    const first = r.value[0];
    if (!ROMAJI_MAP.has(first)) ROMAJI_MAP.set(first, []);
    ROMAJI_MAP.get(first).push(r);
  }
  const kFirst = s.hiragana[0];
  if (!KANA_SYLLABLE_MAP.has(kFirst)) KANA_SYLLABLE_MAP.set(kFirst, []);
  KANA_SYLLABLE_MAP.get(kFirst).push(s);
}

function normalizeRomaji(ch) {
  if (ch >= 'Ａ' && ch <= 'Ｚ') return String.fromCharCode(ch.charCodeAt(0) - 'Ａ'.charCodeAt(0) + 97);
  if (ch >= 'ａ' && ch <= 'ｚ') return String.fromCharCode(ch.charCodeAt(0) - 'ａ'.charCodeAt(0) + 97);
  if (ch >= 'A' && ch <= 'Z') return String.fromCharCode(ch.charCodeAt(0) + 32);
  if (ch === '’' || ch === '＇') return "'";
  if (ch === '，') return ',';
  if (ch === '．') return '.';
  if (ch === '　') return ' ';
  return ch;
}

function isVowel(ch) {
  return ch === 'a' || ch === 'i' || ch === 'u' || ch === 'e' || ch === 'o';
}

function isConsonant(ch) {
  return ch >= 'a' && ch <= 'z' && !isVowel(ch);
}

function toHiraganaChar(ch) {
  if (ch >= 'ァ' && ch <= 'ヶ') {
    return String.fromCharCode(ch.charCodeAt(0) - HIRAGANA_KATAKANA_DIFF);
  }
  return ch;
}

function toKatakanaChar(ch) {
  if (ch >= 'ぁ' && ch <= 'ゖ') {
    return String.fromCharCode(ch.charCodeAt(0) + HIRAGANA_KATAKANA_DIFF);
  }
  return ch;
}

function romajiRunEnd(val, idx) {
  let i = idx;
  while (i < val.length) {
    const ch = normalizeRomaji(val[i]);
    if (!((ch >= 'a' && ch <= 'z') || ch === "'")) break;
    i++;
  }
  return i;
}

function romajiMatches(val, start, end, pattern) {
  if (end - start < pattern.length) return false;
  for (let i = 0; i < pattern.length; i++) {
    if (normalizeRomaji(val[start + i]) !== pattern[i]) return false;
  }
  return true;
}

function findRomaji(val, start, end) {
  const list = ROMAJI_MAP.get(normalizeRomaji(val[start]));
  if (!list) return null;
  for (const r of list) {
    if (romajiMatches(val, start, end, r.value)) return r;
  }
  return null;
}

function kanaMatches(val, start, end, hiragana) {
  if (end - start < hiragana.length) return false;
  for (let i = 0; i < hiragana.length; i++) {
    if (toHiraganaChar(val[start + i]) !== hiragana[i]) return false;
  }
  return true;
}

function findKanaSyllable(val, start, end) {
  if (end <= start) return null;
  const list = KANA_SYLLABLE_MAP.get(toHiraganaChar(val[start]));
  if (!list) return null;
  for (const s of list) {
    if (kanaMatches(val, start, end, s.hiragana)) return s;
  }
  return null;
}

function convertRomajiChunk(val, start, end, toRomajiMode, hepburn) {
  let out = '';
  let i = start;
  while (i < end) {
    const ch = normalizeRomaji(val[i]);
    const nch = i + 1 < end ? normalizeRomaji(val[i + 1]) : '\0';

    if (ch === "'") return null;

    if (ch === 'n') {
      if (nch === '\0') {
        out += toRomajiMode ? 'n' : 'ん';
        i++;
        continue;
      }
      if (nch === "'") {
        out += toRomajiMode ? "n'" : 'ん';
        i += 2;
        continue;
      }
      if (!isVowel(nch) && nch !== 'y') {
        out += toRomajiMode ? 'n' : 'ん';
        i++;
        continue;
      }
    }

    if (ch === nch && isConsonant(ch) && ch !== 'n') {
      out += toRomajiMode ? ch : 'っ';
      i++;
      continue;
    }

    const r = findRomaji(val, i, end);
    if (!r) return null;
    out += toRomajiMode ? (hepburn ? r.hepburn : r.kunrei) : r.hiragana;
    i += r.value.length;
  }
  return out;
}

function toKana(val, katakana) {
  let sb = '';
  for (let i = 0; i < val.length; ) {
    const romajiEnd = romajiRunEnd(val, i);
    if (i < romajiEnd) {
      const converted = convertRomajiChunk(val, i, romajiEnd, false, true);
      if (converted !== null) {
        if (katakana) {
          for (const ch of converted) sb += toKatakanaChar(ch);
        } else {
          sb += converted;
        }
      } else {
        sb += val.slice(i, romajiEnd);
      }
      i = romajiEnd;
      continue;
    }

    const ch = normalizeRomaji(val[i]);
    const kanaPunc = ch === ',' ? '、' : ch === '.' ? '。' : null;
    if (kanaPunc && sb.length > 0) {
      const last = sb[sb.length - 1];
      const isKana = (last >= 'ぁ' && last <= 'ゖ') || (last >= 'ァ' && last <= 'ヶ');
      if (isKana) {
        const nextIdx = i + 1;
        if (nextIdx === val.length || val[nextIdx] === '\n' || val[nextIdx] === '\r') {
          sb += kanaPunc;
          i = nextIdx;
          continue;
        }
        if (normalizeRomaji(val[nextIdx]) === ' ') {
          sb += kanaPunc;
          i = nextIdx + 1;
          continue;
        }
      }
    }

    sb += katakana ? toKatakanaChar(val[i]) : toHiraganaChar(val[i]);
    i++;
  }
  return sb;
}

function lastVowel(str) {
  for (let i = str.length - 1; i >= 0; i--) {
    if (isVowel(str[i])) return str[i];
  }
  return null;
}

function toRomaji(val, hepburn) {
  let sb = '';
  for (let i = 0; i < val.length; ) {
    const romajiEnd = romajiRunEnd(val, i);
    if (i < romajiEnd) {
      const converted = convertRomajiChunk(val, i, romajiEnd, true, hepburn);
      sb += converted !== null ? converted : val.slice(i, romajiEnd);
      i = romajiEnd;
      continue;
    }

    const ch = val[i];
    const punc = (ch === '、' || ch === ',' || ch === '，') ? ','
      : (ch === '。' || ch === '.' || ch === '．') ? '.'
        : null;
    if (punc) {
      sb += punc;
      const nextIdx = i + 1;
      if (nextIdx === val.length || val[nextIdx] === '\n' || val[nextIdx] === '\r') {
        i = nextIdx;
      } else if (normalizeRomaji(val[nextIdx]) === ' ') {
        sb += ' ';
        i = nextIdx + 1;
      } else {
        if (ch === '、' || ch === '。') sb += ' ';
        i = nextIdx;
      }
      continue;
    }

    const hira = toHiraganaChar(ch);
    if (hira === 'っ') {
      const nextSyl = findKanaSyllable(val, i + 1, val.length);
      const nextRom = nextSyl ? (hepburn ? nextSyl.hepburn : nextSyl.kunrei) : null;
      if (!nextRom || isVowel(nextRom[0])) {
        sb += 'xtsu';
      } else if (nextRom.startsWith('ch')) {
        sb += 't';
      } else {
        sb += nextRom[0];
      }
      i++;
      continue;
    }

    if (hira === 'ん') {
      const nextSyl = findKanaSyllable(val, i + 1, val.length);
      const nextRom = nextSyl ? (hepburn ? nextSyl.hepburn : nextSyl.kunrei) : null;
      sb += 'n';
      if (nextRom && (isVowel(nextRom[0]) || nextRom[0] === 'y')) {
        sb += "'";
      }
      i++;
      continue;
    }

    if (ch === 'ー') {
      sb += lastVowel(sb) ?? 'ー';
      i++;
      continue;
    }

    const syl = findKanaSyllable(val, i, val.length);
    if (syl) {
      sb += hepburn ? syl.hepburn : syl.kunrei;
      i += syl.hiragana.length;
      continue;
    }

    sb += ch;
    i++;
  }
  return sb;
}

export function convertJapaneseKana(val, script = KanaScript.HIRAGANA) {
  if (val === null || val === undefined) {
    return null;
  }
  const normalized = val.normalize('NFC');
  switch (script) {
    case KanaScript.KATAKANA:
      return toKana(normalized, true);
    case KanaScript.ROMAJI_HEPBURN:
      return toRomaji(normalized, true);
    case KanaScript.ROMAJI_KUNREI:
      return toRomaji(normalized, false);
    case KanaScript.HIRAGANA:
    default:
      return toKana(normalized, false);
  }
}
