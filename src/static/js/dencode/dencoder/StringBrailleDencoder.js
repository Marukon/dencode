const Type = {
	UpperLetter: 'UpperLetter',
	LowerLetter: 'LowerLetter',
	Number: 'Number',
	Symbol: 'Symbol',
	JP_Kana: 'JP_Kana',
};

const Indicator = {
	CapitalWord: 'CapitalWord',
	CapitalPassage: 'CapitalPassage',
	AngleBracket: 'AngleBracket',
	CurlyBracket: 'CurlyBracket',
	SquareBracket: 'SquareBracket',
	RoundBracket: 'RoundBracket',
	DoubleQuote: 'DoubleQuote',
	SingleQuote: 'SingleQuote',
	DoubleAngleQuote: 'DoubleAngleQuote',
	JP_Gaiji: 'JP_Gaiji',
	JP_CornerBracket: 'JP_CornerBracket',
	JP_CornerBracket2: 'JP_CornerBracket2',
	JP_WhiteCornerBracket: 'JP_WhiteCornerBracket',
	JP_RoundBracket: 'JP_RoundBracket',
	JP_RoundBracket2: 'JP_RoundBracket2',
	JP_WhiteParenthesis: 'JP_WhiteParenthesis',
};

const BRACKET_INDICATORS = new Set([
	Indicator.AngleBracket,
	Indicator.CurlyBracket,
	Indicator.SquareBracket,
	Indicator.RoundBracket,
	Indicator.DoubleQuote,
	Indicator.SingleQuote,
	Indicator.DoubleAngleQuote,
	Indicator.JP_CornerBracket,
	Indicator.JP_CornerBracket2,
	Indicator.JP_WhiteCornerBracket,
	Indicator.JP_RoundBracket,
	Indicator.JP_RoundBracket2,
	Indicator.JP_WhiteParenthesis,
]);

function charAt0(str, idx) {
	return idx >= 0 && idx < str.length ? str[idx] : '\0';
}

function isBraille(ch) {
	return ch >= '\u2800' && ch <= '\u283F';
}

function isWhitespace(ch) {
	return ch === '　' || ch === '\u2800' || (ch !== '\0' && /\s/.test(ch));
}

function isNewLine(ch) {
	return ch === '\r' || ch === '\n';
}

function isLineEnd(ch) {
	return isNewLine(ch) || ch === '\0';
}

function isNumber(ch) {
	return (ch >= '0' && ch <= '9') || (ch >= '０' && ch <= '９');
}

function isUpperCaseLetter(ch) {
	return (ch >= 'A' && ch <= 'Z') || (ch >= 'Ａ' && ch <= 'Ｚ');
}

function isLowerCaseLetter(ch) {
	return (ch >= 'a' && ch <= 'z') || (ch >= 'ａ' && ch <= 'ｚ');
}

function isLowerCaseLetterA2J(ch) {
	return (ch >= 'a' && ch <= 'j') || (ch >= 'ａ' && ch <= 'ｊ');
}

function toUpperCaseLetter(ch) {
	if (ch >= 'a' && ch <= 'z') {
		return String.fromCharCode(ch.charCodeAt(0) + ('A'.charCodeAt(0) - 'a'.charCodeAt(0)));
	}
	if (ch >= 'ａ' && ch <= 'ｚ') {
		return String.fromCharCode(ch.charCodeAt(0) + ('Ａ'.charCodeAt(0) - 'ａ'.charCodeAt(0)));
	}
	return ch;
}

function toLowerCaseLetter(ch) {
	if (ch >= 'A' && ch <= 'Z') {
		return String.fromCharCode(ch.charCodeAt(0) + ('a'.charCodeAt(0) - 'A'.charCodeAt(0)));
	}
	if (ch >= 'Ａ' && ch <= 'Ｚ') {
		return String.fromCharCode(ch.charCodeAt(0) + ('ａ'.charCodeAt(0) - 'Ａ'.charCodeAt(0)));
	}
	return ch;
}

function isUpperLetters(value, from, len) {
	const to = from + len;
	if (value.length < to) {
		return false;
	}
	for (let i = from; i < to; i++) {
		const ch = value[i];
		if (!isUpperCaseLetter(ch)) {
			return i !== from && !isLowerCaseLetter(ch);
		}
	}
	return true;
}

function isNotLowerLetters(value, from, maxLen, minLetterCount, minWhitespaceCount) {
	if (value.length <= from) {
		return false;
	}
	const to = Math.min(from + maxLen, value.length);
	let letterCount = 0;
	let whitespaceCount = 0;
	for (let i = from; i < to; i++) {
		const ch = value[i];
		if (isLowerCaseLetter(ch)) {
			return false;
		}
		if (isUpperCaseLetter(ch)) {
			letterCount++;
		} else if (isWhitespace(ch)) {
			whitespaceCount++;
		}
		if (minLetterCount <= letterCount && minWhitespaceCount <= whitespaceCount) {
			return true;
		}
	}
	return false;
}

function removeIndicator(indicatorList, indicator) {
	const idx = indicatorList.lastIndexOf(indicator);
	if (idx === -1) {
		return [];
	}
	return indicatorList.splice(idx, indicatorList.length - idx);
}

function getLastBracketIndicator(indicatorList) {
	for (let i = indicatorList.length - 1; i >= 0; i--) {
		const indicator = indicatorList[i];
		if (BRACKET_INDICATORS.has(indicator)) {
			return indicator;
		}
	}
	return null;
}

const NUMBER_TO_BRAILLE = {
	'1': '⠁', '１': '⠁',
	'2': '⠃', '２': '⠃',
	'3': '⠉', '３': '⠉',
	'4': '⠙', '４': '⠙',
	'5': '⠑', '５': '⠑',
	'6': '⠋', '６': '⠋',
	'7': '⠛', '７': '⠛',
	'8': '⠓', '８': '⠓',
	'9': '⠊', '９': '⠊',
	'0': '⠚', '０': '⠚',
};

const BRAILLE_TO_NUMBER_HALF = {
	'⠁': '1', '⠃': '2', '⠉': '3', '⠙': '4', '⠑': '5',
	'⠋': '6', '⠛': '7', '⠓': '8', '⠊': '9', '⠚': '0',
};

const BRAILLE_TO_NUMBER_FULL = {
	'⠁': '１', '⠃': '２', '⠉': '３', '⠙': '４', '⠑': '５',
	'⠋': '６', '⠛': '７', '⠓': '８', '⠊': '９', '⠚': '０',
};

function numberToBraille(ch) {
	return NUMBER_TO_BRAILLE[ch] || ch;
}

function brailleToNumber(ch, fullWidth) {
	return (fullWidth ? BRAILLE_TO_NUMBER_FULL[ch] : BRAILLE_TO_NUMBER_HALF[ch]) || ch;
}

function numericSymbolToBraille(ch) {
	switch (ch) {
		case '.': case '．': return '⠲';
		case ',': case '，': return '⠂';
		case '\u2007': return '⠐';
		default: return ch;
	}
}

function isNumericSymbol(ch) {
	return numericSymbolToBraille(ch) !== ch;
}

function brailleToNumericSymbol(ch) {
	switch (ch) {
		case '⠲': return '.';
		case '⠂': return ',';
		case '⠐': return '\u2007';
		default: return ch;
	}
}

const LETTER_TO_BRAILLE = {
	a: '⠁', 'ａ': '⠁', b: '⠃', 'ｂ': '⠃', c: '⠉', 'ｃ': '⠉', d: '⠙', 'ｄ': '⠙',
	e: '⠑', 'ｅ': '⠑', f: '⠋', 'ｆ': '⠋', g: '⠛', 'ｇ': '⠛', h: '⠓', 'ｈ': '⠓',
	i: '⠊', 'ｉ': '⠊', j: '⠚', 'ｊ': '⠚', k: '⠅', 'ｋ': '⠅', l: '⠇', 'ｌ': '⠇',
	m: '⠍', 'ｍ': '⠍', n: '⠝', 'ｎ': '⠝', o: '⠕', 'ｏ': '⠕', p: '⠏', 'ｐ': '⠏',
	q: '⠟', 'ｑ': '⠟', r: '⠗', 'ｒ': '⠗', s: '⠎', 'ｓ': '⠎', t: '⠞', 'ｔ': '⠞',
	u: '⠥', 'ｕ': '⠥', v: '⠧', 'ｖ': '⠧', w: '⠺', 'ｗ': '⠺', x: '⠭', 'ｘ': '⠭',
	y: '⠽', 'ｙ': '⠽', z: '⠵', 'ｚ': '⠵',
};

const BRAILLE_TO_LETTER_HALF = {
	'⠁': 'a', '⠃': 'b', '⠉': 'c', '⠙': 'd', '⠑': 'e', '⠋': 'f', '⠛': 'g', '⠓': 'h',
	'⠊': 'i', '⠚': 'j', '⠅': 'k', '⠇': 'l', '⠍': 'm', '⠝': 'n', '⠕': 'o', '⠏': 'p',
	'⠟': 'q', '⠗': 'r', '⠎': 's', '⠞': 't', '⠥': 'u', '⠧': 'v', '⠺': 'w', '⠭': 'x',
	'⠽': 'y', '⠵': 'z',
};

