import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeBytes, encodeString, isCharsetSupported } from '../src/static/js/dencode/charset.js';
import { DencodeCondition } from '../src/static/js/dencode/model/DencodeCondition.js';
import { CMYK_FOGRA39, CMYK_GRACOL2013, CMYK_SWOP2013_C3 } from '../src/static/js/dencode/model/color/ColorCmykIcc.js';
import { LAB, OKLCH, RGB } from '../src/static/js/dencode/model/color/ColorSpaces.js';
import { parseColor } from '../src/static/js/dencode/parser/ColorParser.js';
import { parseDateAsZonedDateTime } from '../src/static/js/dencode/parser/DateParser.js';
import { parse as parseNumber } from '../src/static/js/dencode/parser/NumberParser.js';

test('charset encode/decode across 39 supported charsets', () => {
	const charsets = [
		'UTF-8', 'UTF-16BE', 'UTF-16LE', 'UTF-32BE', 'UTF-32LE',
		'US-ASCII', 'ISO-8859-1', 'ISO-8859-15', 'windows-1252',
		'ISO-8859-2', 'windows-1250', 'ISO-8859-3',
		'ISO-8859-4', 'ISO-8859-13', 'windows-1257',
		'Shift_JIS', 'EUC-JP', 'ISO-2022-JP',
		'GB2312', 'GB18030', 'Big5-HKSCS',
		'EUC-KR', 'ISO-2022-KR',
		'ISO-8859-5', 'windows-1251', 'KOI8-R', 'KOI8-U',
		'ISO-8859-6', 'windows-1256',
		'ISO-8859-7', 'windows-1253',
		'ISO-8859-8', 'windows-1255',
		'ISO-8859-9', 'windows-1254',
		'ISCII91',
		'TIS-620', 'windows-874',
		'windows-1258',
	];

	for (const cs of charsets) {
		assert.equal(isCharsetSupported(cs), true, `Expected ${cs} to be supported`);
		const bytes = encodeString('ABC', cs);
		assert.ok(bytes.length >= 3, `Encoded bytes for ${cs}`);
		assert.equal(decodeBytes(bytes, cs), 'ABC');
	}

	assert.equal(decodeBytes(encodeString('中文测试', 'GB18030'), 'GB18030'), '中文测试');
	assert.equal(decodeBytes(encodeString('日本語テスト', 'ISO-2022-JP'), 'ISO-2022-JP'), '日本語テスト');
	assert.equal(decodeBytes(encodeString('한국어', 'ISO-2022-KR'), 'ISO-2022-KR'), '한국어');
	assert.equal(decodeBytes(encodeString('हिन्दी', 'ISCII91'), 'ISCII91'), 'हिन्दी');
	assert.deepEqual([...encodeString('😀', 'UTF-8')], [0xf0, 0x9f, 0x98, 0x80]);
});

test('NumberParser parses expressions, decimals, repeating decimals, and bases', () => {
	assert.equal(parseNumber('12345').toString(), '12345');
	assert.equal(parseNumber('1 + 2 * 3').toString(), '7');
	assert.equal(parseNumber('(1 + 2) * 3').toString(), '9');
	assert.equal(parseNumber('0b1010').toString(), '10');
	assert.equal(parseNumber('0o77').toString(), '63');
	assert.equal(parseNumber('0xff').toString(), '255');
	assert.equal(parseNumber('1.5 million').toString(), '1500000');
	assert.equal(parseNumber('一万二千三百四十五').toString(), '12345');
	assert.equal(parseNumber('twenty-one').toString(), '21');
	assert.equal(parseNumber('1/4').toString(), '0.25');
	assert.equal(parseNumber('invalid'), null);
});

test('DateParser parses UNIX, ISO8601, RFC2822, CTime, Japanese Era with timezone', () => {
	const d1 = parseDateAsZonedDateTime('444972896.789', 'Asia/Tokyo');
	assert.ok(d1);
	assert.equal(d1.epochSecond, 444972896n);
	assert.equal(d1.nano, 789000000);
	assert.equal(d1.zone, 'Asia/Tokyo');

	const d2 = parseDateAsZonedDateTime('1984-02-07T12:34:56+09:00', 'UTC');
	assert.ok(d2);
	assert.equal(d2.epochSecond, 444972896n);

	const d3 = parseDateAsZonedDateTime('Tue, 07 Feb 1984 12:34:56 +0900', 'UTC');
	assert.ok(d3);
	assert.equal(d3.epochSecond, 444972896n);

	const d4 = parseDateAsZonedDateTime('昭和59年2月7日 12時34分56秒', 'Asia/Tokyo');
	assert.ok(d4);
	assert.equal(d4.epochSecond, 444972896n);

	assert.equal(parseDateAsZonedDateTime('not a date', 'UTC'), null);
});

test('ColorParser & ColorSpaces & ICC CMYK profiles (lcms-wasm)', async () => {
	const red = parseColor('#ff0000');
	assert.ok(red);
	assert.equal(RGB.convert(red).toString(), 'rgb(255 0 0)');
	assert.ok(OKLCH.convert(red).toString().startsWith('oklch('));
	assert.ok(LAB.convert(red).toString().startsWith('lab('));

	await Promise.all([
		CMYK_FOGRA39.ensureLoaded(),
		CMYK_GRACOL2013.ensureLoaded(),
		CMYK_SWOP2013_C3.ensureLoaded(),
	]);

	const fogra = CMYK_FOGRA39.convert(red);
	assert.ok(fogra);
	const [c, m, y, k] = fogra.components();
	assert.ok(c < 0.05 && m > 0.85 && y > 0.85 && k < 0.05, `Unexpected Fogra39 red components: ${[c, m, y, k]}`);

	const backToRgb = RGB.convert(fogra);
	assert.ok(backToRgb.components()[0] > 0.8);
	assert.equal(RGB.convert(parseColor('rebeccapurple')).toString(), 'rgb(102 51 153)');
	assert.equal(parseColor('invalid-color'), null);
});

test('DencodeCondition handles line breaks and text length diff', () => {
	const cond = new DencodeCondition('a\r\nb', 'UTF-8', '\r\n', 'UTC', {});
	assert.equal(cond.value(), 'a\r\nb');
	assert.equal(cond.textLengthDiff(), -1);
	assert.deepEqual(cond.valueAsLines(), ['a', 'b']);
});
