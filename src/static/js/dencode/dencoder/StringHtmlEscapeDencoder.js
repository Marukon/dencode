import { HTML4_NAMED_REFS, HTML5_ENTITIES } from './StringHtmlEscapeData.js';

const NAME_CHARS_MAP = new Map();
const CHARS_NAME_MAP = new Map();

function isLowerCaseNamedReference(name) {
	return !/[A-Z]/.test(name);
}

function selectPreferredNamedReference(first, second) {
	const firstLower = isLowerCaseNamedReference(first);
	const secondLower = isLowerCaseNamedReference(second);
	if (firstLower && !secondLower) return first;
	if (!firstLower && secondLower) return second;
	if (firstLower && secondLower && first.length !== second.length) {
		return first.length < second.length ? first : second;
	}
	return first;
}

for (const [name, chars] of HTML5_ENTITIES) {
	NAME_CHARS_MAP.set(name, chars);
	if (name.endsWith(';')) {
		const existing = CHARS_NAME_MAP.get(chars);
		CHARS_NAME_MAP.set(chars, existing == null ? name : selectPreferredNamedReference(existing, name));
	}
}

const HTML4_CHARS_NAME_MAP = new Map();
for (const name of HTML4_NAMED_REFS) {
	const chars = NAME_CHARS_MAP.get(name);
	if (chars != null) {
		const existing = HTML4_CHARS_NAME_MAP.get(chars);
		HTML4_CHARS_NAME_MAP.set(chars, existing == null ? name : selectPreferredNamedReference(existing, name));
	}
}
// lang; -> U+2329, rang; -> U+232A in HTML4
{
	const setH4 = (name, chars) => {
		const existing = HTML4_CHARS_NAME_MAP.get(chars);
		HTML4_CHARS_NAME_MAP.set(chars, existing == null ? name : selectPreferredNamedReference(existing, name));
	};
	setH4('lang;', '\u2329');
	setH4('rang;', '\u232A');
}

function isBasicHtmlSpecialChar(cp) {
	return cp === 60 || cp === 62 || cp === 38 || cp === 34 || cp === 39;
}

function isAsciiAlnum(cp) {
	return (cp >= 48 && cp <= 57) || (cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122);
}

function isHtmlEscapeTarget(target, cp) {
	switch (target) {
		case 'basic': return isBasicHtmlSpecialChar(cp);
		case 'non-ascii': return isBasicHtmlSpecialChar(cp) || cp > 0x7f;
		case 'non-alnum': return !isAsciiAlnum(cp);
		case 'all': return true;
		default: return isBasicHtmlSpecialChar(cp);
	}
}

function getXhtmlNamedReference(ch) {
	switch (ch) {
		case '<': return 'lt;';
		case '>': return 'gt;';
		case '&': return 'amp;';
		case '"': return 'quot;';
		case "'": return 'apos;';
		default: return null;
	}
}

function getNamedReference(namedRefs, str) {
	switch (namedRefs) {
		case 'html5': return CHARS_NAME_MAP.get(str) ?? null;
		case 'html4': return HTML4_CHARS_NAME_MAP.get(str) ?? null;
		case 'xhtml': return getXhtmlNamedReference(str);
		case 'none': return null;
		default: return CHARS_NAME_MAP.get(str) ?? null;
	}
}

export function encStrHtmlEscape(cond) {
	const val = cond.value();
	if (!val) return val;
	const target = cond.option('string.html-escape.target', 'basic');
	const namedRefs = cond.option('string.html-escape.named-refs', 'html5');
	const numNotation = cond.option('string.html-escape.numeric-ref-notation', 'decimal');

	const len = val.length;
	const out = [];
	for (let i = 0; i < len; i++) {
		const c1 = val.charCodeAt(i);
		const c2 = i + 1 < len ? val.charCodeAt(i + 1) : 0;
		let cp;
		let charCount;
		let charStr;
		if (c1 >= 0xd800 && c1 <= 0xdbff && c2 >= 0xdc00 && c2 <= 0xdfff) {
			cp = val.codePointAt(i);
			charCount = 2;
			charStr = val.slice(i, i + 2);
		} else {
			cp = c1;
			charCount = 1;
			charStr = val[i];
		}

		if (!isHtmlEscapeTarget(target, cp)) {
			out.push(charStr);
			i += charCount - 1;
			continue;
		}

		const namedRef = getNamedReference(namedRefs, charStr);
		if (namedRef != null) {
			out.push('&', namedRef);
			i += charCount - 1;
			continue;
		}

		if (numNotation === 'hex-upper') {
			out.push('&#x', cp.toString(16).toUpperCase(), ';');
		} else if (numNotation === 'hex-lower') {
			out.push('&#x', cp.toString(16), ';');
		} else {
			out.push('&#', String(cp), ';');
		}
		i += charCount - 1;
	}
	return out.join('');
}

export function decStrHtmlEscape(cond) {
	const val = cond.value();
	if (!val) return val;
	let beginIdx = val.indexOf('&');
	if (beginIdx === -1) return val;

	const len = val.length;
	let idx = 0;
	const out = [];

	do {
		out.push(val.slice(idx, beginIdx));
		let refIdx = beginIdx + 1;
		let endIdx;
		let matched = false;

		if (refIdx < len && val[refIdx] === '#') {
			refIdx++;
			let radix;
			if (refIdx < len && (val[refIdx] === 'x' || val[refIdx] === 'X')) {
				refIdx++;
				radix = 16;
			} else {
				radix = 10;
			}

			let c = '\0';
			for (endIdx = refIdx; endIdx < len; endIdx++) {
				c = val[endIdx];
				const code = c.charCodeAt(0);
				const isDigit = code >= 48 && code <= 57;
				const isHex = radix === 16 && ((code >= 65 && code <= 70) || (code >= 97 && code <= 102));
				if (!isDigit && !isHex) {
					break;
				}
			}

			if (refIdx < endIdx) {
				const cp = Number.parseInt(val.slice(refIdx, endIdx), radix);
				if (Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff) {
					out.push(String.fromCodePoint(cp));
					matched = true;
				}
			}
			if (c === ';') {
				endIdx++;
			}
		} else {
			for (endIdx = refIdx; endIdx < len; endIdx++) {
				const code = val.charCodeAt(endIdx);
				if (!((code >= 65 && code <= 90) || (code >= 97 && code <= 122) || (code >= 48 && code <= 57))) {
					if (val[endIdx] === ';') {
						endIdx++;
					}
					break;
				}
			}
			if (refIdx < endIdx) {
				const name = val.slice(refIdx, endIdx);
				const chars = NAME_CHARS_MAP.get(name);
				if (chars != null) {
					out.push(chars);
					matched = true;
				}
			}
		}

		if (!matched) {
			out.push(val.slice(beginIdx, endIdx));
		}
		idx = endIdx;
	} while (idx < len && (beginIdx = val.indexOf('&', idx)) !== -1);

	out.push(val.slice(idx));
	return out.join('');
}
