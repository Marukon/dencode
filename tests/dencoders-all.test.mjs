import assert from 'node:assert/strict';
import test from 'node:test';
import { DencodeCondition } from '../src/static/js/dencode/model/DencodeCondition.js';
import { dencode, dencodeRequest } from '../src/static/js/dencode/DencodeMapper.js';
import {
	encStrBin, decStrBin,
	encStrHex, decStrHex,
	encStrUrlEncoding, decStrUrlEncoding,
	encStrPunycode, decStrPunycode,
	encStrBase32, decStrBase32,
	encStrBase45, decStrBase45,
	encStrBase64, decStrBase64,
	encStrAscii85, decStrAscii85,
	encStrQuotedPrintable, decStrQuotedPrintable,
	encStrLiteral, decStrLiteral,
	encStrUnicodeNFC, decStrUnicodeNFC,
	encStrUnicodeNFKC, decStrUnicodeNFKC,
	encStrUnicodeStyledText,
	encStrHalfWidth, encStrFullWidth,
	encStrJapaneseKana,
	encStrUpperCase, encStrLowerCase, encStrSwapCase, encStrCapitalize, encStrAlternatingCaps,
	encStrUpperCamelCase, encStrLowerCamelCase,
	encStrUpperSnakeCase, encStrLowerSnakeCase,
	encStrUpperKebabCase, encStrLowerKebabCase,
	encStrReverse, encStrLineSort, encStrLineUnique,
} from '../src/static/js/dencode/dencoder/StringBasicDencoders.js';
import { encStrHtmlEscape, decStrHtmlEscape } from '../src/static/js/dencode/dencoder/StringHtmlEscapeDencoder.js';
import { ensureUnicodeEscapeDependencies, encStrUnicodeEscape, decStrUnicodeEscape } from '../src/static/js/dencode/dencoder/StringUnicodeEscapeDencoder.js';
import { encStrMorseCode, decStrMorseCode } from '../src/static/js/dencode/dencoder/StringMorseCodeDencoder.js';
import { encStrBraille, decStrBraille } from '../src/static/js/dencode/dencoder/StringBrailleDencoder.js';
import { encStrHieroglyphs, decStrHieroglyphs } from '../src/static/js/dencode/dencoder/StringHieroglyphsDencoder.js';
import {
	encNumDec, decNumDec,
	encNumBin, decNumBin,
	encNumOct, decNumOct,
	encNumHex, decNumHex,
	encNumNAry, decNumNAry,
	encNumFraction,
	encNumEnglish, decNumEnglish,
	encNumJapanese, decNumJapanese,
	encNumRoman, decNumRoman,
} from '../src/static/js/dencode/dencoder/NumberDencoders.js';
import {
	encDateUnixTime,
	encDateW3CDTF,
	encDateISO8601,
	encDateISO8601Ext,
	encDateISO8601Week,
	encDateISO8601Ordinal,
	encDateRFC2822,
	encDateCTime,
	encDateJapaneseEra,
} from '../src/static/js/dencode/dencoder/DateDencoders.js';
import {
	encCipherCaesar, decCipherCaesar,
	encCipherROT13, decCipherROT13,
	encCipherROT18, decCipherROT18,
	encCipherROT47, decCipherROT47,
	encCipherAtbash,
	encCipherAffine, decCipherAffine,
	encCipherVigenere, decCipherVigenere,
	encCipherPlayfair, decCipherPlayfair,
	encCipherBaconian, decCipherBaconian,
	encCipherJisKeyboard,
	encCipherScytale, decCipherScytale,
	encCipherRailFence, decCipherRailFence,
} from '../src/static/js/dencode/dencoder/CipherDencoders.js';
import { encCipherEnigma, decCipherEnigma } from '../src/static/js/dencode/dencoder/CipherEnigmaDencoder.js';
import {
	encHashMd2, encHashMd5,
	encHashSha1, encHashSha256, encHashSha384, encHashSha512,
	encHashSha3, encHashCrc32,
} from '../src/static/js/dencode/dencoder/HashDencoders.js';

function c(value, { oe = 'UTF-8', nl = '\n', tz = 'UTC', options = {} } = {}) {
	return new DencodeCondition(value, oe, nl, tz, options);
}

