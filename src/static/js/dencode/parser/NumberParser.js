import { BigDec, decimalScale, scaleByPowerOfTen } from '../utils/BigDec.js';
import { TYPE_ALL, toHalfWidth } from '../utils/CharWidthUtils.js';
import { parseEnNum } from '../utils/EnglishNumberUtils.js';
import { parseJPNum } from '../utils/JapaneseNumberUtils.js';

const DEFAULT_SCALE = 160;
const ROUND_DOWN = BigDec.ROUND_DOWN;

const NUM_DEC_PATTERN_DOT_COMMA = /^[+-]?(?:(?:[0-9]{1,3}(?:\.[0-9]{3}){2,})|(?:[0-9]{1,3}(?:\.[0-9]{3})+,[0-9]*)|(?:[0-9]{4,},.+)|(?:.+,[0-9]{1,2})|(?:.+,[0-9]{4,}))$/;
const NUM_DEC_PATTERN_SI_ILLION = /^([+-]?[0-9.]+)\s?([qryzafpnμmcdhkKMGBTPEZYRQ]|da|bn|tn)$/;
const FRACTION_PATTERN = /^\s?([+-]?[0-9A-Za-z.]+)\s?\/\s?([+-]?[0-9A-Za-z.]+)\s?$/;
const TRUNCATED_DECIMAL_SUFFIX = '...';

const PlainBigDec = BigDec.clone({
	toExpNeg: -1000,
	toExpPos: 1000,
	rounding: ROUND_DOWN,
});

function digitToNum(ch) {
	const code = ch.charCodeAt(0);
	if (code >= 48 && code <= 57) return code - 48;
	if (code >= 65 && code <= 90) return code - 55;
	if (code >= 97 && code <= 122) return code - 87;
	return 0;
}

function parseBigIntRadix(str, radix) {
	if (!str || str.length === 0) {
		return null;
	}
	const r = BigInt(radix);
	let acc = 0n;
	for (let i = 0; i < str.length; i++) {
		const code = str.charCodeAt(i);
		let d = -1;
		if (code >= 48 && code <= 57) d = code - 48;
		else if (code >= 65 && code <= 90) d = code - 55;
		else if (code >= 97 && code <= 122) d = code - 87;
		if (d < 0 || d >= radix) {
			return null;
		}
		acc = acc * r + BigInt(d);
	}
	return acc;
}

function gcdBigInt(a, b) {
	let x = a < 0n ? -a : a;
	let y = b < 0n ? -b : b;
	while (y !== 0n) {
		const t = x % y;
		x = y;
		y = t;
	}
	return x === 0n ? 1n : x;
}

function isTerminatingBase10(divisor) {
	let q = divisor < 0n ? -divisor : divisor;
	if (q === 0n) return false;
	let c2 = 0;
	let c5 = 0;
	while ((q & 1n) === 0n) {
		q >>= 1n;
		c2++;
	}
	while (q % 5n === 0n) {
		q /= 5n;
		c5++;
	}
	return q === 1n && Math.max(c2, c5) <= 950;
}

function bigDecToScaledBigInt(dec, targetScale) {
	const shifted = scaleByPowerOfTen(dec, targetScale);
	const s = new PlainBigDec(shifted).toFixed(0);
	return BigInt(s);
}

export function divideBigDec(dividend, divisor, scale = DEFAULT_SCALE, roundingMode = ROUND_DOWN) {
	if (divisor.isZero()) {
		throw new Error('Division by zero');
	}
	if (dividend.isZero()) {
		return new BigDec(0);
	}
	const sA = decimalScale(dividend);
	const sB = decimalScale(divisor);
	const maxS = Math.max(sA, sB, 0);
	const numInt = bigDecToScaledBigInt(dividend, maxS);
	const denInt = bigDecToScaledBigInt(divisor, maxS);
	const g = gcdBigInt(numInt, denInt);
	const denReduced = denInt / g;

	if (isTerminatingBase10(denReduced)) {
		return dividend.div(divisor);
	}

	const q = dividend.div(divisor);
	if (decimalScale(q) > scale) {
		return q.toDecimalPlaces(scale, roundingMode);
	}
	return q;
}

