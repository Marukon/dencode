import { decode as decodeCbor } from 'cborg';
import { unzlibSync } from 'fflate';
import punycode from 'punycode/punycode.js';
import { decodeBytes, isCharsetSupported } from '../charset.js';
import { toFullWidth, toHalfWidth } from '../utils/CharWidthUtils.js';
import { convertJapaneseKana, KanaScript } from '../utils/JapaneseKanaUtils.js';
import {
	changeSeparator,
	charAtOrDefault,
	dencodeLines,
	hexDigitToNum,
	indexOfChars,
	isASCII,
	numToDigit,
	parseDataSizeAsBit,
	parseDataSizeAsByte,
} from './DencodeUtils.js';

// ===== String Bin =====
export function encStrBin(cond) {
	const binValue = cond.valueAsBinary();
	const separatorEach = cond.option('string.bin.separator-each', '');
	if (binValue.length === 0) return '';

	const separatorEachBit = parseDataSizeAsBit(separatorEach);
	const out = [];
	let bitIdx = 0;
	for (let i = 0; i < binValue.length; i++) {
		const b = binValue[i];
		for (let j = 7; j >= 0; j--) {
			if (bitIdx !== 0 && separatorEachBit > 0 && bitIdx % separatorEachBit === 0) {
				out.push(' ');
			}
			out.push((b & (1 << j)) === 0 ? '0' : '1');
			bitIdx++;
		}
	}
	return out.join('');
}

export function decStrBin(cond) {
	const val = cond.value();
	const charset = cond.charset();
	if (!val) return val;

	const bytes = [];
	let cur = 0;
	let bitCount = 0;
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		if (/\s/.test(ch)) continue;
		let b;
		if (ch === '0') b = 0;
		else if (ch === '1') b = 1;
		else return null;

		if (bitCount === 0) {
			cur = b;
		} else {
			cur = (cur << 1) | b;
		}
		bitCount++;
		if (bitCount === 8) {
			bytes.push(cur & 0xff);
			bitCount = 0;
		}
	}
	if (bitCount !== 0) {
		bytes.push((cur << (8 - bitCount)) & 0xff);
	}
	return decodeBytes(new Uint8Array(bytes), charset);
}

// ===== String Hex =====
export function encStrHex(cond) {
	const binary = cond.valueAsBinary();
	const separatorEach = cond.option('string.hex.separator-each', '');
	const upperCase = cond.option('string.hex.case', 'lower') === 'upper';
	if (binary.length === 0) return '';

	const separatorEachByte = parseDataSizeAsByte(separatorEach);
	const baseCharA = upperCase ? 65 : 97;
	const out = [];
	for (let i = 0; i < binary.length; i++) {
		const b = binary[i];
		if (i !== 0 && separatorEachByte > 0 && i % separatorEachByte === 0) {
			out.push(' ');
		}
		const high = (b >>> 4) & 0xf;
		const low = b & 0xf;
		out.push(String.fromCharCode(high < 10 ? 48 + high : baseCharA + (high - 10)));
		out.push(String.fromCharCode(low < 10 ? 48 + low : baseCharA + (low - 10)));
	}
	return out.join('');
}

export function decStrHex(cond) {
	const val = cond.value();
	const charset = cond.charset();
	if (!val) return val;

	const bytes = [];
	let cur = 0;
	let digits = 0;
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		if (/\s/.test(ch)) continue;
		let b;
		try {
			b = hexDigitToNum(ch);
		} catch {
			return null;
		}
		if (digits === 0) {
			cur = b;
			digits = 4;
		} else {
			bytes.push(((cur << 4) | b) & 0xff);
			digits = 0;
		}
	}
	if (digits !== 0) {
		bytes.push((cur << (8 - digits)) & 0xff);
	}
	return decodeBytes(new Uint8Array(bytes), charset);
}

// ===== URL Encoding =====
export function encStrUrlEncoding(cond) {
	const binValue = cond.valueAsBinary();
	const formSpace = cond.option('string.url-encoding.space', '') === 'form';
	const out = [];
	for (let i = 0; i < binValue.length; i++) {
		const b = binValue[i];
		if (
			(b >= 65 && b <= 90) ||
			(b >= 97 && b <= 122) ||
			(b >= 48 && b <= 57) ||
			b === 45 || b === 46 || b === 95 || b === 126
		) {
			out.push(String.fromCharCode(b));
		} else if (formSpace && b === 32) {
			out.push('+');
		} else {
			out.push('%', numToDigit((b >>> 4) & 0x0f, true), numToDigit(b & 0x0f, true));
		}
	}
	return out.join('');
}

export function decStrUrlEncoding(cond) {
	const val = cond.value();
	const charset = cond.charset();
	if (!isASCII(val)) return null;
	if (indexOfChars(val, ['%', '+']) === -1) return val;

	const bytes = [];
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		if (ch === '%') {
			if (i + 2 >= val.length) return null;
			try {
				const high = hexDigitToNum(val[++i]);
				const low = hexDigitToNum(val[++i]);
				bytes.push(((high << 4) | low) & 0xff);
			} catch {
				return null;
			}
		} else if (ch === '+') {
			bytes.push(32);
		} else {
			bytes.push(ch.charCodeAt(0) & 0xff);
		}
	}
	return decodeBytes(new Uint8Array(bytes), charset);
}

