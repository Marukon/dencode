import { DencodeCondition } from './model/DencodeCondition.js';
import { dencodeTextByteLength, dencodeTextLength } from './dencoder/CommonDencoder.js';
import {
	encCipherAffine, decCipherAffine,
	encCipherAtbash,
	encCipherBaconian, decCipherBaconian,
	encCipherCaesar, decCipherCaesar,
	encCipherJisKeyboard,
	encCipherPlayfair, decCipherPlayfair,
	encCipherROT13, decCipherROT13,
	encCipherROT18, decCipherROT18,
	encCipherROT47, decCipherROT47,
	encCipherRailFence, decCipherRailFence,
	encCipherScytale, decCipherScytale,
	encCipherVigenere, decCipherVigenere,
} from './dencoder/CipherDencoders.js';
import { decCipherEnigma, encCipherEnigma } from './dencoder/CipherEnigmaDencoder.js';
import {
	ensureColorDependencies,
	encColorCmyk,
	encColorHsl,
	encColorHwb,
	encColorLab,
	encColorLch,
	encColorName,
	encColorOklab,
	encColorOklch,
	encColorRgb,
	encColorRgbHex,
} from './dencoder/ColorDencoders.js';
import {
	encDateCTime,
	encDateISO8601,
	encDateISO8601Ext,
	encDateISO8601Ordinal,
	encDateISO8601Week,
	encDateJapaneseEra,
	encDateRFC2822,
	encDateUnixTime,
	encDateW3CDTF,
} from './dencoder/DateDencoders.js';
import {
	encHashCrc32,
	encHashMd2,
	encHashMd5,
	encHashSha1,
	encHashSha256,
	encHashSha3,
	encHashSha384,
	encHashSha512,
} from './dencoder/HashDencoders.js';
import {
	decNumBin, encNumBin,
	decNumDec, encNumDec,
	decNumEnglish, encNumEnglish,
	encNumFraction,
	decNumHex, encNumHex,
	decNumJapanese, encNumJapanese,
	decNumNAry, encNumNAry,
	decNumOct, encNumOct,
	decNumRoman, encNumRoman,
} from './dencoder/NumberDencoders.js';
import {
	decStrAscii85, encStrAscii85,
	decStrBase32, encStrBase32,
	decStrBase45, encStrBase45,
	decStrBase64, encStrBase64,
	decStrBin, encStrBin,
	decStrHex, encStrHex,
	decStrLiteral, encStrLiteral,
	decStrPunycode, encStrPunycode,
	decStrQuotedPrintable, encStrQuotedPrintable,
	decStrUnicodeNFC, encStrUnicodeNFC,
	decStrUnicodeNFKC, encStrUnicodeNFKC,
	decStrUrlEncoding, encStrUrlEncoding,
	encStrAlternatingCaps,
	encStrCapitalize,
	encStrFullWidth,
	encStrHalfWidth,
	encStrJapaneseKana,
	encStrLineSort,
	encStrLineUnique,
	encStrLowerCamelCase,
	encStrLowerCase,
	encStrLowerKebabCase,
	encStrLowerSnakeCase,
	encStrReverse,
	encStrSwapCase,
	encStrUnicodeStyledText,
	encStrUpperCamelCase,
	encStrUpperCase,
	encStrUpperKebabCase,
	encStrUpperSnakeCase,
} from './dencoder/StringBasicDencoders.js';
import { decStrBraille, encStrBraille } from './dencoder/StringBrailleDencoder.js';
import { decStrHieroglyphs, encStrHieroglyphs } from './dencoder/StringHieroglyphsDencoder.js';
import { decStrHtmlEscape, encStrHtmlEscape } from './dencoder/StringHtmlEscapeDencoder.js';
import { decStrMorseCode, encStrMorseCode } from './dencoder/StringMorseCodeDencoder.js';
import {
	ensureUnicodeEscapeDependencies,
	decStrUnicodeEscape,
	encStrUnicodeEscape,
} from './dencoder/StringUnicodeEscapeDencoder.js';

