import { daysFromCivil, formatOffset, parseFixedOffsetSeconds } from '../parser/DateParser.js';
import { BigDec, scaleByPowerOfTen } from '../utils/BigDec.js';
import { dencodeLines, encDate } from './DencodeUtils.js';

const MONTHS_SHORT_US = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_SHORT_US = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function pad2(n) { return String(n).padStart(2, '0'); }
function pad3(n) { return String(n).padStart(3, '0'); }
function padYear4(y) {
	if (y < 0) return '-' + String(-y).padStart(4, '0');
	return String(y).padStart(4, '0');
}

function formatFrac(nano, decSep, precision) {
	if (precision === 0) return '';
	if (precision === 3) return decSep + String(Math.floor(nano / 1_000_000)).padStart(3, '0');
	if (precision === 6) return decSep + String(Math.floor(nano / 1_000)).padStart(6, '0');
	return decSep + String(nano).padStart(9, '0');
}

function formatIsoOffset(d, colon, zForZero) {
	return formatOffset(d.offsetSeconds, colon, zForZero);
}

function getZoneShortNameJa(d) {
	const fixed = parseFixedOffsetSeconds(d.zone);
	if (fixed !== null) {
		if (fixed === 0 && (d.zone === 'UTC' || d.zone === 'Z')) return 'UTC';
		if (fixed === 0 && (d.zone === 'GMT' || d.zone === 'UT')) return d.zone;
		return 'GMT' + formatOffset(fixed, true, false);
	}
	if (d.zone === 'UTC' || d.zone === 'Etc/UTC') return 'UTC';
	if (d.zone === 'Asia/Tokyo' || d.zone === 'Japan') return 'JST';
	try {
		const fmt = new Intl.DateTimeFormat('en-US', {
			timeZone: d.zone,
			timeZoneName: 'short',
		});
		const ms = Number(d.epochSecond) * 1000;
		const dt = Number.isFinite(ms) && Math.abs(ms) <= 8.64e15 ? new Date(ms) : new Date(0);
		const parts = fmt.formatToParts(dt);
		const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
		if (tzPart) {
			if (tzPart.startsWith('GMT+')) return 'GMT+' + tzPart.slice(4);
			return tzPart;
		}
	} catch {
		// fall through
	}
	return d.zone;
}

function getJapaneseEraParts(year, month, day) {
	// JapaneseChronology supports Meiji 6 (1873-01-01) onward
	const key = year * 10000 + month * 100 + day;
	if (key >= 20190501) return { era: '令和', eraYear: year - 2018 };
	if (key >= 19890108) return { era: '平成', eraYear: year - 1988 };
	if (key >= 19261225) return { era: '昭和', eraYear: year - 1925 };
	if (key >= 19120730) return { era: '大正', eraYear: year - 1911 };
	if (key >= 18730101) return { era: '明治', eraYear: year - 1867 };
	if (year >= 1) return { era: '西暦', eraYear: year };
	return { era: '紀元前', eraYear: 1 - year };
}

export function encDateUnixTime(cond) {
	return dencodeLines(cond.valueAsDates(), (d) => {
		if (!d) return null;
		const sec = d.epochSecond;
		const nano = d.nano;
		if (nano === 0) {
			return sec.toString();
		}
		const sum = new BigDec(sec.toString()).plus(scaleByPowerOfTen(new BigDec(nano), -9));
		return sum.toFixed().replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
	});
}

export function encDateW3CDTF(cond) {
	return dencodeLines(cond.valueAsDates(), (d) =>
		encDate(
			d,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, '.', 3)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, '.', 6)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, '.', 9)}${formatIsoOffset(x, true, true)}`,
		),
	);
}

export function encDateISO8601(cond) {
	const decSep = cond.option('date.iso8601.decimal-separator', '.') === ',' ? ',' : '.';
	return dencodeLines(cond.valueAsDates(), (d) =>
		encDate(
			d,
			(x) => `${padYear4(x.year)}${pad2(x.month)}${pad2(x.day)}T${pad2(x.hour)}${pad2(x.minute)}${pad2(x.second)}${formatIsoOffset(x, false, true)}`,
			(x) => `${padYear4(x.year)}${pad2(x.month)}${pad2(x.day)}T${pad2(x.hour)}${pad2(x.minute)}${pad2(x.second)}${formatFrac(x.nano, decSep, 3)}${formatIsoOffset(x, false, true)}`,
			(x) => `${padYear4(x.year)}${pad2(x.month)}${pad2(x.day)}T${pad2(x.hour)}${pad2(x.minute)}${pad2(x.second)}${formatFrac(x.nano, decSep, 6)}${formatIsoOffset(x, false, true)}`,
			(x) => `${padYear4(x.year)}${pad2(x.month)}${pad2(x.day)}T${pad2(x.hour)}${pad2(x.minute)}${pad2(x.second)}${formatFrac(x.nano, decSep, 9)}${formatIsoOffset(x, false, true)}`,
		),
	);
}

export function encDateISO8601Ext(cond) {
	const decSep = cond.option('date.iso8601.decimal-separator', '.') === ',' ? ',' : '.';
	return dencodeLines(cond.valueAsDates(), (d) =>
		encDate(
			d,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 3)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 6)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad2(x.month)}-${pad2(x.day)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 9)}${formatIsoOffset(x, true, true)}`,
		),
	);
}