test('String bin, hex, url-encoding, punycode, base32, base64, ascii85, quoted-printable, literal', () => {
	assert.equal(encStrBin(c('A', { options: { 'string.bin.separator-each': '8b' } })), '01000001');
	assert.equal(decStrBin(c('01000001')), 'A');

	assert.equal(encStrHex(c('AB', { options: { 'string.hex.separator-each': '1B', 'string.hex.case': 'upper' } })), '41 42');
	assert.equal(decStrHex(c('41 42')), 'AB');

	assert.equal(encStrUrlEncoding(c('a b&中')), 'a%20b%26%E4%B8%AD');
	assert.equal(encStrUrlEncoding(c('a b', { options: { 'string.url-encoding.space': 'form' } })), 'a+b');
	assert.equal(decStrUrlEncoding(c('a+b%26%E4%B8%AD')), 'a b&中');

	assert.equal(encStrPunycode(c('日本語.jp')), 'xn--wgv71a119e.jp');
	assert.equal(decStrPunycode(c('xn--wgv71a119e.jp')), '日本語.jp');

	assert.equal(encStrBase32(c('foobar')), 'MZXW6YTBOI======');
	assert.equal(decStrBase32(c('MZXW6YTBOI======')), 'foobar');

	assert.equal(encStrBase64(c('😀')), '8J+YgA==');
	assert.equal(decStrBase64(c('77u_Pj4-')), '\uFEFF>>>');

	assert.equal(encStrAscii85(c('Hello!!', { options: { 'string.ascii85.variant': 'adobe' } })), '<~87cURD]p8~>');
	assert.equal(decStrAscii85(c('<~87cURD]p8~>')), 'Hello!!');
	assert.equal(encStrAscii85(c('Hello!! ', { options: { 'string.ascii85.variant': 'z85' } })), 'nm=QNzY{nD');
	assert.equal(decStrAscii85(c('nm=QNzY{nD')), 'Hello!! ');

	assert.equal(encStrQuotedPrintable(c('a=b')), 'a=3Db');
	assert.equal(decStrQuotedPrintable(c('a=3Db')), 'a=b');

	assert.equal(encStrLiteral(c('a\n"b"')), '"a\\n\\"b\\""');
	assert.equal(decStrLiteral(c('"a\\n\\"b\\""')), 'a\n"b"');
});

test('String base45 including HC1 COSE CBOR', () => {
	assert.equal(encStrBase45(c('AB')), 'BB8');
	assert.equal(encStrBase45(c('Hello!!')), '%69 VD92EX0');
	assert.equal(encStrBase45(c('😀')), '*IUPCJ');
	assert.equal(decStrBase45(c('BB8')), 'AB');
	assert.equal(decStrBase45(c('V5'), c('', { oe: 'ISO-8859-1' })), null);

	const hc1 = 'HC1:NCFOXN%TS3DHMRG2FUPNR9/MPV45NL-AH%TAIOOW%IHOT$E08WAWN0%W0AT4V22F/8X*G3M9JUPY0BX/KR96R/S09T./0LWTKD33236J3TA3M*4VV2 73-E3ND3DAJ-43%*48YIB73A*G3W19UEBY5:PI0EGSP4*2D$43B+2SEB7:I/2DY73CIBC:G 7376BXBJBAJ UNFMJCRN0H3PQN*E33H3OA70M3FMJIJN523S+0B/S7-SN2H N37J3JFTULJ5CB3ZCIATULV:SNS8F-67N%21Q21$48X2+36D-I/2DBAJDAJCNB-43SZ4RZ4E%5B/9OK53:UCT16DEZIE IE9.M CVCT1+9V*QERU1MK93P5 U02Y9.G9/G9F:QQ28R3U6/V.*NT*QM.SY$N-P1S29 34S0BYBRC.UYS1U%O6QKN*Q5-QFRMLNKNM8JI0EUGP$I/XK$M8-L9KDI:ZH2E4UR8 I185JTT3QFWDHK1QV+/UU-OJ1Q 7SP:8M1NWQTP3D/OADSM8BDHBN +0O7WNV7HJS%6G8WJP6GDZPXU8GY8U$I%0N%NST0GX-Q/$OMPG';
	const decodedHc1 = decStrBase45(c(hc1));
	assert.ok(decodedHc1);
	const parsed = JSON.parse(decodedHc1);
	assert.equal(parsed['1'], 'AT');
	assert.equal(parsed['-260']['1'].nam.fn, 'Musterfrau-Gößinger');
});

