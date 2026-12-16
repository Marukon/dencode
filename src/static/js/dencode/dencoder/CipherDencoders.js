import {
	appendCombinedSemiVoicedSoundMark,
	appendCombinedVoicedSoundMark,
	charAtOrDefault,
	fromCodePoints,
	toCodePoints,
} from './DencodeUtils.js';

// ===== Caesar =====
export function encCipherCaesar(cond) {
	return dencCipherCaesar(cond.value(), cond.optionAsInt('cipher.caesar.shift', -3));
}

export function decCipherCaesar(cond) {
	return dencCipherCaesar(cond.value(), -cond.optionAsInt('cipher.caesar.shift', -3));
}

function dencCipherCaesar(val, shift) {
	if (!val || shift === 0) {
		return val;
	}
	const shiftLatin = ((shift % 26) + 26) % 26;
	const shiftCyrillic = ((shift % 32) + 32) % 32;
	const shiftJapanese = ((shift % 84) + 84) % 84;

	val = val.normalize('NFD');
	const parts = [];
	for (let i = 0; i < val.length; i++) {
		let ch = val[i];
		const c = ch.charCodeAt(0);
		if (c >= 65 && c <= 90) {
			ch = String.fromCharCode(((c - 65 + shiftLatin) % 26) + 65);
		} else if (c >= 97 && c <= 122) {
			ch = String.fromCharCode(((c - 97 + shiftLatin) % 26) + 97);
		} else if (c >= 0xff21 && c <= 0xff3a) {
			ch = String.fromCharCode(((c - 0xff21 + shiftLatin) % 26) + 0xff21);
		} else if (c >= 0xff41 && c <= 0xff5a) {
			ch = String.fromCharCode(((c - 0xff41 + shiftLatin) % 26) + 0xff41);
		} else if (c >= 0x0410 && c <= 0x042f) {
			if (ch === 'И' && charAtOrDefault(val, i + 1) === '\u0306') {
				ch = 'Й';
				i++;
			}
			ch = String.fromCharCode(((ch.charCodeAt(0) - 0x0410 + shiftCyrillic) % 32) + 0x0410);
		} else if (c >= 0x0430 && c <= 0x044f) {
			if (ch === 'и' && charAtOrDefault(val, i + 1) === '\u0306') {
				ch = 'й';
				i++;
			}
			ch = String.fromCharCode(((ch.charCodeAt(0) - 0x0430 + shiftCyrillic) % 32) + 0x0430);
		}
		parts.push(ch);
	}

	val = parts.join('').normalize('NFC');
	const out = [];
	for (let i = 0; i < val.length; i++) {
		let ch = val[i];
		const c = ch.charCodeAt(0);
		if (c >= 0x3041 && c <= 0x3094) {
			ch = String.fromCharCode(((c - 0x3041 + shiftJapanese) % 84) + 0x3041);
		} else if (c >= 0x30a1 && c <= 0x30f4) {
			ch = String.fromCharCode(((c - 0x30a1 + shiftJapanese) % 84) + 0x30a1);
		}
		out.push(ch);
	}
	return out.join('');
}

// ===== ROT13 / ROT18 / ROT47 =====
export function encCipherROT13(cond) { return dencCipherROT13(cond.value()); }
export function decCipherROT13(cond) { return dencCipherROT13(cond.value()); }

function dencCipherROT13(val) {
	if (!val) return val;
	const out = [];
	for (let i = 0; i < val.length; i++) {
		let c = val.charCodeAt(i);
		if ((c >= 65 && c <= 77) || (c >= 97 && c <= 109)) c += 13;
		else if ((c >= 78 && c <= 90) || (c >= 110 && c <= 122)) c -= 13;
		else if ((c >= 0xff21 && c <= 0xff2d) || (c >= 0xff41 && c <= 0xff4d)) c += 13;
		else if ((c >= 0xff2e && c <= 0xff3a) || (c >= 0xff4e && c <= 0xff5a)) c -= 13;
		out.push(String.fromCharCode(c));
	}
	return out.join('');
}

export function encCipherROT18(cond) { return dencCipherROT18(cond.value()); }
export function decCipherROT18(cond) { return dencCipherROT18(cond.value()); }