function tokenizeExpr(expr) {
	const tokens = [];
	let i = 0;
	const n = expr.length;
	while (i < n) {
		const ch = expr[i];
		if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
			i++;
			continue;
		}
		if ((ch >= '0' && ch <= '9') || ch === '.') {
			let j = i;
			let sawDot = false;
			while (j < n) {
				const c = expr[j];
				if (c >= '0' && c <= '9') {
					j++;
				} else if (c === '.' && !sawDot) {
					sawDot = true;
					j++;
				} else if ((c === 'e' || c === 'E') && j > i) {
					let k = j + 1;
					if (k < n && (expr[k] === '+' || expr[k] === '-')) k++;
					if (k < n && expr[k] >= '0' && expr[k] <= '9') {
						j = k;
						while (j < n && expr[j] >= '0' && expr[j] <= '9') j++;
					}
					break;
				} else {
					break;
				}
			}
			const numStr = expr.slice(i, j);
			if (numStr === '.') return null;
			tokens.push({ type: 'num', value: numStr });
			i = j;
			continue;
		}
		if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
			let j = i;
			while (j < n && ((expr[j] >= 'a' && expr[j] <= 'z') || (expr[j] >= 'A' && expr[j] <= 'Z') || (expr[j] >= '0' && expr[j] <= '9') || expr[j] === '_')) {
				j++;
			}
			tokens.push({ type: 'ident', value: expr.slice(i, j) });
			i = j;
			continue;
		}
		if ('+-*/%^(),'.includes(ch)) {
			tokens.push({ type: 'op', value: ch });
			i++;
			continue;
		}
		return null;
	}
	return tokens;
}

function evaluateExpression(expr) {
	const tokens = tokenizeExpr(expr);
	if (!tokens || tokens.length === 0) {
		return null;
	}
	let pos = 0;
	const peek = () => tokens[pos] ?? null;
	const consume = () => tokens[pos++];

	function parseAddSub() {
		let left = parseMulDiv();
		if (left === null) return null;
		while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
			const op = consume().value;
			const right = parseMulDiv();
			if (right === null) return null;
			left = op === '+' ? left.plus(right) : left.minus(right);
		}
		return left;
	}

	function parseMulDiv() {
		let left = parseUnary();
		if (left === null) return null;
		while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
			const op = consume().value;
			const right = parseUnary();
			if (right === null) return null;
			if (op === '*') {
				left = left.times(right);
			} else if (op === '/') {
				if (right.isZero()) return null;
				left = divideBigDec(left, right, DEFAULT_SCALE, ROUND_DOWN);
			} else {
				if (right.isZero()) return null;
				left = left.mod(right);
			}
		}
		return left;
	}

	function parseUnary() {
		if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
			const op = consume().value;
			const val = parseUnary();
			if (val === null) return null;
			return op === '-' ? val.neg() : val;
		}
		return parsePower();
	}

	function parsePower() {
		const base = parsePrimary();
		if (base === null) return null;
		if (peek()?.type === 'op' && peek().value === '^') {
			consume();
			const exp = parseUnary();
			if (exp === null) return null;
			return base.pow(exp);
		}
		return base;
	}

	function parsePrimary() {
		const tok = peek();
		if (!tok) return null;
		if (tok.type === 'num') {
			consume();
			return new BigDec(tok.value);
		}
		if (tok.type === 'op' && tok.value === '(') {
			consume();
			const inner = parseAddSub();
			if (inner === null || peek()?.type !== 'op' || peek().value !== ')') {
				return null;
			}
			consume();
			return inner;
		}
		if (tok.type === 'ident') {
			consume();
			const upper = tok.value.toUpperCase();
			if (peek()?.type === 'op' && peek().value === '(') {
				consume();
				const args = [];
				if (!(peek()?.type === 'op' && peek().value === ')')) {
					while (true) {
						const arg = parseAddSub();
						if (arg === null) return null;
						args.push(arg);
						if (peek()?.type === 'op' && peek().value === ',') {
							consume();
						} else {
							break;
						}
					}
				}
				if (peek()?.type !== 'op' || peek().value !== ')') {
					return null;
				}
				consume();
				return applyFunc(upper, args);
			}
			if (upper === 'PI') {
				return BigDec.acos(-1);
			}
			if (upper === 'E') {
				return new BigDec(1).exp();
			}
			return null;
		}
		return null;
	}

	function applyFunc(name, args) {
		if (args.length === 1) {
			const x = args[0];
			switch (name) {
				case 'ABS': return x.abs();
				case 'CEILING': return x.ceil();
				case 'FLOOR': return x.floor();
				case 'SQRT': return x.lt(0) ? null : x.sqrt();
				case 'SIN': return x.sin();
				case 'COS': return x.cos();
				case 'TAN': return x.tan();
				case 'LOG': return x.lte(0) ? null : x.ln();
				case 'LOG10': return x.lte(0) ? null : x.log(10);
				case 'EXP': return x.exp();
				case 'ROUND': {
					return x.toDecimalPlaces(0, BigDec.ROUND_HALF_UP);
				}
				default: return null;
			}
		}
		if (args.length === 2) {
			if (name === 'ROUND') {
				const scale = Number(args[1].toFixed(0));
				if (!Number.isInteger(scale) || scale < 0 || scale > 1000) return null;
				return args[0].toDecimalPlaces(scale, BigDec.ROUND_HALF_UP);
			}
			if (name === 'MAX') return BigDec.max(...args);
			if (name === 'MIN') return BigDec.min(...args);
		}
		if (args.length > 2) {
			if (name === 'MAX') return BigDec.max(...args);
			if (name === 'MIN') return BigDec.min(...args);
		}
		return null;
	}

	const res = parseAddSub();
	if (res === null || pos !== tokens.length || !res.isFinite()) {
		return null;
	}
	return res;
}