test('String html-escape, unicode-escape, hieroglyphs, morse-code, braille', async () => {
	assert.equal(encStrHtmlEscape(c('<a & "©">')), '&lt;a &amp; &quot;©&quot;&gt;');
	assert.equal(encStrHtmlEscape(c('<a & "©">', { options: { 'string.html-escape.target': 'non-ascii', 'string.html-escape.named-refs': 'html5' } })), '&lt;a &amp; &quot;&copy;&quot;&gt;');
	assert.equal(decStrHtmlEscape(c('&lt;a &amp; &quot;&copy;&quot;&gt;')), '<a & "©">');

	const nameCond = c('A😀\n', { options: { 'string.unicode-escape.notation': 'cnbNb' } });
	await ensureUnicodeEscapeDependencies(nameCond);
	const escapedNames = encStrUnicodeEscape(nameCond);
	assert.equal(escapedNames, '\\N{LATIN CAPITAL LETTER A}\\N{GRINNING FACE}\\N{LINE FEED}');
	assert.equal(decStrUnicodeEscape(c(escapedNames)), 'A😀\n');

	assert.equal(encStrHieroglyphs(c('hello')), '𓉔𓇋𓃭𓃭𓍯');
	assert.equal(decStrHieroglyphs(c('𓉔𓇋𓃭𓃭𓍯')), 'HILLO');

	assert.equal(encStrMorseCode(c('SOS', { options: { 'string.morse-code.variant': 'international', 'string.morse-code.notation': 'code' } })), '... --- ...');
	assert.equal(decStrMorseCode(c('... --- ...')), 'SOS');
	assert.equal(encStrMorseCode(c('ガ', { options: { 'string.morse-code.variant': 'japanese', 'string.morse-code.notation': 'code' } })), '.-.. ..');
	assert.equal(decStrMorseCode(c('.-.. ..', { options: { 'string.morse-code.variant': 'japanese' } })), 'ガ');

	assert.equal(encStrBraille(c('Hello, world?')), '⠠⠓⠑⠇⠇⠕⠂⠀⠺⠕⠗⠇⠙⠦');
	assert.equal(decStrBraille(c('⠠⠓⠑⠇⠇⠕⠂⠀⠺⠕⠗⠇⠙⠦')), 'Hello, world?');
	assert.equal(encStrBraille(c('がっこう', { options: { 'string.braille.variant': 'japanese' } })), '⠐⠡⠂⠪⠉');
});

test('String naming, case, width, kana, unicode normalization & styled text, reverse & line ops', () => {
	assert.equal(encStrUpperCamelCase(c('hello_world')), 'HelloWorld');
	assert.equal(encStrLowerCamelCase(c('hello_world')), 'helloWorld');
	assert.equal(encStrUpperSnakeCase(c('helloWorld')), 'HELLO_WORLD');
	assert.equal(encStrLowerSnakeCase(c('helloWorld')), 'hello_world');
	assert.equal(encStrUpperKebabCase(c('helloWorld')), 'HELLO-WORLD');
	assert.equal(encStrLowerKebabCase(c('helloWorld')), 'hello-world');

	assert.equal(encStrUpperCase(c('AbC')), 'ABC');
	assert.equal(encStrLowerCase(c('AbC')), 'abc');
	assert.equal(encStrSwapCase(c('AbC')), 'aBc');
	assert.equal(encStrCapitalize(c('hello world')), 'Hello World');
	assert.equal(encStrAlternatingCaps(c('hello')), 'hElLo');

	assert.equal(encStrHalfWidth(c('ＡＢＣ　１２３')), 'ABC 123');
	assert.equal(encStrFullWidth(c('ABC 123')), 'ＡＢＣ　１２３');

	assert.equal(encStrJapaneseKana(c('漢字 かな カタカナ', { options: { 'string.japanese-kana.script': 'romaji-hepburn' } })), '漢字 kana katakana');
	assert.equal(encStrUnicodeNFC(c('か\u3099')), 'が');
	assert.equal(decStrUnicodeNFC(c('が')), 'か\u3099');
	assert.equal(encStrUnicodeNFKC(c('①')), '1');
	assert.equal(decStrUnicodeNFKC(c('が')), 'か\u3099');

	assert.equal(encStrUnicodeStyledText(c('Ab1', { options: { 'string.unicode-styled-text.style': 'sansserif-bold' } })), '𝗔𝗯𝟭');
	assert.equal(encStrReverse(c('ab😀')), '😀ba');
	assert.equal(encStrLineSort(c('b\na\nc', { options: { 'string.line-sort.order': 'asc' } })), 'a\nb\nc');
	assert.equal(encStrLineUnique(c('a\nb\na')), 'a\nb');
});