export function encDateISO8601Week(cond) {
	const decSep = cond.option('date.iso8601.decimal-separator', '.') === ',' ? ',' : '.';
	return dencodeLines(cond.valueAsDates(), (d) =>
		encDate(
			d,
			(x) => `${padYear4(x.isoWeekYear)}-W${pad2(x.isoWeek)}-${x.dayOfWeek}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.isoWeekYear)}-W${pad2(x.isoWeek)}-${x.dayOfWeek}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 3)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.isoWeekYear)}-W${pad2(x.isoWeek)}-${x.dayOfWeek}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 6)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.isoWeekYear)}-W${pad2(x.isoWeek)}-${x.dayOfWeek}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 9)}${formatIsoOffset(x, true, true)}`,
		),
	);
}

export function encDateISO8601Ordinal(cond) {
	const decSep = cond.option('date.iso8601.decimal-separator', '.') === ',' ? ',' : '.';
	return dencodeLines(cond.valueAsDates(), (d) =>
		encDate(
			d,
			(x) => `${padYear4(x.year)}-${pad3(x.dayOfYear)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad3(x.dayOfYear)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 3)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad3(x.dayOfYear)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 6)}${formatIsoOffset(x, true, true)}`,
			(x) => `${padYear4(x.year)}-${pad3(x.dayOfYear)}T${pad2(x.hour)}:${pad2(x.minute)}:${pad2(x.second)}${formatFrac(x.nano, decSep, 9)}${formatIsoOffset(x, true, true)}`,
		),
	);
}

export function encDateRFC2822(cond) {
	return dencodeLines(cond.valueAsDates(), (d) => {
		if (!d) return null;
		const dowStr = DAYS_SHORT_US[d.dayOfWeek - 1];
		const monStr = MONTHS_SHORT_US[d.month - 1];
		const off = formatOffset(d.offsetSeconds, false, false);
		return `${dowStr}, ${pad2(d.day)} ${monStr} ${padYear4(d.year)} ${pad2(d.hour)}:${pad2(d.minute)}:${pad2(d.second)} ${off}`;
	});
}

export function encDateCTime(cond) {
	return dencodeLines(cond.valueAsDates(), (d) => {
		if (!d) return null;
		const dowStr = DAYS_SHORT_US[d.dayOfWeek - 1];
		const monStr = MONTHS_SHORT_US[d.month - 1];
		const dayPad = String(d.day).padStart(2, ' ');
		return `${dowStr} ${monStr} ${dayPad} ${pad2(d.hour)}:${pad2(d.minute)}:${pad2(d.second)} ${padYear4(d.year)}`;
	});
}

export function encDateJapaneseEra(cond) {
	return dencodeLines(cond.valueAsDates(), (d) => {
		if (!d) return null;
		const { era, eraYear } = getJapaneseEraParts(d.year, d.month, d.day);
		const yearStr = eraYear === 1 ? '元年' : `${eraYear}年`;
		const z = getZoneShortNameJa(d);
		const base = `${era}${yearStr}${pad2(d.month)}月${pad2(d.day)}日${pad2(d.hour)}時${pad2(d.minute)}分${pad2(d.second)}`;
		return encDate(
			d,
			() => `${base}秒 ${z}`,
			(x) => `${base}${formatFrac(x.nano, '.', 3)}秒 ${z}`,
			(x) => `${base}${formatFrac(x.nano, '.', 6)}秒 ${z}`,
			(x) => `${base}${formatFrac(x.nano, '.', 9)}秒 ${z}`,
		);
	});
}

export { daysFromCivil };