function dencCipherROT18(val) {
	if (!val) return val;
	const out = [];
	for (let i = 0; i < val.length; i++) {
		let c = val.charCodeAt(i);
		if ((c >= 65 && c <= 77) || (c >= 97 && c <= 109)) c += 13;
		else if ((c >= 78 && c <= 90) || (c >= 110 && c <= 122)) c -= 13;
		else if (c >= 48 && c <= 52) c += 5;
		else if (c >= 53 && c <= 57) c -= 5;
		else if ((c >= 0xff21 && c <= 0xff2d) || (c >= 0xff41 && c <= 0xff4d)) c += 13;
		else if ((c >= 0xff2e && c <= 0xff3a) || (c >= 0xff4e && c <= 0xff5a)) c -= 13;
		else if (c >= 0xff10 && c <= 0xff14) c += 5;
		else if (c >= 0xff15 && c <= 0xff19) c -= 5;
		out.push(String.fromCharCode(c));
	}
	return out.join('');
}

export function encCipherROT47(cond) { return dencCipherROT47(cond.value()); }
export function decCipherROT47(cond) { return dencCipherROT47(cond.value()); }

function dencCipherROT47(val) {
	if (!val) return val;
	const out = [];
	for (let i = 0; i < val.length; i++) {
		let c = val.charCodeAt(i);
		if (c >= 33 && c <= 126) c = ((c - 33 + 47) % 94) + 33;
		else if (c >= 0xff01 && c <= 0xff5e) c = ((c - 0xff01 + 47) % 94) + 0xff01;
		out.push(String.fromCharCode(c));
	}
	return out.join('');
}

// ===== Atbash =====
const HEBREW_ALPHABETS = 'אבגדהוזחטיכלמנסעפצקרשת';

export function encCipherAtbash(cond) {
	const val = cond.value();
	if (!val) return val;
	const out = [];
	for (let i = 0; i < val.length; i++) {
		let ch = val[i];
		const c = ch.charCodeAt(0);
		if (c >= 0x05d0 && c <= 0x05ea) {
			const idx = HEBREW_ALPHABETS.indexOf(ch);
			if (idx !== -1) ch = HEBREW_ALPHABETS[HEBREW_ALPHABETS.length - 1 - idx];
		} else if (c >= 65 && c <= 90) ch = String.fromCharCode(90 - (c - 65));
		else if (c >= 97 && c <= 122) ch = String.fromCharCode(122 - (c - 97));
		else if (c >= 0xff21 && c <= 0xff3a) ch = String.fromCharCode(0xff3a - (c - 0xff21));
		else if (c >= 0xff41 && c <= 0xff5a) ch = String.fromCharCode(0xff5a - (c - 0xff41));
		else if (c >= 0x3041 && c <= 0x3094) ch = String.fromCharCode(0x3094 - (c - 0x3041));
		else if (c >= 0x30a1 && c <= 0x30f4) ch = String.fromCharCode(0x30f4 - (c - 0x30a1));
		else if (c >= 0x0410 && c <= 0x042f) ch = String.fromCharCode(0x042f - (c - 0x0410));
		else if (c >= 0x0430 && c <= 0x044f) ch = String.fromCharCode(0x044f - (c - 0x0430));
		out.push(ch);
	}
	return out.join('');
}

// ===== Affine =====
function gcd(a, b) {
	return b === 0 ? a : gcd(b, a % b);
}

function isCoprime(a, b) {
	const g = gcd(a, b);
	return g === 1 || g === -1;
}

function modInv(a, m) {
	a %= m;
	const neg = a < 0;
	if (neg) a = -a;
	if (!isCoprime(a, m)) return 0;
	for (let x = 1; x < m; x++) {
		if ((a * x) % m === 1) return neg ? -x : x;
	}
	return 0;
}

function affineEnc(c, baseC, a, b, m) {
	const x = c - baseC;
	let n = (a * x + b) % m;
	if (n < 0) n += m;
	return String.fromCharCode(baseC + n);
}

function affineDec(c, baseC, b, m, inv) {
	const x = c - baseC;
	let n = (inv * (x - b)) % m;
	if (n < 0) n += m;
	return String.fromCharCode(baseC + n);
}