export function isTruncatedDecimal(strNum) {
	if (strNum == null) {
		return false;
	}
	return strNum.endsWith(TRUNCATED_DECIMAL_SUFFIX);
}

export function toTruncatedDecimal(strNum) {
	if (strNum == null) {
		return null;
	}
	if (isTruncatedDecimal(strNum)) {
		return strNum;
	}
	if (strNum.indexOf('.') === -1) {
		return strNum;
	}
	return strNum + TRUNCATED_DECIMAL_SUFFIX;
}

function removeTruncatedDecimalSuffix(strNum) {
	if (strNum.endsWith(TRUNCATED_DECIMAL_SUFFIX)) {
		return strNum.slice(0, -TRUNCATED_DECIMAL_SUFFIX.length);
	}
	return strNum;
}

export function analyzeRepeatingDecimal(digits, beginIdx = 0, endIdx = digits.length) {
	if (digits.length < endIdx) {
		endIdx = digits.length;
	}
	const lastDigitIdx = endIdx - 1;

	for (let startIdx = beginIdx; startIdx < endIdx; startIdx++) {
		const digit = digits[startIdx];
		let repeatIdx = startIdx;
		while ((repeatIdx = digits.indexOf(digit, repeatIdx + 1)) !== -1 && repeatIdx < endIdx) {
			const repetendLen = repeatIdx - startIdx;
			let repeatingCount = Math.floor((endIdx - repeatIdx) / repetendLen);
			if (repeatingCount === 0) {
				break;
			}
			const oddRepetendLen = (endIdx - repeatIdx) % repetendLen;
			if (oddRepetendLen !== 0) {
				repeatingCount++;
			}

			let roundingDiff = 0;
			let matched = true;
			for (let i = 0; i < repetendLen && matched; i++) {
				const ch1 = digits[startIdx + i];
				for (let ri = repeatIdx + i; ri < endIdx; ri += repetendLen) {
					const ch2 = digits[ri];
					if (ch1 !== ch2) {
						if (ri === lastDigitIdx) {
							roundingDiff = digitToNum(ch2) - digitToNum(ch1);
						} else {
							matched = false;
							break;
						}
					}
				}
			}

			if (matched) {
				return {
					count: repeatingCount,
					startIndex: startIdx,
					repetendLength: repetendLen,
					oddRepetendLength: oddRepetendLen,
					roundingDifference: roundingDiff,
				};
			}
		}
	}
	return { count: 0, startIndex: -1, repetendLength: 0, oddRepetendLength: 0, roundingDifference: 0 };
}