// ===== Punycode =====
function labelToAscii(domain) {
	if (!domain) return '';
	// Match IDN.toASCII(val, IDN.ALLOW_UNASSIGNED): process dot-separated labels
	const labels = domain.split(/[.\u3002\uFF0E\uFF61]/);
	const out = [];
	for (let i = 0; i < labels.length; i++) {
		const label = labels[i];
		if (label.length === 0 && i === labels.length - 1 && labels.length > 1) {
			out.push('');
			continue;
		}
		if (isASCII(label)) {
			if (label.length > 63) return null;
			out.push(label);
		} else {
			const encoded = 'xn--' + punycode.encode(label);
			if (encoded.length > 63) return null;
			out.push(encoded);
		}
	}
	const res = out.join('.');
	if (res.length > 255) return null;
	return res;
}

export function encStrPunycode(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		try {
			return labelToAscii(val);
		} catch {
			return null;
		}
	});
}

export function decStrPunycode(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		try {
			return punycode.toUnicode(val);
		} catch {
			return val;
		}
	});
}

// ===== Base32 =====
const BASE32_DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BASE32_BITS = [
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	26, 27, 28, 29, 30, 31, -1, -1, -1, -1,
	-1, -1, -1, -1, -1,  0,  1,  2,  3,  4,
	 5,  6,  7,  8,  9, 10, 11, 12, 13, 14,
	15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
	25, -1, -1, -1, -1, -1, -1,  0,  1,  2,
	 3,  4,  5,  6,  7,  8,  9, 10, 11, 12,
	13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
	23, 24, 25, -1, -1, -1, -1, -1,
];

export function encStrBase32(cond) {
	const binValue = cond.valueAsBinary();
	const len = binValue.length;
	if (len === 0) return '';

	const out = [];
	let bitsBuf = 0;
	let bitCount = 0;
	for (let i = 0; i < len; i++) {
		bitsBuf = (bitsBuf << 8) | binValue[i];
		bitCount += 8;
		while (bitCount >= 5) {
			const bits = (bitsBuf >>> (bitCount - 5)) & 0x1f;
			out.push(BASE32_DIGITS[bits]);
			bitCount -= 5;
		}
	}
	if (bitCount !== 0) {
		const bits = (bitsBuf << (5 - bitCount)) & 0x1f;
		out.push(BASE32_DIGITS[bits]);
	}
	const pad = (8 - (out.length % 8)) % 8;
	for (let i = 0; i < pad; i++) out.push('=');
	return out.join('');
}

export function decStrBase32(cond) {
	const val = cond.value();
	const charset = cond.charset();
	if (!isASCII(val)) return null;

	let len = val.length;
	for (let i = len - 1; i >= 0; i--) {
		const ch = val[i];
		if (ch !== '=' && ch !== ' ' && ch !== '\t' && ch !== '\r' && ch !== '\n') {
			len = i + 1;
			break;
		}
		if (i === 0) len = 0;
	}

	const bytes = [];
	let bitsBuf = 0;
	let bitCount = 0;
	for (let i = 0; i < len; i++) {
		const ch = val[i];
		if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') continue;
		const bits = BASE32_BITS[ch.charCodeAt(0)] ?? -1;
		if (bits === -1) return null;
		bitsBuf = (bitsBuf << 5) | bits;
		bitCount += 5;
		if (bitCount >= 8) {
			bytes.push((bitsBuf >>> (bitCount - 8)) & 0xff);
			bitCount -= 8;
		}
	}
	return decodeBytes(new Uint8Array(bytes), charset);
}

// ===== Base45 =====
const BASE45_ENCODE_TABLE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const BASE45_DECODE_TABLE = (() => {
	const t = new Int32Array(128).fill(-1);
	for (let i = 0; i < BASE45_ENCODE_TABLE.length; i++) {
		t[BASE45_ENCODE_TABLE.charCodeAt(i)] = i;
	}
	return t;
})();

function decodeBase45Bytes(val, startIdx, endIdx) {
	const len = endIdx - startIdx;
	const c2 = len % 3;
	if (c2 === 1) return null;
	const len3 = endIdx - c2;
	const buf = [];
	for (let i = startIdx; i < endIdx; i += 3) {
		let n = 0;
		for (let j = 2; j >= 0; j--) {
			const idx = i + j;
			if (idx >= endIdx) continue;
			const c = val.charCodeAt(idx);
			if (c < 32 || c > 90) return null;
			const nx = BASE45_DECODE_TABLE[c];
			if (nx < 0) return null;
			n = n * 45 + nx;
		}
		const fullChunk = i < len3;
		if ((fullChunk && n > 0xffff) || (!fullChunk && n > 0xff)) return null;
		if (fullChunk) buf.push((n >> 8) & 0xff);
		buf.push(n & 0xff);
	}
	return new Uint8Array(buf);
}

const CBOR_TAG_HANDLERS = new Proxy([], {
	get(target, prop) {
		if (typeof prop === 'string' && /^\d+$/.test(prop)) {
			return (decode) => decode();
		}
		return Reflect.get(target, prop);
	},
});

function cborDecodeSafe(bytes) {
	return decodeCbor(bytes, { tags: CBOR_TAG_HANDLERS, useMaps: true });
}

function cborValueToJsonable(val) {
	if (typeof val === 'bigint') {
		return Number(val);
	}
	if (val instanceof Map) {
		const obj = {};
		for (const [k, v] of val.entries()) {
			obj[String(k)] = cborValueToJsonable(v);
		}
		return obj;
	}
	if (Array.isArray(val)) {
		return val.map(cborValueToJsonable);
	}
	if (val instanceof Uint8Array) {
		return Array.from(val);
	}
	return val;
}

