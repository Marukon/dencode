import { appendCombinedSemiVoicedSoundMark, appendCombinedVoicedSoundMark } from './DencodeUtils.js';

const CHAR_UNDEF = '\0';

const JAPANESE_VOICED_SOUND_MARK_CHARS = 'ガギグゲゴザジズゼゾダヂヅデドバビブベボヴがぎぐげござじずぜぞだぢづでどばびぶべぼゔ';
const JAPANESE_UN_VOICED_SOUND_MARK_CHARS = 'カキクケコサシスセソタチツテトハヒフヘホウかきくけこさしすせそたちつてとはひふへほう';
const JAPANESE_SEMI_VOICED_SOUND_MARK_CHARS = 'パピプペポぱぴぷぺぽ';
const JAPANESE_UN_SEMI_VOICED_SOUND_MARK_CHARS = 'ハヒフヘホはひふへほ';

const MAP_INTERNATIONAL = [
	['.-', ['A', 'a']],
	['-...', ['B', 'b']],
	['-.-.', ['C', 'c']],
	['-..', ['D', 'd']],
	['.', ['E', 'e']],
	['..-.', ['F', 'f']],
	['--.', ['G', 'g']],
	['....', ['H', 'h']],
	['..', ['I', 'i']],
	['.---', ['J', 'j']],
	['-.-', ['K', 'k']],
	['.-..', ['L', 'l']],
	['--', ['M', 'm']],
	['-.', ['N', 'n']],
	['---', ['O', 'o']],
	['.--.', ['P', 'p']],
	['--.-', ['Q', 'q']],
	['.-.', ['R', 'r']],
	['...', ['S', 's']],
	['-', ['T', 't']],
	['..-', ['U', 'u']],
	['...-', ['V', 'v']],
	['.--', ['W', 'w']],
	['-..-', ['X', 'x', '×']],
	['-.--', ['Y', 'y']],
	['--..', ['Z', 'z']],

	['.----', ['1']],
	['..---', ['2']],
	['...--', ['3']],
	['....-', ['4']],
	['.....', ['5']],
	['-....', ['6']],
	['--...', ['7']],
	['---..', ['8']],
	['----.', ['9']],
	['-----', ['0']],

	['.-.-.-', ['.']],
	['--..--', [',']],
	['---...', [':']],
	['..--..', ['?']],
	['.----.', ["'"]],
	['-....-', ['-']],
	['-..-.', ['/']],
	['-.--.', ['(']],
	['-.--.-', [')']],
	['.-..-.', ['"']],
	['-...-', ['=']],
	['.-.-.', ['+']],
	['.--.-.', ['@']],

	['-.-.--', ['!']],
	['.-...', ['&']],
	['-.-.-.', [';']],
	['..--.-', ['_']],
	['...-..-', ['$']],
	['......', ['^']],

	['.--.-', ['À', 'à', 'Å', 'å']],
	['.-.-', ['Ä', 'ä', 'Æ', 'æ', 'Ą', 'ą']],
	['-.-..', ['Ć', 'ć', 'Ĉ', 'ĉ', 'Ç', 'ç']],
	['..-..', ['É', 'é', 'Ę', 'ę', 'Đ', 'đ']],
	['..--.', ['Ð', 'ð']],
	['.-..-', ['È', 'è', 'Ł', 'ł']],
	['--.-.', ['Ĝ', 'ĝ']],
	['----', ['Ĥ', 'ĥ', 'Š', 'š']],
	['.---.', ['Ĵ', 'ĵ']],
	['--.--', ['Ń', 'ń', 'Ñ', 'ñ']],
	['---.', ['Ó', 'ó', 'Ö', 'ö', 'Ø', 'ø']],
	['...-...', ['Ś', 'ś']],
	['...-.', ['Ŝ', 'ŝ']],
	['.--..', ['Þ', 'þ']],
	['..--', ['Ü', 'ü', 'Ŭ', 'ŭ']],
	['--..-.', ['Ź', 'ź']],
	['--..-', ['Ż', 'ż']],
];

