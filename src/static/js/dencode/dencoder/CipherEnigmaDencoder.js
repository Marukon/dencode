const LETTERS_26 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const UHR_A2B_POSITIONS = [
	6, 31, 4, 29, 18, 39, 16, 25, 30, 23,
	28, 1, 38, 11, 36, 37, 26, 27, 24, 21,
	14, 3, 12, 17, 2, 7, 0, 33, 10, 35,
	8, 5, 22, 19, 20, 13, 34, 15, 32, 9,
];
const UHR_B2A_POSITIONS = (() => {
	const vk = new Array(UHR_A2B_POSITIONS.length);
	for (let i = 0; i < UHR_A2B_POSITIONS.length; i++) {
		vk[UHR_A2B_POSITIONS[i]] = i;
	}
	return vk;
})();
const UHR_PAIR_A_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const UHR_PAIR_B_INDEXES = [6, 0, 7, 5, 1, 8, 4, 2, 9, 3];

function normalizeZeroToBase(n, offset, base) {
	if (n === -1) return -1;
	n = (n + offset) % base;
	if (n < 0) n += base;
	return n;
}

function normalizeOneToBase(n, offset, base) {
	if (n === -1) return -1;
	n = (n + offset) % base;
	if (n <= 0) n += base;
	return n;
}

function parsePairs(pairsStr) {
	if (pairsStr == null) return null;
	if (pairsStr.trim() === '') return [];
	const parts = pairsStr.trim().split(/\s+/);
	const list = [];
	for (const p of parts) {
		if (p.length !== 2) {
			throw new Error(`Unsupported wiring pair: ${p}`);
		}
		list.push([p[0], p[1]]);
	}
	return list;
}

function pairsToWiring(letters, wiringPairs) {
	const wiring = letters.split('');
	for (const [l1, l2] of wiringPairs) {
		let idx1 = -1;
		let idx2 = -1;
		for (let i = 0; i < letters.length; i++) {
			const letter = letters[i];
			if (idx1 === -1 && letter === l1) idx1 = i;
			else if (idx2 === -1 && letter === l2) idx2 = i;
			if (idx1 !== -1 && idx2 !== -1) break;
		}
		if (idx1 === -1 || idx2 === -1) {
			throw new Error(`Unsupported wiring pair: ${l1}${l2}`);
		}
		wiring[idx1] = l2;
		wiring[idx2] = l1;
	}
	return wiring.join('');
}

function pairsToWiringUhr(letters, wiringPairs, uhrSetting) {
	if (wiringPairs.length !== UHR_PAIR_A_INDEXES.length) {
		throw new Error('Uhr requires 10 wiring pairs');
	}
	if (uhrSetting < 0 || uhrSetting >= UHR_A2B_POSITIONS.length) {
		throw new Error(`Invalid uhr setting: ${uhrSetting}`);
	}
	const wiring = letters.split('');
	for (let pairIdx = 0; pairIdx < wiringPairs.length; pairIdx++) {
		const pairA = wiringPairs[UHR_PAIR_A_INDEXES[pairIdx]];
		const pairB = wiringPairs[UHR_PAIR_B_INDEXES[pairIdx]];
		const letterA = pairA[0];
		const letterB = pairB[1];

		const pos = normalizeZeroToBase(pairIdx * 4, uhrSetting, UHR_A2B_POSITIONS.length);
		const pos2B = normalizeZeroToBase(UHR_A2B_POSITIONS[pos], -2 - uhrSetting, UHR_A2B_POSITIONS.length);
		const pos2A = normalizeZeroToBase(UHR_B2A_POSITIONS[pos], -2 - uhrSetting, UHR_A2B_POSITIONS.length);

		const letter2B = wiringPairs[UHR_PAIR_B_INDEXES[Math.floor(pos2B / 4)]][1];
		const letter2A = wiringPairs[UHR_PAIR_A_INDEXES[Math.floor(pos2A / 4)]][0];

		let idxA = -1;
		let idxB = -1;
		for (let i = 0; i < letters.length; i++) {
			const ch = letters[i];
			if (idxA === -1 && ch === letterA) idxA = i;
			else if (idxB === -1 && ch === letterB) idxB = i;
			if (idxA !== -1 && idxB !== -1) break;
		}
		if (idxA === -1 || idxB === -1) {
			throw new Error('Unsupported Uhr letter');
		}
		wiring[idxA] = letter2B;
		wiring[idxB] = letter2A;
	}
	return wiring.join('');
}