function parseZlibCoseCbor(binValue) {
	try {
		const coseBin = unzlibSync(binValue);
		const coseNode = cborDecodeSafe(coseBin);
		if (!Array.isArray(coseNode) || coseNode[2] == null) return null;
		const payloadBytes = coseNode[2];
		if (!(payloadBytes instanceof Uint8Array)) return null;
		const cborObj = cborDecodeSafe(payloadBytes);
		return JSON.stringify(cborValueToJsonable(cborObj), null, 2);
	} catch {
		return null;
	}
}

export function encStrBase45(cond) {
	const binValue = cond.valueAsBinary();
	const len = binValue.length;
	const c1 = len % 2;
	const len2 = len - c1;
	const out = [];
	for (let i = 0; i < len;) {
		const fullChunk = i < len2;
		const n = fullChunk
			? ((binValue[i++] & 0xff) << 8) | (binValue[i++] & 0xff)
			: (binValue[i++] & 0xff);
		const n3 = Math.floor(n / (45 * 45));
		const nn = n % (45 * 45);
		const n2 = Math.floor(nn / 45);
		const n1 = nn % 45;
		out.push(BASE45_ENCODE_TABLE[n1], BASE45_ENCODE_TABLE[n2]);
		if (fullChunk) out.push(BASE45_ENCODE_TABLE[n3]);
	}
	return out.join('');
}

export function decStrBase45(cond) {
	const val = cond.value();
	const len = val.length;
	let decValue = decodeBase45Bytes(val, 0, len);
	if (!decValue) {
		const prefixLimit = Math.min(10, len);
		const idx = val.slice(0, prefixLimit).indexOf(':');
		if (idx < 0) return null;
		decValue = decodeBase45Bytes(val, idx + 1, len);
		if (!decValue) return null;
	}
	const zlibCoseCborValue = parseZlibCoseCbor(decValue);
	if (zlibCoseCborValue !== null) {
		return zlibCoseCborValue;
	}
	return decodeBytes(decValue, cond.charset());
}

// ===== Base64 =====
const BASE64_ENCODE_TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_BITS = [
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
	-1, -1, -1, 62, -1, 62, -1, 63, 52, 53,
	54, 55, 56, 57, 58, 59, 60, 61, -1, -1,
	-1, -1, -1, -1, -1,  0,  1,  2,  3,  4,
	 5,  6,  7,  8,  9, 10, 11, 12, 13, 14,
	15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
	25, -1, -1, -1, -1, 63, -1, 26, 27, 28,
	29, 30, 31, 32, 33, 34, 35, 36, 37, 38,
	39, 40, 41, 42, 43, 44, 45, 46, 47, 48,
	49, 50, 51, -1, -1, -1, -1, -1,
];

function decodeBase64Slice(val, startIdx, endIdx, charset) {
	let lastIdx = endIdx;
	for (let i = lastIdx - 1; i >= startIdx; i--) {
		const ch = val[i];
		if (ch !== '=' && ch !== ' ' && ch !== '\t' && ch !== '\r' && ch !== '\n') {
			lastIdx = i + 1;
			break;
		}
		if (i === startIdx) lastIdx = startIdx;
	}
	const bytes = [];
	let bitsBuf = 0;
	let bitCount = 0;
	for (let i = startIdx; i < lastIdx; i++) {
		const ch = val[i];
		if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') continue;
		const bits = BASE64_BITS[ch.charCodeAt(0)] ?? -1;
		if (bits === -1) return null;
		bitsBuf = (bitsBuf << 6) | bits;
		bitCount += 6;
		if (bitCount >= 8) {
			bytes.push((bitsBuf >>> (bitCount - 8)) & 0xff);
			bitCount -= 8;
		}
	}
	return decodeBytes(new Uint8Array(bytes), charset);
}

function encodeBase64Bytes(bytes, lineLength = 0) {
	const out = [];
	for (let i = 0; i < bytes.length; i += 3) {
		const b0 = bytes[i];
		const has1 = i + 1 < bytes.length;
		const has2 = i + 2 < bytes.length;
		const b1 = has1 ? bytes[i + 1] : 0;
		const b2 = has2 ? bytes[i + 2] : 0;
		const triple = (b0 << 16) | (b1 << 8) | b2;
		out.push(
			BASE64_ENCODE_TABLE[(triple >>> 18) & 0x3f],
			BASE64_ENCODE_TABLE[(triple >>> 12) & 0x3f],
			has1 ? BASE64_ENCODE_TABLE[(triple >>> 6) & 0x3f] : '=',
			has2 ? BASE64_ENCODE_TABLE[triple & 0x3f] : '=',
		);
	}
	const raw = out.join('');
	if (!lineLength || lineLength <= 0) {
		return raw;
	}
	// Match Java Base64.getMimeEncoder(lineLength, {'\r','\n'}): round down to multiple of 4
	const maxLine = (lineLength >> 2) << 2;
	if (maxLine <= 0) return raw;
	const lines = [];
	for (let i = 0; i < raw.length; i += maxLine) {
		lines.push(raw.slice(i, i + maxLine));
	}
	return lines.join('\r\n');
}

export function encStrBase64(cond) {
	const lineBreakEach = cond.optionAsInt('string.base64.line-break-each', 0, 0);
	return encodeBase64Bytes(cond.valueAsBinary(), lineBreakEach);
}