const MAP_JAPANESE = [
	['.-', ['イ', 'ィ', 'い', 'ぃ']],
	['.-.-', ['ロ', 'ろ']],
	['-...', ['ハ', 'は']],
	['-.-.', ['ニ', 'に']],
	['-..', ['ホ', 'ほ']],
	['.', ['ヘ', 'へ']],
	['..-..', ['ト', 'と']],
	['..-.', ['チ', 'ち']],
	['--.', ['リ', 'り']],
	['....', ['ヌ', 'ぬ']],
	['-.--.', ['ル', 'る']],
	['.---', ['ヲ', 'を']],
	['-.-', ['ワ', 'わ']],
	['.-..', ['カ', 'か']],
	['--', ['ヨ', 'ョ', 'よ', 'ょ']],
	['-.', ['タ', 'た']],
	['---', ['レ', 'れ']],
	['---.', ['ソ', 'そ']],
	['.--.', ['ツ', 'ッ', 'つ', 'っ']],
	['--.-', ['ネ', 'ね']],
	['.-.', ['ナ', 'な']],
	['...', ['ラ', 'ら']],
	['-', ['ム', 'む']],
	['..-', ['ウ', 'ゥ', 'う', 'ぅ']],
	['.-..-', ['ヰ', 'ゐ']],
	['..--', ['ノ', 'の']],
	['.-...', ['オ', 'ォ', 'お', 'ぉ']],
	['...-', ['ク', 'く']],
	['.--', ['ヤ', 'ャ', 'や', 'ゃ']],
	['-..-', ['マ', 'ま']],
	['-.--', ['ケ', 'け']],
	['--..', ['フ', 'ふ']],
	['----', ['コ', 'こ']],
	['-.---', ['エ', 'ェ', 'え', 'ぇ']],
	['.-.--', ['テ', 'て']],
	['--.--', ['ア', 'ァ', 'あ', 'ぁ']],
	['-.-.-', ['サ', 'さ']],
	['-.-..', ['キ', 'き']],
	['-..--', ['ユ', 'ュ', 'ゆ', 'ゅ']],
	['-...-', ['メ', 'め']],
	['..-.-', ['ミ', 'み']],
	['--.-.', ['シ', 'し']],
	['.--..', ['ヱ', 'ゑ']],
	['--..-', ['ヒ', 'ひ']],
	['-..-.', ['モ', 'も']],
	['.---.', ['セ', 'せ']],
	['---.-', ['ス', 'す']],
	['.-.-.', ['ン', 'ん']],

	['.----', ['１', '1']],
	['..---', ['２', '2']],
	['...--', ['３', '3']],
	['....-', ['４', '4']],
	['.....', ['５', '5']],
	['-....', ['６', '6']],
	['--...', ['７', '7']],
	['---..', ['８', '8']],
	['----.', ['９', '9']],
	['-----', ['０', '0']],

	['..', ['゛', '\u3099']],
	['..--.', ['゜', '\u309A']],
	['.--.-', ['ー']],
	['.-.-.-', ['、', '，', ',']],
	['.-.-..', ['。', '．', '.']],
	['-.--.-', ['（', '(']],
	['.-..-.', ['）', ')']],
];