const DC_TYPE_COMMON = '*';
const DC_TYPE_ALL = 'all';
const DC_METHOD_COMMON = '*';
const DC_METHOD_ALL_SUFFIX = '.all';

const ENTRIES = [
	{ type: '*', method: '*', hasEncoder: false, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { textLength: dencodeTextLength, textByteLength: dencodeTextByteLength } },
	{ type: 'all', method: 'all.all', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: true, funcs: {} },

	{ type: 'string', method: 'string.all', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: {} },
	{ type: 'string', method: 'string.bin', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrBin, decStrBin } },
	{ type: 'string', method: 'string.hex', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrHex, decStrHex } },
	{ type: 'string', method: 'string.html-escape', hasEncoder: true, hasDecoder: true, useOe: false, useNl: true, useTz: false, funcs: { encStrHtmlEscape, decStrHtmlEscape } },
	{ type: 'string', method: 'string.url-encoding', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrUrlEncoding, decStrUrlEncoding } },
	{ type: 'string', method: 'string.punycode', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encStrPunycode, decStrPunycode } },
	{ type: 'string', method: 'string.base32', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrBase32, decStrBase32 } },
	{ type: 'string', method: 'string.base45', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrBase45, decStrBase45 } },
	{ type: 'string', method: 'string.base64', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrBase64, decStrBase64 } },
	{ type: 'string', method: 'string.ascii85', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrAscii85, decStrAscii85 } },
	{ type: 'string', method: 'string.quoted-printable', hasEncoder: true, hasDecoder: true, useOe: true, useNl: true, useTz: false, funcs: { encStrQuotedPrintable, decStrQuotedPrintable } },
	{ type: 'string', method: 'string.unicode-escape', hasEncoder: true, hasDecoder: true, useOe: false, useNl: true, useTz: false, funcs: { encStrUnicodeEscape, decStrUnicodeEscape } },
	{ type: 'string', method: 'string.literal', hasEncoder: true, hasDecoder: true, useOe: false, useNl: true, useTz: false, funcs: { encStrLiteral, decStrLiteral } },
	{ type: 'string', method: 'string.morse-code', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encStrMorseCode, decStrMorseCode } },
	{ type: 'string', method: 'string.braille', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encStrBraille, decStrBraille } },
	{ type: 'string', method: 'string.hieroglyphs', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encStrHieroglyphs, decStrHieroglyphs } },
	{ type: 'string', method: 'string.naming-convention', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrUpperCamelCase, encStrLowerCamelCase, encStrUpperSnakeCase, encStrLowerSnakeCase, encStrUpperKebabCase, encStrLowerKebabCase } },
	{ type: 'string', method: 'string.camel-case', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrUpperCamelCase, encStrLowerCamelCase } },
	{ type: 'string', method: 'string.snake-case', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrUpperSnakeCase, encStrLowerSnakeCase } },
	{ type: 'string', method: 'string.kebab-case', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrUpperKebabCase, encStrLowerKebabCase } },
	{ type: 'string', method: 'string.letter-case', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrUpperCase, encStrLowerCase, encStrSwapCase, encStrCapitalize, encStrAlternatingCaps } },
	{ type: 'string', method: 'string.character-width', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrHalfWidth, encStrFullWidth } },
	{ type: 'string', method: 'string.japanese-kana', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrJapaneseKana } },
	{ type: 'string', method: 'string.unicode-normalization', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encStrUnicodeNFC, encStrUnicodeNFKC, decStrUnicodeNFC, decStrUnicodeNFKC } },
	{ type: 'string', method: 'string.unicode-styled-text', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrUnicodeStyledText } },
	{ type: 'string', method: 'string.text-reverse', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrReverse } },
	{ type: 'string', method: 'string.line-sort', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrLineSort } },
	{ type: 'string', method: 'string.line-unique', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encStrLineUnique } },

	{ type: 'number', method: 'number.all', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: {} },
	{ type: 'number', method: 'number.dec', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumDec, decNumDec } },
	{ type: 'number', method: 'number.bin', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumBin, decNumBin } },
	{ type: 'number', method: 'number.oct', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumOct, decNumOct } },
	{ type: 'number', method: 'number.hex', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumHex, decNumHex } },
	{ type: 'number', method: 'number.n-ary', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumNAry, decNumNAry } },
	{ type: 'number', method: 'number.fraction', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encNumFraction } },
	{ type: 'number', method: 'number.english', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumEnglish, decNumEnglish } },
	{ type: 'number', method: 'number.japanese', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumJapanese, decNumJapanese } },
	{ type: 'number', method: 'number.roman', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encNumRoman, decNumRoman } },

	{ type: 'date', method: 'date.all', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: true, funcs: {} },
	{ type: 'date', method: 'date.unix-time', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: true, funcs: { encDateUnixTime } },
	{ type: 'date', method: 'date.w3cdtf', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: true, funcs: { encDateW3CDTF } },
	{ type: 'date', method: 'date.iso8601', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: true, funcs: { encDateISO8601, encDateISO8601Ext, encDateISO8601Week, encDateISO8601Ordinal } },
	{ type: 'date', method: 'date.rfc2822', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: true, funcs: { encDateRFC2822 } },
	{ type: 'date', method: 'date.ctime', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: true, funcs: { encDateCTime } },
	{ type: 'date', method: 'date.japanese-era', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: true, funcs: { encDateJapaneseEra } },

	{ type: 'color', method: 'color.all', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: {} },
	{ type: 'color', method: '*', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorRgbHex } },
	{ type: 'color', method: 'color.name', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorName } },
	{ type: 'color', method: 'color.rgb', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorRgbHex, encColorRgb } },
	{ type: 'color', method: 'color.hsl', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorHsl } },
	{ type: 'color', method: 'color.hwb', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorHwb } },
	{ type: 'color', method: 'color.lab', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorLab } },
	{ type: 'color', method: 'color.lch', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorLch } },
	{ type: 'color', method: 'color.oklab', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorOklab } },
	{ type: 'color', method: 'color.oklch', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorOklch } },
	{ type: 'color', method: 'color.cmyk', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encColorCmyk } },

	{ type: 'cipher', method: 'cipher.all', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: {} },
	{ type: 'cipher', method: 'cipher.caesar', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherCaesar, decCipherCaesar } },
	{ type: 'cipher', method: 'cipher.rot13', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherROT13, decCipherROT13 } },
	{ type: 'cipher', method: 'cipher.rot18', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherROT18, decCipherROT18 } },
	{ type: 'cipher', method: 'cipher.rot47', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherROT47, decCipherROT47 } },
	{ type: 'cipher', method: 'cipher.atbash', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encCipherAtbash } },
	{ type: 'cipher', method: 'cipher.affine', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherAffine, decCipherAffine } },
	{ type: 'cipher', method: 'cipher.vigenere', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherVigenere, decCipherVigenere } },
	{ type: 'cipher', method: 'cipher.playfair', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherPlayfair, decCipherPlayfair } },
	{ type: 'cipher', method: 'cipher.baconian', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherBaconian, decCipherBaconian } },
	{ type: 'cipher', method: 'cipher.enigma', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherEnigma, decCipherEnigma } },
	{ type: 'cipher', method: 'cipher.jis-keyboard', hasEncoder: true, hasDecoder: false, useOe: false, useNl: false, useTz: false, funcs: { encCipherJisKeyboard } },
	{ type: 'cipher', method: 'cipher.scytale', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherScytale, decCipherScytale } },
	{ type: 'cipher', method: 'cipher.rail-fence', hasEncoder: true, hasDecoder: true, useOe: false, useNl: false, useTz: false, funcs: { encCipherRailFence, decCipherRailFence } },

	{ type: 'hash', method: 'hash.all', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: {} },
	{ type: 'hash', method: 'hash.md2', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashMd2 } },
	{ type: 'hash', method: 'hash.md5', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashMd5 } },
	{ type: 'hash', method: 'hash.sha1', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashSha1 } },
	{ type: 'hash', method: 'hash.sha256', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashSha256 } },
	{ type: 'hash', method: 'hash.sha384', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashSha384 } },
	{ type: 'hash', method: 'hash.sha512', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashSha512 } },
	{ type: 'hash', method: 'hash.sha3', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashSha3 } },
	{ type: 'hash', method: 'hash.crc32', hasEncoder: true, hasDecoder: false, useOe: true, useNl: true, useTz: false, funcs: { encHashCrc32 } },
];