const RFC2047_SPACE_RE = /\?=\s+=\?/g;
const RFC2047_BASE64_RE = /=\?(.+?)(?:\*.+?)?\?B\?(.+?)\?=/gi;

export function decStrBase64(cond) {
	const val = cond.value();
	const charset = cond.charset();
	if (!isASCII(val)) return null;

	if (val.includes('=?')) {
		const norm = val.replace(RFC2047_SPACE_RE, '?==?');
		let matchedAny = false;
		let failed = false;
		const res = norm.replace(RFC2047_BASE64_RE, (_all, csName, encoded) => {
			matchedAny = true;
			if (!isCharsetSupported(csName)) {
				failed = true;
				return '';
			}
			const d = decodeBase64Slice(encoded, 0, encoded.length, csName);
			if (d === null) {
				failed = true;
				return '';
			}
			return d;
		});
		if (!matchedAny || failed) return null;
		return res;
	}

	if (val.includes('.')) {
		const dot1 = val.indexOf('.');
		const dot2 = val.indexOf('.', dot1 + 1);
		if (dot1 < 0 || dot2 < 0) return null;
		try {
			const headerJson = decodeBase64Slice(val, 0, dot1, 'UTF-8');
			const payloadJson = decodeBase64Slice(val, dot1 + 1, dot2, 'UTF-8');
			if (headerJson == null || payloadJson == null) return null;
			const h = JSON.parse(headerJson);
			const p = JSON.parse(payloadJson);
			if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
			if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
			return JSON.stringify(h, null, 2) + '\n' + JSON.stringify(p, null, 2);
		} catch {
			return null;
		}
	}

	return decodeBase64Slice(val, 0, val.length, charset);
}

// ===== Ascii85 =====
const A85_BASE = 85;
const A85_P2 = 85 * 85;
const A85_P3 = A85_P2 * 85;
const A85_P4 = A85_P3 * 85;
const A85_TABLE = '!"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstu';
const A85_TABLE_Z85 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#';
const A85_DEC = (() => {
	const t = new Int32Array(118).fill(-1);
	for (let i = 0; i < A85_BASE; i++) t[A85_TABLE.charCodeAt(i)] = i;
	return t;
})();
const A85_DEC_Z85 = (() => {
	const t = new Int32Array(126).fill(-1);
	for (let i = 0; i < A85_BASE; i++) t[A85_TABLE_Z85.charCodeAt(i)] = i;
	return t;
})();

function buildBtoaSuffix(x, lineBreak) {
	let eor = 0;
	let sum = 0;
	let rot = 0;
	for (let i = 0; i < x.length; i++) {
		const c = x[i] & 0xff;
		eor ^= c;
		sum = (sum + c + 1) | 0;
		const msb = (rot & 0x80000000) !== 0;
		rot = (rot << 1) | (msb ? 1 : 0);
		rot = (rot + c) | 0;
	}
	const hex32 = (v) => (v >>> 0).toString(16);
	return `${lineBreak}xbtoa End N ${x.length} ${hex32(x.length)} E ${hex32(eor)} S ${hex32(sum)} R ${hex32(rot)}${lineBreak}`;
}

function encodeAscii85Core(binValue, table, compressZeros, compressSpaces, pad, lineBreak, lineBreakPer, lineBreakWithPrefix, prefix, suffix) {
	const len = binValue.length;
	const enableLineBreak = lineBreak != null && lineBreakPer > 0;
	let dl = 0;
	const out = [];
	if (prefix) {
		out.push(prefix);
		if (lineBreakWithPrefix) dl += prefix.length;
	}

	const pushChar = (ch) => {
		if (enableLineBreak && dl !== 0 && dl % lineBreakPer === 0) {
			out.push(lineBreak);
		}
		out.push(ch);
		dl++;
	};

	for (let i = 0; i < len;) {
		let n = 0;
		let cnt = 1;
		for (let j = 0; j < 4; j++) {
			n = n * 256;
			if (i < len) {
				n += binValue[i++] & 0xff;
				cnt++;
			}
		}
		if (pad) cnt = 5;

		if (compressZeros && n === 0x00000000 && cnt === 5) {
			pushChar('z');
		} else if (compressSpaces && n === 0x20202020) {
			pushChar('y');
		} else {
			let nn = n;
			if (cnt >= 1) pushChar(table[Math.floor(nn / A85_P4)]);
			if (cnt >= 2) { nn %= A85_P4; pushChar(table[Math.floor(nn / A85_P3)]); }
			if (cnt >= 3) { nn %= A85_P3; pushChar(table[Math.floor(nn / A85_P2)]); }
			if (cnt >= 4) { nn %= A85_P2; pushChar(table[Math.floor(nn / A85_BASE)]); }
			if (cnt >= 5) { nn %= A85_BASE; pushChar(table[nn]); }
		}
	}
	if (suffix) out.push(suffix);
	return out.join('');
}