const MAP_RUSSIAN = [
	['.-', ['А', 'а']],
	['-...', ['Б', 'б']],
	['.--', ['В', 'в']],
	['--.', ['Г', 'г']],
	['-..', ['Д', 'д']],
	['.', ['Е', 'е', 'Ё', 'ё']],
	['...-', ['Ж', 'ж']],
	['--..', ['З', 'з']],
	['..', ['И', 'и']],
	['.---', ['Й', 'й']],
	['-.-', ['К', 'к']],
	['.-..', ['Л', 'л']],
	['--', ['М', 'м']],
	['-.', ['Н', 'н']],
	['---', ['О', 'о']],
	['.--.', ['П', 'п']],
	['.-.', ['Р', 'р']],
	['...', ['С', 'с']],
	['-', ['Т', 'т']],
	['..-', ['У', 'у']],
	['..-.', ['Ф', 'ф']],
	['....', ['Х', 'х']],
	['-.-.', ['Ц', 'ц']],
	['---.', ['Ч', 'ч']],
	['----', ['Ш', 'ш']],
	['--.-', ['Щ', 'щ']],
	['--.--', ['Ъ', 'ъ']],
	['-.--', ['Ы', 'ы']],
	['-..-', ['Ь', 'ь']],
	['..-..', ['Э', 'э', 'Ѣ', 'ѣ']],
	['..--', ['Ю', 'ю']],
	['.-.-', ['Я', 'я']],

	['.----', ['1']],
	['..---', ['2']],
	['...--', ['3']],
	['....-', ['4']],
	['.....', ['5']],
	['-....', ['6']],
	['--...', ['7']],
	['---..', ['8']],
	['----.', ['9']],
	['-----', ['0']],

	['......', ['.']],
	['.-.-.-', [',']],
	['---...', [':']],
	['-.-.-', [';']],
	['-.--.-', ['(', ')']],
	['.----.', ["'"]],
	['.-..-.', ['"']],
	['-....-', ['-']],
	['-..-.', ['/']],
	['..--..', ['?']],
	['--..--', ['!']],
	['-...-', ['=']],
	['.--.-.', ['@']],
];

function isDit(ch) {
	return ch === '.' || ch === '·' || ch === '・';
}

function isDah(ch) {
	return ch === '-' || ch === '_' || ch === '—' || ch === '―' || ch === '−' || ch === '－';
}

function isLetterSpace(ch) {
	return ch === ' ' || ch === '　';
}

function isWordSpace(ch) {
	return ch === '/' || ch === '／';
}

function isWhitespace(ch) {
	return ch === '　' || /\s/.test(ch);
}

function isNewLine(ch) {
	return ch === '\r' || ch === '\n';
}

function isSignalOn(ch) {
	return ch === '▄' || ch === '1';
}

function isSignalOff(ch) {
	return isWhitespace(ch) || ch === '0';
}

function isSignals(value, maxScanLen) {
	const len = Math.min(value.length, maxScanLen);
	for (let i = 0; i < len; i++) {
		const ch = value[i];
		if (isWhitespace(ch)) {
			continue;
		}
		if (isSignalOn(ch) || isSignalOff(ch)) {
			return true;
		}
		if (isDit(ch) || isDah(ch) || isWordSpace(ch)) {
			return false;
		}
	}
	return true;
}

function countSignalOn(value, idx, maxCount) {
	const lastIdx = Math.min(idx + maxCount, value.length);
	let cnt = 0;
	for (let i = idx; i < lastIdx; i++) {
		if (!isSignalOn(value[i])) {
			break;
		}
		cnt++;
	}
	return cnt;
}

function countSignalOff(value, idx, maxCount) {
	const lastIdx = Math.min(idx + maxCount, value.length);
	let cnt = 0;
	for (let i = idx; i < lastIdx; i++) {
		if (!isSignalOff(value[i])) {
			break;
		}
		cnt++;
	}
	return cnt;
}

function toEncodingMap(entries) {
	const m = new Map();
	for (const [code, chars] of entries) {
		for (const ch of chars) {
			m.set(ch, code);
		}
	}
	return m;
}

function toDecodingNode(entries) {
	const rootNode = { value: CHAR_UNDEF, dit: null, dah: null };
	for (const [codes, chars] of entries) {
		const ch = chars[0];
		let node = rootNode;
		const lastIdx = codes.length - 1;
		for (let i = 0; i <= lastIdx; i++) {
			const code = codes[i];
			const isLast = i === lastIdx;
			if (isDit(code)) {
				if (!node.dit) {
					node.dit = { value: isLast ? ch : CHAR_UNDEF, dit: null, dah: null };
				} else if (isLast) {
					node.dit.value = ch;
				}
				node = node.dit;
			} else if (isDah(code)) {
				if (!node.dah) {
					node.dah = { value: isLast ? ch : CHAR_UNDEF, dit: null, dah: null };
				} else if (isLast) {
					node.dah.value = ch;
				}
				node = node.dah;
			}
		}
	}
	return rootNode;
}