export function encCipherAffine(cond) {
	const val = cond.value();
	const a = cond.optionAsInt('cipher.affine.a', 1);
	const b = cond.optionAsInt('cipher.affine.b', 0);
	if (!val || (a === 1 && b === 0)) return val;

	const c26 = isCoprime(a, 26);
	const c32 = isCoprime(a, 32);
	const c84 = isCoprime(a, 84);
	const out = [];
	for (let i = 0; i < val.length; i++) {
		const c = val.charCodeAt(i);
		if (c >= 65 && c <= 90) out.push(c26 ? affineEnc(c, 65, a, b, 26) : val[i]);
		else if (c >= 97 && c <= 122) out.push(c26 ? affineEnc(c, 97, a, b, 26) : val[i]);
		else if (c >= 0xff21 && c <= 0xff3a) out.push(c26 ? affineEnc(c, 0xff21, a, b, 26) : val[i]);
		else if (c >= 0xff41 && c <= 0xff5a) out.push(c26 ? affineEnc(c, 0xff41, a, b, 26) : val[i]);
		else if (c >= 0x3041 && c <= 0x3094) out.push(c84 ? affineEnc(c, 0x3041, a, b, 84) : val[i]);
		else if (c >= 0x30a1 && c <= 0x30f4) out.push(c84 ? affineEnc(c, 0x30a1, a, b, 84) : val[i]);
		else if (c >= 0x0410 && c <= 0x042f) out.push(c32 ? affineEnc(c, 0x0410, a, b, 32) : val[i]);
		else if (c >= 0x0430 && c <= 0x044f) out.push(c32 ? affineEnc(c, 0x0430, a, b, 32) : val[i]);
		else out.push(val[i]);
	}
	return out.join('');
}

export function decCipherAffine(cond) {
	const val = cond.value();
	const a = cond.optionAsInt('cipher.affine.a', 1);
	const b = cond.optionAsInt('cipher.affine.b', 0);
	if (!val || (a === 1 && b === 0)) return val;

	const inv26 = modInv(a, 26);
	const inv32 = modInv(a, 32);
	const inv84 = modInv(a, 84);
	const out = [];
	for (let i = 0; i < val.length; i++) {
		const c = val.charCodeAt(i);
		if (c >= 65 && c <= 90) out.push(inv26 === 0 ? val[i] : affineDec(c, 65, b, 26, inv26));
		else if (c >= 97 && c <= 122) out.push(inv26 === 0 ? val[i] : affineDec(c, 97, b, 26, inv26));
		else if (c >= 0xff21 && c <= 0xff3a) out.push(inv26 === 0 ? val[i] : affineDec(c, 0xff21, b, 26, inv26));
		else if (c >= 0xff41 && c <= 0xff5a) out.push(inv26 === 0 ? val[i] : affineDec(c, 0xff41, b, 26, inv26));
		else if (c >= 0x3041 && c <= 0x3094) out.push(inv84 === 0 ? val[i] : affineDec(c, 0x3041, b, 84, inv84));
		else if (c >= 0x30a1 && c <= 0x30f4) out.push(inv84 === 0 ? val[i] : affineDec(c, 0x30a1, b, 84, inv84));
		else if (c >= 0x0410 && c <= 0x042f) out.push(inv32 === 0 ? val[i] : affineDec(c, 0x0410, b, 32, inv32));
		else if (c >= 0x0430 && c <= 0x044f) out.push(inv32 === 0 ? val[i] : affineDec(c, 0x0430, b, 32, inv32));
		else out.push(val[i]);
	}
	return out.join('');
}

// ===== Vigenere =====
function keyToIndexes(key) {
	if (!key) return [];
	const indexes = [];
	let hasIndex = false;
	for (let i = 0; i < key.length; i++) {
		const c = key.charCodeAt(i);
		let idx;
		if (c >= 65 && c <= 90) idx = c - 65;
		else if (c >= 97 && c <= 122) idx = c - 97;
		else if (c >= 0xff21 && c <= 0xff3a) idx = c - 0xff21;
		else if (c >= 0xff41 && c <= 0xff5a) idx = c - 0xff41;
		else continue;
		indexes.push(idx);
		if (idx !== 0) hasIndex = true;
	}
	return hasIndex ? indexes : [];
}

function vigenereEnc(c, baseC, keyIndex, m) {
	let n = ((c - baseC) + keyIndex) % m;
	if (n < 0) n += m;
	return String.fromCharCode(baseC + n);
}

function vigenereDec(c, baseC, keyIndex, m) {
	let n = ((c - baseC) - keyIndex) % m;
	if (n < 0) n += m;
	return String.fromCharCode(baseC + n);
}