function decodeAscii85Core(val, decodeTable, encodeTable, compressZeros, compressSpaces, padded, size) {
	const len = val.length;
	const cp = (() => {
		let cz = 0;
		if (compressZeros || compressSpaces) {
			for (let i = 0; i < len; i++) {
				if (val[i] === 'z' || val[i] === 'y') cz++;
			}
		}
		return (len - cz) % 5;
	})();
	if (cp === 1) return null;

	const buf = [];
	const hasSize = size >= 0;
	for (let i = 0; i < len;) {
		let n = 0;
		let cnt = -1;
		const lastChunk = len <= i + 6;
		for (let j = 0; j < 5; j++) {
			const hasBits = i < len;
			const ch = hasBits ? val[i++] : encodeTable[encodeTable.length - 1];
			const code = ch.charCodeAt(0);
			if (code >= decodeTable.length) {
				if (j !== 0) return null;
				if (compressZeros && ch === 'z') {
					n = 0;
					cnt = 4;
					break;
				}
				if (compressSpaces && ch === 'y') {
					n = 0x20202020;
					cnt = 4;
					break;
				}
				return null;
			}
			const nx = decodeTable[code];
			if (nx < 0) return null;
			n = n * A85_BASE + nx;
			if (hasBits) cnt++;
		}

		const b1 = (n >>> 24) & 0xff;
		const b2 = (n >>> 16) & 0xff;
		const b3 = (n >>> 8) & 0xff;
		const b4 = n & 0xff;

		if (lastChunk && padded && size < 0) {
			if (b4 === 0) {
				if (b3 === 0) {
					if (b2 === 0) cnt--;
					cnt--;
				}
				cnt--;
			}
		}
		if (cnt >= 1 && (!hasSize || buf.length < size)) buf.push(b1);
		if (cnt >= 2 && (!hasSize || buf.length < size)) buf.push(b2);
		if (cnt >= 3 && (!hasSize || buf.length < size)) buf.push(b3);
		if (cnt >= 4 && (!hasSize || buf.length < size)) buf.push(b4);
	}
	return new Uint8Array(buf);
}

export function encStrAscii85(cond) {
	const variant = cond.option('string.ascii85.variant', 'z85');
	const bin = cond.valueAsBinary();
	const nl = cond.lineBreak();
	if (variant === 'btoa') {
		return encodeAscii85Core(bin, A85_TABLE, true, true, true, nl, 78, false, `xbtoa Begin${nl}`, buildBtoaSuffix(bin, nl));
	}
	if (variant === 'adobe') {
		return encodeAscii85Core(bin, A85_TABLE, true, false, false, nl, 80, true, '<~', '~>');
	}
	return encodeAscii85Core(bin, A85_TABLE_Z85, false, false, false, null, -1, false, null, null);
}

export function decStrAscii85(cond) {
	let val = cond.value();
	let bytes;
	if (val.includes('xbtoa')) {
		let size = -1;
		const m = /xbtoa End N ([0-9]+)/.exec(val);
		if (m) size = Number.parseInt(m[1], 10);
		val = val.replace(/(?:^xbtoa.*? Begin\r?\n)|(?:\r?\nxbtoa End.*$)|\s/g, '');
		bytes = decodeAscii85Core(val, A85_DEC, A85_TABLE, true, true, true, size);
	} else if (val.includes('<~')) {
		val = val.replace(/(?:^<~)|(?:~>$)|\s/g, '');
		bytes = decodeAscii85Core(val, A85_DEC, A85_TABLE, true, false, false, -1);
	} else {
		bytes = decodeAscii85Core(val, A85_DEC_Z85, A85_TABLE_Z85, false, false, false, -1);
	}
	return bytes ? decodeBytes(bytes, cond.charset()) : null;
}

// ===== Quoted-Printable =====
const QP_MAX_LINE_LENGTH = 76;
const RFC2047_QP_RE = /=\?(.+?)(?:\*.+?)?\?Q\?(.+?)\?=/gi;

export function encStrQuotedPrintable(cond) {
	const binValue = cond.valueAsBinary();
	const len = binValue.length;
	let lineLen = 0;
	const out = [];
	for (let i = 0; i < len; i++) {
		const b = binValue[i];
		const lastPrev1 = i + 2 === len;
		let last = i + 1 === len;
		let lastOfLine = last;
		if (!last) {
			const b1 = binValue[i + 1];
			if (lastPrev1 && b === 13 && b1 === 10) {
				last = true;
			} else if (b1 === 13 || b1 === 10) {
				lastOfLine = true;
			}
		}

		if (
			(b >= 33 && b <= 126 && b !== 61) ||
			(!lastOfLine && (b === 32 || b === 9)) ||
			(!last && (b === 13 || b === 10))
		) {
			lineLen += 1;
			if (lineLen > QP_MAX_LINE_LENGTH || (!last && lineLen === QP_MAX_LINE_LENGTH)) {
				out.push('=\r\n');
				lineLen = 1;
			}
			if (b === 13 || b === 10) lineLen = 0;
			out.push(String.fromCharCode(b));
		} else {
			lineLen += 3;
			if (lineLen > QP_MAX_LINE_LENGTH || (!last && lineLen === QP_MAX_LINE_LENGTH)) {
				out.push('=\r\n');
				lineLen = 3;
			}
			out.push('=', numToDigit((b >>> 4) & 0x0f, true), numToDigit(b & 0x0f, true));
		}
	}
	return out.join('');
}

function decodeQpCore(val, charset) {
	if (val.indexOf('=') === -1) return val;
	const len = val.length;
	const bytes = [];
	for (let i = 0; i < len; i++) {
		const ch = val[i];
		if (ch === '=') {
			const left = len - i - 1;
			if (left === 0) continue;
			if (left === 1) {
				const ch1 = val[++i];
				if (ch1 === '\r' || ch1 === '\n') continue;
				return null;
			}
			const ch1 = val[++i];
			const ch2 = val[++i];
			if (ch1 === '\r' && ch2 === '\n') continue;
			if (ch1 === '\r' || ch1 === '\n') {
				i--;
				continue;
			}
			try {
				const high = hexDigitToNum(ch1);
				const low = hexDigitToNum(ch2);
				bytes.push(((high << 4) | low) & 0xff);
			} catch {
				return null;
			}
		} else {
			bytes.push(ch.charCodeAt(0) & 0xff);
		}
	}
	return decodeBytes(new Uint8Array(bytes), charset);
}