const DENCODER_MAP = new Map();
export const DENCODER_DEFS = {};
for (const entry of ENTRIES) {
	DENCODER_DEFS[entry.method] = {
		hasEncoder: entry.hasEncoder,
		hasDecoder: entry.hasDecoder,
		useOe: entry.useOe,
		useNl: entry.useNl,
		useTz: entry.useTz,
	};
	if (!DENCODER_MAP.has(entry.type)) {
		DENCODER_MAP.set(entry.type, new Map());
	}
	DENCODER_MAP.get(entry.type).set(entry.method, entry.funcs);
}

export function normalizeLineBreak(nl) {
	switch (nl) {
		case 'crlf': return '\r\n';
		case 'lf': return '\n';
		case 'cr': return '\r';
		default: return '\n';
	}
}

function appendFuncs(ret, funcMap, cond) {
	if (!funcMap) return;
	for (const [name, fn] of Object.entries(funcMap)) {
		if (!Object.prototype.hasOwnProperty.call(ret, name)) {
			ret[name] = fn(cond);
		}
	}
}

export async function dencode(type, method, cond) {
	if (type === DC_TYPE_ALL || method === 'string.all' || method === 'string.unicode-escape') {
		await ensureUnicodeEscapeDependencies(cond);
	}
	if (type === DC_TYPE_ALL || type === 'color') {
		await ensureColorDependencies(cond);
	}

	const ret = {};
	if (type === DC_TYPE_ALL) {
		for (const methodMap of DENCODER_MAP.values()) {
			for (const funcMap of methodMap.values()) {
				appendFuncs(ret, funcMap, cond);
			}
		}
	} else {
		const methodMap = DENCODER_MAP.get(type);
		if (method && method.endsWith(DC_METHOD_ALL_SUFFIX)) {
			if (methodMap) {
				for (const funcMap of methodMap.values()) {
					appendFuncs(ret, funcMap, cond);
				}
			}
		} else {
			if (methodMap) {
				appendFuncs(ret, methodMap.get(method), cond);
				appendFuncs(ret, methodMap.get(DC_METHOD_COMMON), cond);
			}
		}
		const commonMap = DENCODER_MAP.get(DC_TYPE_COMMON)?.get(DC_METHOD_COMMON);
		appendFuncs(ret, commonMap, cond);
	}
	return ret;
}

export async function dencodeRequest({ type = 'all', method = 'all.all', value = '', oe = 'UTF-8', nl = 'lf', tz = 'UTC', options = {} } = {}) {
	const lineBreak = nl === '\r\n' || nl === '\n' || nl === '\r' ? nl : normalizeLineBreak(nl);
	const cond = new DencodeCondition(value ?? '', oe || 'UTF-8', lineBreak, tz || 'UTC', options || {});
	const response = await dencode(type || 'all', method || 'all.all', cond);
	return {
		statusCode: 200,
		messages: [],
		redirectUrl: null,
		response,
	};
}
