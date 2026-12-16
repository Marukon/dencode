import { TYPE_ALL, toHalfWidth } from '../utils/CharWidthUtils.js';

const DATE_MAX_LENGTH = 50;

const SHORT_ZONE_IDS = {
	ACT: 'Australia/Darwin',
	AET: 'Australia/Sydney',
	AGT: 'America/Argentina/Buenos_Aires',
	ART: 'Africa/Cairo',
	AST: 'America/Anchorage',
	BET: 'America/Sao_Paulo',
	BST: 'Asia/Dhaka',
	CAT: 'Africa/Harare',
	CNT: 'America/St_Johns',
	CST: 'America/Chicago',
	CTT: 'Asia/Shanghai',
	EAT: 'Africa/Addis_Ababa',
	ECT: 'Europe/Paris',
	IET: 'America/Indiana/Indianapolis',
	IST: 'Asia/Kolkata',
	JST: 'Asia/Tokyo',
	MIT: 'Pacific/Apia',
	NET: 'Asia/Yerevan',
	NST: 'Pacific/Auckland',
	PLT: 'Asia/Karachi',
	PNT: 'America/Phoenix',
	PRT: 'America/Puerto_Rico',
	PST: 'America/Los_Angeles',
	SST: 'Pacific/Guadalcanal',
	VST: 'Asia/Ho_Chi_Minh',
	EST: '-05:00',
	MST: '-07:00',
	HST: '-10:00',
};

const DATE_ZONE_SHORT_NAME_PATTERN = /[A-Z]{3}/g;

const MONTHS_FULL = [
	'january', 'february', 'march', 'april', 'may', 'june',
	'july', 'august', 'september', 'october', 'november', 'december',
];
const MONTHS_SHORT = [
	'jan', 'feb', 'mar', 'apr', 'may', 'jun',
	'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];
const MONTH_MAP = new Map();
MONTHS_FULL.forEach((m, idx) => MONTH_MAP.set(m, idx + 1));
MONTHS_SHORT.forEach((m, idx) => MONTH_MAP.set(m, idx + 1));

const WEEKDAYS_SHORT = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const WEEKDAYS_FULL = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const WEEKDAY_MAP = new Map();
WEEKDAYS_SHORT.forEach((w, idx) => WEEKDAY_MAP.set(w, idx + 1));
WEEKDAYS_FULL.forEach((w, idx) => WEEKDAY_MAP.set(w, idx + 1));

const JAPANESE_ERAS = [
	{ name: '令和', short: 'R', start: [2019, 5, 1], baseYear: 2018 },
	{ name: '平成', short: 'H', start: [1989, 1, 8], baseYear: 1988 },
	{ name: '昭和', short: 'S', start: [1926, 12, 25], baseYear: 1925 },
	{ name: '大正', short: 'T', start: [1912, 7, 30], baseYear: 1911 },
	{ name: '明治', short: 'M', start: [1868, 1, 1], baseYear: 1867 },
];

const intlOffsetFormatters = new Map();

function getIntlFormatter(timeZone) {
	let fmt = intlOffsetFormatters.get(timeZone);
	if (!fmt) {
		fmt = new Intl.DateTimeFormat('en-US', {
			timeZone,
			calendar: 'iso8601',
			hourCycle: 'h23',
			era: 'short',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
		});
		intlOffsetFormatters.set(timeZone, fmt);
	}
	return fmt;
}

export function isValidTimeZone(tz) {
	if (!tz || typeof tz !== 'string') {
		return false;
	}
	if (parseFixedOffsetSeconds(tz) !== null) {
		return true;
	}
	try {
		getIntlFormatter(tz);
		return true;
	} catch {
		return false;
	}
}

export function isLeapYear(year) {
	const y = BigInt(year);
	const m4 = ((y % 4n) + 4n) % 4n;
	if (m4 !== 0n) return false;
	const m100 = ((y % 100n) + 100n) % 100n;
	if (m100 !== 0n) return true;
	const m400 = ((y % 400n) + 400n) % 400n;
	return m400 === 0n;
}

export function daysInMonth(year, month) {
	switch (month) {
		case 1: case 3: case 5: case 7: case 8: case 10: case 12: return 31;
		case 4: case 6: case 9: case 11: return 30;
		case 2: return isLeapYear(year) ? 29 : 28;
		default: return 0;
	}
}

export function isValidCivilDate(year, month, day) {
	if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
		return false;
	}
	if (month < 1 || month > 12) return false;
	const dim = daysInMonth(year, month);
	return day >= 1 && day <= dim;
}

