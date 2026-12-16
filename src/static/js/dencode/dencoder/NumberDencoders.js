import { parseDec, parseFraction, parseN, reduceFraction, toFraction, isTruncatedDecimal } from '../parser/NumberParser.js';
import { BigDec, decimalScale } from '../utils/BigDec.js';
import { DecimalNotation, EnglishNumberSystem, parseEnNum, toEnNum } from '../utils/EnglishNumberUtils.js';
import { parseJPNum, toJPNum } from '../utils/JapaneseNumberUtils.js';
import { parseRomanNum, toRomanNum } from '../utils/RomanNumberUtils.js';
import { dencodeLines, digitsOf, numToString } from './DencodeUtils.js';

const DEC_RADIX = 10;
const DEC_MAX_SCALE = 100;
const BIN_MAX_SCALE = digitsOf(DEC_MAX_SCALE, 2);
const OCT_MAX_SCALE = digitsOf(DEC_MAX_SCALE, 8);
const HEX_MAX_SCALE = digitsOf(DEC_MAX_SCALE, 16);
const MAX_REPETEND_COUNT = 3;

const NARY_DEFAULT_RADIX = 32;
const NARY_MIN_RADIX = 2;
const NARY_MAX_RADIX = 36;
const NARY_PARSABLE_NUM_PATTERN = /^[+-]?[0-9A-Za-z.]+$/;

const PlainDec = BigDec.clone({
	toExpNeg: -1000,
	toExpPos: 1000,
	rounding: BigDec.ROUND_DOWN,
});

function toPlainString(dec) {
	return new PlainDec(dec).toString();
}

export function encNumDec(cond) {
	return dencodeLines(cond.valueAsNumbers(), cond.valueAsLines(), (bigDec, strVal) =>
		numToString(bigDec, isTruncatedDecimal(strVal), DEC_RADIX, DEC_MAX_SCALE, MAX_REPETEND_COUNT),
	);
}

export function decNumDec(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		const bigDec = parseDec(val);
		return numToString(bigDec, isTruncatedDecimal(val), DEC_RADIX, DEC_MAX_SCALE, MAX_REPETEND_COUNT);
	});
}

export function encNumBin(cond) {
	return dencodeLines(cond.valueAsNumbers(), cond.valueAsLines(), (bigDec, strVal) =>
		numToString(bigDec, isTruncatedDecimal(strVal), 2, BIN_MAX_SCALE, MAX_REPETEND_COUNT),
	);
}

export function decNumBin(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		const bigDec = parseN(val, 2);
		return numToString(bigDec, isTruncatedDecimal(val), DEC_RADIX, DEC_MAX_SCALE, MAX_REPETEND_COUNT);
	});
}

export function encNumOct(cond) {
	return dencodeLines(cond.valueAsNumbers(), cond.valueAsLines(), (bigDec, strVal) =>
		numToString(bigDec, isTruncatedDecimal(strVal), 8, OCT_MAX_SCALE, MAX_REPETEND_COUNT),
	);
}

export function decNumOct(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		const bigDec = parseN(val, 8);
		return numToString(bigDec, isTruncatedDecimal(val), DEC_RADIX, DEC_MAX_SCALE, MAX_REPETEND_COUNT);
	});
}

export function encNumHex(cond) {
	return dencodeLines(cond.valueAsNumbers(), cond.valueAsLines(), (bigDec, strVal) =>
		numToString(bigDec, isTruncatedDecimal(strVal), 16, HEX_MAX_SCALE, MAX_REPETEND_COUNT),
	);
}

export function decNumHex(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		const bigDec = parseN(val, 16);
		return numToString(bigDec, isTruncatedDecimal(val), DEC_RADIX, DEC_MAX_SCALE, MAX_REPETEND_COUNT);
	});
}

function normalizeNAryRadix(radix) {
	if (radix < NARY_MIN_RADIX || radix > NARY_MAX_RADIX) {
		return NARY_DEFAULT_RADIX;
	}
	return radix;
}