export function truncateRepeatingDecimal(strNum, maxRepetendCount) {
	if (strNum == null) {
		return null;
	}
	let endIdx = strNum.length;
	if (strNum.endsWith(TRUNCATED_DECIMAL_SUFFIX)) {
		endIdx -= TRUNCATED_DECIMAL_SUFFIX.length;
	}
	const decPointIdx = strNum.indexOf('.');
	if (decPointIdx === -1 || decPointIdx >= endIdx) {
		return strNum;
	}
	const rep = analyzeRepeatingDecimal(strNum, decPointIdx + 1, endIdx);
	if (rep.count < maxRepetendCount) {
		return strNum;
	}
	const sliced = strNum.slice(0, rep.startIndex + rep.repetendLength * maxRepetendCount);
	return toTruncatedDecimal(sliced);
}

function toFractionInternal(unscaledDigits, radix, negative, scale, truncatedDecimal) {
	if (!unscaledDigits || unscaledDigits.length === 0) {
		return null;
	}
	if (scale <= 0) {
		const intVal = parseBigIntRadix(unscaledDigits + '0'.repeat(-scale), radix);
		if (intVal === null) return null;
		return [negative ? -intVal : intVal, 1n];
	}

	let n;
	let d;
	if (truncatedDecimal) {
		const rep = analyzeRepeatingDecimal(unscaledDigits);
		if (rep.count >= 1) {
			const zeros = scale - unscaledDigits.length + rep.startIndex;
			const repetend = unscaledDigits.slice(rep.startIndex, rep.startIndex + rep.repetendLength);
			const nRep = parseBigIntRadix(repetend + '0'.repeat(Math.max(0, -zeros)), radix);
			const nineChar = (radix - 1).toString(radix);
			const dRep = parseBigIntRadix(nineChar.repeat(rep.repetendLength) + '0'.repeat(Math.max(0, zeros)), radix);
			if (nRep === null || dRep === null) return null;
			n = nRep;
			d = dRep;

			if (rep.startIndex >= 1) {
				const nonRepetend = unscaledDigits.slice(0, rep.startIndex);
				const n2 = parseBigIntRadix(nonRepetend + '0'.repeat(Math.max(0, -zeros)), radix);
				const d2 = parseBigIntRadix('1' + '0'.repeat(Math.max(0, zeros)), radix);
				if (n2 === null || d2 === null) return null;
				n = n * d2 + n2 * d;
				d = d * d2;
			}
		} else {
			n = parseBigIntRadix(unscaledDigits, radix);
			if (n === null) return null;
			d = BigInt(radix) ** BigInt(scale);
		}
	} else {
		n = parseBigIntRadix(unscaledDigits, radix);
		if (n === null) return null;
		d = BigInt(radix) ** BigInt(scale);
	}

	if (negative) {
		n = -n;
	}
	return [n, d];
}

export function toFraction(bigDec, truncatedDecimal) {
	if (bigDec == null) {
		return null;
	}
	const scale = decimalScale(bigDec);
	if (scale <= 0) {
		const intVal = bigDecToScaledBigInt(bigDec, 0);
		return [intVal, 1n];
	}
	const negative = bigDec.isNegative() && !bigDec.isZero();
	const unscaledInt = bigDecToScaledBigInt(bigDec.abs(), scale);
	const unscaledDigits = unscaledInt.toString(10);
	return toFractionInternal(unscaledDigits, 10, negative, scale, truncatedDecimal);
}