export function encCipherVigenere(cond) {
	const val = cond.value();
	const key = cond.option('cipher.vigenere.key', '');
	if (!val) return val;
	const keyIndexes = keyToIndexes(key);
	if (keyIndexes.length === 0) return val;
	const out = [];
	for (let i = 0, ki = 0; i < val.length; i++) {
		const c = val.charCodeAt(i);
		const keyIndex = keyIndexes[ki];
		let encoded = true;
		if (c >= 65 && c <= 90) out.push(vigenereEnc(c, 65, keyIndex, 26));
		else if (c >= 97 && c <= 122) out.push(vigenereEnc(c, 97, keyIndex, 26));
		else if (c >= 0xff21 && c <= 0xff3a) out.push(vigenereEnc(c, 0xff21, keyIndex, 26));
		else if (c >= 0xff41 && c <= 0xff5a) out.push(vigenereEnc(c, 0xff41, keyIndex, 26));
		else {
			out.push(val[i]);
			encoded = false;
		}
		if (encoded) {
			ki = (ki + 1) % keyIndexes.length;
		}
	}
	return out.join('');
}

export function decCipherVigenere(cond) {
	const val = cond.value();
	const key = cond.option('cipher.vigenere.key', '');
	if (!val) return val;
	const keyIndexes = keyToIndexes(key);
	if (keyIndexes.length === 0) return val;
	const out = [];
	for (let i = 0, ki = 0; i < val.length; i++) {
		const c = val.charCodeAt(i);
		const keyIndex = keyIndexes[ki];
		let decoded = true;
		if (c >= 65 && c <= 90) out.push(vigenereDec(c, 65, keyIndex, 26));
		else if (c >= 97 && c <= 122) out.push(vigenereDec(c, 97, keyIndex, 26));
		else if (c >= 0xff21 && c <= 0xff3a) out.push(vigenereDec(c, 0xff21, keyIndex, 26));
		else if (c >= 0xff41 && c <= 0xff5a) out.push(vigenereDec(c, 0xff41, keyIndex, 26));
		else {
			out.push(val[i]);
			decoded = false;
		}
		if (decoded) {
			ki = (ki + 1) % keyIndexes.length;
		}
	}
	return out.join('');
}

// ===== Playfair =====
const PLAYFAIR_TABLE_SIZE = 5;
const PLAYFAIR_DEFAULT_FILLER = 'X';
const PLAYFAIR_DEFAULT_ALPHABET = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';

function normalizePlayfairChar(ch) {
	let c = ch.charCodeAt(0);
	if (c >= 97 && c <= 122) c -= 32;
	if (c === 74) return 'I';
	if (c >= 65 && c <= 90) return String.fromCharCode(c);
	return '';
}

function buildPlayfairTable(key) {
	const chars = [];
	const used = new Set();
	const addStr = (s) => {
		for (let i = 0; i < s.length; i++) {
			const n = normalizePlayfairChar(s[i]);
			if (n && !used.has(n)) {
				used.add(n);
				chars.push(n);
			}
		}
	};
	if (key) addStr(key);
	addStr(PLAYFAIR_DEFAULT_ALPHABET);
	const indexes = new Int32Array(26);
	for (let i = 0; i < chars.length; i++) {
		indexes[chars[i].charCodeAt(0) - 65] = i;
	}
	indexes['J'.charCodeAt(0) - 65] = indexes['I'.charCodeAt(0) - 65];
	return {
		index: (ch) => indexes[ch.charCodeAt(0) - 65],
		charAt: (row, col) => chars[row * PLAYFAIR_TABLE_SIZE + col],
	};
}

function playfairShift(value, offset) {
	const shifted = value + offset;
	if (shifted < 0) return PLAYFAIR_TABLE_SIZE - 1;
	if (shifted >= PLAYFAIR_TABLE_SIZE) return 0;
	return shifted;
}

function playfairApplyCase(ch, inputCh) {
	const c = inputCh.charCodeAt(0);
	return c >= 97 && c <= 122 ? ch.toLowerCase() : ch;
}

function playfairConvertPair(out, ch1, nch1, ch2, nch2, table, offset, sep) {
	const i1 = table.index(nch1);
	const i2 = table.index(nch2);
	const r1 = Math.floor(i1 / PLAYFAIR_TABLE_SIZE);
	const c1 = i1 % PLAYFAIR_TABLE_SIZE;
	const r2 = Math.floor(i2 / PLAYFAIR_TABLE_SIZE);
	const c2 = i2 % PLAYFAIR_TABLE_SIZE;

	let out1;
	let out2;
	if (r1 === r2) {
		out1 = table.charAt(r1, playfairShift(c1, offset));
		out2 = table.charAt(r2, playfairShift(c2, offset));
	} else if (c1 === c2) {
		out1 = table.charAt(playfairShift(r1, offset), c1);
		out2 = table.charAt(playfairShift(r2, offset), c2);
	} else {
		out1 = table.charAt(r1, c2);
		out2 = table.charAt(r2, c1);
	}
	out.push(playfairApplyCase(out1, ch1));
	if (sep && sep.length > 0) {
		out.push(sep.join(''));
	}
	out.push(playfairApplyCase(out2, ch2));
}