const BRAILLE_TO_LETTER_FULL = {
	'⠁': 'ａ', '⠃': 'ｂ', '⠉': 'ｃ', '⠙': 'ｄ', '⠑': 'ｅ', '⠋': 'ｆ', '⠛': 'ｇ', '⠓': 'ｈ',
	'⠊': 'ｉ', '⠚': 'ｊ', '⠅': 'ｋ', '⠇': 'ｌ', '⠍': 'ｍ', '⠝': 'ｎ', '⠕': 'ｏ', '⠏': 'ｐ',
	'⠟': 'ｑ', '⠗': 'ｒ', '⠎': 'ｓ', '⠞': 'ｔ', '⠥': 'ｕ', '⠧': 'ｖ', '⠺': 'ｗ', '⠭': 'ｘ',
	'⠽': 'ｙ', '⠵': 'ｚ',
};

function letterToBraille(ch) {
	return LETTER_TO_BRAILLE[ch] || ch;
}

function brailleToLetter(ch, fullWidth) {
	return (fullWidth ? BRAILLE_TO_LETTER_FULL[ch] : BRAILLE_TO_LETTER_HALF[ch]) || ch;
}

function openingSymbolToBraille(ch, indicatorList) {
	switch (ch) {
		case '<': case '＜': indicatorList.push(Indicator.AngleBracket); return '⠈⠣';
		case '{': case '｛': indicatorList.push(Indicator.CurlyBracket); return '⠸⠣';
		case '[': case '［': indicatorList.push(Indicator.SquareBracket); return '⠨⠣';
		case '(': case '（': indicatorList.push(Indicator.RoundBracket); return '⠐⠣';
		case '“': indicatorList.push(Indicator.DoubleQuote); return '⠘⠦';
		case '‘': indicatorList.push(Indicator.SingleQuote); return '⠠⠘⠦';
		case '«': indicatorList.push(Indicator.DoubleAngleQuote); return '⠨⠦';
		default: return null;
	}
}

function closingSymbolToBraille(ch, indicatorList) {
	let indicator = null;
	let braille = null;
	switch (ch) {
		case '>': case '＞': indicator = Indicator.AngleBracket; braille = '⠈⠜'; break;
		case '}': case '｝': indicator = Indicator.CurlyBracket; braille = '⠸⠜'; break;
		case ']': case '］': indicator = Indicator.SquareBracket; braille = '⠨⠜'; break;
		case ')': case '）': indicator = Indicator.RoundBracket; braille = '⠐⠜'; break;
		case '”': indicator = Indicator.DoubleQuote; braille = '⠘⠴'; break;
		case '’': indicator = Indicator.SingleQuote; braille = '⠠⠘⠴'; break;
		case '»': indicator = Indicator.DoubleAngleQuote; braille = '⠨⠴'; break;
		default: break;
	}
	if (braille == null) {
		return null;
	}
	if (removeIndicator(indicatorList, indicator).includes(Indicator.CapitalPassage)) {
		braille = '⠠⠄' + braille;
	}
	return braille;
}

const SYMBOL_TO_BRAILLE = {
	',': '⠂', '，': '⠂',
	';': '⠆', '；': '⠆',
	'!': '⠖', '！': '⠖',
	'?': '⠦', '？': '⠦',
	':': '⠒', '：': '⠒',
	'.': '⠲', '．': '⠲',
	"'": '⠄', '＇': '⠄',
	'-': '⠤', '－': '⠤',
	'′': '⠶',
	'″': '⠶⠶',
	'@': '⠈⠁', '＠': '⠈⠁',
	'&': '⠈⠯', '＆': '⠈⠯',
	'£': '⠈⠇', '￡': '⠈⠇',
	'₣': '⠈⠋',
	'¢': '⠈⠉', '￠': '⠈⠉',
	'€': '⠈⠑',
	'$': '⠈⠎', '＄': '⠈⠎',
	'₦': '⠈⠝',
	'¥': '⠈⠽', '￥': '⠈⠽',
	'^': '⠈⠢', '＾': '⠈⠢',
	'~': '⠈⠔', '～': '⠈⠔',
	'®': '⠘⠗',
	'©': '⠘⠉',
	'´': '⠘⠌',
	'`': '⠘⠡', '｀': '⠘⠡',
	'™': '⠘⠞',
	'°': '⠘⠚',
	'♀': '⠘⠭',
	'♂': '⠘⠽',
	'¶': '⠘⠏',
	'§': '⠘⠎',
	'%': '⠨⠴', '％': '⠨⠴',
	'_': '⠨⠤', '＿': '⠨⠤',
	'|': '⠸⠳', '｜': '⠸⠳',
	'#': '⠸⠹', '＃': '⠸⠹',
	'•': '⠸⠲',
	'/': '⠸⠌', '／': '⠸⠌',
	'\\': '⠸⠡', '＼': '⠸⠡',
	'〃': '⠐⠂',
	'+': '⠐⠖', '＋': '⠐⠖',
	'×': '⠐⠦',
	'=': '⠐⠶', '＝': '⠐⠶',
	'÷': '⠐⠌',
	'*': '⠐⠔', '＊': '⠐⠔',
	'−': '⠐⠤',
	'—': '⠠⠤',
	'†': '⠈⠠⠹',
	'‡': '⠈⠠⠻',
	'¡': '⠘⠰⠖',
	'¿': '⠘⠰⠦',
};

function symbolToBraille(ch) {
	return SYMBOL_TO_BRAILLE[ch] || null;
}

function braille1ToSymbol(ch) {
	switch (ch) {
		case '⠂': return ',';
		case '⠆': return ';';
		case '⠖': return '!';
		case '⠦': return '?';
		case '⠒': return ':';
		case '⠲': return '.';
		case '⠄': return "'";
		case '⠤': return '-';
		case '⠶': return '′';
		case '\u2800': return ' ';
		default: return ch;
	}
}

const BRAILLE2_TO_SYMBOL = {
	'⠶': { '⠶': '″' },
	'⠈': {
		'⠣': '<', '⠜': '>', '⠁': '@', '⠯': '&', '⠇': '£', '⠋': '₣',
		'⠉': '¢', '⠑': '€', '⠎': '$', '⠝': '₦', '⠽': '¥', '⠢': '^', '⠔': '~',
	},
	'⠘': {
		'⠦': '“', '⠴': '”', '⠗': '®', '⠉': '©', '⠌': '´', '⠡': '`',
		'⠞': '™', '⠚': '°', '⠭': '♀', '⠽': '♂', '⠏': '¶', '⠎': '§',
	},
	'⠸': {
		'⠣': '{', '⠜': '}', '⠳': '|', '⠹': '#', '⠲': '•', '⠌': '/', '⠡': '\\',
	},
	'⠨': {
		'⠣': '[', '⠜': ']', '⠤': '_', '⠦': '«', '⠴': '»',
	},
	'⠐': {
		'⠣': '(', '⠜': ')', '⠂': '〃', '⠖': '+', '⠦': '×', '⠶': '=', '⠌': '÷', '⠔': '*', '⠤': '−',
	},
	'⠠': {
		'⠦': "'", '⠴': "'", '⠤': '—', '⠶': '"',
	},
};

function braille2ToSymbol(ch, ch2) {
	return BRAILLE2_TO_SYMBOL[ch]?.[ch2] || ch;
}

function braille3ToSymbol(ch, ch2, ch3) {
	if (ch === '⠈' && ch2 === '⠠') {
		if (ch3 === '⠹') return '†';
		if (ch3 === '⠻') return '‡';
	} else if (ch === '⠘' && ch2 === '⠰') {
		if (ch3 === '⠖') return '¡';
		if (ch3 === '⠦') return '¿';
	} else if (ch === '⠠' && ch2 === '⠘') {
		if (ch3 === '⠦') return '‘';
		if (ch3 === '⠴') return '’';
	}
	return ch;
}

function jp_numericSymbolToBraille(ch) {
	switch (ch) {
		case '.': case '．': return '⠂';
		case ',': case '，': return '⠄';
		default: return ch;
	}
}

function jp_isNumericSymbol(ch) {
	return jp_numericSymbolToBraille(ch) !== ch;
}

function jp_brailleToNumericSymbol(ch) {
	switch (ch) {
		case '⠂': return '．';
		case '⠄': return '，';
		default: return ch;
	}
}

