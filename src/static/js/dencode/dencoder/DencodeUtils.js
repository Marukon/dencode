import { md5 } from 'js-md5';
import { sha1 } from '@noble/hashes/legacy.js';
import { sha256, sha384, sha512 } from '@noble/hashes/sha2.js';
import { sha3_224, sha3_256, sha3_384, sha3_512 } from '@noble/hashes/sha3.js';
import { BigDec, decimalScale } from '../utils/BigDec.js';
import { isTruncatedDecimal, toTruncatedDecimal, truncateRepeatingDecimal } from '../parser/NumberParser.js';

const DATA_SIZE_PATTERN = /^([0-9]+)(b|B)$/;

const N_ARY_DIGITS_UPPER = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const N_ARY_DIGITS_LOWER = '0123456789abcdefghijklmnopqrstuvwxyz';

const PlainBigDec = BigDec.clone({
	toExpNeg: -1000,
	toExpPos: 1000,
	rounding: BigDec.ROUND_DOWN,
});

export function dencodeEach(vals, vals2, func) {
	if (!vals) {
		return null;
	}
	const len = vals.length;
	const dencVals = new Array(len);
	for (let i = 0; i < len; i++) {
		const val = vals[i];
		const val2 = vals2 == null ? null : vals2[i];
		if (val == null) {
			dencVals[i] = null;
		} else {
			const dencVal = func(val, val2);
			if (dencVal == null) {
				return null;
			}
			dencVals[i] = dencVal;
		}
	}
	return dencVals;
}

export function dencodeLines(vals, vals2OrFunc, funcOrSep = '\n', separator = '\n') {
	let vals2 = null;
	let func;
	let sep = '\n';
	if (typeof vals2OrFunc === 'function') {
		func = (v1) => vals2OrFunc(v1);
		if (typeof funcOrSep === 'string') {
			sep = funcOrSep;
		}
	} else {
		vals2 = vals2OrFunc;
		func = funcOrSep;
		sep = separator;
	}

	if (!vals) {
		return null;
	}
	const dencVals = dencodeEach(vals, vals2, func);
	if (dencVals == null) {
		return null;
	}
	return dencVals.map((v) => (v == null ? '' : v)).join(sep);
}

export function parseDataSizeAsBit(size) {
	if (!size) {
		return -1;
	}
	const m = DATA_SIZE_PATTERN.exec(size);
	if (!m) {
		return -1;
	}
	const n = Number.parseInt(m[1], 10);
	const unit = m[2];
	if (unit === 'b') return n;
	if (unit === 'B') return n * 8;
	return -1;
}

export function parseDataSizeAsByte(size) {
	const bit = parseDataSizeAsBit(size);
	return Math.floor((bit + 7) / 8);
}

export function isASCII(str) {
	if (!str) {
		return true;
	}
	for (let i = 0; i < str.length; i++) {
		if (str.charCodeAt(i) > 0x7f) {
			return false;
		}
	}
	return true;
}

export function indexOfChars(str, chars, fromIndex = 0) {
	if (str == null) {
		return -1;
	}
	for (let i = fromIndex; i < str.length; i++) {
		const ch = str[i];
		for (let j = 0; j < chars.length; j++) {
			if (ch === chars[j]) {
				return i;
			}
		}
	}
	return -1;
}

export function charAtOrDefault(str, idx, defaultChar = '\0') {
	if (!str || idx >= str.length) {
		return defaultChar;
	}
	return str[idx];
}

function isAsciiAlphabetic(cp) {
	return (cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122);
}

function isAsciiUpper(cp) {
	return cp >= 65 && cp <= 90;
}

function isAsciiDigit(cp) {
	return cp >= 48 && cp <= 57;
}

