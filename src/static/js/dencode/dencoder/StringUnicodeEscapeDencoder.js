import { indexOfChars } from './DencodeUtils.js';

const NOTATION_PREFIXES = ['\\', '%', '&', '0', 'U'];
const NOTATION_PATTERN_CODE = /\\u([0-9a-fA-F]{1,4})|\\U([0-9a-fA-F]{1,8})|\\u\{([0-9a-fA-F]{1,6})\}|\\x\{([0-9a-fA-F]{1,6})\}|\\([0-9a-fA-F]{1,6}) ?|&#x([0-9a-fA-F]{1,6});?|%u([0-9a-fA-F]{1,4})|0x([0-9a-fA-F]{1,6}) ?|U\+([0-9a-fA-F]{1,6}) ?/y;
const NOTATION_PATTERN_NAME = /\\N\{(.+?)\}/y;

const NOTATION_FORMATS = {
	cubu: ['cu', '\\u', 4, null, 0, null],
	cpbu_bU: ['cp', '\\u', 4, '\\U', 8, null],
	cpbu_bub: ['cp', '\\u', 4, '\\u{', 0, null],
	cpbub: ['cp', '\\u{', 0, '\\u{', 0, null],
	cpbxb: ['cp', '\\x{', 0, '\\x{', 0, null],
	cpb: ['cp', '\\', 0, '\\', 0, null],
	cpahx: ['cp', '&#x', 0, '&#x', 0, null],
	cupu: ['cu', '%u', 4, null, 0, null],
	cp: ['cp', 'U+', 4, 'U+', 0, ' '],
	cp0x: ['cp', '0x', 0, '0x', 0, ' '],
	cnbNb: ['cn', '\\N{', 0, '\\N{', 0, null],
};

let unicodeNameMod = null;
let unicodeNamePromise = null;
let reverseNameMap = null;

export async function ensureUnicodeNameLoaded() {
	if (unicodeNameMod) return unicodeNameMod;
	if (!unicodeNamePromise) {
		unicodeNamePromise = import('unicode-name').then((m) => {
			unicodeNameMod = m;
			return m;
		});
	}
	return unicodeNamePromise;
}

function isAlgorithmicRangeCp(cp) {
	return (
		(cp >= 0x3400 && cp <= 0x4dbf) ||
		(cp >= 0x4e00 && cp <= 0x9fff) ||
		(cp >= 0xac00 && cp <= 0xd7af) ||
		(cp >= 0xd800 && cp <= 0xf8ff) ||
		(cp >= 0x17000 && cp <= 0x187ff) ||
		(cp >= 0x18d00 && cp <= 0x18d7f) ||
		(cp >= 0x20000 && cp <= 0x3347f) ||
		(cp >= 0xf0000 && cp <= 0x10ffff)
	);
}

function getReverseNameMap() {
	if (reverseNameMap) return reverseNameMap;
	if (!unicodeNameMod) return null;
	const { unicodeBaseName, unicodeAliases } = unicodeNameMod;
	const map = new Map();
	// Index BMP + SMP + TIP non-algorithmic blocks
	const ranges = [
		[0x0000, 0x33ff],
		[0x4dc0, 0x4dff],
		[0xa000, 0xabff],
		[0xf900, 0xffff],
		[0x10000, 0x16fff],
		[0x18800, 0x18cff],
		[0x18d80, 0x1ffff],
		[0xe0000, 0xe01ef],
	];
	for (const [start, end] of ranges) {
		for (let cp = start; cp <= end; cp++) {
			const name = unicodeBaseName(cp);
			if (name) {
				map.set(name, cp);
			}
			const aliases = unicodeAliases(cp);
			if (aliases) {
				for (const arr of Object.values(aliases)) {
					for (const alias of arr) {
						if (!map.has(alias)) {
							map.set(alias, cp);
						}
					}
				}
			}
		}
	}
	// Hangul syllables
	for (let cp = 0xac00; cp <= 0xd7a3; cp++) {
		const name = unicodeBaseName(cp);
		if (name) map.set(name, cp);
	}
	reverseNameMap = map;
	return map;
}

function codePointOfName(name) {
	if (!unicodeNameMod) return -1;
	// Algorithmic hex-suffixed prefixes
	const hexPrefixes = [
		['CJK UNIFIED IDEOGRAPH-', 0x3400, 0x3347f],
		['CJK COMPATIBILITY IDEOGRAPH-', 0xf900, 0x2fa1f],
		['TANGUT IDEOGRAPH-', 0x17000, 0x18d7f],
		['KHITAN SMALL SCRIPT CHARACTER-', 0x18b00, 0x18cd5],
		['NUSHU CHARACTER-', 0x1b170, 0x1b2fb],
		['EGYPTIAN HIEROGLYPH-', 0x13460, 0x143fa],
	];
	for (const [prefix, minCp, maxCp] of hexPrefixes) {
		if (name.startsWith(prefix)) {
			const hex = name.slice(prefix.length);
			if (/^[0-9A-F]{4,6}$/.test(hex)) {
				const cp = Number.parseInt(hex, 16);
				if (cp >= minCp && cp <= maxCp && unicodeNameMod.unicodeBaseName(cp) === name) {
					return cp;
				}
			}
			return -1;
		}
	}
	const map = getReverseNameMap();
	return map?.get(name) ?? -1;
}