export function daysFromCivil(yNum, mNum, dNum) {
	let y = BigInt(yNum);
	const m = BigInt(mNum);
	const d = BigInt(dNum);
	y -= m <= 2n ? 1n : 0n;
	const era = (y >= 0n ? y : y - 399n) / 400n;
	const yoe = y - era * 400n;
	const doy = (153n * (m + (m > 2n ? -3n : 9n)) + 2n) / 5n + d - 1n;
	const doe = yoe * 365n + yoe / 4n - yoe / 100n + doy;
	return era * 146097n + doe - 719468n;
}

export function civilFromDays(zBig) {
	const z = BigInt(zBig) + 719468n;
	const era = (z >= 0n ? z : z - 146096n) / 146097n;
	const doe = z - era * 146097n;
	const yoe = (doe - doe / 1460n + doe / 36524n - doe / 146096n) / 365n;
	let y = yoe + era * 400n;
	const doy = doe - (365n * yoe + yoe / 4n - yoe / 100n);
	const mp = (5n * doy + 2n) / 153n;
	const d = doy - (153n * mp + 2n) / 5n + 1n;
	const m = mp + (mp < 10n ? 3n : -9n);
	y += m <= 2n ? 1n : 0n;
	return [Number(y), Number(m), Number(d)];
}

export function floorDiv(a, b) {
	let q = a / b;
	const r = a % b;
	if (r !== 0n && (a < 0n) !== (b < 0n)) {
		q -= 1n;
	}
	return q;
}

export function floorMod(a, b) {
	const r = a % b;
	return r < 0n ? r + (b < 0n ? -b : b) : r;
}

export function dayOfWeekFromDays(days) {
	// 1970-01-01 (days=0) is Thursday (4). Returns 1=Mon .. 7=Sun
	return Number(floorMod(BigInt(days) + 3n, 7n)) + 1;
}

export function dayOfYearFromCivil(year, month, day) {
	const cumDays = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
	let doy = cumDays[month - 1] + day;
	if (month > 2 && isLeapYear(year)) {
		doy += 1;
	}
	return doy;
}

export function parseFixedOffsetSeconds(zoneStr) {
	if (!zoneStr) return null;
	if (zoneStr === 'Z' || zoneStr === 'UTC' || zoneStr === 'GMT' || zoneStr === 'UT') {
		return 0;
	}
	let s = zoneStr;
	if (s.startsWith('UTC') || s.startsWith('GMT')) {
		s = s.slice(3);
	} else if (s.startsWith('UT')) {
		s = s.slice(2);
	}
	if (s === '') return 0;

	const m = /^([+-])(\d{1,2})(?::?(\d{2})(?::?(\d{2}))?)?$/.exec(s);
	if (!m) {
		return null;
	}
	const sign = m[1] === '-' ? -1 : 1;
	const h = Number(m[2]);
	const min = m[3] !== undefined ? Number(m[3]) : 0;
	const sec = m[4] !== undefined ? Number(m[4]) : 0;
	if (h > 18 || min > 59 || sec > 59) return null;
	const total = sign * (h * 3600 + min * 60 + sec);
	if (Math.abs(total) > 18 * 3600) return null;
	return total;
}