export function encCipherPlayfair(cond) {
	const val = cond.value();
	const key = cond.option('cipher.playfair.key', '');
	if (!val) return val;
	const table = buildPlayfairTable(key);
	const out = [];
	const sep = [];
	let hasFirst = false;
	let firstCh = '';
	let firstNch = '';

	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		const nch = normalizePlayfairChar(ch);
		if (!nch) {
			if (hasFirst) sep.push(ch);
			else out.push(ch);
			continue;
		}
		if (!hasFirst) {
			hasFirst = true;
			firstCh = ch;
			firstNch = nch;
		} else if (firstNch === nch) {
			playfairConvertPair(out, firstCh, firstNch, PLAYFAIR_DEFAULT_FILLER, PLAYFAIR_DEFAULT_FILLER, table, 1, null);
			if (sep.length > 0) {
				out.push(sep.join(''));
				sep.length = 0;
			}
			firstCh = ch;
			firstNch = nch;
		} else {
			playfairConvertPair(out, firstCh, firstNch, ch, nch, table, 1, sep);
			sep.length = 0;
			hasFirst = false;
		}
	}
	if (hasFirst) {
		playfairConvertPair(out, firstCh, firstNch, PLAYFAIR_DEFAULT_FILLER, PLAYFAIR_DEFAULT_FILLER, table, 1, null);
		if (sep.length > 0) out.push(sep.join(''));
	}
	return out.join('');
}

export function decCipherPlayfair(cond) {
	const val = cond.value();
	const key = cond.option('cipher.playfair.key', '');
	if (!val) return val;
	const table = buildPlayfairTable(key);
	const out = [];
	const sep = [];
	let hasFirst = false;
	let firstCh = '';
	let firstNch = '';

	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		const nch = normalizePlayfairChar(ch);
		if (!nch) {
			if (hasFirst) sep.push(ch);
			else out.push(ch);
			continue;
		}
		if (!hasFirst) {
			hasFirst = true;
			firstCh = ch;
			firstNch = nch;
		} else {
			playfairConvertPair(out, firstCh, firstNch, ch, nch, table, -1, sep);
			sep.length = 0;
			hasFirst = false;
		}
	}
	if (hasFirst) {
		out.push(firstCh);
		if (sep.length > 0) out.push(sep.join(''));
	}
	return out.join('');
}

// ===== Baconian =====
const BACONIAN_CODE_LEN = 5;
const BACONIAN_VARIANTS = {
	'26': 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
	'24': 'ABCDEFGHIKLMNOPQRSTUWXYZ',
};
const BACONIAN_NOTATIONS = {
	ab: ['A', 'B'],
	'01': ['0', '1'],
};

function baconianCharIndex(ch, variantChars) {
	let c = ch.charCodeAt(0);
	if (c >= 97 && c <= 122) c -= 32;
	if (c < 65 || c > 90) return -1;
	if (variantChars.length === 26) return c - 65;
	let upper = String.fromCharCode(c);
	if (upper === 'J') upper = 'I';
	else if (upper === 'V') upper = 'U';
	let idx = upper.charCodeAt(0) - 65;
	if (upper >= 'K') idx--;
	if (upper >= 'W') idx--;
	return idx < variantChars.length ? idx : -1;
}

export function encCipherBaconian(cond) {
	const val = cond.value();
	if (!val) return val;
	const variant = cond.option('cipher.baconian.variant', '26');
	const notation = cond.option('cipher.baconian.notation', 'ab');
	const grouping = cond.option('cipher.baconian.grouping', 'space');

	const variantChars = BACONIAN_VARIANTS[variant] ?? BACONIAN_VARIANTS['26'];
	const notationChars = BACONIAN_NOTATIONS[notation] ?? BACONIAN_NOTATIONS.ab;
	const groupingCh = grouping === 'none' ? '' : ' ';

	const out = [];
	let hasPrev = false;
	let prevSupported = false;
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		const idx = baconianCharIndex(ch, variantChars);
		const supported = idx !== -1;
		if (groupingCh && hasPrev && (prevSupported || supported)) {
			out.push(groupingCh);
		}
		if (!supported) {
			out.push(ch);
		} else {
			for (let bit = BACONIAN_CODE_LEN - 1; bit >= 0; bit--) {
				out.push(notationChars[(idx & (1 << bit)) === 0 ? 0 : 1]);
			}
		}
		hasPrev = true;
		prevSupported = supported;
	}
	return out.join('');
}