export function changeSeparator(str, separatorChar, letterOpe, initialOpe, firstInitialOpe) {
	if (!str) {
		return str;
	}
	const len = str.length;
	const parts = [];
	let inWord = false;
	let isInitial = false;
	let isFirstInitial = true;
	let isBeforeUpper = false;

	for (let i = 0; i < len; i++) {
		const cp = str.codePointAt(i);

		if (cp <= 0x7f) {
			if (isAsciiAlphabetic(cp) || isAsciiDigit(cp)) {
				if (isAsciiUpper(cp)) {
					isInitial = !isBeforeUpper;
					if (!isInitial && i + 1 < len) {
						const ncp = str.codePointAt(i + 1);
						if (isAsciiAlphabetic(ncp) && !(isAsciiUpper(ncp) || isAsciiDigit(cp))) {
							isInitial = true;
						}
					}
					isBeforeUpper = true;
				} else {
					isInitial = !inWord;
					isBeforeUpper = false;
				}
				inWord = true;
			} else if (cp === 13 || cp === 10) {
				isInitial = false;
				inWord = false;
				isBeforeUpper = false;
				isFirstInitial = true;
			} else {
				isInitial = false;
				inWord = false;
				isBeforeUpper = false;
			}
		} else {
			isInitial = !inWord;
			inWord = true;
			isBeforeUpper = false;
		}

		if (inWord) {
			if (isInitial && !isFirstInitial) {
				if (separatorChar >= 0) {
					parts.push(String.fromCodePoint(separatorChar));
				}
			}

			if (isInitial && isFirstInitial && firstInitialOpe) {
				parts.push(String.fromCodePoint(firstInitialOpe(cp)));
			} else if (isInitial && initialOpe) {
				parts.push(String.fromCodePoint(initialOpe(cp)));
			} else if (letterOpe) {
				parts.push(String.fromCodePoint(letterOpe(cp)));
			} else {
				parts.push(String.fromCodePoint(cp));
			}
		} else if (cp === 13 || cp === 10) {
			parts.push(String.fromCodePoint(cp));
		}

		isFirstInitial = false;
		if (cp > 0xffff) {
			i++;
		}
	}

	return parts.join('');
}

export function numToDigit(n, upperCase = false) {
	if (n < 0 || n >= N_ARY_DIGITS_UPPER.length) {
		throw new Error(`Unsupported number: ${n}`);
	}
	return upperCase ? N_ARY_DIGITS_UPPER[n] : N_ARY_DIGITS_LOWER[n];
}

export function hexDigitToNum(ch) {
	const code = ch.charCodeAt(0);
	if (code >= 48 && code <= 57) return code - 48;
	if (code >= 65 && code <= 70) return 10 + (code - 65);
	if (code >= 97 && code <= 102) return 10 + (code - 97);
	throw new Error(`Unsupported digit: ${ch}`);
}

export function digitsOf(decimalDigits, radix) {
	if (decimalDigits <= 0) {
		return 0;
	}
	const maxDecimalValue = Math.pow(10, decimalDigits) - 1;
	return Math.ceil(Math.log(maxDecimalValue) / Math.log(radix));
}

export function numToString(bigDec, truncatedDecimal, radix, maxScale, maxRepetendCount) {
	if (bigDec == null) {
		return null;
	}

	let strNum;
	let dec = bigDec instanceof BigDec ? bigDec : new BigDec(bigDec);
	const scale = decimalScale(dec);

	if (radix === 10) {
		if (maxScale < scale) {
			strNum = new PlainBigDec(dec.toDecimalPlaces(maxScale, BigDec.ROUND_DOWN)).toString();
			// Ensure exact scale trailing zeros are preserved when truncated
			strNum = new PlainBigDec(dec).toFixed(maxScale, BigDec.ROUND_DOWN);
			truncatedDecimal = true;
		} else {
			strNum = new PlainBigDec(dec).toString();
			// Preserve trailing zeros if original decimal has them? Java toPlainString keeps dec.scale digits.
		}
	} else {
		const radixBI = BigInt(radix);
		const radixBD = new BigDec(radix);
		const negative = dec.isNegative() && !dec.isZero();
		if (negative) {
			dec = dec.abs();
		}

		const intDec = dec.trunc();
		let ip = BigInt(new PlainBigDec(intDec).toFixed(0));
		const intDigits = [];
		do {
			const q = ip / radixBI;
			const rem = Number(ip % radixBI);
			ip = q;
			intDigits.push(numToDigit(rem, false));
		} while (ip !== 0n);

		if (negative) {
			intDigits.push('-');
		}
		intDigits.reverse();

		if (scale <= 0) {
			return intDigits.join('');
		}

		const decParts = [intDigits.join(''), '.'];
		let dp = dec.minus(intDec);
		if (dp.isZero()) {
			decParts.push('0');
		} else {
			for (let i = 0; i < maxScale; i++) {
				dp = dp.times(radixBD);
				const ipDec = dp.trunc();
				const ipN = Number(new PlainBigDec(ipDec).toFixed(0));
				decParts.push(numToDigit(ipN, false));
				dp = dp.minus(ipDec);
				if (dp.isZero()) {
					break;
				}
			}
			if (!dp.isZero()) {
				truncatedDecimal = true;
			}
		}
		strNum = decParts.join('');
	}

	if (truncatedDecimal) {
		strNum = truncateRepeatingDecimal(strNum, maxRepetendCount);
		strNum = toTruncatedDecimal(strNum);
	}
	return strNum;
}

export function binaryToHexString(bin, upperCase = false) {
	const parts = new Array(bin.length * 2);
	let p = 0;
	for (let i = 0; i < bin.length; i++) {
		const b = bin[i];
		parts[p++] = numToDigit((b >>> 4) & 0x0f, upperCase);
		parts[p++] = numToDigit(b & 0x0f, upperCase);
	}
	return parts.join('');
}