const ENC_MAP_INTERNATIONAL = toEncodingMap(MAP_INTERNATIONAL);
const DEC_NODE_INTERNATIONAL = toDecodingNode(MAP_INTERNATIONAL);
const ENC_MAP_JAPANESE = toEncodingMap(MAP_JAPANESE);
const DEC_NODE_JAPANESE = toDecodingNode(MAP_JAPANESE);
const ENC_MAP_RUSSIAN = toEncodingMap(MAP_RUSSIAN);
const DEC_NODE_RUSSIAN = toDecodingNode(MAP_RUSSIAN);

const NOTATION_MAP = new Map([
	['code', { dit: '.', dah: '-', gap: null, letterSpace: ' ', wordSpace: '/' }],
	['code-fullwidth', { dit: '・', dah: '－', gap: null, letterSpace: '　', wordSpace: '／' }],
	['signals', { dit: '▄', dah: '▄▄▄', gap: ' ', letterSpace: '   ', wordSpace: '       ' }],
	['signals-01', { dit: '1', dah: '111', gap: '0', letterSpace: '000', wordSpace: '0000000' }],
]);

function hasVoicedSoundMark(ch) {
	return JAPANESE_VOICED_SOUND_MARK_CHARS.indexOf(ch) !== -1;
}

function hasSemiVoicedSoundMark(ch) {
	return JAPANESE_SEMI_VOICED_SOUND_MARK_CHARS.indexOf(ch) !== -1;
}

function removeVoicedSoundMark(ch) {
	const idx = JAPANESE_VOICED_SOUND_MARK_CHARS.indexOf(ch);
	return idx === -1 ? ch : JAPANESE_UN_VOICED_SOUND_MARK_CHARS[idx];
}

function removeSemiVoicedSoundMark(ch) {
	const idx = JAPANESE_SEMI_VOICED_SOUND_MARK_CHARS.indexOf(ch);
	return idx === -1 ? ch : JAPANESE_UN_SEMI_VOICED_SOUND_MARK_CHARS[idx];
}

function appendCode(out, code, dit, dah, gap) {
	for (let i = 0; i < code.length; i++) {
		if (i !== 0 && gap != null) {
			out.push(gap);
		}
		out.push(isDit(code[i]) ? dit : dah);
	}
}

export function encStrMorseCode(cond) {
	const value = cond.value();
	if (!value) {
		return '';
	}
	const variant = cond.option('string.morse-code.variant', 'international');
	const notationId = cond.option('string.morse-code.notation', 'code');

	let encMap = ENC_MAP_INTERNATIONAL;
	if (variant === 'japanese') {
		encMap = ENC_MAP_JAPANESE;
	} else if (variant === 'russian') {
		encMap = ENC_MAP_RUSSIAN;
	}

	const notation = NOTATION_MAP.get(notationId) || NOTATION_MAP.get('code');
	const signalsMode = notation.gap != null;

	const out = [];
	let needsLetterSpace = false;
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		if (isNewLine(ch)) {
			out.push(ch);
			needsLetterSpace = false;
			continue;
		}
		if (isWhitespace(ch)) {
			if (!signalsMode && needsLetterSpace) {
				out.push(notation.letterSpace);
			}
			out.push(notation.wordSpace);
			needsLetterSpace = !signalsMode;
			continue;
		}
		if (needsLetterSpace) {
			out.push(notation.letterSpace);
		}
		needsLetterSpace = true;

		let ch1 = ch;
		let ch2 = CHAR_UNDEF;
		if (hasVoicedSoundMark(ch)) {
			ch1 = removeVoicedSoundMark(ch);
			ch2 = '゛';
		} else if (hasSemiVoicedSoundMark(ch)) {
			ch1 = removeSemiVoicedSoundMark(ch);
			ch2 = '゜';
		}

		const code = encMap.get(ch1);
		if (code == null) {
			out.push(ch);
		} else {
			appendCode(out, code, notation.dit, notation.dah, notation.gap);
			if (ch2 !== CHAR_UNDEF) {
				const code2 = encMap.get(ch2);
				if (code2 == null) {
					out.push(ch);
				} else {
					out.push(notation.letterSpace);
					appendCode(out, code2, notation.dit, notation.dah, notation.gap);
				}
			}
		}
	}
	return out.join('');
}