export function decStrQuotedPrintable(cond) {
	const val = cond.value();
	const charset = cond.charset();
	if (!isASCII(val)) return null;

	if (val.includes('=?') && val.includes('?=')) {
		const norm = val.replace(RFC2047_SPACE_RE, '?==?');
		let matchedAny = false;
		let failed = false;
		const res = norm.replace(RFC2047_QP_RE, (_all, csName, encoded) => {
			matchedAny = true;
			if (!isCharsetSupported(csName)) {
				failed = true;
				return '';
			}
			const d = decodeQpCore(encoded.replace(/_/g, ' '), csName);
			if (d === null) {
				failed = true;
				return '';
			}
			return d;
		});
		if (!matchedAny || failed) return null;
		return res;
	}
	return decodeQpCore(val, charset);
}

// ===== String Literal =====
export function encStrLiteral(cond) {
	const val = cond.value();
	if (val == null) return null;
	const quotes = cond.option('string.literal.quotes', 'double');
	const quoteChar = quotes === 'double' ? '"' : quotes === 'single' ? "'" : quotes === 'backtick' ? '`' : '';
	const out = [];
	if (quoteChar) out.push(quoteChar);
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		switch (ch) {
			case '\0': out.push('\\0'); break;
			case '\u0007': out.push('\\a'); break;
			case '\b': out.push('\\b'); break;
			case '\t': out.push('\\t'); break;
			case '\n': out.push('\\n'); break;
			case '\u000B': out.push('\\v'); break;
			case '\f': out.push('\\f'); break;
			case '\r': out.push('\\r'); break;
			case '\\': out.push('\\\\'); break;
			default:
				if (ch === quoteChar) out.push('\\');
				out.push(ch);
		}
	}
	if (quoteChar) out.push(quoteChar);
	return out.join('');
}

export function decStrLiteral(cond) {
	let val = cond.value();
	if (!val) return val;
	let len = val.length;
	if (len >= 2) {
		const fc = val[0];
		const lc = val[len - 1];
		if ((fc === '"' && lc === '"') || (fc === "'" && lc === "'") || (fc === '`' && lc === '`')) {
			val = val.slice(1, -1);
			len = val.length;
		}
	}
	let beginIdx = val.indexOf('\\');
	if (beginIdx === -1) return val;

	let idx = 0;
	const out = [];
	do {
		out.push(val.slice(idx, beginIdx));
		let refIdx = beginIdx + 1;
		if (len <= refIdx) {
			idx = beginIdx;
			break;
		}
		const escCh = val[refIdx++];
		if (escCh === 'u' || escCh === 'x' || escCh === 'U') {
			let endIdx = -1;
			let hasBrace = false;
			if (escCh === 'u' || escCh === 'x') {
				if (charAtOrDefault(val, refIdx) === '{') {
					refIdx++;
					hasBrace = true;
					const closeIdx = val.indexOf('}', refIdx);
					if (closeIdx !== -1 && closeIdx < refIdx + 10) endIdx = closeIdx;
				} else if (escCh === 'u') {
					endIdx = refIdx + 4;
				}
			} else {
				endIdx = refIdx + 8;
			}
			if (endIdx > len || endIdx - refIdx > 8) endIdx = -1;
			if (endIdx !== -1) {
				const sub = val.slice(refIdx, endIdx);
				if (/^[0-9a-fA-F]+$/.test(sub)) {
					const cp = Number.parseInt(sub, 16);
					if (cp >= 0 && cp <= 0x10ffff) {
						out.push(String.fromCodePoint(cp));
						if (hasBrace) endIdx++;
					} else {
						endIdx = -1;
					}
				} else {
					endIdx = -1;
				}
			}
			if (endIdx === -1) {
				out.push(escCh);
				idx = beginIdx + 2;
			} else {
				idx = endIdx;
			}
		} else {
			switch (escCh) {
				case '0': out.push('\0'); break;
				case 'a': out.push('\u0007'); break;
				case 'b': out.push('\b'); break;
				case 't': out.push('\t'); break;
				case 'n': out.push('\n'); break;
				case 'v': out.push('\u000B'); break;
				case 'f': out.push('\f'); break;
				case 'r': out.push('\r'); break;
				default: out.push(escCh);
			}
			idx = refIdx;
		}
	} while (idx < len && (beginIdx = val.indexOf('\\', idx)) !== -1);
	out.push(val.slice(idx));
	return out.join('');
}

// ===== Unicode Normalization =====
export function encStrUnicodeNFC(cond) { return cond.value().normalize('NFC'); }
export function encStrUnicodeNFKC(cond) { return cond.value().normalize('NFKC'); }
export function decStrUnicodeNFC(cond) { return cond.value().normalize('NFD'); }
export function decStrUnicodeNFKC(cond) { return cond.value().normalize('NFKD'); }

// ===== Unicode Styled Text =====
function makeStyledMaps(ualpha, lalpha, num) {
	return [
		ualpha ? [...ualpha] : null,
		lalpha ? [...lalpha] : null,
		num ? [...num] : null,
	];
}