export function reduceFraction(fraction) {
	if (fraction == null) {
		return null;
	}
	let [n, d] = fraction;
	if (d === 0n || d === 1n) {
		return fraction;
	}
	const g = gcdBigInt(n, d);
	if (g === 1n) {
		return fraction;
	}
	return [n / g, d / g];
}

export function parseFraction(val, radix) {
	if (!val) {
		return null;
	}
	const m = FRACTION_PATTERN.exec(val);
	if (!m) {
		return null;
	}
	const dn = parseN(m[1], radix);
	const dd = parseN(m[2], radix);
	if (dn === null || dd === null || dd.isZero()) {
		return null;
	}
	const maxScale = Math.max(decimalScale(dn), decimalScale(dd));
	const n = bigDecToScaledBigInt(dn, maxScale);
	const d = bigDecToScaledBigInt(dd, maxScale);
	return [n, d];
}

export function parseN(val, radix, scale = DEFAULT_SCALE, roundingMode = ROUND_DOWN) {
	if (!val) {
		return null;
	}

	const fraction = parseFraction(val, radix);
	if (fraction !== null) {
		const [n, d] = fraction;
		return divideBigDec(new BigDec(n.toString()), new BigDec(d.toString()), scale, roundingMode);
	}

	const strNum = val;
	let prefixIdx = 0;
	let suffixIdx = strNum.length;
	let negative = false;

	if (strNum.startsWith('+')) {
		prefixIdx += 1;
	} else if (strNum.startsWith('-')) {
		prefixIdx += 1;
		negative = true;
	}

	if (
		(radix === 2 && (strNum.startsWith('0b', prefixIdx) || strNum.startsWith('0B', prefixIdx))) ||
		(radix === 8 && (strNum.startsWith('0o', prefixIdx) || strNum.startsWith('0O', prefixIdx))) ||
		(radix === 16 && (strNum.startsWith('0x', prefixIdx) || strNum.startsWith('0X', prefixIdx)))
	) {
		prefixIdx += 2;
	}

	const truncatedDecimal = strNum.endsWith(TRUNCATED_DECIMAL_SUFFIX);
	if (truncatedDecimal) {
		suffixIdx -= TRUNCATED_DECIMAL_SUFFIX.length;
	}

	let bigDec;
	const decMarkIdx = strNum.indexOf('.', prefixIdx);
	if (decMarkIdx === -1 || decMarkIdx >= suffixIdx) {
		const intPartStr = strNum.slice(prefixIdx, suffixIdx);
		const intVal = parseBigIntRadix(intPartStr, radix);
		if (intVal === null) {
			return null;
		}
		bigDec = new BigDec(intVal.toString());
	} else {
		const intPartStr = strNum.slice(prefixIdx, decMarkIdx);
		const decPartStr = strNum.slice(decMarkIdx + 1, suffixIdx);
		const unscaledDigits = intPartStr + decPartStr;
		const decPartLen = decPartStr.length;

		if (truncatedDecimal) {
			const decFraction = toFractionInternal(unscaledDigits, radix, negative, decPartLen, true);
			if (decFraction !== null) {
				return divideBigDec(new BigDec(decFraction[0].toString()), new BigDec(decFraction[1].toString()), scale, roundingMode);
			}
		}

		if (radix === 10) {
			const unscaledInt = parseBigIntRadix(unscaledDigits, 10);
			if (unscaledInt === null) {
				return null;
			}
			bigDec = scaleByPowerOfTen(new BigDec(unscaledInt.toString()), -decPartLen);
		} else {
			const unscaledInt = parseBigIntRadix(unscaledDigits, radix);
			if (unscaledInt === null) {
				return null;
			}
			bigDec = new BigDec(unscaledInt.toString());
			if (decPartLen > 0 && !bigDec.isZero()) {
				const divisor = BigInt(radix) ** BigInt(decPartLen);
				bigDec = divideBigDec(bigDec, new BigDec(divisor.toString()), scale, roundingMode);
			}
		}
	}

	if (negative && !bigDec.isZero()) {
		bigDec = bigDec.neg();
	}
	return bigDec;
}