export function encNumNAry(cond) {
	const radix = normalizeNAryRadix(cond.optionAsInt('number.n-ary.radix', NARY_DEFAULT_RADIX, NARY_DEFAULT_RADIX));
	return dencodeLines(cond.valueAsNumbers(), cond.valueAsLines(), (bigDec, strVal) =>
		numToString(bigDec, isTruncatedDecimal(strVal), radix, DEC_MAX_SCALE, MAX_REPETEND_COUNT),
	);
}

export function decNumNAry(cond) {
	const radix = normalizeNAryRadix(cond.optionAsInt('number.n-ary.radix', NARY_DEFAULT_RADIX, NARY_DEFAULT_RADIX));
	return dencodeLines(cond.valueAsLines(), (val) => {
		const bigDec = parseN(val, radix);
		if (bigDec === null) {
			if (val && NARY_PARSABLE_NUM_PATTERN.test(val)) {
				return '';
			}
			return null;
		}
		return numToString(bigDec, isTruncatedDecimal(val), DEC_RADIX, DEC_MAX_SCALE, MAX_REPETEND_COUNT);
	});
}

export function encNumFraction(cond) {
	return dencodeLines(cond.valueAsNumbers(), cond.valueAsLines(), (bigDec, strVal) => {
		if (bigDec == null) {
			return null;
		}
		if (decimalScale(bigDec) <= 0) {
			return toPlainString(bigDec) + '/1';
		}
		let fraction = parseFraction(strVal, 10);
		if (fraction === null) {
			fraction = toFraction(bigDec, isTruncatedDecimal(strVal));
			if (fraction === null) {
				return null;
			}
		}
		fraction = reduceFraction(fraction);
		if (!fraction) {
			return null;
		}
		let [n, d] = fraction;
		if (d === 0n) {
			return null;
		}
		if (d < 0n) {
			n = -n;
			d = -d;
		}
		return `${n}/${d}`;
	});
}

export function encNumEnglish(cond) {
	const optDecimalNotation = cond.option('number.english.decimal-notation', '');
	const optSystem = cond.option('number.english.system', '');
	const decimalNotation = optDecimalNotation === 'fraction' ? DecimalNotation.FRACTION : DecimalNotation.POINT;
	const system = optSystem === 'cw' ? EnglishNumberSystem.CONWAY_WECHSLER : EnglishNumberSystem.CW4EN;

	return dencodeLines(cond.valueAsNumbers(), (bigDec) => {
		if (bigDec == null) {
			return null;
		}
		try {
			return toEnNum(bigDec, decimalNotation, system);
		} catch {
			return null;
		}
	});
}

export function decNumEnglish(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		try {
			const bigDec = parseEnNum(val);
			return bigDec == null ? null : toPlainString(bigDec);
		} catch {
			return null;
		}
	});
}

export function encNumJapanese(cond) {
	const useDaiji = cond.option('number.japanese.variant', 'standard') === 'daiji';
	return dencodeLines(cond.valueAsNumbers(), (bigDec) => {
		if (bigDec == null) {
			return null;
		}
		try {
			return toJPNum(bigDec, useDaiji, useDaiji, false);
		} catch {
			return null;
		}
	});
}

export function decNumJapanese(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		try {
			const bigDec = parseJPNum(val);
			return bigDec == null ? null : toPlainString(bigDec);
		} catch {
			return null;
		}
	});
}

export function encNumRoman(cond) {
	return dencodeLines(cond.valueAsNumbers(), (bigDec) => {
		try {
			return toRomanNum(bigDec);
		} catch {
			return null;
		}
	});
}

export function decNumRoman(cond) {
	return dencodeLines(cond.valueAsLines(), (val) => {
		try {
			const bigDec = parseRomanNum(val);
			return bigDec == null ? null : toPlainString(bigDec);
		} catch {
			return null;
		}
	});
}