const STYLED_TEXT_MAPS = {
	script: makeStyledMaps('𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵', '𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏', null),
	'script-bold': makeStyledMaps('𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩', '𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃', null),
	sansserif: makeStyledMaps('𝖠𝖡𝖢𝖣𝖤𝖥𝖦𝖧𝖨𝖩𝖪𝖫𝖬𝖭𝖮𝖯𝖰𝖱𝖲𝖳𝖴𝖵𝖶𝖷𝖸𝖹', '𝖺𝖻𝖼𝖽𝖾𝖿𝗀𝗁𝗂𝗃𝗄𝗅𝗆𝗇𝗈𝗉𝗊𝗋𝗌𝗍𝗎𝗏𝗐𝗑𝗒𝗓', '𝟢𝟣𝟤𝟥𝟦𝟧𝟨𝟩𝟪𝟫'),
	'sansserif-bold': makeStyledMaps('𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭', '𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇', '𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵'),
	'sansserif-italic': makeStyledMaps('𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡', '𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻', null),
	'sansserif-bold-italic': makeStyledMaps('𝘼𝘽𝘾𝘿𝙀𝙁𝙂𝙃𝙄𝙅𝙆𝙇𝙈𝙉𝙊𝙋𝙌𝙍𝙎𝙏𝙐𝙑𝙒𝙓𝙔𝙕', '𝙖𝙗𝙘𝙙𝙚𝙛𝙜𝙝𝙞𝙟𝙠𝙡𝙢𝙣𝙤𝙥𝙦𝙧𝙨𝙩𝙪𝙫𝙬𝙭𝙮𝙯', null),
	'serif-bold': makeStyledMaps('𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙', '𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳', '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗'),
	'serif-italic': makeStyledMaps('𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍', '𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧', null),
	'serif-bold-italic': makeStyledMaps('𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁', '𝒂𝒃𝒄𝒅𝒆𝒇𝒈𝒉𝒊𝒋𝒌𝒍𝒎𝒏𝒐𝒑𝒒𝒓𝒔𝒕𝒖𝒗𝒘𝒙𝒚𝒛', null),
	fraktur: makeStyledMaps('𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ', '𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷', null),
	'fraktur-bold': makeStyledMaps('𝕬𝕭𝕮𝕯𝕰𝕱𝕲𝕳𝕴𝕵𝕶𝕷𝕸𝕹𝕺𝕻𝕼𝕽𝕾𝕿𝖀𝖁𝖂𝖃𝖄𝖅', '𝖆𝖇𝖈𝖉𝖊𝖋𝖌𝖍𝖎𝖏𝖐𝖑𝖒𝖓𝖔𝖕𝖖𝖗𝖘𝖙𝖚𝖛𝖜𝖝𝖞𝖟', null),
	doublestruck: makeStyledMaps('𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ', '𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫', '𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡'),
	monospace: makeStyledMaps('𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉', '𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣', '𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿'),
	smallcapital: makeStyledMaps(null, 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘꞯʀꜱᴛᴜᴠᴡxʏᴢ', null),
	circled: makeStyledMaps('ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ', 'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ', '⓪①②③④⑤⑥⑦⑧⑨'),
	'negative-circled': makeStyledMaps('🅐🅑🅒🅓🅔🅕🅖🅗🅘🅙🅚🅛🅜🅝🅞🅟🅠🅡🅢🅣🅤🅥🅦🅧🅨🅩', '🅐🅑🅒🅓🅔🅕🅖🅗🅘🅙🅚🅛🅜🅝🅞🅟🅠🅡🅢🅣🅤🅥🅦🅧🅨🅩', '⓿❶❷❸❹❺❻❼❽❾'),
	squared: makeStyledMaps('🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉', '🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉', null),
	'negative-squared': makeStyledMaps('🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉', '🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉', null),
};

export function encStrUnicodeStyledText(cond) {
	const val = cond.value();
	if (!val) return val;
	const style = cond.option('string.unicode-styled-text.style', 'script');
	const maps = STYLED_TEXT_MAPS[style];
	if (!maps) return val;
	const [uMap, lMap, nMap] = maps;
	const out = [];
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		const c = ch.charCodeAt(0);
		if (c >= 65 && c <= 90 && uMap) out.push(uMap[c - 65]);
		else if (c >= 97 && c <= 122 && lMap) out.push(lMap[c - 97]);
		else if (c >= 48 && c <= 57 && nMap) out.push(nMap[c - 48]);
		else out.push(ch);
	}
	return out.join('');
}

// ===== Character Width & Japanese Kana =====
export function encStrHalfWidth(cond) { return toHalfWidth(cond.value()); }
export function encStrFullWidth(cond) { return toFullWidth(cond.value()); }

export function encStrJapaneseKana(cond) {
	const opt = cond.option('string.japanese-kana.script', 'hiragana');
	let script = KanaScript.HIRAGANA;
	if (opt === 'katakana') script = KanaScript.KATAKANA;
	else if (opt === 'romaji-hepburn') script = KanaScript.ROMAJI_HEPBURN;
	else if (opt === 'romaji-kunrei') script = KanaScript.ROMAJI_KUNREI;
	return convertJapaneseKana(cond.value(), script);
}

// ===== Letter Case =====
export function encStrUpperCase(cond) {
	const val = cond.value();
	return val ? val.toUpperCase() : val;
}

export function encStrLowerCase(cond) {
	const val = cond.value();
	return val ? val.toLowerCase() : val;
}

function isUnicodeWhitespace(cp) {
	return /\s/.test(String.fromCodePoint(cp));
}

