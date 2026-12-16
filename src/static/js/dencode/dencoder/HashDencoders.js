import { binaryToHexString, encHash } from './DencodeUtils.js';

// RFC 1319 PI S-table for MD2
const MD2_S = new Uint8Array([
	41, 46, 67, 201, 162, 216, 124, 1, 61, 54, 84, 161, 236, 240, 6, 19,
	98, 167, 5, 243, 192, 199, 115, 140, 152, 147, 43, 217, 188, 76, 130, 202,
	30, 155, 87, 60, 253, 212, 224, 22, 103, 66, 111, 24, 138, 23, 229, 18,
	190, 78, 196, 214, 218, 158, 222, 73, 160, 251, 245, 142, 187, 47, 238, 122,
	169, 104, 121, 145, 21, 178, 7, 63, 148, 194, 16, 137, 11, 34, 95, 33,
	128, 127, 93, 154, 90, 144, 50, 39, 53, 62, 204, 231, 191, 247, 151, 3,
	255, 25, 48, 179, 72, 165, 181, 209, 215, 94, 146, 42, 172, 86, 170, 198,
	79, 184, 56, 210, 150, 164, 125, 182, 118, 252, 107, 226, 156, 116, 4, 241,
	69, 157, 112, 89, 100, 113, 135, 32, 134, 91, 207, 101, 230, 45, 168, 2,
	27, 96, 37, 173, 174, 176, 185, 246, 28, 70, 97, 105, 52, 64, 126, 15,
	85, 71, 163, 35, 221, 81, 175, 58, 195, 92, 249, 206, 186, 197, 234, 38,
	44, 83, 13, 110, 133, 40, 132, 9, 211, 223, 205, 244, 65, 129, 77, 82,
	106, 220, 55, 200, 108, 193, 171, 250, 36, 225, 123, 8, 12, 189, 177, 74,
	120, 136, 149, 139, 227, 99, 232, 109, 233, 203, 213, 254, 59, 0, 29, 57,
	242, 239, 183, 14, 102, 88, 208, 228, 166, 119, 114, 248, 235, 117, 75, 10,
	49, 68, 80, 180, 143, 237, 31, 26, 219, 153, 141, 51, 159, 17, 131, 20,
]);

function md2Bytes(input) {
	const padLen = 16 - (input.length % 16);
	const padded = new Uint8Array(input.length + padLen + 16);
	padded.set(input, 0);
	padded.fill(padLen, input.length, input.length + padLen);

	const checksum = new Uint8Array(16);
	let L = 0;
	for (let i = 0; i < input.length + padLen; i += 16) {
		for (let j = 0; j < 16; j++) {
			const c = padded[i + j];
			checksum[j] ^= MD2_S[c ^ L];
			L = checksum[j];
		}
	}
	padded.set(checksum, input.length + padLen);

	const X = new Uint8Array(48);
	for (let i = 0; i < padded.length; i += 16) {
		for (let j = 0; j < 16; j++) {
			X[16 + j] = padded[i + j];
			X[32 + j] = X[16 + j] ^ X[j];
		}
		let t = 0;
		for (let j = 0; j < 18; j++) {
			for (let k = 0; k < 48; k++) {
				t = X[k] ^ MD2_S[t];
				X[k] = t;
			}
			t = (t + j) & 0xff;
		}
	}
	return X.slice(0, 16);
}

const CRC32_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let i = 0; i < 256; i++) {
		let c = i;
		for (let j = 0; j < 8; j++) {
			c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
		}
		table[i] = c >>> 0;
	}
	return table;
})();

const SHA3_FUNCTIONS = ['SHA3-224', 'SHA3-256', 'SHA3-384', 'SHA3-512'];

export function encHashMd2(cond) {
	return binaryToHexString(md2Bytes(cond.valueAsBinary()), false);
}

export function encHashMd5(cond) {
	return encHash(cond.valueAsBinary(), 'MD5');
}

export function encHashSha1(cond) {
	return encHash(cond.valueAsBinary(), 'SHA-1');
}

export function encHashSha256(cond) {
	return encHash(cond.valueAsBinary(), 'SHA-256');
}

export function encHashSha384(cond) {
	return encHash(cond.valueAsBinary(), 'SHA-384');
}

export function encHashSha512(cond) {
	return encHash(cond.valueAsBinary(), 'SHA-512');
}

export function encHashSha3(cond) {
	const opt = cond.option('hash.sha3.function', 'SHA3-256');
	const fn = SHA3_FUNCTIONS.includes(opt) ? opt : 'SHA3-256';
	return encHash(cond.valueAsBinary(), fn);
}

export function encHashCrc32(cond) {
	const bin = cond.valueAsBinary();
	let crc = 0xffffffff;
	for (let i = 0; i < bin.length; i++) {
		crc = CRC32_TABLE[(crc ^ bin[i]) & 0xff] ^ (crc >>> 8);
	}
	return ((crc ^ 0xffffffff) >>> 0).toString(16);
}