export function parseDec(val, scale = DEFAULT_SCALE, roundingMode = ROUND_DOWN) {
	if (!val) {
		return null;
	}
	let strNum;
	if (NUM_DEC_PATTERN_DOT_COMMA.test(val)) {
		strNum = val.replace(/\./g, '').replace(/,/g, '.');
	} else {
		strNum = val.replace(/,/g, '');
	}

	let bigDec = parseN(strNum, 10, scale, roundingMode);
	if (bigDec === null) {
		const m = NUM_DEC_PATTERN_SI_ILLION.exec(strNum);
		if (m) {
			const prefixMap = {
				q: -30, r: -27, y: -24, z: -21, a: -18, f: -15, p: -12, n: -9, 'μ': -6, m: -3, c: -2, d: -1,
				da: 1, h: 2, k: 3, K: 3, M: 6, G: 9, B: 9, bn: 9, T: 12, tn: 12, P: 15, E: 18, Z: 21, Y: 24, R: 27, Q: 30,
			};
			const base10 = prefixMap[m[2]];
			if (base10 === undefined) {
				return null;
			}
			try {
				bigDec = scaleByPowerOfTen(new BigDec(m[1]), base10);
			} catch {
				return null;
			}
		} else {
			try {
				const strNum2 = removeTruncatedDecimalSuffix(strNum);
				bigDec = evaluateExpression(strNum2);
				if (bigDec !== null && decimalScale(bigDec) > scale) {
					bigDec = bigDec.toDecimalPlaces(scale, roundingMode);
				}
			} catch {
				bigDec = null;
			}
		}
	}
	return bigDec;
}

export function parseEnNumShortScale(val) {
	if (!val) {
		return null;
	}
	try {
		return parseEnNum(val);
	} catch {
		return null;
	}
}

export function parseJPNumValue(val) {
	if (!val) {
		return null;
	}
	try {
		return parseJPNum(val);
	} catch {
		return null;
	}
}

function increasePrecision(bigDec, scale, roundingMode) {
	if (bigDec == null || decimalScale(bigDec) <= 0) {
		return bigDec;
	}
	const fraction = toFraction(bigDec, true);
	if (fraction === null) {
		return bigDec;
	}
	const [n, d] = fraction;
	if (d === 1n) {
		return bigDec;
	}
	return divideBigDec(new BigDec(n.toString()), new BigDec(d.toString()), scale, roundingMode);
}

export function parse(val, scale = DEFAULT_SCALE, roundingMode = ROUND_DOWN) {
	if (val == null || val.length === 0) {
		return null;
	}
	val = toHalfWidth(val, TYPE_ALL).trim();
	if (val.length === 0) {
		return null;
	}

	let num = parseDec(val, scale, roundingMode);

	if (num === null) {
		if (val.startsWith('0') || val.startsWith('+0') || val.startsWith('-0')) {
			const cIdx = val.startsWith('0') ? 1 : 2;
			if (cIdx < val.length) {
				const ch = val[cIdx];
				if (ch === 'b' || ch === 'B') {
					num = parseN(val, 2, scale, roundingMode);
				} else if (ch === 'o' || ch === 'O') {
					num = parseN(val, 8, scale, roundingMode);
				} else if (ch === 'x' || ch === 'X') {
					num = parseN(val, 16, scale, roundingMode);
				}
			}
		}
	}

	if (num === null) {
		num = parseEnNumShortScale(val);
	}
	if (num === null) {
		num = parseJPNumValue(val);
	}
	if (num !== null && isTruncatedDecimal(val)) {
		num = increasePrecision(num, scale, roundingMode);
	}
	return num;
}

export { parseJPNumValue as parseJPNum };