function baconianNotationOf(ch) {
	for (const [key, chars] of Object.entries(BACONIAN_NOTATIONS)) {
		if (ch === chars[0] || ch === chars[1]) return key;
	}
	return null;
}

function baconianCodeIndex(val, offset, notationChars) {
	let idx = 0;
	for (let i = 0; i < BACONIAN_CODE_LEN; i++) {
		idx <<= 1;
		if (val[offset + i] === notationChars[1]) idx |= 1;
	}
	return idx;
}

function baconianStartsDecodableRun(val, offset, decodeChars) {
	const len = val.length;
	if (offset >= len) return false;
	const notation = baconianNotationOf(val[offset]);
	if (!notation) return false;
	const notationChars = BACONIAN_NOTATIONS[notation];
	if (len < offset + BACONIAN_CODE_LEN) return false;
	for (let i = 1; i < BACONIAN_CODE_LEN; i++) {
		const ch = val[offset + i];
		if (ch !== notationChars[0] && ch !== notationChars[1]) return false;
	}
	if (notation !== 'ab') {
		if (offset + BACONIAN_CODE_LEN < len) {
			const next = val[offset + BACONIAN_CODE_LEN];
			if (next === notationChars[0] || next === notationChars[1]) return false;
		}
	}
	const idx = baconianCodeIndex(val, offset, notationChars);
	return idx >= 0 && idx < decodeChars.length;
}

export function decCipherBaconian(cond) {
	const val = cond.value();
	if (!val) return val;
	const variant = cond.option('cipher.baconian.variant', '26');
	const decodeChars = BACONIAN_VARIANTS[variant] ?? BACONIAN_VARIANTS['26'];
	const len = val.length;
	const out = [];
	let prevDecodedCode = false;
	for (let i = 0; i < len;) {
		const ch = val[i];
		const notation = baconianNotationOf(ch);
		if (notation) {
			const notationChars = BACONIAN_NOTATIONS[notation];
			const start = i;
			do {
				i++;
			} while (i < len && (val[i] === notationChars[0] || val[i] === notationChars[1]));

			if (notation !== 'ab' && (i - start) % BACONIAN_CODE_LEN !== 0) {
				out.push(val.slice(start, i));
				prevDecodedCode = false;
			} else {
				let p = start;
				let decoded = false;
				for (; p + BACONIAN_CODE_LEN <= i; p += BACONIAN_CODE_LEN) {
					const idx = baconianCodeIndex(val, p, notationChars);
					if (idx >= 0 && idx < decodeChars.length) {
						out.push(decodeChars[idx]);
						decoded = true;
					} else {
						out.push(val.slice(p, p + BACONIAN_CODE_LEN));
					}
				}
				if (p < i) {
					out.push(val.slice(p, i));
				}
				prevDecodedCode = decoded && p === i;
			}
		} else if (ch === ' ') {
			const start = i;
			do {
				i++;
			} while (i < len && val[i] === ' ');
			const spaces = i - start;
			const decodedSpaces = (prevDecodedCode || baconianStartsDecodableRun(val, i, decodeChars)) ? Math.floor(spaces / 2) : spaces;
			out.push(' '.repeat(decodedSpaces));
			prevDecodedCode = false;
		} else {
			out.push(ch);
			prevDecodedCode = false;
			i++;
		}
	}
	return out.join('');
}