const JP_KANA1_TO_BRAILLE = {
	'ア': '⠁', 'あ': '⠁', 'イ': '⠃', 'い': '⠃', 'ウ': '⠉', 'う': '⠉', 'エ': '⠋', 'え': '⠋', 'オ': '⠊', 'お': '⠊',
	'カ': '⠡', 'か': '⠡', 'キ': '⠣', 'き': '⠣', 'ク': '⠩', 'く': '⠩', 'ケ': '⠫', 'け': '⠫', 'コ': '⠪', 'こ': '⠪',
	'サ': '⠱', 'さ': '⠱', 'シ': '⠳', 'し': '⠳', 'ス': '⠹', 'す': '⠹', 'セ': '⠻', 'せ': '⠻', 'ソ': '⠺', 'そ': '⠺',
	'タ': '⠕', 'た': '⠕', 'チ': '⠗', 'ち': '⠗', 'ツ': '⠝', 'つ': '⠝', 'テ': '⠟', 'て': '⠟', 'ト': '⠞', 'と': '⠞',
	'ナ': '⠅', 'な': '⠅', 'ニ': '⠇', 'に': '⠇', 'ヌ': '⠍', 'ぬ': '⠍', 'ネ': '⠏', 'ね': '⠏', 'ノ': '⠎', 'の': '⠎',
	'ハ': '⠥', 'は': '⠥', 'ヒ': '⠧', 'ひ': '⠧', 'フ': '⠭', 'ふ': '⠭', 'ヘ': '⠯', 'へ': '⠯', 'ホ': '⠮', 'ほ': '⠮',
	'マ': '⠵', 'ま': '⠵', 'ミ': '⠷', 'み': '⠷', 'ム': '⠽', 'む': '⠽', 'メ': '⠿', 'め': '⠿', 'モ': '⠾', 'も': '⠾',
	'ラ': '⠑', 'ら': '⠑', 'リ': '⠓', 'り': '⠓', 'ル': '⠙', 'る': '⠙', 'レ': '⠛', 'れ': '⠛', 'ロ': '⠚', 'ろ': '⠚',
	'ヤ': '⠌', 'や': '⠌', 'ユ': '⠬', 'ゆ': '⠬', 'ヨ': '⠜', 'よ': '⠜',
	'ワ': '⠄', 'わ': '⠄', 'ヰ': '⠆', 'ゐ': '⠆', 'ヱ': '⠖', 'ゑ': '⠖', 'ヲ': '⠔', 'を': '⠔',
	'ン': '⠴', 'ん': '⠴', 'ッ': '⠂', 'っ': '⠂', 'ー': '⠒',
	'ヴ': '⠐⠉', 'ゔ': '⠐⠉',
	'ガ': '⠐⠡', 'が': '⠐⠡', 'ギ': '⠐⠣', 'ぎ': '⠐⠣', 'グ': '⠐⠩', 'ぐ': '⠐⠩', 'ゲ': '⠐⠫', 'げ': '⠐⠫', 'ゴ': '⠐⠪', 'ご': '⠐⠪',
	'ザ': '⠐⠱', 'ざ': '⠐⠱', 'ジ': '⠐⠳', 'じ': '⠐⠳', 'ズ': '⠐⠹', 'ず': '⠐⠹', 'ゼ': '⠐⠻', 'ぜ': '⠐⠻', 'ゾ': '⠐⠺', 'ぞ': '⠐⠺',
	'ダ': '⠐⠕', 'だ': '⠐⠕', 'ヂ': '⠐⠗', 'ぢ': '⠐⠗', 'ヅ': '⠐⠝', 'づ': '⠐⠝', 'デ': '⠐⠟', 'で': '⠐⠟', 'ド': '⠐⠞', 'ど': '⠐⠞',
	'バ': '⠐⠥', 'ば': '⠐⠥', 'ビ': '⠐⠧', 'び': '⠐⠧', 'ブ': '⠐⠭', 'ぶ': '⠐⠭', 'ベ': '⠐⠯', 'べ': '⠐⠯', 'ボ': '⠐⠮', 'ぼ': '⠐⠮',
	'パ': '⠠⠥', 'ぱ': '⠠⠥', 'ピ': '⠠⠧', 'ぴ': '⠠⠧', 'プ': '⠠⠭', 'ぷ': '⠠⠭', 'ペ': '⠠⠯', 'ぺ': '⠠⠯', 'ポ': '⠠⠮', 'ぽ': '⠠⠮',
};

function jp_kana1ToBraille(ch) {
	return JP_KANA1_TO_BRAILLE[ch] || null;
}

const JP_KANA2_TO_BRAILLE = new Map([
	['イェ', '⠈⠋'], ['いぇ', '⠈⠋'],
	['キャ', '⠈⠡'], ['きゃ', '⠈⠡'], ['キュ', '⠈⠩'], ['きゅ', '⠈⠩'], ['キェ', '⠈⠫'], ['きぇ', '⠈⠫'], ['キョ', '⠈⠪'], ['きょ', '⠈⠪'],
	['シャ', '⠈⠱'], ['しゃ', '⠈⠱'], ['シュ', '⠈⠹'], ['しゅ', '⠈⠹'], ['シェ', '⠈⠻'], ['しぇ', '⠈⠻'], ['ショ', '⠈⠺'], ['しょ', '⠈⠺'],
	['スィ', '⠈⠳'], ['すぃ', '⠈⠳'],
	['チャ', '⠈⠕'], ['ちゃ', '⠈⠕'], ['チュ', '⠈⠝'], ['ちゅ', '⠈⠝'], ['チェ', '⠈⠟'], ['ちぇ', '⠈⠟'], ['チョ', '⠈⠞'], ['ちょ', '⠈⠞'],
	['ティ', '⠈⠗'], ['てぃ', '⠈⠗'], ['テュ', '⠨⠝'], ['てゅ', '⠨⠝'],
	['ニャ', '⠈⠅'], ['にゃ', '⠈⠅'], ['ニュ', '⠈⠍'], ['にゅ', '⠈⠍'], ['ニェ', '⠈⠏'], ['にぇ', '⠈⠏'], ['ニョ', '⠈⠎'], ['にょ', '⠈⠎'],
	['ヒャ', '⠈⠥'], ['ひゃ', '⠈⠥'], ['ヒュ', '⠈⠭'], ['ひゅ', '⠈⠭'], ['ヒェ', '⠈⠯'], ['ひぇ', '⠈⠯'], ['ヒョ', '⠈⠮'], ['ひょ', '⠈⠮'],
	['ミャ', '⠈⠵'], ['みゃ', '⠈⠵'], ['ミュ', '⠈⠽'], ['みゅ', '⠈⠽'], ['ミョ', '⠈⠾'], ['みょ', '⠈⠾'],
	['リャ', '⠈⠑'], ['りゃ', '⠈⠑'], ['リュ', '⠈⠙'], ['りゅ', '⠈⠙'], ['リョ', '⠈⠚'], ['りょ', '⠈⠚'],
	['ギャ', '⠘⠡'], ['ぎゃ', '⠘⠡'], ['ギュ', '⠘⠩'], ['ぎゅ', '⠘⠩'], ['ギョ', '⠘⠪'], ['ぎょ', '⠘⠪'],
	['ジャ', '⠘⠱'], ['じゃ', '⠘⠱'], ['ジュ', '⠘⠹'], ['じゅ', '⠘⠹'], ['ジェ', '⠘⠻'], ['じぇ', '⠘⠻'], ['ジョ', '⠘⠺'], ['じょ', '⠘⠺'],
	['ズィ', '⠘⠳'], ['ずぃ', '⠘⠳'],
	['ヂャ', '⠘⠕'], ['ぢゃ', '⠘⠕'], ['ヂュ', '⠘⠝'], ['ぢゅ', '⠘⠝'], ['ヂョ', '⠘⠞'], ['ぢょ', '⠘⠞'],
	['ディ', '⠘⠗'], ['でぃ', '⠘⠗'], ['デュ', '⠸⠝'], ['でゅ', '⠸⠝'],
	['ビャ', '⠘⠥'], ['びゃ', '⠘⠥'], ['ビュ', '⠘⠭'], ['びゅ', '⠘⠭'], ['ビョ', '⠘⠮'], ['びょ', '⠘⠮'],
	['ピャ', '⠨⠥'], ['ぴゃ', '⠨⠥'], ['ピュ', '⠨⠭'], ['ぴゅ', '⠨⠭'], ['ピョ', '⠨⠮'], ['ぴょ', '⠨⠮'],
	['ウァ', '⠢⠁'], ['うぁ', '⠢⠁'], ['ウィ', '⠢⠃'], ['うぃ', '⠢⠃'], ['ウェ', '⠢⠋'], ['うぇ', '⠢⠋'], ['ウォ', '⠢⠊'], ['うぉ', '⠢⠊'],
	['クァ', '⠢⠡'], ['くぁ', '⠢⠡'], ['クィ', '⠢⠣'], ['くぃ', '⠢⠣'], ['クェ', '⠢⠫'], ['くぇ', '⠢⠫'], ['クォ', '⠢⠪'], ['くぉ', '⠢⠪'],
	['ツァ', '⠢⠕'], ['つぁ', '⠢⠕'], ['ツィ', '⠢⠗'], ['つぃ', '⠢⠗'], ['ツェ', '⠢⠟'], ['つぇ', '⠢⠟'], ['ツォ', '⠢⠞'], ['つぉ', '⠢⠞'],
	['トゥ', '⠢⠝'], ['とぅ', '⠢⠝'],
	['ファ', '⠢⠥'], ['ふぁ', '⠢⠥'], ['フィ', '⠢⠧'], ['ふぃ', '⠢⠧'], ['フェ', '⠢⠯'], ['ふぇ', '⠢⠯'], ['フォ', '⠢⠮'], ['ふぉ', '⠢⠮'],
	['フュ', '⠨⠬'], ['ふゅ', '⠨⠬'], ['フョ', '⠨⠜'], ['ふょ', '⠨⠜'],
	['ヴァ', '⠲⠥'], ['ゔぁ', '⠲⠥'], ['ヴィ', '⠲⠧'], ['ゔぃ', '⠲⠧'], ['ヴェ', '⠲⠯'], ['ゔぇ', '⠲⠯'], ['ヴォ', '⠲⠮'], ['ゔぉ', '⠲⠮'],
	['ヴュ', '⠸⠬'], ['ゔゅ', '⠸⠬'], ['ヴョ', '⠸⠜'], ['ゔょ', '⠸⠜'],
	['グァ', '⠲⠡'], ['ぐぁ', '⠲⠡'], ['グィ', '⠲⠣'], ['ぐぃ', '⠲⠣'], ['グェ', '⠲⠫'], ['ぐぇ', '⠲⠫'], ['グォ', '⠲⠪'], ['ぐぉ', '⠲⠪'],
	['ドゥ', '⠲⠝'], ['どぅ', '⠲⠝'],
]);