export function formatOffset(offsetSeconds, colon = true, zForZero = false) {
	if (offsetSeconds === 0 && zForZero) {
		return 'Z';
	}
	const sign = offsetSeconds < 0 ? '-' : '+';
	const abs = Math.abs(offsetSeconds);
	const h = Math.floor(abs / 3600);
	const m = Math.floor((abs % 3600) / 60);
	const s = abs % 60;
	const hh = String(h).padStart(2, '0');
	const mm = String(m).padStart(2, '0');
	if (s !== 0) {
		const ss = String(s).padStart(2, '0');
		return colon ? `${sign}${hh}:${mm}:${ss}` : `${sign}${hh}${mm}${ss}`;
	}
	return colon ? `${sign}${hh}:${mm}` : `${sign}${hh}${mm}`;
}

export function getOffsetSeconds(epochSecond, zoneId) {
	const fixed = parseFixedOffsetSeconds(zoneId);
	if (fixed !== null) {
		return fixed;
	}

	const MAX_JS_SEC = 8_640_000_000_000n;
	const sec = BigInt(epochSecond);
	if (sec < -MAX_JS_SEC || sec > MAX_JS_SEC) {
		// Beyond JS Date range: fall back to modern reference offset
		return getOffsetSeconds(0n, zoneId);
	}

	const fmt = getIntlFormatter(zoneId);
	const parts = fmt.formatToParts(new Date(Number(sec) * 1000));
	let year = 0;
	let month = 1;
	let day = 1;
	let hour = 0;
	let minute = 0;
	let second = 0;
	let era = 'AD';
	for (const p of parts) {
		if (p.type === 'year') year = Number(p.value);
		else if (p.type === 'month') month = Number(p.value);
		else if (p.type === 'day') day = Number(p.value);
		else if (p.type === 'hour') hour = Number(p.value) % 24;
		else if (p.type === 'minute') minute = Number(p.value);
		else if (p.type === 'second') second = Number(p.value);
		else if (p.type === 'era') era = p.value;
	}
	if (era === 'BC' || era === 'B') {
		year = 1 - year;
	}
	const wallDays = daysFromCivil(year, month, day);
	const wallEpochSec = wallDays * 86400n + BigInt(hour * 3600 + minute * 60 + second);
	return Number(wallEpochSec - sec);
}

export function localToEpochSecond(year, month, day, hour, minute, second, zoneId) {
	const wallEpochSec = daysFromCivil(year, month, day) * 86400n + BigInt(hour * 3600 + minute * 60 + second);
	const fixed = parseFixedOffsetSeconds(zoneId);
	if (fixed !== null) {
		return wallEpochSec - BigInt(fixed);
	}
	const offset1 = getOffsetSeconds(wallEpochSec, zoneId);
	const candidate = wallEpochSec - BigInt(offset1);
	const offset2 = getOffsetSeconds(candidate, zoneId);
	if (offset1 === offset2) {
		return candidate;
	}
	const candidate2 = wallEpochSec - BigInt(offset2);
	const check2 = getOffsetSeconds(candidate2, zoneId);
	if (check2 === offset2) {
		// Overlap vs gap: Java's LocalDateTime.atZone chooses earlier offset on overlap, pushes forward on gap
		return candidate2 < candidate ? candidate2 : candidate2;
	}
	// Spring-forward gap: push forward by transition size
	return candidate2;
}

export class ZonedDate {
	constructor(epochSecond, nano = 0, zone = 'UTC') {
		let sec = BigInt(epochSecond);
		let ns = Math.trunc(nano);
		if (ns < 0 || ns >= 1_000_000_000) {
			const extraSec = Math.floor(ns / 1_000_000_000);
			sec += BigInt(extraSec);
			ns -= extraSec * 1_000_000_000;
		}
		this.epochSecond = sec;
		this.nano = ns;
		this.zone = zone;
		this._fields = null;
	}

	static ofInstant(epochSecond, nano, zone = 'UTC') {
		return new ZonedDate(epochSecond, nano, zone);
	}