// ===== JIS Keyboard =====
const JIS_STRICT_MAP = {
	'1': 'ぬ', '2': 'ふ', '3': 'あ', '#': 'ぁ', '4': 'う', '$': 'ぅ', '5': 'え', '%': 'ぇ', '6': 'お', '&': 'ぉ',
	'7': 'や', "'": 'ゃ', '8': 'ゆ', '(': 'ゅ', '9': 'よ', ')': 'ょ', '0': 'わ', '-': 'ほ', '^': 'へ', '|': 'ー',
	'q': 'た', 'w': 'て', 'e': 'い', 'E': 'ぃ', 'r': 'す', 't': 'か', 'y': 'ん', 'u': 'な', 'i': 'に', 'o': 'ら', 'p': 'せ',
	'{': '「',
	'a': 'ち', 's': 'と', 'd': 'し', 'f': 'は', 'g': 'き', 'h': 'く', 'j': 'ま', 'k': 'の', 'l': 'り', ';': 'れ', ':': 'け', ']': 'む', '}': '」',
	'z': 'つ', 'Z': 'っ', 'x': 'さ', 'c': 'そ', 'v': 'ひ', 'b': 'こ', 'n': 'み', 'm': 'も', ',': 'ね', '<': '、', '.': 'る', '>': '。', '/': 'め', '?': '・', '\\': 'ろ',
	'ぬ': '1', 'ふ': '2', 'ぶ': '2@', 'ぷ': '2[', 'あ': '3', 'ぁ': '#', 'う': '4', 'ゔ': '4@', 'ぅ': '$', 'え': '5', 'ぇ': '%', 'お': '6', 'ぉ': '&',
	'や': '7', 'ゃ': "'", 'ゆ': '8', 'ゅ': '(', 'よ': '9', 'ょ': ')', 'わ': '0', 'ほ': '-', 'ぼ': '-@', 'ぽ': '-[', 'へ': '^', 'べ': '^@', 'ぺ': '^[', 'ー': '|',
	'た': 'q', 'だ': 'q@', 'て': 'w', 'で': 'w@', 'い': 'e', 'ぃ': 'E', 'す': 'r', 'ず': 'r@', 'か': 't', 'が': 't@', 'ん': 'y', 'な': 'u', 'に': 'i', 'ら': 'o', 'せ': 'p', 'ぜ': 'p@',
	'゛': '@', '\u3099': '@', '゜': '[', '\u309a': '[', '「': '{',
	'ち': 'a', 'ぢ': 'a@', 'と': 's', 'ど': 's@', 'し': 'd', 'じ': 'd@', 'は': 'f', 'ば': 'f@', 'ぱ': 'f[', 'き': 'g', 'ぎ': 'g@', 'く': 'h', 'ぐ': 'h@',
	'ま': 'j', 'の': 'k', 'り': 'l', 'れ': ';', 'け': ':', 'げ': ':@', 'む': ']', '」': '}',
	'つ': 'z', 'づ': 'z@', 'っ': 'Z', 'さ': 'x', 'ざ': 'x@', 'そ': 'c', 'ぞ': 'c@', 'ひ': 'v', 'び': 'v@', 'ぴ': 'v[', 'こ': 'b', 'ご': 'b@',
	'み': 'n', 'も': 'm', 'ね': ',', '、': '<', 'る': '.', '。': '>', 'め': '/', '・': '?', 'ろ': '\\',
};

const JIS_LENIENT_MAP = {
	'Q': 'た', 'W': 'て', 'R': 'す', 'T': 'か', 'Y': 'ん', 'U': 'な', 'I': 'に', 'O': 'ら', 'P': 'せ',
	'A': 'ち', 'S': 'と', 'D': 'し', 'F': 'は', 'G': 'き', 'H': 'く', 'J': 'ま', 'K': 'の', 'L': 'り',
	'X': 'さ', 'C': 'そ', 'V': 'ひ', 'B': 'こ', 'N': 'み', 'M': 'も',
	'ヌ': '1', 'フ': '2', 'ブ': '2@', 'プ': '2[', 'ア': '3', 'ァ': '#', 'ウ': '4', 'ヴ': '4@', 'ゥ': '$', 'エ': '5', 'ェ': '%', 'オ': '6', 'ォ': '&',
	'ヤ': '7', 'ャ': "'", 'ユ': '8', 'ュ': '(', 'ヨ': '9', 'ョ': ')', 'ワ': '0', 'ホ': '-', 'ボ': '-@', 'ポ': '-[', 'ヘ': '^', 'ベ': '^@', 'ペ': '^[',
	'タ': 'q', 'ダ': 'q@', 'テ': 'w', 'デ': 'w@', 'イ': 'e', 'ィ': 'E', 'ス': 'r', 'ズ': 'r@', 'カ': 't', 'ガ': 't@', 'ン': 'y', 'ナ': 'u', 'ニ': 'i', 'ラ': 'o', 'セ': 'p', 'ゼ': 'p@',
	'チ': 'a', 'ヂ': 'a@', 'ト': 's', 'ド': 's@', 'シ': 'd', 'ジ': 'd@', 'ハ': 'f', 'バ': 'f@', 'パ': 'f[', 'キ': 'g', 'ギ': 'g@', 'ク': 'h', 'グ': 'h@',
	'マ': 'j', 'ノ': 'k', 'リ': 'l', 'レ': ';', 'ケ': ':', 'ゲ': ':@', 'ム': ']',
	'ツ': 'z', 'ヅ': 'z@', 'ッ': 'Z', 'サ': 'x', 'ザ': 'x@', 'ソ': 'c', 'ゾ': 'c@', 'ヒ': 'v', 'ビ': 'v@', 'ピ': 'v[', 'コ': 'b', 'ゴ': 'b@',
	'ミ': 'n', 'モ': 'm', 'ネ': ',', 'ル': '.', 'メ': '/', 'ロ': '\\',
};