export function encDate(dateVal, formatter, formatterWithMsec, formatterWithMicrosec, formatterWithNsec) {
	if (!dateVal) {
		return null;
	}
	const nano = dateVal.nano;
	if (nano === 0) {
		return formatter(dateVal);
	}
	if (nano % 1_000_000 === 0) {
		return formatterWithMsec(dateVal);
	}
	if (nano % 1_000 === 0) {
		return formatterWithMicrosec(dateVal);
	}
	return formatterWithNsec(dateVal);
}

export function encHash(binValue, algo) {
	const bytes = binValue instanceof Uint8Array ? binValue : new Uint8Array(binValue);
	switch (algo) {
		case 'MD5':
			return md5(bytes);
		case 'SHA-1':
			return binaryToHexString(sha1(bytes), false);
		case 'SHA-256':
			return binaryToHexString(sha256(bytes), false);
		case 'SHA-384':
			return binaryToHexString(sha384(bytes), false);
		case 'SHA-512':
			return binaryToHexString(sha512(bytes), false);
		case 'SHA3-224':
			return binaryToHexString(sha3_224(bytes), false);
		case 'SHA3-256':
			return binaryToHexString(sha3_256(bytes), false);
		case 'SHA3-384':
			return binaryToHexString(sha3_384(bytes), false);
		case 'SHA3-512':
			return binaryToHexString(sha3_512(bytes), false);
		default:
			return null;
	}
}

const VOICED_MAP = new Map([
	['か', 'が'], ['き', 'ぎ'], ['く', 'ぐ'], ['け', 'げ'], ['こ', 'ご'],
	['さ', 'ざ'], ['し', 'じ'], ['す', 'ず'], ['せ', 'ぜ'], ['そ', 'ぞ'],
	['た', 'だ'], ['ち', 'ぢ'], ['つ', 'づ'], ['て', 'で'], ['と', 'ど'],
	['は', 'ば'], ['ひ', 'び'], ['ふ', 'ぶ'], ['へ', 'べ'], ['ほ', 'ぼ'],
	['う', 'ゔ'],
	['カ', 'ガ'], ['キ', 'ギ'], ['ク', 'グ'], ['ケ', 'ゲ'], ['コ', 'ゴ'],
	['サ', 'ザ'], ['シ', 'ジ'], ['ス', 'ズ'], ['セ', 'ゼ'], ['ソ', 'ゾ'],
	['タ', 'ダ'], ['チ', 'ヂ'], ['ツ', 'ヅ'], ['テ', 'デ'], ['ト', 'ド'],
	['ハ', 'バ'], ['ヒ', 'ビ'], ['フ', 'ブ'], ['ヘ', 'ベ'], ['ホ', 'ボ'],
	['ウ', 'ヴ'],
]);

const SEMI_VOICED_MAP = new Map([
	['は', 'ぱ'], ['ひ', 'ぴ'], ['ふ', 'ぷ'], ['へ', 'ぺ'], ['ほ', 'ぽ'],
	['ハ', 'パ'], ['ヒ', 'ピ'], ['フ', 'プ'], ['ヘ', 'ペ'], ['ホ', 'ポ'],
]);

export function appendCombinedVoicedSoundMark(chars) {
	if (chars.length === 0) {
		chars.push('゛');
		return;
	}
	const prev = chars[chars.length - 1];
	const next = VOICED_MAP.get(prev);
	if (next) {
		chars[chars.length - 1] = next;
	} else {
		chars.push('゛');
	}
}

export function appendCombinedSemiVoicedSoundMark(chars) {
	if (chars.length === 0) {
		chars.push('゜');
		return;
	}
	const prev = chars[chars.length - 1];
	const next = SEMI_VOICED_MAP.get(prev);
	if (next) {
		chars[chars.length - 1] = next;
	} else {
		chars.push('゜');
	}
}

export function codePointCount(str) {
	let count = 0;
	for (let i = 0; i < str.length; i++) {
		const code = str.charCodeAt(i);
		if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
			const low = str.charCodeAt(i + 1);
			if (low >= 0xdc00 && low <= 0xdfff) {
				i++;
			}
		}
		count++;
	}
	return count;
}

export function toCodePoints(str) {
	const cps = [];
	for (let i = 0; i < str.length; i++) {
		const cp = str.codePointAt(i);
		cps.push(cp);
		if (cp > 0xffff) {
			i++;
		}
	}
	return cps;
}

export function fromCodePoints(cps) {
	const parts = [];
	for (let i = 0; i < cps.length; i += 4096) {
		parts.push(String.fromCodePoint(...cps.slice(i, i + 4096)));
	}
	return parts.join('');
}

export { isTruncatedDecimal };