	static now(zone = 'UTC') {
		const ms = Date.now();
		const sec = BigInt(Math.floor(ms / 1000));
		const nano = (ms % 1000) * 1_000_000;
		return new ZonedDate(sec, nano, zone);
	}

	static of(year, month, day, hour = 0, minute = 0, second = 0, nano = 0, zone = 'UTC') {
		const epochSecond = localToEpochSecond(year, month, day, hour, minute, second, zone);
		return new ZonedDate(epochSecond, nano, zone);
	}

	withZoneSameInstant(targetZone) {
		if (targetZone === this.zone) {
			return this;
		}
		return new ZonedDate(this.epochSecond, this.nano, targetZone);
	}

	_computeFields() {
		if (this._fields) {
			return this._fields;
		}
		const offsetSeconds = getOffsetSeconds(this.epochSecond, this.zone);
		const localSec = this.epochSecond + BigInt(offsetSeconds);
		const days = floorDiv(localSec, 86400n);
		const secOfDay = Number(floorMod(localSec, 86400n));
		const [year, month, day] = civilFromDays(days);
		const hour = Math.floor(secOfDay / 3600);
		const minute = Math.floor((secOfDay % 3600) / 60);
		const second = secOfDay % 60;
		const dayOfWeek = dayOfWeekFromDays(days); // 1=Mon .. 7=Sun
		const dayOfYear = dayOfYearFromCivil(year, month, day);

		// ISO week-based year & week
		const thursdayDays = days + BigInt(4 - dayOfWeek);
		const [isoWeekYear] = civilFromDays(thursdayDays);
		const jan1OfIsoYear = daysFromCivil(isoWeekYear, 1, 1);
		const isoWeek = Math.floor(Number(thursdayDays - jan1OfIsoYear) / 7) + 1;

		this._fields = {
			year,
			month,
			day,
			hour,
			minute,
			second,
			nano: this.nano,
			dayOfWeek,
			dayOfYear,
			isoWeekYear,
			isoWeek,
			offsetSeconds,
			zone: this.zone,
			isFixedOffset: parseFixedOffsetSeconds(this.zone) !== null,
		};
		return this._fields;
	}

	get year() { return this._computeFields().year; }
	get month() { return this._computeFields().month; }
	get day() { return this._computeFields().day; }
	get hour() { return this._computeFields().hour; }
	get minute() { return this._computeFields().minute; }
	get second() { return this._computeFields().second; }
	get dayOfWeek() { return this._computeFields().dayOfWeek; }
	get dayOfYear() { return this._computeFields().dayOfYear; }
	get isoWeekYear() { return this._computeFields().isoWeekYear; }
	get isoWeek() { return this._computeFields().isoWeek; }
	get offsetSeconds() { return this._computeFields().offsetSeconds; }
	get isFixedOffset() { return this._computeFields().isFixedOffset; }
}