class Scrambler {
	constructor(name, letters, wiring, turnovers = null, ringSetting = 1) {
		if (!wiring || letters.length !== wiring.length) {
			throw new Error(`Invalid wiring for ${name}`);
		}
		this.name = name;
		this.letters = letters;
		this.wiring = wiring;
		this.turnovers = turnovers == null ? '' : turnovers;
		this.turnable = turnovers != null;
		this.ringSetting = ringSetting;

		const len = letters.length;
		this.forwardMapping = new Int32Array(len);
		this.backwardMapping = new Int32Array(len);
		for (let wi = 0; wi < len; wi++) {
			const wc = wiring[wi];
			let li = letters.indexOf(wc);
			if (li === -1) {
				throw new Error(`Invalid wiring letter: ${wc}`);
			}
			if (wc === '-' && li === wi) {
				li = letters.indexOf(wc, li + 1);
			}
			if (li === -1) {
				throw new Error(`Invalid wiring letter: ${wc}`);
			}
			this.forwardMapping[wi] = li;
			this.backwardMapping[li] = wi;
		}
	}

	size() {
		return this.letters.length;
	}

	withRing(ringSetting) {
		if (ringSetting <= 0 || ringSetting > this.size()) {
			throw new Error(`Ring setting out of range: ${ringSetting}`);
		}
		const clone = Object.create(Object.getPrototypeOf(this));
		Object.assign(clone, this);
		clone.ringSetting = ringSetting;
		return clone;
	}

	isTurnable() {
		return this.turnable;
	}

	isTurnoverPosition(letterNumber) {
		const ch = this.letters[letterNumber - 1];
		return this.turnovers.indexOf(ch) !== -1;
	}

	scrambleForward(number) {
		const wiringOffset = -(this.ringSetting - 1);
		if (number <= 0 || number > this.size()) return -1;
		let n = normalizeOneToBase(number, wiringOffset, this.size());
		let scrambled = this.forwardMapping[n - 1] + 1;
		return normalizeOneToBase(scrambled, -wiringOffset, this.size());
	}

	scrambleBackward(number) {
		const wiringOffset = -(this.ringSetting - 1);
		if (number <= 0 || number > this.size()) return -1;
		let n = normalizeOneToBase(number, wiringOffset, this.size());
		let scrambled = this.backwardMapping[n - 1] + 1;
		return normalizeOneToBase(scrambled, -wiringOffset, this.size());
	}
}

class ScramblerChain {
	constructor(scrambler, position, next) {
		if (!scrambler || position < 1 || position > scrambler.size()) {
			throw new Error(`Invalid chain position: ${position}`);
		}
		this.scrambler = scrambler;
		this.position = position;
		this.next = next;
	}

	turn(turnoverMechanism, forceTurn = true) {
		if (this.scrambler.isTurnable()) {
			let doTurn = forceTurn;
			if (turnoverMechanism === 'COG_WHEEL') {
				if (this.scrambler.isTurnoverPosition(this.position)) {
					doTurn = true;
					if (this.next) {
						this.next.turn(turnoverMechanism, true);
					}
				}
			} else {
				if ((this.next === null || (this.next !== null && this.next.scrambler.isTurnable()))
					&& this.scrambler.isTurnoverPosition(this.position)) {
					doTurn = true;
					if (this.next) {
						this.next.turn(turnoverMechanism, true);
					}
				} else if (this.next) {
					this.next.turn(turnoverMechanism, false);
				}
			}
			if (doTurn) {
				this.position = normalizeOneToBase(this.position, 1, this.scrambler.size());
			}
		} else if (this.next) {
			this.next.turn(turnoverMechanism, forceTurn);
		}
	}

