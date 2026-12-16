import { encodeString } from '../charset.js';
import { parseColor } from '../parser/ColorParser.js';
import { parseDateAsZonedDateTime } from '../parser/DateParser.js';
import { parse as parseNumber } from '../parser/NumberParser.js';

function parseLinesWith(vals, fn) {
	if (!vals) {
		return null;
	}
	let parsedCount = 0;
	const parsedVals = new Array(vals.length);
	for (let i = 0; i < vals.length; i++) {
		const val = vals[i];
		if (val === '') {
			parsedVals[i] = null;
		} else {
			const parsedVal = fn(val);
			if (parsedVal === null) {
				return null;
			}
			parsedCount++;
			parsedVals[i] = parsedVal;
		}
	}
	if (parsedCount === 0) {
		return null;
	}
	return parsedVals;
}

export class DencodeCondition {
	constructor(value, charset = 'UTF-8', lineBreak = '\n', zone = 'UTC', options = {}) {
		if (value == null) {
			throw new Error('value is null');
		}

		this._linesValue = value.split(/\r?\n/);
		this._value = this._linesValue.length > 1 ? this._linesValue.join(lineBreak) : value;
		this._charset = charset || 'UTF-8';
		this._lineBreak = lineBreak ?? '\n';
		this._zone = zone || 'UTC';
		this._options = options ? { ...options } : {};

		this._textLengthDiff = this._linesValue.length === 0
			? 0
			: -((this._lineBreak.length - 1) * (this._linesValue.length - 1));

		this._binaryValue = encodeString(this._value, this._charset);

		this._codePointsWithLfValueParsed = false;
		this._codePointsWithLfValue = null;

		this._numberValueParsed = false;
		this._numberValue = null;
		this._numbersValueParsed = false;
		this._numbersValue = null;

		this._dateValueParsed = false;
		this._dateValue = null;
		this._datesValueParsed = false;
		this._datesValue = null;

		this._colorValueParsed = false;
		this._colorValue = null;
		this._colorsValueParsed = false;
		this._colorsValue = null;
	}

	value() { return this._value; }
	charset() { return this._charset; }
	lineBreak() { return this._lineBreak; }
	zone() { return this._zone; }
	textLengthDiff() { return this._textLengthDiff; }
	valueAsLines() { return this._linesValue; }
	valueAsBinary() { return this._binaryValue; }

	valueAsCodePointsWithLf() {
		if (!this._codePointsWithLfValueParsed) {
			const val = this._linesValue.length > 1 ? this._linesValue.join('\n') : this._value;
			const cps = [];
			for (const ch of val) {
				cps.push(ch.codePointAt(0));
			}
			this._codePointsWithLfValue = cps;
			this._codePointsWithLfValueParsed = true;
		}
		return this._codePointsWithLfValue;
	}

	valueAsNumber() {
		if (!this._numberValueParsed) {
			this._numberValue = parseNumber(this._value);
			this._numberValueParsed = true;
		}
		return this._numberValue;
	}

	valueAsNumbers() {
		if (!this._numbersValueParsed) {
			this._numbersValue = this.valueAsParsedLines((val) => parseNumber(val));
			this._numbersValueParsed = true;
		}
		return this._numbersValue;
	}

	valueAsDate() {
		if (!this._dateValueParsed) {
			this._dateValue = parseDateAsZonedDateTime(this._value, this._zone);
			this._dateValueParsed = true;
		}
		return this._dateValue;
	}

	valueAsDates() {
		if (!this._datesValueParsed) {
			this._datesValue = this.valueAsParsedLines((val) => parseDateAsZonedDateTime(val, this._zone));
			this._datesValueParsed = true;
		}
		return this._datesValue;
	}

	valueAsColor() {
		if (!this._colorValueParsed) {
			this._colorValue = parseColor(this._value);
			this._colorValueParsed = true;
		}
		return this._colorValue;
	}

	valueAsColors() {
		if (!this._colorsValueParsed) {
			this._colorsValue = this.valueAsParsedLines((val) => parseColor(val));
			this._colorsValueParsed = true;
		}
		return this._colorsValue;
	}

	valueAsParsedLines(fn) {
		return parseLinesWith(this._linesValue, fn);
	}

	option(key, defaultValue) {
		const v = this._options[key];
		return v == null ? defaultValue : v;
	}

	optionAsInt(key, defaultValue, defaultEmptyValue = defaultValue) {
		const v = this._options[key];
		if (v == null) {
			return defaultValue;
		}
		if (v === '') {
			return defaultEmptyValue;
		}
		if (!/^[+-]?\d+$/.test(v.trim())) {
			return defaultValue;
		}
		const n = Number.parseInt(v.trim(), 10);
		return Number.isSafeInteger(n) ? n : defaultValue;
	}

	options() {
		return this._options;
	}
}