function parseZoneTail(str) {
	// Extracts trailing optional zone: (', '|' ')? (region-id | [+-]HH(:MM(:SS)?) | Z | UTC/GMT... | [region])
	// Returns { body, zone: string | null }
	if (!str) return { body: '', zone: null };

	// Check for optional trailing [Region/Id] after offset or standalone
	const mBracket = /^(.*?)(?:,|\s)?((?:UTC|GMT|UT)?(?:Z|[+-]\d{2}(?::?\d{2}(?::?\d{2})?)?))?\[([A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)*)\]$/.exec(str);
	if (mBracket) {
		const region = mBracket[3];
		if (isValidTimeZone(region)) {
			const prefix = mBracket[1];
			// Ensure boundary before zone/offset is comma, space, or start, or directly after digits/seconds
			return { body: prefix.replace(/[, ]+$/, ''), zone: region };
		}
	}

	// Check trailing offset like Z, +09:00, +0900, UTC+09:00, GMT-05:00
	const mOff = /^(.*?)(?:(?:,\s*|\s+|(?<=\d))(UTC|GMT|UT)?(Z|[+-]\d{2}(?::?\d{2}(?::?\d{2})?)?))$/.exec(str);
	if (mOff) {
		const offToken = (mOff[2] ?? '') + mOff[3];
		if (parseFixedOffsetSeconds(offToken) !== null) {
			return { body: mOff[1], zone: offToken };
		}
	}

	// Check trailing UTC/GMT/UT alone
	const mUtc = /^(.*?)(?:,\s*|\s+)(UTC|GMT|UT)$/.exec(str);
	if (mUtc) {
		return { body: mUtc[1], zone: mUtc[2] };
	}

	// Check trailing IANA zone id like " Asia/Tokyo"
	const mIana = /^(.*?)(?:,\s*|\s+)([A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/.exec(str);
	if (mIana && isValidTimeZone(mIana[2])) {
		return { body: mIana[1], zone: mIana[2] };
	}

	return { body: str, zone: null };
}

function parseTimeParts(hour, minute, second, frac, ampm = null) {
	if (!Number.isInteger(hour)) return null;
	if (ampm !== null) {
		const lower = ampm.toLowerCase();
		if (lower === 'am' || lower === '午前') {
			if (hour < 1 || hour > 12) return null;
			if (hour === 12) hour = 0;
		} else if (lower === 'pm' || lower === '午後') {
			if (hour < 1 || hour > 12) return null;
			if (hour < 12) hour += 12;
		} else {
			return null;
		}
	}
	if (hour < 0 || hour > 23) return null;
	if (minute < 0 || minute > 59) return null;
	if (second < 0 || second > 59) return null;
	const nano = frac ? Number(frac.padEnd(9, '0').slice(0, 9)) : 0;
	return { hour, minute, second, nano };
}

function parseTimeString(timeStr) {
	if (!timeStr) return null;
	// 12h English AM/PM
	let m = /^(\d{1,2})(?::(\d{1,2})(?::(\d{1,2})(?:[.,](\d{1,9}))?)?)?[, ]?(am|pm)$/i.exec(timeStr);
	if (m) {
		return parseTimeParts(Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), m[4], m[5]);
	}

	// 24h H:m:s[.n]
	m = /^(\d{1,2})(?::(\d{1,2})(?::(\d{1,2})(?:[.,](\d{1,9}))?)?)?$/.exec(timeStr);
	if (m && timeStr.includes(':')) {
		return parseTimeParts(Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), m[4], null);
	}

	// JP AM/PM
	m = /^(午前|午後)[, ]?(\d{1,2})時(?:(\d{1,2})分(?:(\d{1,2})(?:[.,](\d{1,9}))?秒)?)?$/.exec(timeStr);
	if (m) {
		return parseTimeParts(Number(m[2]), Number(m[3] ?? 0), Number(m[4] ?? 0), m[5], m[1]);
	}
	m = /^(\d{1,2})時(?:(\d{1,2})分(?:(\d{1,2})(?:[.,](\d{1,9}))?秒)?)?[, ]?(午前|午後|am|pm)$/i.exec(timeStr);
	if (m) {
		return parseTimeParts(Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), m[4], m[5]);
	}

	// JP 24h
	m = /^(\d{1,2})時(?:(\d{1,2})分(?:(\d{1,2})(?:[.,](\d{1,9}))?秒)?)?$/.exec(timeStr);
	if (m) {
		return parseTimeParts(Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), m[4], null);
	}

	return null;
}