	scramble(number) {
		if (number === -1) return -1;
		const offset = this.position - 1;
		const size = this.scrambler.size();
		let numFw = normalizeOneToBase(number, offset, size);
		numFw = this.scrambler.scrambleForward(numFw);
		numFw = normalizeOneToBase(numFw, -offset, size);

		if (this.next === null) {
			return numFw;
		}
		const numBwFrom = this.next.scramble(numFw);
		let numBw = normalizeOneToBase(numBwFrom, offset, size);
		numBw = this.scrambler.scrambleBackward(numBw);
		return normalizeOneToBase(numBw, -offset, size);
	}
}

function makeRotor(name, wiring, turnovers = null) {
	return new Scrambler(name, LETTERS_26, wiring, turnovers, 1);
}

function makeReflector(name, wiring, turnovers = null) {
	return new Scrambler(name, LETTERS_26, wiring, turnovers, 1);
}

function makeEntryWheel(wiring) {
	return new Scrambler('ETW', LETTERS_26, wiring, null, 1);
}

function createUkwD(wiringPairsStr) {
	const letters = 'A-ZXWVUTSRQPON-MLKIHGFEDCB';
	const pairs = parsePairs(wiringPairsStr.toUpperCase());
	pairs.push(['-', '-']);
	return new Scrambler('UKW-D', letters, pairsToWiring(letters, pairs), null, 1);
}

