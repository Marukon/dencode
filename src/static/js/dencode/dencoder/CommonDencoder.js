import { codePointCount } from './DencodeUtils.js';

export function dencodeTextLength(cond) {
	const val = cond.value();
	const textLengthDiff = cond.textLengthDiff();
	return Math.max(codePointCount(val) + textLengthDiff, 0);
}

export function dencodeTextByteLength(cond) {
	return cond.valueAsBinary().length;
}