function parseYMMMDDate(body) {
	// Handles English month formats with optional weekday and year
	// Also handles trailing year pattern like "Tue Dec 16 10:37:18 UTC 2026"
	const tokens = body.trim().split(/\s+/);
	if (tokens.length === 0) return null;

	// Strip optional leading weekday
	let idx = 0;
	const firstClean = tokens[0].replace(/,$/, '').toLowerCase();
	if (WEEKDAY_MAP.has(firstClean)) {
		idx++;
	}
	const rest = body.trim().slice(idx === 0 ? 0 : tokens[0].length).replace(/^[\s,]+/, '');
	if (!rest) return null;

	// uuuu sep MMMM/MMM sep d(st|nd|rd|th)
	let m = /^([+-]?\d{1,9})[-/. ,]+([A-Za-z]+)[-/. ,]+(\d{1,2})(?:st|nd|rd|th)?$/i.exec(rest);
	if (m && MONTH_MAP.has(m[2].toLowerCase())) {
		const year = Number(m[1]);
		const month = MONTH_MAP.get(m[2].toLowerCase());
		const day = Number(m[3]);
		return isValidCivilDate(year, month, day) ? { year, month, day } : null;
	}

	// MMMM/MMM sep d(st|nd|rd|th) [sep uuuu]
	m = /^([A-Za-z]+)[-/. ,]+(\d{1,2})(?:st|nd|rd|th)?(?:[-/. ,]+([+-]?\d{1,9}))?$/i.exec(rest);
	if (m && MONTH_MAP.has(m[1].toLowerCase())) {
		const month = MONTH_MAP.get(m[1].toLowerCase());
		const day = Number(m[2]);
		const year = m[3] !== undefined ? Number(m[3]) : 1970;
		return isValidCivilDate(year, month, day) ? { year, month, day } : null;
	}

	// d(st|nd|rd|th) sep MMMM/MMM [sep uuuu]
	m = /^(\d{1,2})(?:st|nd|rd|th)?[-/. ,]+([A-Za-z]+)(?:[-/. ,]+([+-]?\d{1,9}))?$/i.exec(rest);
	if (m && MONTH_MAP.has(m[2].toLowerCase())) {
		const day = Number(m[1]);
		const month = MONTH_MAP.get(m[2].toLowerCase());
		const year = m[3] !== undefined ? Number(m[3]) : 1970;
		return isValidCivilDate(year, month, day) ? { year, month, day } : null;
	}

	return null;
}

function resolveJapaneseEraYear(eraToken, eraYear) {
	if (eraYear < 1) return null;
	for (const era of JAPANESE_ERAS) {
		if (eraToken === era.name || eraToken === era.short) {
			return era.baseYear + eraYear;
		}
	}
	if (eraToken === '西暦' || eraToken === 'AD' || eraToken === 'CE') {
		return eraYear;
	}
	if (eraToken === '紀元前' || eraToken === 'BC' || eraToken === 'BCE') {
		return 1 - eraYear;
	}
	return null;
}