const ETW_ABC = makeEntryWheel('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
const ETW_QWERTZ = makeEntryWheel('JWULCMNOHPQZYXIRADKEGVBTSF');
const ETW_T = makeEntryWheel('ILXRZTKGJYAMWVDUFCPQEONSHB');

const STD_I = makeRotor('I', 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q');
const STD_II = makeRotor('II', 'AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E');
const STD_III = makeRotor('III', 'BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V');
const STD_IV = makeRotor('IV', 'ESOVPZJAYQUIRHXLNFTGKDCMWB', 'J');
const STD_V = makeRotor('V', 'VZBRGITYUPSDNHLXAWMJQOFECK', 'Z');
const STD_VI = makeRotor('VI', 'JPGVOUMFYQBENHZRDKASXLICTW', 'ZM');
const STD_VII = makeRotor('VII', 'NZJHGRCXMYSWBOUFAIVLPEKQDT', 'ZM');
const STD_VIII = makeRotor('VIII', 'FKQHTLXOCBJSPDZRAMEWNIUYGV', 'ZM');

const COMM_I = makeRotor('I', 'LPGSZMHAEOQKVXRFYBUTNICJDW', 'Y');
const COMM_II = makeRotor('II', 'SLVGBTFXJQOHEWIRZYAMKPCNDU', 'E');
const COMM_III = makeRotor('III', 'CJGDPSHKTURAWZXFMYNQOBVLIE', 'N');
const COMM_UKW = makeReflector('UKW', 'IMETCGFRAYSQBZXWLHKDVUPOJN');

const G_I = makeRotor('I', 'LPGSZMHAEOQKVXRFYBUTNICJDW', 'SUVWZABCEFGIKLOPQ');
const G_II = makeRotor('II', 'SLVGBTFXJQOHEWIRZYAMKPCNDU', 'STVYZACDFGHKMNQ');
const G_III = makeRotor('III', 'CJGDPSHKTURAWZXFMYNQOBVLIE', 'UWXAEFHKMNR');
const G_UKW = makeReflector('UKW', 'IMETCGFRAYSQBZXWLHKDVUPOJN', '');

const UKW_A = makeReflector('UKW-A', 'EJMZALYXVBWFCRQUONTSPIKHGD');
const UKW_B = makeReflector('UKW-B', 'YRUHQSLDPXNGOKMIEBFZCWVJAT');
const UKW_C = makeReflector('UKW-C', 'FVPJIAOYEDRZXWGCTKUQSBNMHL');

const MACHINE_SPECS = {
	'I': {
		etw: ETW_ABC,
		rotors: { I: STD_I, II: STD_II, III: STD_III, IV: STD_IV, V: STD_V },
		fourthRotors: {},
		reflectors: { 'UKW-A': UKW_A, 'UKW-B': UKW_B, 'UKW-C': UKW_C },
		turnover: 'REGULAR',
		plugboard: true,
		uhr: true,
		ukwd: true,
		settableReflector: false,
	},
	'M3': {
		etw: ETW_ABC,
		rotors: { I: STD_I, II: STD_II, III: STD_III, IV: STD_IV, V: STD_V, VI: STD_VI, VII: STD_VII, VIII: STD_VIII },
		fourthRotors: {},
		reflectors: { 'UKW-B': UKW_B, 'UKW-C': UKW_C },
		turnover: 'REGULAR',
		plugboard: true,
		uhr: false,
		ukwd: false,
		settableReflector: false,
	},
	'M4': {
		etw: ETW_ABC,
		rotors: { I: STD_I, II: STD_II, III: STD_III, IV: STD_IV, V: STD_V, VI: STD_VI, VII: STD_VII, VIII: STD_VIII },
		fourthRotors: {
			Beta: makeRotor('Beta', 'LEYJVCNIXWPBQMDRTAKZGFUHOS', null),
			Gamma: makeRotor('Gamma', 'FSOKANUERHMBTIYCWLQPZXVGJD', null),
		},
		reflectors: {
			'UKW-B': makeReflector('UKW-B', 'ENKQAUYWJICOPBLMDXZVFTHRGS'),
			'UKW-C': makeReflector('UKW-C', 'RDOBJNTKVEHMLFCWZAXGYIPSUQ'),
		},
		turnover: 'REGULAR',
		plugboard: true,
		uhr: false,
		ukwd: true,
		settableReflector: false,
	},
	'Norway': {
		etw: ETW_ABC,
		rotors: {
			I: makeRotor('I', 'WTOKASUYVRBXJHQCPZEFMDINLG', 'Q'),
			II: makeRotor('II', 'GJLPUBSWEMCTQVHXAOFZDRKYNI', 'E'),
			III: makeRotor('III', 'JWFMHNBPUSDYTIXVZGRQLAOEKC', 'V'),
			IV: makeRotor('IV', 'FGZJMVXEPBWSHQTLIUDYKCNRAO', 'J'),
			V: makeRotor('V', 'HEJXQOTZBVFDASCILWPGYNMURK', 'Z'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'MOWJYPUXNDSRAIBFVLKZGQCHET') },
		turnover: 'REGULAR',
		plugboard: true,
		uhr: false,
		ukwd: false,
		settableReflector: false,
	},
	'Sonder': {
		etw: ETW_ABC,
		rotors: {
			I: makeRotor('I', 'VEOSIRZUJDQCKGWYPNXAFLTHMB', 'Q'),
			II: makeRotor('II', 'UEMOATQLSHPKCYFWJZBGVXINDR', 'E'),
			III: makeRotor('III', 'TZHXMBSIPNURJFDKEQVCWGLAOY', 'V'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'CIAGSNDRBYTPZFULVHEKOQXWJM') },
		turnover: 'REGULAR',
		plugboard: true,
		uhr: false,
		ukwd: false,
		settableReflector: false,
	},
	'G': {
		etw: ETW_QWERTZ,
		rotors: { I: G_I, II: G_II, III: G_III },
		fourthRotors: {},
		reflectors: { UKW: G_UKW },
		turnover: 'COG_WHEEL',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'G-312': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'DMTWSILRUYQNKFEJCAZBPGXOHV', 'SUVWZABCEFGIKLOPQ'),
			II: makeRotor('II', 'HQZGPJTMOBLNCIFDYAWVEUSRKX', 'STVYZACDFGHKMNQ'),
			III: makeRotor('III', 'UQNTLSZFMREHDPXKIBVYGJCWOA', 'UWXAEFHKMNR'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'RULQMZJSYGOCETKWDAHNBXPVIF', '') },
		turnover: 'COG_WHEEL',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'G-260': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'RCSPBLKQAUMHWYTIFZVGOJNEXD', 'SUVWZABCEFGIKLOPQ'),
			II: makeRotor('II', 'WCMIBVPJXAROSGNDLZKEYHUFQT', 'STVYZACDFGHKMNQ'),
			III: makeRotor('III', 'FVDHZELSQMAXOKYIWPGCBUJTNR', 'UWXAEFHKMNR'),
		},
		fourthRotors: {},
		reflectors: { UKW: G_UKW },
		turnover: 'COG_WHEEL',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'G-111': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'WLRHBQUNDKJCZSEXOTMAGYFPVI', 'SUVWZABCEFGIKLOPQ'),
			II: makeRotor('II', 'TFJQAZWMHLCUIXRDYGOEVBNSKP', 'STVYZACDFGHKMNQ'),
			V: makeRotor('V', 'QTPIXWVDFRMUSLJOHCANEZKYBG', 'SWZFHMQ'),
		},
		fourthRotors: {},
		reflectors: { UKW: G_UKW },
		turnover: 'COG_WHEEL',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'D': {
		etw: ETW_QWERTZ,
		rotors: { I: COMM_I, II: COMM_II, III: COMM_III },
		fourthRotors: {},
		reflectors: { UKW: COMM_UKW },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'K': {
		etw: ETW_QWERTZ,
		rotors: { I: COMM_I, II: COMM_II, III: COMM_III },
		fourthRotors: {},
		reflectors: { UKW: COMM_UKW },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'KD': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'VEZIOJCXKYDUNTWAPLQGBHSFMR', 'SUYAEHLNQ'),
			II: makeRotor('II', 'HGRBSJZETDLVPMQYCXAOKINFUW', 'SUYAEHLNQ'),
			III: makeRotor('III', 'NWLHXGRBYOJSAZDVTPKFQMEUIC', 'SUYAEHLNQ'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'KOTVPNLMJIAGHFBEWYXCZDQSRU') },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: true,
		settableReflector: false,
	},
	'Swiss-K': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'PEZUOHXSCVFMTBGLRINQJWAYDK', 'Y'),
			II: makeRotor('II', 'ZOUESYDKFWPCIQXHMVBLGNJRAT', 'E'),
			III: makeRotor('III', 'EHRVXGAOBQUSIMZFLYNWKTPDJC', 'N'),
		},
		fourthRotors: {},
		reflectors: { UKW: COMM_UKW },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'Railway': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'JGDQOXUSCAMIFRVTPNEWKBLZYH', 'N'),
			II: makeRotor('II', 'NTZPSFBOKMWRCJDIVLAEYUXHGQ', 'E'),
			III: makeRotor('III', 'JVIUBHTCDYAKEQZPOSGXNRMWFL', 'Y'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'QYHOGNECVPUZTFDJAXWMKISRBL') },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'T': {
		etw: ETW_T,
		rotors: {
			I: makeRotor('I', 'KPTYUELOCVGRFQDANJMBSWHZXI', 'WZEKQ'),
			II: makeRotor('II', 'UPHZLWEQMTDJXCAKSOIGVBYFNR', 'WZFLR'),
			III: makeRotor('III', 'QUDLYRFEKONVZAXWHMGPJBSICT', 'WZEKQ'),
			IV: makeRotor('IV', 'CIWTBKXNRESPFLYDAGVHQUOJZM', 'WZFLR'),
			V: makeRotor('V', 'UAXGISNJBVERDYLFZWTPCKOHMQ', 'YCFKR'),
			VI: makeRotor('VI', 'XFUZGALVHCNYSEWQTDMRBKPIOJ', 'XEIMQ'),
			VII: makeRotor('VII', 'BJVFTXPLNAYOZIKWGDQERUCHSM', 'YCFKR'),
			VIII: makeRotor('VIII', 'YMTPNZHWKODAJXELUQVGCBISFR', 'XEIMQ'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'GEKPBTAUMOCNILJDXZYFHWVQSR') },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'Spanish-D': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'CIAHFQOYBXNUWJLVGEMSZKPDTR', 'Y'),
			II: makeRotor('II', 'KEDXVBSQHNCZTRUFLOAYWIPMJG', 'E'),
			III: makeRotor('III', 'NUJPHWFMGDOBAVZQTXECLKYSIR', 'N'),
		},
		fourthRotors: {},
		reflectors: { UKW: COMM_UKW },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'Spanish-F': {
		etw: ETW_QWERTZ,
		rotors: {
			I: makeRotor('I', 'HFOTWPDURMCGXJLQEIVZSKBNAY', 'Y'),
			II: makeRotor('II', 'MUHTASIPJYNCVKLOXFDZEGQBWR', 'E'),
			III: makeRotor('III', 'DKWOJVUNGLFTZCSYIBEARHXQPM', 'N'),
		},
		fourthRotors: {},
		reflectors: { UKW: COMM_UKW },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'Spanish-Delta': {
		etw: ETW_ABC,
		rotors: {
			I: makeRotor('I', 'CVFWJOBXANQTDZUMEYRPSKGILH', 'Q'),
			II: makeRotor('II', 'XJGURHZMYDLATWKSEPNCQFOIBV', 'E'),
			III: makeRotor('III', 'SYIGXELDUKBVOAWTZHQNFCRMJP', 'V'),
			IV: makeRotor('IV', 'HKTZDSRFWPCQJIYXNVMUGELAOB', 'J'),
			V: makeRotor('V', 'WMGRKEJUAZFTOXINDYBQVHLCPS', 'Z'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'DONAJUXTQELKSCBZIVMHFRYGWP') },
		turnover: 'REGULAR',
		plugboard: false,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
	'Spanish-S': {
		etw: ETW_ABC,
		rotors: {
			I: makeRotor('I', 'OCHQZMJPFIWEXTYLGVBKDNURAS', 'Q'),
			II: makeRotor('II', 'HWBEOSZFQMTXRKIGVJYPUCLNAD', 'E'),
			III: makeRotor('III', 'XTKFJRMLGYVQWUBIEHANPDSOZC', 'V'),
			IV: makeRotor('IV', 'IGTCNQWJMHXFEZVSYBLPROKDAU', 'J'),
			V: makeRotor('V', 'NXEKUZMQLVCTIRJYHSDGAFBPWO', 'Z'),
		},
		fourthRotors: {},
		reflectors: { UKW: makeReflector('UKW', 'YIOGTXDKBSHVWRCQPNJEZLMFAU') },
		turnover: 'REGULAR',
		plugboard: true,
		uhr: false,
		ukwd: false,
		settableReflector: true,
	},
};

function dencCipherEnigma(
	val,
	machine,
	reflector, reflectorRing, reflectorPosition,
	rotor4, rotor4Ring, rotor4Position,
	rotor3, rotor3Ring, rotor3Position,
	rotor2, rotor2Ring, rotor2Position,
	rotor1, rotor1Ring, rotor1Position,
	plugboard,
	uhr,
	ukwd,
) {
	if (!val) return val;
	if (!machine) return '';

	const spec = MACHINE_SPECS[machine];
	if (!spec) return '';

	try {
		let refScrambler;
		let refPos = 1;
		if (reflector === 'UKW-D') {
			if (!spec.ukwd) return '';
			refScrambler = createUkwD(ukwd);
		} else {
			const baseRef = spec.reflectors[reflector];
			if (!baseRef) return '';
			if (spec.settableReflector) {
				refScrambler = baseRef.withRing(reflectorRing);
				refPos = reflectorPosition;
			} else {
				refScrambler = baseRef;
			}
		}

		const rotorList = [];
		const r1 = spec.rotors[rotor1];
		const r2 = spec.rotors[rotor2];
		const r3 = spec.rotors[rotor3];
		if (!r1 || !r2 || !r3) return '';
		rotorList.push({ scrambler: r1.withRing(rotor1Ring), pos: rotor1Position });
		rotorList.push({ scrambler: r2.withRing(rotor2Ring), pos: rotor2Position });
		rotorList.push({ scrambler: r3.withRing(rotor3Ring), pos: rotor3Position });

		const hasFourth = Object.keys(spec.fourthRotors).length > 0;
		if (hasFourth && reflector !== 'UKW-D') {
			const r4 = spec.fourthRotors[rotor4] ?? spec.rotors[rotor4];
			if (!r4) return '';
			rotorList.push({ scrambler: r4.withRing(rotor4Ring), pos: rotor4Position });
		}

		let plugScrambler = null;
		if (spec.plugboard) {
			const pairs = parsePairs(plugboard.toUpperCase());
			if (spec.uhr && pairs.length === 10) {
				plugScrambler = new Scrambler('Plugboard', LETTERS_26, pairsToWiringUhr(LETTERS_26, pairs, uhr), null, 1);
			} else {
				plugScrambler = new Scrambler('Plugboard', LETTERS_26, pairsToWiring(LETTERS_26, pairs), null, 1);
			}
		}

		let chain = new ScramblerChain(refScrambler, refPos, null);
		for (let i = rotorList.length - 1; i >= 0; i--) {
			chain = new ScramblerChain(rotorList[i].scrambler, rotorList[i].pos, chain);
		}
		chain = new ScramblerChain(spec.etw, 1, chain);
		if (plugScrambler) {
			chain = new ScramblerChain(plugScrambler, 1, chain);
		}

		const out = [];
		for (let i = 0; i < val.length; i++) {
			const letter = val[i];
			const upper = letter.toUpperCase();
			const idx = LETTERS_26.indexOf(upper);
			if (idx === -1) {
				out.push(letter);
				continue;
			}
			chain.turn(spec.turnover);
			const num = chain.scramble(idx + 1);
			let scrambled = LETTERS_26[num - 1];
			if (letter !== upper) {
				scrambled = scrambled.toLowerCase();
			}
			out.push(scrambled);
		}
		return out.join('');
	} catch {
		return '';
	}
}

function runEnigma(cond) {
	return dencCipherEnigma(
		cond.value(),
		cond.option('cipher.enigma.machine', 'I'),
		cond.option('cipher.enigma.reflector', 'UKW-A'),
		cond.optionAsInt('cipher.enigma.reflector-ring', 1),
		cond.optionAsInt('cipher.enigma.reflector-position', 1),
		cond.option('cipher.enigma.rotor4', 'Beta'),
		cond.optionAsInt('cipher.enigma.rotor4-ring', 1),
		cond.optionAsInt('cipher.enigma.rotor4-position', 1),
		cond.option('cipher.enigma.rotor3', 'III'),
		cond.optionAsInt('cipher.enigma.rotor3-ring', 1),
		cond.optionAsInt('cipher.enigma.rotor3-position', 1),
		cond.option('cipher.enigma.rotor2', 'II'),
		cond.optionAsInt('cipher.enigma.rotor2-ring', 1),
		cond.optionAsInt('cipher.enigma.rotor2-position', 1),
		cond.option('cipher.enigma.rotor1', 'I'),
		cond.optionAsInt('cipher.enigma.rotor1-ring', 1),
		cond.optionAsInt('cipher.enigma.rotor1-position', 1),
		cond.option('cipher.enigma.plugboard', ''),
		cond.optionAsInt('cipher.enigma.uhr', 0),
		cond.option('cipher.enigma.ukwd', ''),
	);
}

export function encCipherEnigma(cond) { return runEnigma(cond); }
export function decCipherEnigma(cond) { return runEnigma(cond); }