// Build also cross-script pairs (e.g. katakana + hiragana or vice versa) just like Java nested switch
const JP_KANA2_TO_BRAILLE_MIXED = (() => {
	const groups = [
		[['イ', 'い'], ['ェ', 'ぇ'], '⠈⠋'],
		[['キ', 'き'], ['ャ', 'ゃ'], '⠈⠡'], [['キ', 'き'], ['ュ', 'ゅ'], '⠈⠩'], [['キ', 'き'], ['ェ', 'ぇ'], '⠈⠫'], [['キ', 'き'], ['ョ', 'ょ'], '⠈⠪'],
		[['シ', 'し'], ['ャ', 'ゃ'], '⠈⠱'], [['シ', 'し'], ['ュ', 'ゅ'], '⠈⠹'], [['シ', 'し'], ['ェ', 'ぇ'], '⠈⠻'], [['シ', 'し'], ['ョ', 'ょ'], '⠈⠺'],
		[['ス', 'す'], ['ィ', 'ぃ'], '⠈⠳'],
		[['チ', 'ち'], ['ャ', 'ゃ'], '⠈⠕'], [['チ', 'ち'], ['ュ', 'ゅ'], '⠈⠝'], [['チ', 'ち'], ['ェ', 'ぇ'], '⠈⠟'], [['チ', 'ち'], ['ョ', 'ょ'], '⠈⠞'],
		[['テ', 'て'], ['ィ', 'ぃ'], '⠈⠗'], [['テ', 'て'], ['ュ', 'ゅ'], '⠨⠝'],
		[['ニ', 'に'], ['ャ', 'ゃ'], '⠈⠅'], [['ニ', 'に'], ['ュ', 'ゅ'], '⠈⠍'], [['ニ', 'に'], ['ェ', 'ぇ'], '⠈⠏'], [['ニ', 'に'], ['ョ', 'ょ'], '⠈⠎'],
		[['ヒ', 'ひ'], ['ャ', 'ゃ'], '⠈⠥'], [['ヒ', 'ひ'], ['ュ', 'ゅ'], '⠈⠭'], [['ヒ', 'ひ'], ['ェ', 'ぇ'], '⠈⠯'], [['ヒ', 'ひ'], ['ョ', 'ょ'], '⠈⠮'],
		[['ミ', 'み'], ['ャ', 'ゃ'], '⠈⠵'], [['ミ', 'み'], ['ュ', 'ゅ'], '⠈⠽'], [['ミ', 'み'], ['ョ', 'ょ'], '⠈⠾'],
		[['リ', 'り'], ['ャ', 'ゃ'], '⠈⠑'], [['リ', 'り'], ['ュ', 'ゅ'], '⠈⠙'], [['リ', 'り'], ['ョ', 'ょ'], '⠈⠚'],
		[['ギ', 'ぎ'], ['ャ', 'ゃ'], '⠘⠡'], [['ギ', 'ぎ'], ['ュ', 'ゅ'], '⠘⠩'], [['ギ', 'ぎ'], ['ョ', 'ょ'], '⠘⠪'],
		[['ジ', 'じ'], ['ャ', 'ゃ'], '⠘⠱'], [['ジ', 'じ'], ['ュ', 'ゅ'], '⠘⠹'], [['ジ', 'じ'], ['ェ', 'ぇ'], '⠘⠻'], [['ジ', 'じ'], ['ョ', 'ょ'], '⠘⠺'],
		[['ズ', 'ず'], ['ィ', 'ぃ'], '⠘⠳'],
		[['ヂ', 'ぢ'], ['ャ', 'ゃ'], '⠘⠕'], [['ヂ', 'ぢ'], ['ュ', 'ゅ'], '⠘⠝'], [['ヂ', 'ぢ'], ['ョ', 'ょ'], '⠘⠞'],
		[['デ', 'で'], ['ィ', 'ぃ'], '⠘⠗'], [['デ', 'で'], ['ュ', 'ゅ'], '⠸⠝'],
		[['ビ', 'び'], ['ャ', 'ゃ'], '⠘⠥'], [['ビ', 'び'], ['ュ', 'ゅ'], '⠘⠭'], [['ビ', 'び'], ['ョ', 'ょ'], '⠘⠮'],
		[['ピ', 'ぴ'], ['ャ', 'ゃ'], '⠨⠥'], [['ピ', 'ぴ'], ['ュ', 'ゅ'], '⠨⠭'], [['ピ', 'ぴ'], ['ョ', 'ょ'], '⠨⠮'],
		[['ウ', 'う'], ['ァ', 'ぁ'], '⠢⠁'], [['ウ', 'う'], ['ィ', 'ぃ'], '⠢⠃'], [['ウ', 'う'], ['ェ', 'ぇ'], '⠢⠋'], [['ウ', 'う'], ['ォ', 'ぉ'], '⠢⠊'],
		[['ク', 'く'], ['ァ', 'ぁ'], '⠢⠡'], [['ク', 'く'], ['ィ', 'ぃ'], '⠢⠣'], [['ク', 'く'], ['ェ', 'ぇ'], '⠢⠫'], [['ク', 'く'], ['ォ', 'ぉ'], '⠢⠪'],
		[['ツ', 'つ'], ['ァ', 'ぁ'], '⠢⠕'], [['ツ', 'つ'], ['ィ', 'ぃ'], '⠢⠗'], [['ツ', 'つ'], ['ェ', 'ぇ'], '⠢⠟'], [['ツ', 'つ'], ['ォ', 'ぉ'], '⠢⠞'],
		[['ト', 'と'], ['ゥ', 'ぅ'], '⠢⠝'],
		[['フ', 'ふ'], ['ァ', 'ぁ'], '⠢⠥'], [['フ', 'ふ'], ['ィ', 'ぃ'], '⠢⠧'], [['フ', 'ふ'], ['ェ', 'ぇ'], '⠢⠯'], [['フ', 'ふ'], ['ォ', 'ぉ'], '⠢⠮'],
		[['フ', 'ふ'], ['ュ', 'ゅ'], '⠨⠬'], [['フ', 'ふ'], ['ョ', 'ょ'], '⠨⠜'],
		[['ヴ', 'ゔ'], ['ァ', 'ぁ'], '⠲⠥'], [['ヴ', 'ゔ'], ['ィ', 'ぃ'], '⠲⠧'], [['ヴ', 'ゔ'], ['ェ', 'ぇ'], '⠲⠯'], [['ヴ', 'ゔ'], ['ォ', 'ぉ'], '⠲⠮'],
		[['ヴ', 'ゔ'], ['ュ', 'ゅ'], '⠸⠬'], [['ヴ', 'ゔ'], ['ョ', 'ょ'], '⠸⠜'],
		[['グ', 'ぐ'], ['ァ', 'ぁ'], '⠲⠡'], [['グ', 'ぐ'], ['ィ', 'ぃ'], '⠲⠣'], [['グ', 'ぐ'], ['ェ', 'ぇ'], '⠲⠫'], [['グ', 'ぐ'], ['ォ', 'ぉ'], '⠲⠪'],
		[['ド', 'ど'], ['ゥ', 'ぅ'], '⠲⠝'],
	];
	const m = new Map(JP_KANA2_TO_BRAILLE);
	for (const [c1s, c2s, br] of groups) {
		for (const c1 of c1s) {
			for (const c2 of c2s) {
				m.set(c1 + c2, br);
			}
		}
	}
	return m;
})();

function jp_kana2ToBraille(ch, ch2) {
	return JP_KANA2_TO_BRAILLE_MIXED.get(ch + ch2) || null;
}