function parseDateBody(dateStr) {
	// 1. ISO Week Date: YYYY-Www-e
	let m = /^([+-]?\d{4,9})-W(\d{2})-(\d)$/.exec(dateStr);
	if (m) {
		const wy = Number(m[1]);
		const w = Number(m[2]);
		const dow = Number(m[3]);
		if (w >= 1 && w <= 53 && dow >= 1 && dow <= 7) {
			const jan4 = daysFromCivil(wy, 1, 4);
			const jan4Dow = dayOfWeekFromDays(jan4);
			const w1Mon = jan4 - BigInt(jan4Dow - 1);
			const targetDays = w1Mon + BigInt((w - 1) * 7 + (dow - 1));
			const nextJan4 = daysFromCivil(wy + 1, 1, 4);
			const nextW1Mon = nextJan4 - BigInt(dayOfWeekFromDays(nextJan4) - 1);
			if (targetDays < nextW1Mon) {
				const [year, month, day] = civilFromDays(targetDays);
				return { year, month, day };
			}
		}
		return null;
	}

	// 2. ISO Ordinal Date: YYYY-DDD
	m = /^([+-]?\d{4,9})-(\d{3})$/.exec(dateStr);
	if (m) {
		const year = Number(m[1]);
		const doy = Number(m[2]);
		const maxDoy = isLeapYear(year) ? 366 : 365;
		if (doy >= 1 && doy <= maxDoy) {
			const jan1 = daysFromCivil(year, 1, 1);
			const [yy, month, day] = civilFromDays(jan1 + BigInt(doy - 1));
			return { year: yy, month, day };
		}
		return null;
	}

	// 3. Y-M[-D], Y/M[/D], Y.M[.D]
	m = /^([+-]?\d{1,9})([-/\.])(\d{1,2})(?:\2(\d{1,2}))?$/.exec(dateStr);
	if (m) {
		const year = Number(m[1]);
		const month = Number(m[3]);
		const day = m[4] !== undefined ? Number(m[4]) : 1;
		return isValidCivilDate(year, month, day) ? { year, month, day } : null;
	}

	// 4. JP Y年[M月[D日]]
	m = /^([+-]?\d{1,9})年(?:(\d{1,2})月(?:(\d{1,2})日)?)?$/.exec(dateStr);
	if (m) {
		const year = Number(m[1]);
		const month = m[2] !== undefined ? Number(m[2]) : 1;
		const day = m[3] !== undefined ? Number(m[3]) : 1;
		return isValidCivilDate(year, month, day) ? { year, month, day } : null;
	}

	// 5. JP Era: G y年[M月[D日]] or G y[.M[.D]]
	m = /^(令和|平成|昭和|大正|明治|西暦|紀元前|[RMSHT])(\d{1,4})(?:年(?:(\d{1,2})月(?:(\d{1,2})日)?)?|(?:\.(\d{1,2})(?:\.(\d{1,2}))?)?)$/.exec(dateStr);
	if (m) {
		const eraYear = Number(m[2]);
		const year = resolveJapaneseEraYear(m[1], eraYear);
		if (year !== null) {
			const month = Number(m[3] ?? m[5] ?? 1);
			const day = Number(m[4] ?? m[6] ?? 1);
			if (isValidCivilDate(year, month, day)) {
				return { year, month, day };
			}
		}
		return null;
	}

	// 6. YMMMD / MMM d uuuu
	return parseYMMMDDate(dateStr);
}

function buildResult(year, month, day, hour, minute, second, nano, parsedZone, targetZone) {
	if (!parsedZone) {
		return ZonedDate.of(year, month, day, hour, minute, second, nano, targetZone);
	}
	const dt = ZonedDate.of(year, month, day, hour, minute, second, nano, parsedZone);
	return dt.withZoneSameInstant(targetZone);
}

