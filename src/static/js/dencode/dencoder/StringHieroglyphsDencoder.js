import { fromCodePoints, toCodePoints } from './DencodeUtils.js';

const ENC_MAP = new Map([
	['A', '𓄿'], ['a', '𓄿'], ['Ａ', '𓄿'], ['ａ', '𓄿'],
	['B', '𓃀'], ['b', '𓃀'], ['Ｂ', '𓃀'], ['ｂ', '𓃀'],
	['C', '𓎡'], ['c', '𓎡'], ['Ｃ', '𓎡'], ['ｃ', '𓎡'],
	['D', '𓂧'], ['d', '𓂧'], ['Ｄ', '𓂧'], ['ｄ', '𓂧'],
	['E', '𓇋'], ['e', '𓇋'], ['Ｅ', '𓇋'], ['ｅ', '𓇋'],
	['F', '𓆑'], ['f', '𓆑'], ['Ｆ', '𓆑'], ['ｆ', '𓆑'],
	['G', '𓎼'], ['g', '𓎼'], ['Ｇ', '𓎼'], ['ｇ', '𓎼'],
	['H', '𓉔'], ['h', '𓉔'], ['Ｈ', '𓉔'], ['ｈ', '𓉔'],
	['I', '𓇋'], ['i', '𓇋'], ['Ｉ', '𓇋'], ['ｉ', '𓇋'],
	['J', '𓆓'], ['j', '𓆓'], ['Ｊ', '𓆓'], ['ｊ', '𓆓'],
	['K', '𓎡'], ['k', '𓎡'], ['Ｋ', '𓎡'], ['ｋ', '𓎡'],
	['L', '𓃭'], ['l', '𓃭'], ['Ｌ', '𓃭'], ['ｌ', '𓃭'],
	['M', '𓅓'], ['m', '𓅓'], ['Ｍ', '𓅓'], ['ｍ', '𓅓'],
	['N', '𓈖'], ['n', '𓈖'], ['Ｎ', '𓈖'], ['ｎ', '𓈖'],
	['O', '𓍯'], ['o', '𓍯'], ['Ｏ', '𓍯'], ['ｏ', '𓍯'],
	['P', '𓊪'], ['p', '𓊪'], ['Ｐ', '𓊪'], ['ｐ', '𓊪'],
	['Q', '𓈎'], ['q', '𓈎'], ['Ｑ', '𓈎'], ['ｑ', '𓈎'],
	['R', '𓂋'], ['r', '𓂋'], ['Ｒ', '𓂋'], ['ｒ', '𓂋'],
	['S', '𓋴'], ['s', '𓋴'], ['Ｓ', '𓋴'], ['ｓ', '𓋴'],
	['T', '𓏏'], ['t', '𓏏'], ['Ｔ', '𓏏'], ['ｔ', '𓏏'],
	['U', '𓏲'], ['u', '𓏲'], ['Ｕ', '𓏲'], ['ｕ', '𓏲'],
	['V', '𓆑'], ['v', '𓆑'], ['Ｖ', '𓆑'], ['ｖ', '𓆑'],
	['W', '𓅱'], ['w', '𓅱'], ['Ｗ', '𓅱'], ['ｗ', '𓅱'],
	['X', '𓎡𓋴'], ['x', '𓎡𓋴'], ['Ｘ', '𓎡𓋴'], ['ｘ', '𓎡𓋴'],
	['Y', '𓇌'], ['y', '𓇌'], ['Ｙ', '𓇌'], ['ｙ', '𓇌'],
	['Z', '𓊃'], ['z', '𓊃'], ['Ｚ', '𓊃'], ['ｚ', '𓊃'],
]);

function normalizeHieroglyph(cp) {
	switch (cp) {
		case 0x133A2: return 0x133A1;
		case 0x1321A:
		case 0x1321B:
		case 0x1321C: return 0x13219;
		case 0x130BE: return 0x130C0;
		case 0x130EC: return 0x130ED;
		case 0x133E4: return 0x132AA;
		case 0x133D8: return 0x1320E;
		case 0x13362: return 0x133F2;
		case 0x1331F: return 0x1340D;
		default: return cp;
	}
}

export function encStrHieroglyphs(cond) {
	const value = cond.value();
	if (!value) return '';
	const out = [];
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		out.push(ENC_MAP.get(ch) ?? ch);
	}
	return out.join('');
}

export function decStrHieroglyphs(cond) {
	const value = cond.value();
	if (!value) return '';
	const cps = toCodePoints(value);
	const out = [];
	for (let i = 0; i < cps.length; i++) {
		const origCp = cps[i];
		const cp = normalizeHieroglyph(origCp);
		let dcp = cp;
		switch (cp) {
			case 0x1313F:
			case 0x1309D: dcp = 65; break; // A
			case 0x130C0: dcp = 66; break; // B
			case 0x130A7:
			case 0x130BD: dcp = 68; break; // D
			case 0x13191: dcp = 70; break; // F
			case 0x133BC:
			case 0x133BD:
			case 0x1317C: dcp = 71; break; // G
			case 0x13254:
			case 0x1339B: dcp = 72; break; // H
			case 0x131CB: dcp = 73; break; // I
			case 0x13193: dcp = 74; break; // J
			case 0x133A1: {
				const ncp = i + 1 < cps.length ? normalizeHieroglyph(cps[i + 1]) : -1;
				if (ncp === 0x132F4 || ncp === 0x13283) {
					i++;
					dcp = 88; // X
				} else {
					dcp = 75; // K
				}
				break;
			}
			case 0x133A2: dcp = 0x133A1; break;
			case 0x130ED: dcp = 76; break; // L
			case 0x13153:
			case 0x1341D: dcp = 77; break; // M
			case 0x13216:
			case 0x132D4: dcp = 78; break; // N
			case 0x1336F: dcp = 79; break; // O
			case 0x132AA: dcp = 80; break; // P
			case 0x1320E: {
				const ncp = i + 1 < cps.length ? normalizeHieroglyph(cps[i + 1]) : -1;
				if (ncp === 0x13283) {
					i++;
					dcp = 88; // X
				} else {
					dcp = 81; // Q
				}
				break;
			}
			case 0x1308B: dcp = 82; break; // R
			case 0x132F4:
			case 0x13219: dcp = 83; break; // S
			case 0x133CF:
			case 0x1337F: dcp = 84; break; // T
			case 0x133F2: dcp = 85; break; // U
			case 0x13171: dcp = 87; break; // W
			case 0x1340D:
			case 0x13121: dcp = 88; break; // X
			case 0x131CC:
			case 0x133ED: dcp = 89; break; // Y
			case 0x13283: dcp = 90; break; // Z
		}
		out.push(dcp);
	}
	return fromCodePoints(out);
}