const JP_LOWER_KANA_TO_BRAILLE = {
	'ァ': '⠘⠁', 'ぁ': '⠘⠁', 'ィ': '⠘⠃', 'ぃ': '⠘⠃', 'ゥ': '⠘⠉', 'ぅ': '⠘⠉', 'ェ': '⠘⠋', 'ぇ': '⠘⠋', 'ォ': '⠘⠊', 'ぉ': '⠘⠊',
	'ャ': '⠘⠌', 'ゃ': '⠘⠌', 'ュ': '⠘⠬', 'ゅ': '⠘⠬', 'ョ': '⠘⠜', 'ょ': '⠘⠜', 'ヮ': '⠘⠄', 'ゎ': '⠘⠄',
};

function jp_lowerKanaToBraille(ch) {
	return JP_LOWER_KANA_TO_BRAILLE[ch] || null;
}

const JP_BRAILLE1_TO_KANA1_KATA = {
	'⠁': 'ア', '⠃': 'イ', '⠉': 'ウ', '⠋': 'エ', '⠊': 'オ',
	'⠡': 'カ', '⠣': 'キ', '⠩': 'ク', '⠫': 'ケ', '⠪': 'コ',
	'⠱': 'サ', '⠳': 'シ', '⠹': 'ス', '⠻': 'セ', '⠺': 'ソ',
	'⠕': 'タ', '⠗': 'チ', '⠝': 'ツ', '⠟': 'テ', '⠞': 'ト',
	'⠅': 'ナ', '⠇': 'ニ', '⠍': 'ヌ', '⠏': 'ネ', '⠎': 'ノ',
	'⠥': 'ハ', '⠧': 'ヒ', '⠭': 'フ', '⠯': 'ヘ', '⠮': 'ホ',
	'⠵': 'マ', '⠷': 'ミ', '⠽': 'ム', '⠿': 'メ', '⠾': 'モ',
	'⠑': 'ラ', '⠓': 'リ', '⠙': 'ル', '⠛': 'レ', '⠚': 'ロ',
	'⠌': 'ヤ', '⠬': 'ユ', '⠜': 'ヨ',
	'⠄': 'ワ', '⠆': 'ヰ', '⠖': 'ヱ', '⠔': 'ヲ',
	'⠴': 'ン', '⠂': 'ッ', '⠒': 'ー',
};

const JP_BRAILLE1_TO_KANA1_HIRA = {
	'⠁': 'あ', '⠃': 'い', '⠉': 'う', '⠋': 'え', '⠊': 'お',
	'⠡': 'か', '⠣': 'き', '⠩': 'く', '⠫': 'け', '⠪': 'こ',
	'⠱': 'さ', '⠳': 'し', '⠹': 'す', '⠻': 'せ', '⠺': 'そ',
	'⠕': 'た', '⠗': 'ち', '⠝': 'つ', '⠟': 'て', '⠞': 'と',
	'⠅': 'な', '⠇': 'に', '⠍': 'ぬ', '⠏': 'ね', '⠎': 'の',
	'⠥': 'は', '⠧': 'ひ', '⠭': 'ふ', '⠯': 'へ', '⠮': 'ほ',
	'⠵': 'ま', '⠷': 'み', '⠽': 'む', '⠿': 'め', '⠾': 'も',
	'⠑': 'ら', '⠓': 'り', '⠙': 'る', '⠛': 'れ', '⠚': 'ろ',
	'⠌': 'や', '⠬': 'ゆ', '⠜': 'よ',
	'⠄': 'わ', '⠆': 'ゐ', '⠖': 'ゑ', '⠔': 'を',
	'⠴': 'ん', '⠂': 'っ', '⠒': 'ー',
};

function jp_braille1ToKana1(ch, hiragana) {
	return (hiragana ? JP_BRAILLE1_TO_KANA1_HIRA[ch] : JP_BRAILLE1_TO_KANA1_KATA[ch]) || ch;
}

const JP_BRAILLE2_TO_KANA1_KATA = {
	'⠐': {
		'⠉': 'ヴ',
		'⠡': 'ガ', '⠣': 'ギ', '⠩': 'グ', '⠫': 'ゲ', '⠪': 'ゴ',
		'⠱': 'ザ', '⠳': 'ジ', '⠹': 'ズ', '⠻': 'ゼ', '⠺': 'ゾ',
		'⠕': 'ダ', '⠗': 'ヂ', '⠝': 'ヅ', '⠟': 'デ', '⠞': 'ド',
		'⠥': 'バ', '⠧': 'ビ', '⠭': 'ブ', '⠯': 'ベ', '⠮': 'ボ',
	},
	'⠠': {
		'⠥': 'パ', '⠧': 'ピ', '⠭': 'プ', '⠯': 'ペ', '⠮': 'ポ',
	},
};

const JP_BRAILLE2_TO_KANA1_HIRA = {
	'⠐': {
		'⠉': 'ゔ',
		'⠡': 'が', '⠣': 'ぎ', '⠩': 'ぐ', '⠫': 'げ', '⠪': 'ご',
		'⠱': 'ざ', '⠳': 'じ', '⠹': 'ず', '⠻': 'ぜ', '⠺': 'ぞ',
		'⠕': 'だ', '⠗': 'ぢ', '⠝': 'づ', '⠟': 'で', '⠞': 'ど',
		'⠥': 'ば', '⠧': 'び', '⠭': 'ぶ', '⠯': 'べ', '⠮': 'ぼ',
	},
	'⠠': {
		'⠥': 'ぱ', '⠧': 'ぴ', '⠭': 'ぷ', '⠯': 'ぺ', '⠮': 'ぽ',
	},
};

function jp_braille2ToKana1(ch, ch2, hiragana) {
	return (hiragana ? JP_BRAILLE2_TO_KANA1_HIRA[ch]?.[ch2] : JP_BRAILLE2_TO_KANA1_KATA[ch]?.[ch2]) || ch;
}

const JP_BRAILLE2_TO_KANA2_KATA = {
	'⠈': {
		'⠋': 'イェ',
		'⠡': 'キャ', '⠩': 'キュ', '⠫': 'キェ', '⠪': 'キョ',
		'⠱': 'シャ', '⠹': 'シュ', '⠻': 'シェ', '⠺': 'ショ',
		'⠳': 'スィ',
		'⠕': 'チャ', '⠝': 'チュ', '⠟': 'チェ', '⠞': 'チョ',
		'⠗': 'ティ',
		'⠅': 'ニャ', '⠍': 'ニュ', '⠏': 'ニェ', '⠎': 'ニョ',
		'⠥': 'ヒャ', '⠭': 'ヒュ', '⠯': 'ヒェ', '⠮': 'ヒョ',
		'⠵': 'ミャ', '⠽': 'ミュ', '⠾': 'ミョ',
		'⠑': 'リャ', '⠙': 'リュ', '⠚': 'リョ',
	},
	'⠘': {
		'⠡': 'ギャ', '⠩': 'ギュ', '⠪': 'ギョ',
		'⠱': 'ジャ', '⠹': 'ジュ', '⠻': 'ジェ', '⠺': 'ジョ',
		'⠳': 'ズィ',
		'⠕': 'ヂャ', '⠝': 'ヂュ', '⠞': 'ヂョ',
		'⠗': 'ディ',
		'⠥': 'ビャ', '⠭': 'ビュ', '⠮': 'ビョ',
	},
	'⠨': {
		'⠝': 'テュ',
		'⠥': 'ピャ', '⠭': 'ピュ', '⠮': 'ピョ',
		'⠬': 'フュ', '⠜': 'フョ',
	},
	'⠢': {
		'⠁': 'ウァ', '⠃': 'ウィ', '⠋': 'ウェ', '⠊': 'ウォ',
		'⠡': 'クァ', '⠣': 'クィ', '⠫': 'クェ', '⠪': 'クォ',
		'⠕': 'ツァ', '⠗': 'ツィ', '⠟': 'ツェ', '⠞': 'ツォ',
		'⠝': 'トゥ',
		'⠥': 'ファ', '⠧': 'フィ', '⠯': 'フェ', '⠮': 'フォ',
	},
	'⠲': {
		'⠥': 'ヴァ', '⠧': 'ヴィ', '⠯': 'ヴェ', '⠮': 'ヴォ',
		'⠡': 'グァ', '⠣': 'グィ', '⠫': 'グェ', '⠪': 'グォ',
		'⠝': 'ドゥ',
	},
	'⠸': {
		'⠝': 'デュ', '⠬': 'ヴュ', '⠜': 'ヴョ',
	},
};