test('Number dencoders', () => {
	assert.equal(encNumDec(c('1+2')), '3');
	assert.equal(decNumDec(c('3')), '3');
	assert.equal(encNumBin(c('10')), '1010');
	assert.equal(decNumBin(c('1010')), '10');
	assert.equal(encNumOct(c('63')), '77');
	assert.equal(decNumOct(c('77')), '63');
	assert.equal(encNumHex(c('255')), 'ff');
	assert.equal(decNumHex(c('ff')), '255');
	assert.equal(encNumNAry(c('31', { options: { 'number.n-ary.radix': '32' } })), 'v');
	assert.equal(decNumNAry(c('v', { options: { 'number.n-ary.radix': '32' } })), '31');
	assert.equal(encNumFraction(c('0.75')), '3/4');
	assert.equal(encNumEnglish(c('42')), 'Forty-Two');
	assert.equal(decNumEnglish(c('Forty-Two')), '42');
	assert.equal(encNumJapanese(c('123')), '百二十三');
	assert.equal(decNumJapanese(c('百二十三')), '123');
	assert.equal(encNumRoman(c('2024')), 'MMXXIV');
	assert.equal(decNumRoman(c('MMXXIV')), '2024');
});

test('Date dencoders', () => {
	const d = '444972896.789';
	assert.equal(encDateUnixTime(c(d, { tz: 'Asia/Tokyo' })), '444972896.789');
	assert.equal(encDateW3CDTF(c(d, { tz: 'Asia/Tokyo' })), '1984-02-07T12:34:56.789+09:00');
	assert.equal(encDateISO8601(c(d, { tz: 'Asia/Tokyo' })), '19840207T123456.789+0900');
	assert.equal(encDateISO8601Ext(c(d, { tz: 'Asia/Tokyo', options: { 'date.iso8601.decimal-separator': ',' } })), '1984-02-07T12:34:56,789+09:00');
	assert.equal(encDateISO8601Week(c(d, { tz: 'Asia/Tokyo' })), '1984-W06-2T12:34:56.789+09:00');
	assert.equal(encDateISO8601Ordinal(c(d, { tz: 'Asia/Tokyo' })), '1984-038T12:34:56.789+09:00');
	assert.equal(encDateRFC2822(c('444972896', { tz: 'Asia/Tokyo' })), 'Tue, 07 Feb 1984 12:34:56 +0900');
	assert.equal(encDateCTime(c('444972896', { tz: 'Asia/Tokyo' })), 'Tue Feb  7 12:34:56 1984');
	assert.equal(encDateJapaneseEra(c('444972896', { tz: 'Asia/Tokyo' })), '昭和59年02月07日12時34分56秒 JST');
});