function formatCode(notation, isBmp, upperCase, cp) {
	const hex = upperCase ? cp.toString(16).toUpperCase() : cp.toString(16);
	switch (notation) {
		case 'cubu': return '\\u' + hex.padStart(4, '0');
		case 'cpbu_bU': return isBmp ? '\\u' + hex.padStart(4, '0') : '\\U' + hex.padStart(8, '0');
		case 'cpbu_bub': return isBmp ? '\\u' + hex.padStart(4, '0') : '\\u{' + hex + '}';
		case 'cpbub': return '\\u{' + hex + '}';
		case 'cpbxb': return '\\x{' + hex + '}';
		case 'cpb': return '\\' + hex;
		case 'cpahx': return '&#x' + hex + ';';
		case 'cupu': return '%u' + hex.padStart(4, '0');
		case 'cp': return 'U+' + (isBmp ? hex.padStart(4, '0') : hex);
		case 'cp0x': return '0x' + hex;
		default: return '\\u' + hex.padStart(4, '0');
	}
}

export async function ensureUnicodeEscapeDependencies(cond) {
	const notation = cond.option('string.unicode-escape.notation', 'cubu');
	if (notation === 'cnbNb' || cond.value().includes('\\N{')) {
		await ensureUnicodeNameLoaded();
	}
}

export function encStrUnicodeEscape(cond) {
	const val = cond.value();
	if (!val) return val;

	let notation = cond.option('string.unicode-escape.notation', 'cubu');
	if (!NOTATION_FORMATS[notation]) notation = 'cubu';
	const upperCase = cond.option('string.unicode-escape.case', 'upper') !== 'lower';

	const cfg = NOTATION_FORMATS[notation];
	const type = cfg[0];
	const separator = cfg[5];
	const hasSpFormat = cfg[3] !== null;

	const len = val.length;
	const out = [];
	for (let i = 0; i < len; i++) {
		if (i !== 0 && separator !== null) {
			out.push(separator);
		}
		const cp = hasSpFormat ? val.codePointAt(i) : val.charCodeAt(i);
		const isBmp = cp <= 0xffff;
		if (!isBmp) {
			i++;
		}
		if (type === 'cn') {
			const name = unicodeNameMod ? unicodeNameMod.unicodeName(cp) : undefined;
			if (!name) {
				out.push(String.fromCodePoint(cp));
			} else {
				out.push('\\N{', name, '}');
			}
		} else {
			out.push(formatCode(notation, isBmp, upperCase, cp));
		}
	}
	return out.join('');
}

export function decStrUnicodeEscape(cond) {
	const val = cond.value();
	if (!val) return val;
	const idx = indexOfChars(val, NOTATION_PREFIXES);
	if (idx === -1) return val;

	const len = val.length;
	const out = [val.slice(0, idx)];
	let prevCh = '\0';

	for (let i = idx; i < len; i++) {
		const ch = val[i];
		if (ch === '\\' || ch === '%' || ch === '&' || ch === '0' || ch === 'U') {
			if (ch === '\\' && prevCh === '\\') {
				prevCh = '\0';
				continue;
			}
			NOTATION_PATTERN_CODE.lastIndex = i;
			const cm = NOTATION_PATTERN_CODE.exec(val);
			if (cm) {
				let code = null;
				for (let g = 1; g < cm.length; g++) {
					if (cm[g] !== undefined) {
						code = cm[g];
						break;
					}
				}
				const cp = Number.parseInt(code, 16);
				if (cp >= 0 && cp <= 0x10ffff) {
					out.push(String.fromCodePoint(cp));
				} else {
					out.push(cm[0]);
				}
				prevCh = '\0';
				i = NOTATION_PATTERN_CODE.lastIndex - 1;
				continue;
			}

			NOTATION_PATTERN_NAME.lastIndex = i;
			const nm = NOTATION_PATTERN_NAME.exec(val);
			if (nm) {
				const name = nm[1];
				const cp = codePointOfName(name);
				if (cp !== -1) {
					out.push(String.fromCodePoint(cp));
				} else {
					out.push(nm[0]);
				}
				prevCh = '\0';
				i = NOTATION_PATTERN_NAME.lastIndex - 1;
				continue;
			}

			out.push(ch);
			prevCh = ch;
		} else {
			out.push(ch);
			prevCh = ch;
		}
	}
	return out.join('');
}