function toUpperCp(cp) {
	return String.fromCodePoint(cp).toUpperCase().codePointAt(0);
}

function toLowerCp(cp) {
	return String.fromCodePoint(cp).toLowerCase().codePointAt(0);
}

function isUpperCp(cp) {
	const s = String.fromCodePoint(cp);
	return s !== s.toLowerCase() && s === s.toUpperCase();
}

function isLowerCp(cp) {
	const s = String.fromCodePoint(cp);
	return s !== s.toUpperCase() && s === s.toLowerCase();
}

export function encStrSwapCase(cond) {
	const val = cond.value();
	if (!val) return val;
	const out = [];
	for (const ch of val) {
		const cp = ch.codePointAt(0);
		if (!isUnicodeWhitespace(cp)) {
			if (isLowerCp(cp)) {
				out.push(ch.toUpperCase());
				continue;
			}
			if (isUpperCp(cp)) {
				out.push(ch.toLowerCase());
				continue;
			}
		}
		out.push(ch);
	}
	return out.join('');
}

export function encStrCapitalize(cond) {
	const val = cond.value();
	if (!val) return val;
	let first = true;
	const out = [];
	for (const ch of val) {
		const cp = ch.codePointAt(0);
		if (first) {
			out.push(ch.toUpperCase());
		} else {
			out.push(ch);
		}
		first = isUnicodeWhitespace(cp);
	}
	return out.join('');
}

const UPPER_VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Ａ', 'Ｅ', 'Ｉ', 'Ｏ', 'Ｕ', 'А', 'Э', 'О', 'У', 'Ы', 'Я', 'Е', 'Ё', 'Ю', 'И']);
const LOWER_VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'ａ', 'ｅ', 'ｉ', 'ｏ', 'ｕ', 'а', 'э', 'о', 'у', 'ы', 'я', 'е', 'ё', 'ю', 'и']);

function encStrAlternatingCapsCore(val, firstUpper) {
	let upper = firstUpper;
	const out = [];
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		const cp = ch.charCodeAt(0);
		if (/\s/.test(ch)) {
			out.push(ch);
		} else {
			if (!upper && isUpperCp(cp)) out.push(ch.toLowerCase());
			else if (upper && isLowerCp(cp)) out.push(ch.toUpperCase());
			else out.push(ch);
			upper = !upper;
		}
	}
	return out.join('');
}

function encStrAlternatingCapsVowels(val, vowelsUpper) {
	const out = [];
	for (let i = 0; i < val.length; i++) {
		const ch = val[i];
		const cp = ch.charCodeAt(0);
		if (isUpperCp(cp)) {
			const isVowel = UPPER_VOWELS.has(ch);
			out.push((isVowel && !vowelsUpper) || (!isVowel && vowelsUpper) ? ch.toLowerCase() : ch);
		} else if (isLowerCp(cp)) {
			const isVowel = LOWER_VOWELS.has(ch);
			out.push((isVowel && vowelsUpper) || (!isVowel && !vowelsUpper) ? ch.toUpperCase() : ch);
		} else {
			out.push(ch);
		}
	}
	return out.join('');
}

export function encStrAlternatingCaps(cond) {
	const variant = cond.option('string.letter-case.alt-variant', 'lower-upper');
	const val = cond.value();
	switch (variant) {
		case 'vowels-upper': return encStrAlternatingCapsVowels(val, true);
		case 'vowels-lower': return encStrAlternatingCapsVowels(val, false);
		case 'upper-lower': return encStrAlternatingCapsCore(val, true);
		default: return encStrAlternatingCapsCore(val, false);
	}
}

// ===== Naming Convention / Camel / Snake / Kebab =====
export function encStrUpperCamelCase(cond) {
	return dencodeLines(cond.valueAsLines(), (v) => changeSeparator(v, -1, toLowerCp, toUpperCp, toUpperCp));
}
export function encStrLowerCamelCase(cond) {
	return dencodeLines(cond.valueAsLines(), (v) => changeSeparator(v, -1, toLowerCp, toUpperCp, toLowerCp));
}
export function encStrUpperSnakeCase(cond) {
	return dencodeLines(cond.valueAsLines(), (v) => changeSeparator(v, 95, toUpperCp, null, null));
}
export function encStrLowerSnakeCase(cond) {
	return dencodeLines(cond.valueAsLines(), (v) => changeSeparator(v, 95, toLowerCp, null, null));
}
export function encStrUpperKebabCase(cond) {
	return dencodeLines(cond.valueAsLines(), (v) => changeSeparator(v, 45, toUpperCp, null, null));
}
export function encStrLowerKebabCase(cond) {
	return dencodeLines(cond.valueAsLines(), (v) => changeSeparator(v, 45, toLowerCp, null, null));
}

// ===== Reverse / Line Sort / Line Unique =====
export function encStrReverse(cond) {
	const val = cond.value();
	if (!val || val.length <= 1) return val;
	// Reverse UTF-16 code units keeping surrogate pairs intact, matching Java StringBuilder.reverse()
	return [...val].reverse().join('');
}

export function encStrLineSort(cond) {
	const lines = cond.valueAsLines();
	const order = cond.option('string.line-sort.order', 'asc');
	const arr = lines.slice();
	if (order === 'desc') {
		arr.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
	} else if (order === 'reverse') {
		arr.reverse();
	} else {
		arr.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
	}
	return arr.join('\n');
}

export function encStrLineUnique(cond) {
	const lines = cond.valueAsLines();
	return [...new Set(lines)].join('\n');
}