export function encCipherJisKeyboard(cond) {
	const val = cond.value();
	if (!val) return val;
	const lenient = cond.option('cipher.jis-keyboard.mode', 'lenient') === 'lenient';
	const out = [];
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		if (ch === '@') {
			appendCombinedVoicedSoundMark(out);
		} else if (ch === '[') {
			appendCombinedSemiVoicedSoundMark(out);
		} else {
			const mapped = JIS_STRICT_MAP[ch] ?? (lenient ? JIS_LENIENT_MAP[ch] : undefined);
			if (mapped !== undefined) {
				out.push(mapped);
			} else {
				out.push(ch);
			}
		}
	}
	return out.join('');
}

// ===== Scytale =====
export function encCipherScytale(cond) {
	const cps = cond.valueAsCodePointsWithLf();
	if (!cps) return null;
	if (cps.length === 0) return '';
	const key = cond.optionAsInt('cipher.scytale.key', 2);
	const keyPerX = cond.option('cipher.scytale.key-per', 'y') === 'x';

	const len = cps.length;
	let maxY = key;
	let maxX = Math.ceil(len / maxY);
	if (keyPerX) {
		const tmp = maxX;
		maxX = maxY;
		maxY = tmp;
	}
	const out = [];
	for (let x = 0; x < maxX; x++) {
		for (let idx = x; idx < len; idx += maxX) {
			out.push(cps[idx]);
		}
	}
	return fromCodePoints(out);
}

export function decCipherScytale(cond) {
	const cps = cond.valueAsCodePointsWithLf();
	if (!cps) return null;
	if (cps.length === 0) return '';
	const key = cond.optionAsInt('cipher.scytale.key', 2);
	const keyPerX = cond.option('cipher.scytale.key-per', 'y') === 'x';

	const len = cps.length;
	let maxX;
	let maxY;
	if (keyPerX) {
		maxX = key;
		maxY = Math.ceil(len / maxX);
	} else {
		maxX = Math.ceil(len / key);
		maxY = Math.min(key, Math.ceil(len / maxX));
	}
	let minX = len % maxX;
	if (minX === 0) minX = maxX;

	const out = [];
	for (let y = 1; y <= maxY; y++) {
		const isBottom = y === maxY;
		for (let x = 1; x <= maxX; x++) {
			let offset = 0;
			if (minX < x) {
				if (isBottom) break;
				offset -= x - minX - 1;
			}
			const idx = maxY * (x - 1) + y - 1 + offset;
			out.push(cps[idx]);
		}
	}
	return fromCodePoints(out);
}

// ===== Rail Fence =====
export function encCipherRailFence(cond) {
	const cps = cond.valueAsCodePointsWithLf();
	if (!cps) return null;
	if (cps.length === 0) return '';
	const key = cond.optionAsInt('cipher.rail-fence.key', 2);
	const len = cps.length;
	if (key < 2) return fromCodePoints(cps);

	const maxY = key;
	const cycleX = maxY * 2 - 2;
	const out = [];
	for (let yi = 0; yi < maxY; yi++) {
		for (let xi = yi; xi < len; xi += cycleX) {
			out.push(cps[xi]);
			if (yi !== 0 && yi + 1 !== maxY) {
				const nxi = xi + (cycleX - 2 * yi);
				if (nxi < len) {
					out.push(cps[nxi]);
				}
			}
		}
	}
	return fromCodePoints(out);
}

export function decCipherRailFence(cond) {
	const cps = cond.valueAsCodePointsWithLf();
	if (!cps) return null;
	if (cps.length === 0) return '';
	const key = cond.optionAsInt('cipher.rail-fence.key', 2);
	const len = cps.length;
	if (key < 2) return fromCodePoints(cps);

	const maxY = key;
	const cycleX = maxY * 2 - 2;
	const newCps = new Array(len);
	let idx = 0;
	for (let yi = 0; yi < maxY; yi++) {
		for (let xi = yi; xi < len; xi += cycleX) {
			newCps[xi] = cps[idx++];
			if (yi !== 0 && yi + 1 !== maxY) {
				const nxi = xi + (cycleX - 2 * yi);
				if (nxi < len) {
					newCps[nxi] = cps[idx++];
				}
			}
		}
	}
	return fromCodePoints(newCps);
}