const JP_BRAILLE2_TO_KANA2_HIRA = {
	'⠈': {
		'⠋': 'いぇ',
		'⠡': 'きゃ', '⠩': 'きゅ', '⠫': 'きぇ', '⠪': 'きょ',
		'⠱': 'しゃ', '⠹': 'しゅ', '⠻': 'しぇ', '⠺': 'しょ',
		'⠳': 'すぃ',
		'⠕': 'ちゃ', '⠝': 'ちゅ', '⠟': 'ちぇ', '⠞': 'ちょ',
		'⠗': 'てぃ',
		'⠅': 'にゃ', '⠍': 'にゅ', '⠏': 'にぇ', '⠎': 'にょ',
		'⠥': 'ひゃ', '⠭': 'ひゅ', '⠯': 'ひぇ', '⠮': 'ひょ',
		'⠵': 'みゃ', '⠽': 'みゅ', '⠾': 'みょ',
		'⠑': 'りゃ', '⠙': 'りゅ', '⠚': 'りょ',
	},
	'⠘': {
		'⠡': 'ぎゃ', '⠩': 'ぎゅ', '⠪': 'ぎょ',
		'⠱': 'じゃ', '⠹': 'じゅ', '⠻': 'じぇ', '⠺': 'じょ',
		'⠳': 'ずぃ',
		'⠕': 'ぢゃ', '⠝': 'ぢゅ', '⠞': 'ぢょ',
		'⠗': 'でぃ',
		'⠥': 'びゃ', '⠭': 'びゅ', '⠮': 'びょ',
	},
	'⠨': {
		'⠝': 'てゅ',
		'⠥': 'ぴゃ', '⠭': 'ぴゅ', '⠮': 'ぴょ',
		'⠬': 'ふゅ', '⠜': 'ふょ',
	},
	'⠢': {
		'⠁': 'うぁ', '⠃': 'うぃ', '⠋': 'うぇ', '⠊': 'うぉ',
		'⠡': 'くぁ', '⠣': 'くぃ', '⠫': 'くぇ', '⠪': 'くぉ',
		'⠕': 'つぁ', '⠗': 'つぃ', '⠟': 'つぇ', '⠞': 'つぉ',
		'⠝': 'とぅ',
		'⠥': 'ふぁ', '⠧': 'ふぃ', '⠯': 'ふぇ', '⠮': 'ふぉ',
	},
	'⠲': {
		'⠥': 'ゔぁ', '⠧': 'ゔぃ', '⠯': 'ゔぇ', '⠮': 'ゔぉ',
		'⠡': 'ぐぁ', '⠣': 'ぐぃ', '⠫': 'ぐぇ', '⠪': 'ぐぉ',
		'⠝': 'どぅ',
	},
	'⠸': {
		'⠝': 'でゅ', '⠬': 'ゔゅ', '⠜': 'ゔょ',
	},
};

function jp_braille2ToKana2(ch, ch2, hiragana) {
	return (hiragana ? JP_BRAILLE2_TO_KANA2_HIRA[ch]?.[ch2] : JP_BRAILLE2_TO_KANA2_KATA[ch]?.[ch2]) || null;
}

function jp_braille2ToLowerKana(ch, ch2, hiragana) {
	if (ch !== '⠘') {
		return ch;
	}
	switch (ch2) {
		case '⠁': return hiragana ? 'ぁ' : 'ァ';
		case '⠃': return hiragana ? 'ぃ' : 'ィ';
		case '⠉': return hiragana ? 'ぅ' : 'ゥ';
		case '⠋': return hiragana ? 'ぇ' : 'ェ';
		case '⠊': return hiragana ? 'ぉ' : 'ォ';
		case '⠌': return hiragana ? 'ゃ' : 'ャ';
		case '⠬': return hiragana ? 'ゅ' : 'ュ';
		case '⠜': return hiragana ? 'ょ' : 'ョ';
		case '⠄': return hiragana ? 'ゎ' : 'ヮ';
		default: return ch;
	}
}

function jp_bracketSymbolToBraille(ch, indicatorList) {
	const lastBracket = getLastBracketIndicator(indicatorList);
	switch (ch) {
		case '「':
			if (lastBracket === Indicator.JP_CornerBracket) {
				indicatorList.push(Indicator.JP_CornerBracket2);
				return '⠰⠄';
			}
			indicatorList.push(Indicator.JP_CornerBracket);
			return '⠤';
		case '『':
			indicatorList.push(Indicator.JP_WhiteCornerBracket);
			return '⠰⠤';
		case '(': case '（':
			if (lastBracket === Indicator.JP_RoundBracket) {
				indicatorList.push(Indicator.JP_RoundBracket2);
				return '⠐⠶';
			}
			indicatorList.push(Indicator.JP_RoundBracket);
			return '⠶';
		case '⦅': case '｟':
			indicatorList.push(Indicator.JP_WhiteParenthesis);
			return '⠰⠶';
		case '」':
			if (lastBracket === Indicator.JP_CornerBracket2) {
				removeIndicator(indicatorList, Indicator.JP_CornerBracket2);
				return '⠠⠆';
			}
			removeIndicator(indicatorList, Indicator.JP_CornerBracket);
			return '⠤';
		case '』':
			removeIndicator(indicatorList, Indicator.JP_WhiteCornerBracket);
			return '⠤⠆';
		case ')': case '）':
			if (lastBracket === Indicator.JP_RoundBracket2) {
				removeIndicator(indicatorList, Indicator.JP_RoundBracket2);
				return '⠶⠂';
			}
			removeIndicator(indicatorList, Indicator.JP_RoundBracket);
			return '⠶';
		case '⦆': case '｠':
			removeIndicator(indicatorList, Indicator.JP_WhiteParenthesis);
			return '⠶⠆';
		default:
			return null;
	}
}

function jp_braille1ToBracketSymbol(ch, indicatorList) {
	const lastBracket = getLastBracketIndicator(indicatorList);
	if (ch === '⠤') {
		if (lastBracket === Indicator.JP_CornerBracket) {
			removeIndicator(indicatorList, Indicator.JP_CornerBracket);
			return '」';
		}
		indicatorList.push(Indicator.JP_CornerBracket);
		return '「';
	}
	if (ch === '⠶') {
		if (lastBracket === Indicator.JP_RoundBracket) {
			removeIndicator(indicatorList, Indicator.JP_RoundBracket);
			return '）';
		}
		indicatorList.push(Indicator.JP_RoundBracket);
		return '（';
	}
	return ch;
}

function jp_braille2ToBracketSymbol(ch, ch2, indicatorList) {
	if (ch === '⠰' && ch2 === '⠄') {
		indicatorList.push(Indicator.JP_CornerBracket2);
		return '「';
	} else if (ch === '⠠' && ch2 === '⠆') {
		removeIndicator(indicatorList, Indicator.JP_CornerBracket2);
		return '」';
	} else if (ch === '⠰' && ch2 === '⠤') {
		indicatorList.push(Indicator.JP_WhiteCornerBracket);
		return '『';
	} else if (ch === '⠤' && ch2 === '⠆') {
		removeIndicator(indicatorList, Indicator.JP_WhiteCornerBracket);
		return '』';
	} else if (ch === '⠐' && ch2 === '⠶') {
		indicatorList.push(Indicator.JP_RoundBracket2);
		return '（';
	} else if (ch === '⠶' && ch2 === '⠂') {
		removeIndicator(indicatorList, Indicator.JP_RoundBracket2);
		return '）';
	} else if (ch === '⠰' && ch2 === '⠶') {
		indicatorList.push(Indicator.JP_WhiteParenthesis);
		return '｟';
	} else if (ch === '⠶' && ch2 === '⠆') {
		removeIndicator(indicatorList, Indicator.JP_WhiteParenthesis);
		return '｠';
	}
	return ch;
}

function jp_symbolToBraille(ch) {
	switch (ch) {
		case '%': case '％': return '⠰⠏';
		case '&': case '＆': return '⠰⠯';
		case '#': case '＃': return '⠰⠩';
		case '*': case '＊': return '⠰⠡';
		case '@': case '＠': return '⠰⠪';
		case '○': return '⠂⠵';
		case '△': return '⠂⠷';
		case '□': return '⠂⠽';
		case '×': return '⠂⠿';
		case '〜': return '⠤⠤';
		default: return null;
	}
}

function jp_braille2ToSymbol(ch, ch2) {
	if (ch === '⠰') {
		switch (ch2) {
			case '⠏': return '％';
			case '⠯': return '＆';
			case '⠩': return '＃';
			case '⠡': return '＊';
			case '⠪': return '＠';
			default: return ch;
		}
	} else if (ch === '⠂') {
		switch (ch2) {
			case '⠵': return '○';
			case '⠷': return '△';
			case '⠽': return '□';
			case '⠿': return '×';
			default: return ch;
		}
	} else if (ch === '⠤' && ch2 === '⠤') {
		return '〜';
	}
	return ch;
}

function jp_isBracketPair(ch1, ch2) {
	switch (ch1) {
		case '「': return ch2 === '」';
		case '『': return ch2 === '』';
		case '（': case '(': return ch2 === '）' || ch2 === ')';
		case '｟': case '⦅': return ch2 === '｠' || ch2 === '⦆';
		default: return false;
	}
}

function jp_isNumericBraille(ch) {
	return brailleToNumber(ch, true) !== ch || jp_brailleToNumericSymbol(ch) !== ch;
}

function jp_isTrailingCharacter(ch) {
	return isLineEnd(ch)
		|| isWhitespace(ch)
		|| ch === '、'
		|| ch === '。'
		|| ch === '？' || ch === '?'
		|| ch === '！' || ch === '!'
		|| ch === '」'
		|| ch === '』'
		|| ch === '）' || ch === ')'
		|| ch === '｠' || ch === '⦆';
}