test('Cipher dencoders including Enigma', () => {
	assert.equal(encCipherCaesar(c('abc', { options: { 'cipher.caesar.shift': '-3' } })), 'xyz');
	assert.equal(decCipherCaesar(c('xyz', { options: { 'cipher.caesar.shift': '-3' } })), 'abc');

	assert.equal(encCipherROT13(c('Hello')), 'Uryyb');
	assert.equal(decCipherROT13(c('Uryyb')), 'Hello');
	assert.equal(encCipherROT18(c('Ab09')), 'No54');
	assert.equal(encCipherROT47(c('~!')), 'OP');
	assert.equal(encCipherAtbash(c('abc')), 'zyx');

	const afEnc = encCipherAffine(c('AFFINE', { options: { 'cipher.affine.a': '5', 'cipher.affine.b': '8' } }));
	assert.equal(afEnc, 'IHHWVC');
	assert.equal(decCipherAffine(c(afEnc, { options: { 'cipher.affine.a': '5', 'cipher.affine.b': '8' } })), 'AFFINE');

	const vigEnc = encCipherVigenere(c('ATTACKATDAWN', { options: { 'cipher.vigenere.key': 'LEMON' } }));
	assert.equal(vigEnc, 'LXFOPVEFRNHR');
	assert.equal(decCipherVigenere(c(vigEnc, { options: { 'cipher.vigenere.key': 'LEMON' } })), 'ATTACKATDAWN');

	const pfEnc = encCipherPlayfair(c('HIDE THE GOLD', { options: { 'cipher.playfair.key': 'PLAYFAIR EXAMPLE' } }));
	assert.ok(pfEnc.length > 0);
	assert.equal(decCipherPlayfair(c(pfEnc, { options: { 'cipher.playfair.key': 'PLAYFAIR EXAMPLE' } })), 'HIDE THE GOLDX');

	assert.equal(decCipherBaconian(c(encCipherBaconian(c('HELLO')))), 'HELLO');
	assert.equal(encCipherJisKeyboard(c('ちとしか')), 'asdt');
	assert.equal(decCipherScytale(c(encCipherScytale(c('HELLOWORLD')))), 'HELLOWORLD');
	assert.equal(decCipherRailFence(c(encCipherRailFence(c('HELLOWORLD')))), 'HELLOWORLD');

	const enigmaOpts = {
		'cipher.enigma.machine': 'I',
		'cipher.enigma.reflector': 'UKW-B',
		'cipher.enigma.rotor3': 'I',
		'cipher.enigma.rotor2': 'II',
		'cipher.enigma.rotor1': 'III',
		'cipher.enigma.rotor3-ring': '1',
		'cipher.enigma.rotor2-ring': '1',
		'cipher.enigma.rotor1-ring': '1',
		'cipher.enigma.rotor3-position': '1',
		'cipher.enigma.rotor2-position': '1',
		'cipher.enigma.rotor1-position': '1',
		'cipher.enigma.plugboard': '',
	};
	const encEnigma = encCipherEnigma(c('AAAAA', { options: enigmaOpts }));
	assert.equal(encEnigma, 'BDZGO');
	assert.equal(decCipherEnigma(c(encEnigma, { options: enigmaOpts })), 'AAAAA');
});

test('Hash dencoders', () => {
	assert.equal(encHashMd2(c('abc')), 'da853b0d3f88d99b30283a69e6ded6bb');
	assert.equal(encHashMd5(c('abc')), '900150983cd24fb0d6963f7d28e17f72');
	assert.equal(encHashSha1(c('abc')), 'a9993e364706816aba3e25717850c26c9cd0d89d');
	assert.equal(encHashSha256(c('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
	assert.equal(encHashSha384(c('abc')), 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7');
	assert.equal(encHashSha512(c('abc')), 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f');
	assert.equal(encHashSha3(c('abc', { options: { 'hash.sha3.function': 'SHA3-256' } })), '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532');
	assert.equal(encHashCrc32(c('123456789')), 'cbf43926');
});

test('DencodeMapper executes routes and common metrics', async () => {
	const allRes = await dencodeRequest({ type: 'all', method: 'all.all', value: 'Hello', oe: 'UTF-8', nl: 'lf', tz: 'UTC' });
	assert.equal(allRes.statusCode, 200);
	assert.equal(allRes.response.textLength, 5);
	assert.equal(allRes.response.textByteLength, 5);
	assert.equal(allRes.response.encStrBase64, 'SGVsbG8=');
	assert.equal(allRes.response.encHashMd5, '8b1a9953c4611296a827abf8c47804d7');

	const cmykRes = await dencode('color', 'color.cmyk', c('#ff0000', { options: { 'color.cmyk.profile': 'fogra39' } }));
	assert.equal(cmykRes.encColorCmyk, 'color(--fogra39 0% 92.77% 99.95% 0%)');
	assert.equal(cmykRes.encColorRgbHex, '#ff0000');

	const uniRes = await dencodeRequest({
		type: 'string',
		method: 'string.unicode-escape',
		value: 'A',
		options: { 'string.unicode-escape.notation': 'cnbNb' },
	});
	assert.equal(uniRes.response.encStrUnicodeEscape, '\\N{LATIN CAPITAL LETTER A}');
});