export function parseDateAsZonedDateTime(val, zone = 'UTC') {
	if (!val || typeof val !== 'string' || val.length === 0) {
		return null;
	}
	if (val.length > DATE_MAX_LENGTH) {
		return null;
	}
	if (val.toLowerCase() === 'now') {
		return ZonedDate.now(zone);
	}

	let strDate = toHalfWidth(val, TYPE_ALL);

	// 1. Parse as UNIX timestamp
	const mUnix = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))$/.exec(strDate);
	if (mUnix && !/^([+-]?\d{8})$/.test(strDate)) {
		// Wait: in Java new BigDecimal(strDate) accepts plain integer YYYYMMDD? Let's check!
		// In Java DateParser.java L269: new BigDecimal("20200102") SUCCEEDS as UNIX timestamp!
	}
	if (mUnix) {
		try {
			const neg = strDate.startsWith('-');
			const unsigned = (neg || strDate.startsWith('+')) ? strDate.slice(1) : strDate;
			const dotIdx = unsigned.indexOf('.');
			let secPart = dotIdx === -1 ? BigInt(unsigned || '0') : BigInt(unsigned.slice(0, dotIdx) || '0');
			let nanoPart = 0;
			if (dotIdx !== -1) {
				const fracStr = unsigned.slice(dotIdx + 1).slice(0, 9).padEnd(9, '0');
				nanoPart = Number(fracStr);
			}
			if (neg) {
				secPart = -secPart;
				nanoPart = -nanoPart;
			}
			return ZonedDate.ofInstant(secPart, nanoPart, zone);
		} catch {
			// continue to date formats
		}
	}

	strDate = strDate.replace(/元年/g, '1年');
	strDate = strDate.replace(DATE_ZONE_SHORT_NAME_PATTERN, (shortZoneId) => {
		if (shortZoneId === 'GMT' || shortZoneId === 'UTC') {
			return 'Z';
		}
		return SHORT_ZONE_IDS[shortZoneId] ?? shortZoneId;
	});

	// Special CTime / RFC-like pattern where trailing year comes AFTER time (and optional zone):
	// e.g. "Wed Dec 16 10:37:18 2026" or "Wed Dec 16 10:37:18 Z 2026" or "Mon Jan 02 15:04:05 +09:00 2020"
	// Skip when trailing token matches timezone offset format [+-]HHMM (e.g. "+0900" in RFC 2822)
	const mTrailingYear = /^(.+?)[Tt ](\d{1,2}:\d{1,2}(?::\d{1,2}(?:[.,]\d{1,9})?)?)(?:(?:,\s*|\s+)([A-Za-z0-9_+:-]+(?:\/[A-Za-z0-9_+-]+)?(?:\[[A-Za-z0-9_/-]+\])?))?(?:,\s*|\s+)(\d{4,9})$/.exec(strDate);
	if (mTrailingYear) {
		const datePart = parseYMMMDDate(`${mTrailingYear[1]} ${mTrailingYear[4]}`);
		const timePart = parseTimeString(mTrailingYear[2]);
		if (datePart && timePart) {
			let z = mTrailingYear[3] ?? null;
			if (z && z.startsWith('[')) z = z.slice(1, -1);
			if (z === null || isValidTimeZone(z)) {
				return buildResult(datePart.year, datePart.month, datePart.day, timePart.hour, timePart.minute, timePart.second, timePart.nano, z, zone);
			}
		}
	}

	// Extract trailing zone
	const { body, zone: parsedZone } = parseZoneTail(strDate);

	// 2. ISO Basic: uuuuMMdd(T|t| )HH[mm[ss[.n]]]
	const mIsoBasic = /^([+-]?\d{4})(\d{2})(\d{2})[Tt ](\d{2})(?:(\d{2})(?:(\d{2})(?:[.,](\d{1,9}))?)?)?$/.exec(body);
	if (mIsoBasic) {
		const year = Number(mIsoBasic[1]);
		const month = Number(mIsoBasic[2]);
		const day = Number(mIsoBasic[3]);
		const tp = parseTimeParts(
			Number(mIsoBasic[4]),
			Number(mIsoBasic[5] ?? 0),
			Number(mIsoBasic[6] ?? 0),
			mIsoBasic[7],
			null,
		);
		if (isValidCivilDate(year, month, day) && tp) {
			return buildResult(year, month, day, tp.hour, tp.minute, tp.second, tp.nano, parsedZone, zone);
		}
	}

	// 3. Date + separator + Time (scan separators right-to-left so dates with spaces parse properly)
	for (let i = body.length - 1; i > 0; i--) {
		const sep = body[i];
		if (sep === 'T' || sep === 't' || sep === ' ') {
			const left = body.slice(0, i).trim();
			const right = body.slice(i + 1).trim();
			if (!left || !right) continue;
			const t = parseTimeString(right);
			if (!t) continue;
			const d = parseDateBody(left);
			if (d) {
				return buildResult(d.year, d.month, d.day, t.hour, t.minute, t.second, t.nano, parsedZone, zone);
			}
		}
	}

	// 4. Date only (including YMMMD or YYYY-MM-DD with optional zone)
	const dOnly = parseDateBody(body.trim());
	if (dOnly) {
		return buildResult(dOnly.year, dOnly.month, dOnly.day, 0, 0, 0, 0, parsedZone, zone);
	}

	// 5. Time only (defaults to 1970-01-01)
	const tOnly = parseTimeString(body.trim());
	if (tOnly) {
		return buildResult(1970, 1, 1, tOnly.hour, tOnly.minute, tOnly.second, tOnly.nano, parsedZone, zone);
	}

	return null;
}