function jp_isTrailingBraille(ch) {
	return isLineEnd(ch)
		|| ch === '\u2800'
		|| ch === '⠰'
		|| ch === '⠲'
		|| ch === '⠢'
		|| ch === '⠖'
		|| ch === '⠤'
		|| ch === '⠶';
}

function countBlankBraille(ch1, ch2 = '\0') {
	let count = 0;
	if (ch1 === '\u2800') {
		count++;
		if (ch2 === '\u2800') {
			count++;
		}
	}
	return count;
}

function encStrBrailleUEB1(value) {
	if (!value) {
		return '';
	}
	const len = value.length;
	let prevType = null;
	const indicatorList = [];
	const out = [];

	for (let i = 0; i < len; i++) {
		const ch = value[i];
		if (isNumber(ch)) {
			if (prevType !== Type.Number) {
				out.push('⠼');
			}
			out.push(numberToBraille(ch));
			prevType = Type.Number;
		} else if (prevType === Type.Number && isNumericSymbol(ch)) {
			out.push(numericSymbolToBraille(ch));
		} else if (isLowerCaseLetter(ch)) {
			if (indicatorList.includes(Indicator.CapitalWord) || indicatorList.includes(Indicator.CapitalPassage)) {
				out.push('⠠⠄');
				removeIndicator(indicatorList, Indicator.CapitalWord);
				removeIndicator(indicatorList, Indicator.CapitalPassage);
			} else if (prevType === Type.Number && isLowerCaseLetterA2J(ch)) {
				out.push('⠰');
			}
			out.push(letterToBraille(ch));
			prevType = Type.LowerLetter;
		} else if (isUpperCaseLetter(ch)) {
			if (!indicatorList.includes(Indicator.CapitalWord) && !indicatorList.includes(Indicator.CapitalPassage)) {
				if (isNotLowerLetters(value, i + 1, 10, 2, 1)) {
					out.push('⠠⠠⠠');
					indicatorList.push(Indicator.CapitalPassage);
				} else if (isUpperLetters(value, i + 1, 1)) {
					out.push('⠠⠠');
					indicatorList.push(Indicator.CapitalWord);
				} else {
					out.push('⠠');
				}
			}
			out.push(letterToBraille(toLowerCaseLetter(ch)));
			prevType = Type.UpperLetter;
		} else if (isNewLine(ch)) {
			if (indicatorList.includes(Indicator.CapitalPassage)) {
				out.push('⠠⠄');
			}
			out.push(ch);
			prevType = null;
			indicatorList.length = 0;
		} else if (isWhitespace(ch)) {
			out.push('\u2800');
			prevType = null;
		} else if (ch === '—' && charAt0(value, i + 1) === '—') {
			out.push('⠐⠠⠤');
			i++;
			prevType = Type.Symbol;
		} else if (ch === '"') {
			if (prevType == null) {
				out.push('⠦');
				indicatorList.push(Indicator.DoubleQuote);
			} else if (indicatorList.includes(Indicator.DoubleQuote)) {
				if (removeIndicator(indicatorList, Indicator.DoubleQuote).includes(Indicator.CapitalPassage)) {
					out.push('⠠⠄');
				}
				out.push('⠴');
			} else {
				out.push('⠠⠶');
			}
			prevType = Type.Symbol;
		} else {
			let s;
			if ((s = openingSymbolToBraille(ch, indicatorList)) != null) {
				out.push(s);
				prevType = Type.Symbol;
			} else if ((s = closingSymbolToBraille(ch, indicatorList)) != null) {
				out.push(s);
				prevType = Type.Symbol;
			} else if ((s = symbolToBraille(ch)) != null) {
				out.push(s);
				prevType = Type.Symbol;
			} else {
				out.push(ch);
				prevType = null;
			}
		}

		if (prevType !== Type.UpperLetter) {
			removeIndicator(indicatorList, Indicator.CapitalWord);
		}
	}

	if (indicatorList.includes(Indicator.CapitalPassage)) {
		out.push('⠠⠄');
		removeIndicator(indicatorList, Indicator.CapitalPassage);
	}

	return out.join('');
}

function decStrBrailleUEB1(value) {
	if (!value) {
		return '';
	}
	const len = value.length;
	const lastIdx = len - 1;
	let prevType = null;
	let inCapitalLetter = false;
	let inCapitalWord = false;
	let inCapitalPassage = false;
	let sb = '';

	for (let i = 0; i <= lastIdx; i++) {
		const ch = value[i];
		const ch2 = charAt0(value, i + 1);
		const ch3 = charAt0(value, i + 2);

		inCapitalWord = inCapitalWord && (prevType === Type.UpperLetter);

		if (isBraille(ch)) {
			let dch;
			if (prevType === Type.Number && (dch = brailleToNumber(ch, false)) !== ch) {
				sb += dch;
				prevType = Type.Number;
			} else if (prevType === Type.Number && (dch = brailleToNumericSymbol(ch)) !== ch) {
				sb += dch;
				prevType = Type.Number;
			} else if ((dch = brailleToLetter(ch, false)) !== ch) {
				if (inCapitalLetter || inCapitalWord || inCapitalPassage) {
					dch = toUpperCaseLetter(dch);
					prevType = Type.UpperLetter;
					inCapitalLetter = false;
				} else {
					prevType = Type.LowerLetter;
				}
				sb += dch;
			} else if (ch === '\u2800') {
				sb += ' ';
				prevType = null;
			} else if (prevType == null && ch === '⠦') {
				sb += '"';
				prevType = Type.Symbol;
			} else if (ch === '⠴') {
				sb += '"';
				prevType = Type.Symbol;
			} else if (ch === '⠠' && ch2 === '⠴') {
				sb += "'";
				i++;
				prevType = Type.Symbol;
			} else if (ch === '⠨' && ch2 === '⠴' && (prevType === Type.Number || !sb.includes('«'))) {
				sb += '%';
				i++;
				prevType = Type.Symbol;
			} else if (ch === '⠼') {
				prevType = Type.Number;
			} else if (ch === '⠰') {
				if (prevType === Type.Number) {
					prevType = null;
				}
			} else if ((dch = braille3ToSymbol(ch, ch2, ch3)) !== ch) {
				sb += dch;
				i += 2;
				prevType = Type.Symbol;
			} else if ((dch = braille2ToSymbol(ch, ch2)) !== ch) {
				sb += dch;
				i++;
				prevType = Type.Symbol;
			} else if ((dch = braille1ToSymbol(ch)) !== ch) {
				sb += dch;
				prevType = Type.Symbol;
			} else if (ch === '⠐' && ch2 === '⠠' && ch3 === '⠤') {
				sb += '——';
				i += 2;
				prevType = Type.Symbol;
			} else if (ch === '⠠' && ch2 === '⠄') {
				i++;
				prevType = null;
				inCapitalLetter = false;
				inCapitalWord = false;
				inCapitalPassage = false;
			} else if (ch === '⠠' && ch2 === '⠠' && ch3 === '⠠') {
				i += 2;
				prevType = Type.UpperLetter;
				inCapitalPassage = true;
			} else if (ch === '⠠' && ch2 === '⠠') {
				i++;
				prevType = Type.UpperLetter;
				inCapitalWord = true;
			} else if (ch === '⠠') {
				prevType = Type.UpperLetter;
				inCapitalLetter = true;
			} else {
				sb += ch;
				prevType = null;
			}
		} else {
			sb += ch;
			prevType = null;
		}
	}

	return sb;
}