export function decStrMorseCode(cond) {
	const value = cond.value();
	if (!value) {
		return '';
	}
	const variant = cond.option('string.morse-code.variant', 'international');
	let rootNode = DEC_NODE_INTERNATIONAL;
	if (variant === 'japanese') {
		rootNode = DEC_NODE_JAPANESE;
	} else if (variant === 'russian') {
		rootNode = DEC_NODE_RUSSIAN;
	}

	const decodedWordSpace = ' ';
	const signalsMode = isSignals(value, 100);
	const len = value.length;
	const lastIdx = len - 1;

	const out = [];
	let node = rootNode;
	let codeStartIdx = -1;

	for (let i = 0; i <= lastIdx; i++) {
		const ch = value[i];
		let isLast = i === lastIdx;
		let isEndOfWord = isLast;
		let nch = -1;

		if (isNewLine(ch)) {
			nch = ch.charCodeAt(0);
			isEndOfWord = true;
		} else if (signalsMode) {
			const cntOn = countSignalOn(value, i, 3);
			if (cntOn >= 1 && cntOn <= 2) {
				if (node != null) node = node.dit;
				if (codeStartIdx === -1) codeStartIdx = i;
			} else if (cntOn === 3) {
				if (node != null) node = node.dah;
				if (codeStartIdx === -1) codeStartIdx = i;
				i += cntOn - 1;
				isLast = i === lastIdx;
				isEndOfWord = isLast;
			} else {
				const cntOff = countSignalOff(value, i, 7);
				if (cntOff >= 1 && cntOff <= 2) {
					continue;
				} else if (cntOff >= 3 && cntOff <= 6) {
					i += cntOff - 1;
					isLast = i === lastIdx;
					isEndOfWord = true;
				} else if (cntOff === 7) {
					nch = decodedWordSpace.charCodeAt(0);
					i += cntOff - 1;
					isLast = i === lastIdx;
					isEndOfWord = true;
				} else {
					nch = ch.charCodeAt(0);
					isEndOfWord = true;
				}
			}
		} else {
			if (isDit(ch)) {
				if (node != null) node = node.dit;
				if (codeStartIdx === -1) codeStartIdx = i;
			} else if (isDah(ch)) {
				if (node != null) node = node.dah;
				if (codeStartIdx === -1) codeStartIdx = i;
			} else if (isLetterSpace(ch)) {
				nch = -2;
				isEndOfWord = true;
			} else if (isWordSpace(ch)) {
				nch = decodedWordSpace.charCodeAt(0);
				isEndOfWord = true;
			} else {
				nch = ch.charCodeAt(0);
				isEndOfWord = true;
			}
		}

		if (isEndOfWord) {
			if (node !== rootNode) {
				if (node != null) {
					const c = node.value;
					if (c === '゛') {
						appendCombinedVoicedSoundMark(out);
					} else if (c === '゜') {
						appendCombinedSemiVoicedSoundMark(out);
					} else {
						out.push(c);
					}
				} else if (codeStartIdx !== -1) {
					out.push(value.slice(codeStartIdx, i + (nch === -1 ? 1 : 0)));
				}
			}
			if (nch >= 0) {
				out.push(String.fromCharCode(nch));
			}
			node = rootNode;
			codeStartIdx = -1;
		}
	}

	return out.join('');
}