function encStrBrailleJapanese(value) {
	if (!value) {
		return '';
	}
	const len = value.length;
	let prevType = null;
	const indicatorList = [];
	const out = [];

	for (let i = 0; i < len; i++) {
		const ch = value[i];
		const ch2 = charAt0(value, i + 1);

		if (isNumber(ch)) {
			if (prevType !== Type.Number) {
				out.push('⠼');
			}
			out.push(numberToBraille(ch));
			prevType = Type.Number;
			removeIndicator(indicatorList, Indicator.JP_Gaiji);
		} else if (prevType === Type.Number && jp_isNumericSymbol(ch)) {
			out.push(jp_numericSymbolToBraille(ch));
		} else if (isLowerCaseLetter(ch)) {
			if (!indicatorList.includes(Indicator.JP_Gaiji)) {
				out.push('⠰');
				indicatorList.push(Indicator.JP_Gaiji);
			}
			if (indicatorList.includes(Indicator.CapitalWord)) {
				out.push('⠰');
				removeIndicator(indicatorList, Indicator.CapitalWord);
			}
			out.push(letterToBraille(ch));
			prevType = Type.LowerLetter;
		} else if (isUpperCaseLetter(ch)) {
			if (!indicatorList.includes(Indicator.JP_Gaiji)) {
				out.push('⠰');
				indicatorList.push(Indicator.JP_Gaiji);
			}
			if (!indicatorList.includes(Indicator.CapitalWord)) {
				if (isUpperLetters(value, i + 1, 2)) {
					out.push('⠠⠠');
					indicatorList.push(Indicator.CapitalWord);
				} else {
					out.push('⠠');
				}
			}
			out.push(letterToBraille(toLowerCaseLetter(ch)));
			prevType = Type.UpperLetter;
		} else if ((ch === '.' || ch === '．') && indicatorList.includes(Indicator.JP_Gaiji)) {
			out.push('⠲');
			prevType = Type.LowerLetter;
		} else if (ch === '/' || (ch === '／' && indicatorList.includes(Indicator.JP_Gaiji))) {
			out.push('⠌');
			prevType = Type.LowerLetter;
		} else if (isNewLine(ch)) {
			out.push(ch);
			prevType = null;
			indicatorList.length = 0;
		} else if (isWhitespace(ch)) {
			out.push('\u2800');
			prevType = null;
			removeIndicator(indicatorList, Indicator.JP_Gaiji);
		} else if (ch === '-' || ch === '－') {
			if (indicatorList.includes(Indicator.JP_CornerBracket)) {
				out.push('\u2800');
			} else {
				out.push('⠤');
			}
			prevType = Type.Symbol;
			removeIndicator(indicatorList, Indicator.JP_Gaiji);
		} else {
			const isPrevNumber = prevType === Type.Number;
			const isPrevGaiji = indicatorList.includes(Indicator.JP_Gaiji);
			let tsunagiIndicator = false;
			let trailingBlanks = 0;
			let dstr;

			removeIndicator(indicatorList, Indicator.JP_Gaiji);

			if (ch === '、') {
				dstr = '⠰';
				prevType = Type.Symbol;
				trailingBlanks = 1;
			} else if (ch === '。') {
				dstr = '⠲';
				prevType = Type.Symbol;
				trailingBlanks = 2;
			} else if (ch === '?' || ch === '？') {
				dstr = '⠢';
				prevType = Type.Symbol;
				trailingBlanks = 2;
			} else if (ch === '!' || ch === '！') {
				dstr = '⠖';
				prevType = Type.Symbol;
				trailingBlanks = 2;
			} else if (ch === '・') {
				dstr = '⠐';
				prevType = Type.Symbol;
				trailingBlanks = 1;
			} else {
				if ((dstr = jp_kana2ToBraille(ch, ch2)) != null) {
					prevType = Type.JP_Kana;
					tsunagiIndicator = (isPrevNumber && jp_isNumericBraille(dstr[0])) || isPrevGaiji;
					i++;
				} else if ((dstr = jp_kana1ToBraille(ch)) != null) {
					prevType = Type.JP_Kana;
					tsunagiIndicator = (isPrevNumber && jp_isNumericBraille(dstr[0])) || isPrevGaiji;
				} else if ((dstr = jp_lowerKanaToBraille(ch)) != null) {
					prevType = Type.JP_Kana;
				} else if ((dstr = jp_bracketSymbolToBraille(ch, indicatorList)) != null) {
					prevType = Type.Symbol;
					if (jp_isBracketPair(ch2, ch)) {
						trailingBlanks = 1;
					}
				} else if ((dstr = jp_symbolToBraille(ch)) != null) {
					prevType = Type.Symbol;
				} else {
					dstr = null;
					prevType = null;
				}
			}

			if (dstr == null) {
				out.push(ch);
			} else {
				if (tsunagiIndicator) {
					out.push('⠤');
				}
				out.push(dstr);
				if (trailingBlanks !== 0 && !jp_isTrailingCharacter(ch2)) {
					for (let bi = 0; bi < trailingBlanks; bi++) {
						out.push('\u2800');
					}
				}
			}
		}

		if (prevType !== Type.UpperLetter) {
			removeIndicator(indicatorList, Indicator.CapitalWord);
		}
	}

	return out.join('');
}

function decStrBrailleJapanese(value, hiragana) {
	if (!value) {
		return '';
	}
	const len = value.length;
	const lastIdx = len - 1;
	let prevType = null;
	let inCapitalLetter = false;
	let inCapitalWord = false;
	const bracketIndicators = [];
	const out = [];

	for (let i = 0; i <= lastIdx; i++) {
		const ch = value[i];
		const ch2 = charAt0(value, i + 1);
		const ch3 = charAt0(value, i + 2);

		inCapitalWord = inCapitalWord && (prevType === Type.UpperLetter);

		if (isBraille(ch)) {
			let dch;
			let dstr;
			if (prevType === Type.Number && (dch = brailleToNumber(ch, true)) !== ch) {
				out.push(dch);
				prevType = Type.Number;
			} else if (prevType === Type.Number && (dch = jp_brailleToNumericSymbol(ch)) !== ch) {
				out.push(dch);
			} else if ((prevType === Type.LowerLetter || prevType === Type.UpperLetter) && ch === '⠠') {
				if (ch === '⠠' && ch2 === '⠠') {
					i++;
					prevType = Type.UpperLetter;
					inCapitalWord = true;
				} else {
					prevType = Type.UpperLetter;
					inCapitalLetter = true;
				}
			} else if ((prevType === Type.LowerLetter || prevType === Type.UpperLetter) && (dch = brailleToLetter(ch, true)) !== ch) {
				if (inCapitalLetter || inCapitalWord) {
					dch = toUpperCaseLetter(dch);
					prevType = Type.UpperLetter;
					inCapitalLetter = false;
				} else {
					prevType = Type.LowerLetter;
				}
				out.push(dch);
			} else if ((prevType === Type.LowerLetter || prevType === Type.UpperLetter) && ch === '⠲') {
				out.push('．');
				prevType = Type.LowerLetter;
			} else if ((prevType === Type.LowerLetter || prevType === Type.UpperLetter) && ch === '⠌') {
				out.push('／');
				prevType = Type.LowerLetter;
			} else if ((prevType === Type.LowerLetter || prevType === Type.UpperLetter || prevType === Type.Number) && ch === '⠤') {
				if (ch2 === '⠰' || ch2 === '⠼') {
					out.push('－');
					prevType = Type.Symbol;
				} else {
					prevType = null;
				}
			} else if ((dch = jp_braille2ToLowerKana(ch, ch2, hiragana)) !== ch) {
				out.push(dch);
				prevType = Type.JP_Kana;
				i++;
			} else if ((dch = jp_braille2ToSymbol(ch, ch2)) !== ch) {
				out.push(dch);
				prevType = Type.Symbol;
				i++;
			} else if ((dch = jp_braille2ToBracketSymbol(ch, ch2, bracketIndicators)) !== ch) {
				out.push(dch);
				prevType = Type.Symbol;
				i++;
			} else if ((dch = jp_braille1ToBracketSymbol(ch, bracketIndicators)) !== ch) {
				out.push(dch);
				prevType = Type.Symbol;
			} else if (ch === '\u2800') {
				out.push('　');
				prevType = null;
			} else if (ch === '⠼') {
				prevType = Type.Number;
			} else if (ch === '⠰' && jp_isTrailingBraille(ch2)) {
				out.push('、');
				prevType = Type.Symbol;
				i += countBlankBraille(ch2);
			} else if (ch === '⠰') {
				prevType = Type.LowerLetter;
			} else if (ch === '⠲' && jp_isTrailingBraille(ch2)) {
				out.push('。');
				prevType = Type.Symbol;
				i += countBlankBraille(ch2, ch3);
			} else if (ch === '⠢' && jp_isTrailingBraille(ch2)) {
				out.push('？');
				prevType = Type.Symbol;
				i += countBlankBraille(ch2, ch3);
			} else if (ch === '⠖' && jp_isTrailingBraille(ch2)) {
				out.push('！');
				prevType = Type.Symbol;
				i += countBlankBraille(ch2, ch3);
			} else if (ch === '⠐' && jp_isTrailingBraille(ch2)) {
				out.push('・');
				prevType = Type.Symbol;
				i += countBlankBraille(ch2);
			} else if ((dch = jp_braille2ToKana1(ch, ch2, hiragana)) !== ch) {
				out.push(dch);
				prevType = Type.JP_Kana;
				i++;
			} else if ((dstr = jp_braille2ToKana2(ch, ch2, hiragana)) != null) {
				out.push(dstr);
				prevType = Type.JP_Kana;
				i++;
			} else if ((dch = jp_braille1ToKana1(ch, hiragana)) !== ch) {
				out.push(dch);
				prevType = Type.JP_Kana;
			} else {
				out.push(ch);
				prevType = null;
			}
		} else {
			out.push(ch);
			prevType = null;
		}
	}

	return out.join('');
}

export function encStrBraille(cond) {
	const variant = cond.option('string.braille.variant', 'ueb1');
	return variant === 'japanese'
		? encStrBrailleJapanese(cond.value())
		: encStrBrailleUEB1(cond.value());
}

export function decStrBraille(cond) {
	const variant = cond.option('string.braille.variant', 'ueb1');
	return variant === 'japanese'
		? decStrBrailleJapanese(cond.value(), false)
		: decStrBrailleUEB1(cond.value());
}
