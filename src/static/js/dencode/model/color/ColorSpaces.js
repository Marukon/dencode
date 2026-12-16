import {
	AbstractColorSpaceRgb,
	AbstractColorSpaceXyz,
	CSS_D50_WHITE_X,
	CSS_D50_WHITE_Y,
	CSS_D50_WHITE_Z,
	ColorFormatter,
	ColorFormatters,
	ColorSpace,
	ROUND_HALF_UP,
	parseDoubleStrict,
} from './ColorSpace.js';

const COLOR_PATTERN_RCS_NAME = /^rgba?\s*\(\s*from\s+([a-z]+)\s+r\s+g\s+b(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;

const SYNONYM_NAME_MAP = new Map([
	['cyan', 'aqua'],
	['magenta', 'fuchsia'],
	['darkgrey', 'darkgray'],
	['darkslategrey', 'darkslategray'],
	['dimgrey', 'dimgray'],
	['lightgrey', 'lightgray'],
	['lightslategrey', 'lightslategray'],
	['grey', 'gray'],
	['slategrey', 'slategray'],
]);

const NAME_HEX_LIST = [
	['black', 0x000000],
	['silver', 0xc0c0c0],
	['gray', 0x808080],
	['white', 0xffffff],
	['maroon', 0x800000],
	['red', 0xff0000],
	['purple', 0x800080],
	['fuchsia', 0xff00ff],
	['green', 0x008000],
	['lime', 0x00ff00],
	['olive', 0x808000],
	['yellow', 0xffff00],
	['navy', 0x000080],
	['blue', 0x0000ff],
	['teal', 0x008080],
	['aqua', 0x00ffff],
	['aliceblue', 0xf0f8ff],
	['antiquewhite', 0xfaebd7],
	['aquamarine', 0x7fffd4],
	['azure', 0xf0ffff],
	['beige', 0xf5f5dc],
	['bisque', 0xffe4c4],
	['blanchedalmond', 0xffebcd],
	['blueviolet', 0x8a2be2],
	['brown', 0xa52a2a],
	['burlywood', 0xdeb887],
	['cadetblue', 0x5f9ea0],
	['chartreuse', 0x7fff00],
	['chocolate', 0xd2691e],
	['coral', 0xff7f50],
	['cornflowerblue', 0x6495ed],
	['cornsilk', 0xfff8dc],
	['crimson', 0xdc143c],
	['darkblue', 0x00008b],
	['darkcyan', 0x008b8b],
	['darkgoldenrod', 0xb8860b],
	['darkgray', 0xa9a9a9],
	['darkgreen', 0x006400],
	['darkkhaki', 0xbdb76b],
	['darkmagenta', 0x8b008b],
	['darkolivegreen', 0x556b2f],
	['darkorange', 0xff8c00],
	['darkorchid', 0x9932cc],
	['darkred', 0x8b0000],
	['darksalmon', 0xe9967a],
	['darkseagreen', 0x8fbc8f],
	['darkslateblue', 0x483d8b],
	['darkslategray', 0x2f4f4f],
	['darkturquoise', 0x00ced1],
	['darkviolet', 0x9400d3],
	['deeppink', 0xff1493],
	['deepskyblue', 0x00bfff],
	['dimgray', 0x696969],
	['dodgerblue', 0x1e90ff],
	['firebrick', 0xb22222],
	['floralwhite', 0xfffaf0],
	['forestgreen', 0x228b22],
	['gainsboro', 0xdcdcdc],
	['ghostwhite', 0xf8f8ff],
	['gold', 0xffd700],
	['goldenrod', 0xdaa520],
	['greenyellow', 0xadff2f],
	['honeydew', 0xf0fff0],
	['hotpink', 0xff69b4],
	['indianred', 0xcd5c5c],
	['indigo', 0x4b0082],
	['ivory', 0xfffff0],
	['khaki', 0xf0e68c],
	['lavender', 0xe6e6fa],
	['lavenderblush', 0xfff0f5],
	['lawngreen', 0x7cfc00],
	['lemonchiffon', 0xfffacd],
	['lightblue', 0xadd8e6],
	['lightcoral', 0xf08080],
	['lightcyan', 0xe0ffff],
	['lightgoldenrodyellow', 0xfafad2],
	['lightgray', 0xd3d3d3],
	['lightgreen', 0x90ee90],
	['lightpink', 0xffb6c1],
	['lightsalmon', 0xffa07a],
	['lightseagreen', 0x20b2aa],
	['lightskyblue', 0x87cefa],
	['lightslategray', 0x778899],
	['lightsteelblue', 0xb0c4de],
	['lightyellow', 0xffffe0],
	['limegreen', 0x32cd32],
	['linen', 0xfaf0e6],
	['mediumaquamarine', 0x66cdaa],
	['mediumblue', 0x0000cd],
	['mediumorchid', 0xba55d3],
	['mediumpurple', 0x9370db],
	['mediumseagreen', 0x3cb371],
	['mediumslateblue', 0x7b68ee],
	['mediumspringgreen', 0x00fa9a],
	['mediumturquoise', 0x48d1cc],
	['mediumvioletred', 0xc71585],
	['midnightblue', 0x191970],
	['mintcream', 0xf5fffa],
	['mistyrose', 0xffe4e1],
	['moccasin', 0xffe4b5],
	['navajowhite', 0xffdead],
	['oldlace', 0xfdf5e6],
	['olivedrab', 0x6b8e23],
	['orange', 0xffa500],
	['orangered', 0xff4500],
	['orchid', 0xda70d6],
	['palegoldenrod', 0xeee8aa],
	['palegreen', 0x98fb98],
	['paleturquoise', 0xafeeee],
	['palevioletred', 0xdb7093],
	['papayawhip', 0xffefd5],
	['peachpuff', 0xffdab9],
	['peru', 0xcd853f],
	['pink', 0xffc0cb],
	['plum', 0xdda0dd],
	['powderblue', 0xb0e0e6],
	['rebeccapurple', 0x663399],
	['rosybrown', 0xbc8f8f],
	['royalblue', 0x4169e1],
	['saddlebrown', 0x8b4513],
	['salmon', 0xfa8072],
	['sandybrown', 0xf4a460],
	['seagreen', 0x2e8b57],
	['seashell', 0xfff5ee],
	['sienna', 0xa0522d],
	['skyblue', 0x87ceeb],
	['slateblue', 0x6a5acd],
	['slategray', 0x708090],
	['snow', 0xfffafa],
	['springgreen', 0x00ff7f],
	['steelblue', 0x4682b4],
	['tan', 0xd2b48c],
	['thistle', 0xd8bfd8],
	['tomato', 0xff6347],
	['turquoise', 0x40e0d0],
	['violet', 0xee82ee],
	['wheat', 0xf5deb3],
	['whitesmoke', 0xf5f5f5],
	['yellowgreen', 0x9acd32],
];

const NAME_COLOR_MAP = new Map();
const COLOR_NAME_MAP = new Map();
for (const [name, hex] of NAME_HEX_LIST) {
	NAME_COLOR_MAP.set(name, {
		rgb: hex,
		r: ((hex & 0x00ff0000) >> 16) / 255.0,
		g: ((hex & 0x0000ff00) >> 8) / 255.0,
		b: (hex & 0x000000ff) / 255.0,
	});
	if (!COLOR_NAME_MAP.has(hex)) {
		COLOR_NAME_MAP.set(hex, name);
	}
}

export class ColorSpaceRgbName extends AbstractColorSpaceRgb {
	convertFromRgb(rgb) {
		return rgb;
	}

	convertToRgb(components) {
		return components;
	}

	parse(color) {
		if (color.startsWith('rgb')) {
			const matcher = COLOR_PATTERN_RCS_NAME.exec(color);
			if (matcher) {
				const baseName = matcher[1];
				const alpha = ColorSpace.parseToRatio(matcher[2] ?? null, 1.0, 1.0);
				return this._parseByName(baseName, alpha);
			}
		}
		return this._parseByName(color, 1.0);
	}

	_parseByName(color, alpha) {
		if (color === 'transparent') {
			return this.newColor([0.0, 0.0, 0.0], 0.0);
		}
		const n = SYNONYM_NAME_MAP.get(color) ?? color;
		const namedRgb = NAME_COLOR_MAP.get(n);
		if (!namedRgb) {
			return null;
		}
		return this.newColor([namedRgb.r, namedRgb.g, namedRgb.b], alpha);
	}

	defaultFormat(components, alpha) {
		if (alpha === 0.0 && components[0] === 0.0 && components[1] === 0.0 && components[2] === 0.0) {
			return 'transparent';
		}
		const r8 = Math.round(components[0] * 255.0);
		const g8 = Math.round(components[1] * 255.0);
		const b8 = Math.round(components[2] * 255.0);
		if (r8 < 0 || r8 > 255 || g8 < 0 || g8 > 255 || b8 < 0 || b8 > 255) {
			return null;
		}
		const rgb24 = ((r8 << 16) | (g8 << 8) | b8) >>> 0;
		const name = COLOR_NAME_MAP.get(rgb24);
		if (name != null) {
			if (alpha < 1.0) {
				const parts = ['rgb(from ', name, ' r g b / '];
				ColorFormatter.appendRoundString(parts, alpha, 2, ROUND_HALF_UP);
				parts.push(')');
				return parts.join('');
			}
			return name;
		}
		return null;
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_RGB = /^rgba?\s*\(\s*([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;
const COLOR_PATTERN_COLOR_SRGB = /^color\s*\(\s*srgb\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;
const COLOR_PATTERN_RGB_HEX3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])([0-9a-f])?$/;
const COLOR_PATTERN_RGB_HEX6 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/;
const COLOR_PATTERN_RGB_HEX_ARGB = /^0x([0-9a-f]{2})?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/;
const COLOR_PATTERN_RGB_BARE = /^([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?$/;
const COLOR_PATTERN_GRAY = /^graya?\s*\(\s*([+-]?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;

function appendHexByte(parts, value) {
	if (value <= 0xf) {
		parts.push('0');
	}
	parts.push(value.toString(16));
}

export class ColorSpaceRgb extends AbstractColorSpaceRgb {
	static FORMATTER_NUMBER = ColorFormatters.functionNumber255('rgb', 0);
	static FORMATTER_PERCENTAGE = ColorFormatters.functionPercentage('rgb', 2);
	static FORMATTER_COLOR_SRGB_RATIO = ColorFormatters.functionRatio('color', 5, 'srgb');
	static FORMATTER_COLOR_SRGB_PERCENTAGE = ColorFormatters.functionPercentage('color', 2, 'srgb');

	static FORMATTER_HEX_RGBA = {
		format(components, alpha) {
			const r = ColorSpace.clamp01(components[0]);
			const g = ColorSpace.clamp01(components[1]);
			const b = ColorSpace.clamp01(components[2]);
			const a = ColorSpace.clamp01(alpha);
			const r8 = Math.round(r * 255.0);
			const g8 = Math.round(g * 255.0);
			const b8 = Math.round(b * 255.0);
			const a8 = Math.round(a * 255.0);
			const parts = ['#'];
			appendHexByte(parts, r8);
			appendHexByte(parts, g8);
			appendHexByte(parts, b8);
			if (a < 1.0) {
				appendHexByte(parts, a8);
			}
			return parts.join('');
		},
	};

	static FORMATTER_HEX_ARGB = {
		format(components, alpha) {
			const r = ColorSpace.clamp01(components[0]);
			const g = ColorSpace.clamp01(components[1]);
			const b = ColorSpace.clamp01(components[2]);
			const a = ColorSpace.clamp01(alpha);
			const r8 = Math.round(r * 255.0);
			const g8 = Math.round(g * 255.0);
			const b8 = Math.round(b * 255.0);
			const a8 = Math.round(a * 255.0);
			const parts = ['0x'];
			appendHexByte(parts, a8);
			appendHexByte(parts, r8);
			appendHexByte(parts, g8);
			appendHexByte(parts, b8);
			return parts.join('');
		},
	};

	convertFromRgb(rgb) {
		return rgb;
	}

	convertToRgb(components) {
		return components;
	}

	parse(color) {
		if (color.startsWith('rgb')) {
			return this._parseRgbFunction(color);
		}
		if (color.startsWith('color')) {
			return this._parseColorSrgb(color);
		}
		if (color.startsWith('gray')) {
			return this._parseGray(color);
		}
		const hex = this._parseHex(color);
		if (hex !== null) {
			return hex;
		}
		const hexArgb = this._parseHexArgb(color);
		if (hexArgb !== null) {
			return hexArgb;
		}
		return this._parseBareRgb(color);
	}

	_parseRgbFunction(color) {
		const m = COLOR_PATTERN_RGB.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.parseToRatio(m[1], 255.0);
		const g = ColorSpace.parseToRatio(m[2], 255.0);
		const b = ColorSpace.parseToRatio(m[3], 255.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([ColorSpace.clamp01(r), ColorSpace.clamp01(g), ColorSpace.clamp01(b)], alpha);
	}

	_parseColorSrgb(color) {
		const m = COLOR_PATTERN_COLOR_SRGB.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.parseToRatio(m[1], 1.0);
		const g = ColorSpace.parseToRatio(m[2], 1.0);
		const b = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([r, g, b], alpha);
	}

	_parseGray(color) {
		const m = COLOR_PATTERN_GRAY.exec(color);
		if (!m) {
			return null;
		}
		const g = ColorSpace.clamp01(ColorSpace.parseToRatio(m[1], 255.0));
		const alpha = ColorSpace.parseToRatio(m[2] ?? null, 1.0, 1.0);
		return this.newColor([g, g, g], alpha);
	}

	_parseHex(color) {
		const m6 = COLOR_PATTERN_RGB_HEX6.exec(color);
		if (m6) {
			const r8 = parseInt(m6[1], 16);
			const g8 = parseInt(m6[2], 16);
			const b8 = parseInt(m6[3], 16);
			const a8 = m6[4] !== undefined ? parseInt(m6[4], 16) : 0xff;
			return this.newColor([r8 / 255.0, g8 / 255.0, b8 / 255.0], a8 / 255.0);
		}
		const m3 = COLOR_PATTERN_RGB_HEX3.exec(color);
		if (!m3) {
			return null;
		}
		const r4 = parseInt(m3[1], 16);
		const g4 = parseInt(m3[2], 16);
		const b4 = parseInt(m3[3], 16);
		const a4 = m3[4] !== undefined ? parseInt(m3[4], 16) : 0xf;
		const r8 = (r4 << 4) | r4;
		const g8 = (g4 << 4) | g4;
		const b8 = (b4 << 4) | b4;
		const a8 = (a4 << 4) | a4;
		return this.newColor([r8 / 255.0, g8 / 255.0, b8 / 255.0], a8 / 255.0);
	}

	_parseHexArgb(color) {
		const m = COLOR_PATTERN_RGB_HEX_ARGB.exec(color);
		if (!m) {
			return null;
		}
		const a8 = m[1] !== undefined ? parseInt(m[1], 16) : 0xff;
		const r8 = parseInt(m[2], 16);
		const g8 = parseInt(m[3], 16);
		const b8 = parseInt(m[4], 16);
		return this.newColor([r8 / 255.0, g8 / 255.0, b8 / 255.0], a8 / 255.0);
	}

	_parseBareRgb(color) {
		const m = COLOR_PATTERN_RGB_BARE.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.clamp01(ColorSpace.parseToRatio(m[1], 255.0));
		const g = ColorSpace.clamp01(ColorSpace.parseToRatio(m[2], 255.0));
		const b = ColorSpace.clamp01(ColorSpace.parseToRatio(m[3], 255.0));
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([r, g, b], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceRgb.FORMATTER_NUMBER.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_COLOR_SRGB_LINEAR = /^color\s*\(\s*srgb-linear\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;

export class ColorSpaceSrgbLinear extends AbstractColorSpaceXyz {
	static FORMATTER_RATIO = ColorFormatters.functionRatio('color', 5, 'srgb-linear');
	static FORMATTER_PERCENTAGE = ColorFormatters.functionPercentage('color', 2, 'srgb-linear');

	convertFromXyz(xyz) {
		return ColorSpace.xyzToLinearRgb(xyz);
	}

	convertToXyz(components) {
		return ColorSpace.linearRgbToXyz(components);
	}

	parse(color) {
		const m = COLOR_PATTERN_COLOR_SRGB_LINEAR.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.parseToRatio(m[1], 1.0);
		const g = ColorSpace.parseToRatio(m[2], 1.0);
		const b = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([r, g, b], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceSrgbLinear.FORMATTER_RATIO.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_COLOR_A98_RGB = /^color\s*\(\s*a98-rgb\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;
const A98_TRANSFER_GAMMA = 563.0 / 256.0;
const LINEAR_A98_RGB_TO_XYZ_D65_MATRIX = [
	[0.5766690429101305, 0.1855582379065463, 0.1882286462349947],
	[0.29734497525053605, 0.6273635662554661, 0.07529145849399788],
	[0.02703136138641234, 0.07068885253582723, 0.9913375368376388],
];
const XYZ_D65_TO_LINEAR_A98_RGB_MATRIX = [
	[2.0415879038107465, -0.5650069742788596, -0.34473135077832956],
	[-0.9692436362808798, 1.8759675015077202, 0.04155505740717559],
	[0.013444280632031142, -0.11836239223101838, 1.0151749943912054],
];

export class ColorSpaceA98Rgb extends AbstractColorSpaceXyz {
	static FORMATTER_RATIO = ColorFormatters.functionRatio('color', 5, 'a98-rgb');
	static FORMATTER_PERCENTAGE = ColorFormatters.functionPercentage('color', 2, 'a98-rgb');

	convertFromXyz(xyz) {
		const lin = ColorSpace.multiplyMatrix(XYZ_D65_TO_LINEAR_A98_RGB_MATRIX, xyz);
		return lin.map((c) => (c < 0.0 ? -1.0 : 1.0) * Math.pow(Math.abs(c), 1.0 / A98_TRANSFER_GAMMA));
	}

	convertToXyz(components) {
		const lin = components.map((c) => (c < 0.0 ? -1.0 : 1.0) * Math.pow(Math.abs(c), A98_TRANSFER_GAMMA));
		return ColorSpace.multiplyMatrix(LINEAR_A98_RGB_TO_XYZ_D65_MATRIX, lin);
	}

	parse(color) {
		const m = COLOR_PATTERN_COLOR_A98_RGB.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.parseToRatio(m[1], 1.0);
		const g = ColorSpace.parseToRatio(m[2], 1.0);
		const b = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([r, g, b], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceA98Rgb.FORMATTER_RATIO.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_COLOR_DISPLAY_P3 = /^color\s*\(\s*display-p3\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;
const LINEAR_DISPLAY_P3_TO_XYZ_D65_MATRIX = [
	[0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
	[0.2289745640697488, 0.6917385218365064, 0.079286914093745],
	[0.0, 0.04511338185890264, 1.043944368900976],
];
const XYZ_D65_TO_LINEAR_DISPLAY_P3_MATRIX = [
	[2.493496911941425, -0.9313836179191239, -0.40271078445071684],
	[-0.8294889695615747, 1.7626640603183463, 0.023624685841943577],
	[0.03584583024378447, -0.07617238926804182, 0.9568845240076872],
];

export class ColorSpaceDisplayP3 extends AbstractColorSpaceXyz {
	static FORMATTER_RATIO = ColorFormatters.functionRatio('color', 5, 'display-p3');
	static FORMATTER_PERCENTAGE = ColorFormatters.functionPercentage('color', 2, 'display-p3');

	convertFromXyz(xyz) {
		const lin = ColorSpace.multiplyMatrix(XYZ_D65_TO_LINEAR_DISPLAY_P3_MATRIX, xyz);
		return ColorSpace.linearRgbToRgb(lin);
	}

	convertToXyz(components) {
		const lin = ColorSpace.rgbToLinearRgb(components);
		return ColorSpace.multiplyMatrix(LINEAR_DISPLAY_P3_TO_XYZ_D65_MATRIX, lin);
	}

	parse(color) {
		const m = COLOR_PATTERN_COLOR_DISPLAY_P3.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.parseToRatio(m[1], 1.0);
		const g = ColorSpace.parseToRatio(m[2], 1.0);
		const b = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([r, g, b], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceDisplayP3.FORMATTER_RATIO.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_COLOR_PROPHOTO_RGB = /^color\s*\(\s*prophoto-rgb\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;
const PROPHOTO_LINEAR_TO_GAMMA_THRESHOLD = 1.0 / 512.0;
const PROPHOTO_GAMMA_TO_LINEAR_THRESHOLD = 16.0 / 512.0;
const LINEAR_PROPHOTO_RGB_TO_XYZ_D50_MATRIX = [
	[0.7977666449006423, 0.13518129740053308, 0.0313477341283922],
	[0.2880748288194013, 0.711835234241873, 0.00008993693872564],
	[0.0, 0.0, 0.8251046025104602],
];
const XYZ_D50_TO_LINEAR_PROPHOTO_RGB_MATRIX = [
	[1.3457868816471583, -0.25557208737979464, -0.05110186497554526],
	[-0.5446307051249019, 1.5082477428451468, 0.02052744743642139],
	[0.0, 0.0, 1.2119675456389452],
];

export class ColorSpaceProphotoRgb extends AbstractColorSpaceXyz {
	static FORMATTER_RATIO = ColorFormatters.functionRatio('color', 5, 'prophoto-rgb');
	static FORMATTER_PERCENTAGE = ColorFormatters.functionPercentage('color', 2, 'prophoto-rgb');

	convertFromXyz(xyz) {
		const xyzD50 = ColorSpace.xyzD65ToD50(xyz);
		const lin = ColorSpace.multiplyMatrix(XYZ_D50_TO_LINEAR_PROPHOTO_RGB_MATRIX, xyzD50);
		return lin.map((c) => {
			const abs = Math.abs(c);
			if (abs < PROPHOTO_LINEAR_TO_GAMMA_THRESHOLD) {
				return 16.0 * c;
			}
			const sign = c < 0.0 ? -1.0 : 1.0;
			return sign * Math.pow(abs, 1.0 / 1.8);
		});
	}

	convertToXyz(components) {
		const lin = components.map((c) => {
			const abs = Math.abs(c);
			if (abs <= PROPHOTO_GAMMA_TO_LINEAR_THRESHOLD) {
				return c / 16.0;
			}
			const sign = c < 0.0 ? -1.0 : 1.0;
			return sign * Math.pow(abs, 1.8);
		});
		const xyzD50 = ColorSpace.multiplyMatrix(LINEAR_PROPHOTO_RGB_TO_XYZ_D50_MATRIX, lin);
		return ColorSpace.xyzD50ToD65(xyzD50);
	}

	parse(color) {
		const m = COLOR_PATTERN_COLOR_PROPHOTO_RGB.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.parseToRatio(m[1], 1.0);
		const g = ColorSpace.parseToRatio(m[2], 1.0);
		const b = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([r, g, b], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceProphotoRgb.FORMATTER_RATIO.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_COLOR_REC2020 = /^color\s*\(\s*rec2020\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;
const REC2020_TRANSFER_GAMMA = 2.4;
const LINEAR_REC2020_TO_XYZ_D65_MATRIX = [
	[0.6369580483012914, 0.14461690358620832, 0.1688809751641721],
	[0.26270021201126703, 0.6779980715188708, 0.05930171646986196],
	[0.0, 0.028072693049087428, 1.060985057710791],
];
const XYZ_D65_TO_LINEAR_REC2020_MATRIX = [
	[1.7166511879712674, -0.35567078377639233, -0.25336628137365974],
	[-0.666684351832489, 1.6164812366349395, 0.01576854581391113],
	[0.017639857445310783, -0.042770613257808524, 0.9421031212354739],
];

export class ColorSpaceRec2020 extends AbstractColorSpaceXyz {
	static FORMATTER_RATIO = ColorFormatters.functionRatio('color', 5, 'rec2020');
	static FORMATTER_PERCENTAGE = ColorFormatters.functionPercentage('color', 2, 'rec2020');

	convertFromXyz(xyz) {
		const lin = ColorSpace.multiplyMatrix(XYZ_D65_TO_LINEAR_REC2020_MATRIX, xyz);
		return lin.map((c) => (c < 0.0 ? -1.0 : 1.0) * Math.pow(Math.abs(c), 1.0 / REC2020_TRANSFER_GAMMA));
	}

	convertToXyz(components) {
		const lin = components.map((c) => (c < 0.0 ? -1.0 : 1.0) * Math.pow(Math.abs(c), REC2020_TRANSFER_GAMMA));
		return ColorSpace.multiplyMatrix(LINEAR_REC2020_TO_XYZ_D65_MATRIX, lin);
	}

	parse(color) {
		const m = COLOR_PATTERN_COLOR_REC2020.exec(color);
		if (!m) {
			return null;
		}
		const r = ColorSpace.parseToRatio(m[1], 1.0);
		const g = ColorSpace.parseToRatio(m[2], 1.0);
		const b = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([r, g, b], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceRec2020.FORMATTER_RATIO.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_XYZ = /^color\s*\(\s*(xyz(?:-d65)?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;

export class ColorSpaceXyz extends AbstractColorSpaceXyz {
	static FORMATTER = ColorFormatters.functionRatio('color', 5, 'xyz-d65');

	convertFromXyz(xyz) {
		return xyz;
	}

	convertToXyz(components) {
		return components;
	}

	parse(color) {
		if (!color.startsWith('color')) {
			return null;
		}
		const m = COLOR_PATTERN_XYZ.exec(color);
		if (!m) {
			return null;
		}
		const x = ColorSpace.parseToRatio(m[2], 1.0);
		const y = ColorSpace.parseToRatio(m[3], 1.0);
		const z = ColorSpace.parseToRatio(m[4], 1.0);
		const alpha = ColorSpace.parseToRatio(m[5] ?? null, 1.0, 1.0);
		return this.newColor([x, y, z], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceXyz.FORMATTER.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_XYZ_D50 = /^color\s*\(\s*(xyz-d50)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)\s+([+-]?[0-9.]+%?)(?:\s*\/\s*(\+?[0-9.]+%?))?\s*\)$/;

export class ColorSpaceXyzD50 extends AbstractColorSpaceXyz {
	static FORMATTER = ColorFormatters.functionRatio('color', 5, 'xyz-d50');

	convertFromXyz(xyz) {
		return ColorSpace.xyzD65ToD50(xyz);
	}

	convertToXyz(components) {
		return ColorSpace.xyzD50ToD65(components);
	}

	parse(color) {
		if (!color.startsWith('color')) {
			return null;
		}
		const m = COLOR_PATTERN_XYZ_D50.exec(color);
		if (!m) {
			return null;
		}
		const x = ColorSpace.parseToRatio(m[2], 1.0);
		const y = ColorSpace.parseToRatio(m[3], 1.0);
		const z = ColorSpace.parseToRatio(m[4], 1.0);
		const alpha = ColorSpace.parseToRatio(m[5] ?? null, 1.0, 1.0);
		return this.newColor([x, y, z], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceXyzD50.FORMATTER.format(components, alpha);
	}

	computeComponents(components) {
		return components;
	}
}

const COLOR_PATTERN_HSL = /^hsla?\s*\(\s*([+-]?[0-9.]+)(?:deg)?(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;

function hue2rgb(q, p, hue) {
	const h = (hue + 180.0) % 360.0;
	if (h < 60.0) {
		return q + ((p - q) * h) / 60.0;
	}
	if (h < 180.0) {
		return p;
	}
	if (h < 240.0) {
		return q + ((p - q) * (240.0 - h)) / 60.0;
	}
	return q;
}

export class ColorSpaceHsl extends AbstractColorSpaceRgb {
	static FORMATTER = ColorFormatters.functionHuePercentage('hsl', 2, 2);

	convertFromRgb(rgb) {
		const [r, g, b] = rgb;
		const max = Math.max(r, g, b);
		const min = Math.min(r, g, b);
		let h;
		let s;
		const l = (max + min) / 2.0;

		if (max === min) {
			h = s = 0.0;
		} else {
			const d = max - min;
			s = l > 0.5 ? d / (2.0 - max - min) : d / (max + min);
			if (max === r) {
				h = (g - b) / d + (g < b ? 6.0 : 0.0);
			} else if (max === g) {
				h = (b - r) / d + 2.0;
			} else {
				h = (r - g) / d + 4.0;
			}
			h /= 6.0;
		}
		return [h * 360.0, s, l];
	}

	convertToRgb(components) {
		const h = ColorSpace.normalizeHue(components[0]);
		const s = components[1];
		const l = components[2];

		const q = l <= 0.5 ? l * (1.0 + s) : l + s - l * s;
		const p = 2.0 * l - q;

		return [hue2rgb(q, p, h + 120.0), hue2rgb(q, p, h), hue2rgb(q, p, h - 120.0)];
	}

	parse(color) {
		if (!color.startsWith('hsl')) {
			return null;
		}
		const m = COLOR_PATTERN_HSL.exec(color);
		if (!m) {
			return null;
		}
		const h = parseDoubleStrict(m[1]);
		const s = ColorSpace.parseToRatio(m[2], 1.0);
		const l = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([h, s, l], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceHsl.FORMATTER.format(components, alpha);
	}

	computeComponents(components) {
		return [ColorSpace.normalizeHue(components[0]), ColorSpace.clamp01(components[1]), ColorSpace.clamp01(components[2])];
	}
}

const COLOR_PATTERN_HSV = /^hs[vb]a?\s*\(\s*(\+?[0-9.]+)(?:deg)?(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;

export class ColorSpaceHsv extends AbstractColorSpaceRgb {
	static FORMATTER = ColorFormatters.functionHuePercentage('hsv', 2, 2);

	convertFromRgb(rgb) {
		const [r, g, b] = rgb;
		const max = Math.max(r, g, b);
		const min = Math.min(r, g, b);
		let h;
		const v = max;
		const d = max - min;
		const s = max === 0 ? 0 : d / max;

		if (max === min) {
			h = 0;
		} else {
			if (max === r) {
				h = (g - b) / d + (g < b ? 6 : 0);
			} else if (max === g) {
				h = (b - r) / d + 2;
			} else {
				h = (r - g) / d + 4;
			}
			h /= 6;
		}
		return [h * 360.0, s, v];
	}

	convertToRgb(components) {
		const h = ColorSpace.normalizeHue(components[0]);
		const s = components[1];
		const v = components[2];

		const i = Math.trunc(h / 60.0);
		const f = h / 60.0 - i;
		const p = v * (1 - s);
		const q = v * (1 - f * s);
		const t = v * (1 - (1 - f) * s);

		switch (i) {
			case 0:
			case 6:
				return [v, t, p];
			case 1:
				return [q, v, p];
			case 2:
				return [p, v, t];
			case 3:
				return [p, q, v];
			case 4:
				return [t, p, v];
			case 5:
				return [v, p, q];
			default:
				throw new Error(`Unexpected HSV sector: ${i}`);
		}
	}

	parse(color) {
		if (!color.startsWith('hsv') && !color.startsWith('hsb')) {
			return null;
		}
		const m = COLOR_PATTERN_HSV.exec(color);
		if (!m) {
			return null;
		}
		const h = parseDoubleStrict(m[1]);
		const s = ColorSpace.parseToRatio(m[2], 1.0);
		const v = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([h, s, v], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceHsv.FORMATTER.format(components, alpha);
	}

	computeComponents(components) {
		return [ColorSpace.normalizeHue(components[0]), ColorSpace.clamp01(components[1]), ColorSpace.clamp01(components[2])];
	}
}

const COLOR_PATTERN_HWB = /^hwba?\s*\(\s*([+-]?[0-9.]+)(?:deg)?(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;

export class ColorSpaceHwb extends AbstractColorSpaceRgb {
	static FORMATTER = ColorFormatters.functionHuePercentage('hwb', 2, 2);

	convertFromRgb(rgb) {
		const hsl = HSL.convertFromRgb(rgb);
		const h = hsl[0];
		const w = Math.min(rgb[0], rgb[1], rgb[2]);
		const b = 1.0 - Math.max(rgb[0], rgb[1], rgb[2]);
		return [h, w, b];
	}

	convertToRgb(components) {
		const h = ColorSpace.normalizeHue(components[0]);
		const w = components[1];
		const b = components[2];

		if (w + b >= 1.0) {
			const gray = w / (w + b);
			return [gray, gray, gray];
		}

		const d = 1.0 - w - b;
		const rgb = HSL.convertToRgb([h, 1.0, 0.5]);
		return [ColorSpace.clamp01(rgb[0] * d + w), ColorSpace.clamp01(rgb[1] * d + w), ColorSpace.clamp01(rgb[2] * d + w)];
	}

	parse(color) {
		if (!color.startsWith('hwb')) {
			return null;
		}
		const m = COLOR_PATTERN_HWB.exec(color);
		if (!m) {
			return null;
		}
		const h = parseDoubleStrict(m[1]);
		const w = ColorSpace.parseToRatio(m[2], 1.0);
		const b = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([h, w, b], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceHwb.FORMATTER.format(components, alpha);
	}

	computeComponents(components) {
		return [ColorSpace.normalizeHue(components[0]), ColorSpace.clamp01(components[1]), ColorSpace.clamp01(components[2])];
	}
}

const COLOR_PATTERN_LAB = /^lab\s*\(\s*([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;
const CIELAB_EPSILON = 216.0 / 24389.0;
const CIELAB_KAPPA = 24389.0 / 27.0;
const CIELAB_LIGHTNESS_OFFSET = 16.0;
const CIELAB_LIGHTNESS_SCALE = 116.0;
const CIELAB_A_SCALE = 500.0;
const CIELAB_B_SCALE = 200.0;
const CIELAB_LINEAR_LIGHTNESS_THRESHOLD = 8.0;

export class ColorSpaceLab extends AbstractColorSpaceXyz {
	convertFromXyz(xyz) {
		const xyzD50 = ColorSpace.xyzD65ToD50(xyz);
		const x = xyzD50[0] / CSS_D50_WHITE_X;
		const y = xyzD50[1] / CSS_D50_WHITE_Y;
		const z = xyzD50[2] / CSS_D50_WHITE_Z;

		const fx = x > CIELAB_EPSILON ? Math.cbrt(x) : (CIELAB_KAPPA * x + CIELAB_LIGHTNESS_OFFSET) / CIELAB_LIGHTNESS_SCALE;
		const fy = y > CIELAB_EPSILON ? Math.cbrt(y) : (CIELAB_KAPPA * y + CIELAB_LIGHTNESS_OFFSET) / CIELAB_LIGHTNESS_SCALE;
		const fz = z > CIELAB_EPSILON ? Math.cbrt(z) : (CIELAB_KAPPA * z + CIELAB_LIGHTNESS_OFFSET) / CIELAB_LIGHTNESS_SCALE;

		const l = CIELAB_LIGHTNESS_SCALE * fy - CIELAB_LIGHTNESS_OFFSET;
		const a = CIELAB_A_SCALE * (fx - fy);
		const b = CIELAB_B_SCALE * (fy - fz);
		return [l, a, b];
	}

	convertToXyz(components) {
		const [l, a, b] = components;
		const y = (l + CIELAB_LIGHTNESS_OFFSET) / CIELAB_LIGHTNESS_SCALE;
		const x = a / CIELAB_A_SCALE + y;
		const z = y - b / CIELAB_B_SCALE;

		const x3 = x * x * x;
		const z3 = z * z * z;

		const xr = x3 > CIELAB_EPSILON ? x3 : (CIELAB_LIGHTNESS_SCALE * x - CIELAB_LIGHTNESS_OFFSET) / CIELAB_KAPPA;
		const yr = l > CIELAB_LINEAR_LIGHTNESS_THRESHOLD ? y * y * y : l / CIELAB_KAPPA;
		const zr = z3 > CIELAB_EPSILON ? z3 : (CIELAB_LIGHTNESS_SCALE * z - CIELAB_LIGHTNESS_OFFSET) / CIELAB_KAPPA;

		const xyzD50 = [xr * CSS_D50_WHITE_X, yr * CSS_D50_WHITE_Y, zr * CSS_D50_WHITE_Z];
		return ColorSpace.xyzD50ToD65(xyzD50);
	}

	parse(color) {
		if (!color.startsWith('lab')) {
			return null;
		}
		const m = COLOR_PATTERN_LAB.exec(color);
		if (!m) {
			return null;
		}
		const l = ColorSpace.parseToRatio(m[1], 100.0) * 100.0;
		const a = ColorSpace.parseScaledValue(m[2], 125.0);
		const b = ColorSpace.parseScaledValue(m[3], 125.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([l, a, b], alpha);
	}

	defaultFormat(components, alpha) {
		const [l, a, b] = components;
		const parts = ['lab('];
		ColorFormatter.appendRoundString(parts, l, 2, ROUND_HALF_UP);
		parts.push('% ');
		ColorFormatter.appendRoundString(parts, a, 4, ROUND_HALF_UP);
		parts.push(' ');
		ColorFormatter.appendRoundString(parts, b, 4, ROUND_HALF_UP);
		if (alpha < 1.0) {
			parts.push(' / ');
			ColorFormatter.appendRoundString(parts, alpha, 2, ROUND_HALF_UP);
		}
		parts.push(')');
		return parts.join('');
	}

	computeComponents(components) {
		return [ColorSpace.clamp100(components[0]), components[1], components[2]];
	}
}

const COLOR_PATTERN_LCH = /^lch\s*\(\s*([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+)(?:deg)?(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;
const LCH_POWERLESS_HUE_CHROMA_EPSILON = 0.0015;

export class ColorSpaceLch extends AbstractColorSpaceXyz {
	convertFromXyz(xyz) {
		const [l, a, b] = LAB.convertFromXyz(xyz);
		const c = Math.sqrt(a * a + b * b);
		const h = ColorSpace.normalizeHue((Math.atan2(b, a) * 180.0) / Math.PI);
		return [l, c, h];
	}

	convertToXyz(components) {
		const l = components[0];
		const c = components[1];
		const h = ColorSpace.normalizeHue(components[2]);
		const a = c * Math.cos((h * Math.PI) / 180.0);
		const b = c * Math.sin((h * Math.PI) / 180.0);
		return LAB.convertToXyz([l, a, b]);
	}

	parse(color) {
		if (!color.startsWith('lch')) {
			return null;
		}
		const m = COLOR_PATTERN_LCH.exec(color);
		if (!m) {
			return null;
		}
		const l = ColorSpace.parseToRatio(m[1], 100.0) * 100.0;
		const c = ColorSpace.parseScaledValue(m[2], 150.0);
		const h = parseDoubleStrict(m[3]);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([l, c, h], alpha);
	}

	defaultFormat(components, alpha) {
		const [l, c, h] = components;
		const parts = ['lch('];
		ColorFormatter.appendRoundString(parts, l, 2, ROUND_HALF_UP);
		parts.push('% ');
		ColorFormatter.appendRoundString(parts, c, 4, ROUND_HALF_UP);
		parts.push(' ');
		ColorFormatter.appendRoundString(parts, h, 2, ROUND_HALF_UP);
		parts.push('deg');
		if (alpha < 1.0) {
			parts.push(' / ');
			ColorFormatter.appendRoundString(parts, alpha, 2, ROUND_HALF_UP);
		}
		parts.push(')');
		return parts.join('');
	}

	computeComponents(components) {
		const l = ColorSpace.clamp100(components[0]);
		const c = ColorSpace.snapToZero(Math.max(components[1], 0.0), LCH_POWERLESS_HUE_CHROMA_EPSILON);
		let h = ColorSpace.normalizeHue(components[2]);
		if (c === 0.0) {
			h = 0.0;
		}
		return [l, c, h];
	}
}

const COLOR_PATTERN_OKLAB = /^oklab\s*\(\s*([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;
const XYZ_D65_TO_OKLAB_LMS_MATRIX = [
	[0.8190224379967030, 0.3619062600528904, -0.1288737815209879],
	[0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
	[0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const OKLAB_LMS_TO_OKLAB_MATRIX = [
	[0.2104542683093140, 0.7936177747023054, -0.0040720430116193],
	[1.9779985324311684, -2.4285922420485799, 0.4505937096174110],
	[0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];
const OKLAB_TO_OKLAB_LMS_MATRIX = [
	[1.0, 0.3963377773761749, 0.2158037573099136],
	[1.0, -0.1055613458156586, -0.0638541728258133],
	[1.0, -0.0894841775298119, -1.2914855480194092],
];
const OKLAB_LMS_TO_XYZ_D65_MATRIX = [
	[1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
	[-0.0405757452148008, 1.1122868032803170, -0.0717110580655164],
	[-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
];

export class ColorSpaceOklab extends AbstractColorSpaceXyz {
	convertFromXyz(xyz) {
		const lms = ColorSpace.multiplyMatrix(XYZ_D65_TO_OKLAB_LMS_MATRIX, xyz);
		lms[0] = Math.cbrt(lms[0]);
		lms[1] = Math.cbrt(lms[1]);
		lms[2] = Math.cbrt(lms[2]);
		return ColorSpace.multiplyMatrix(OKLAB_LMS_TO_OKLAB_MATRIX, lms);
	}

	convertToXyz(components) {
		const lms = ColorSpace.multiplyMatrix(OKLAB_TO_OKLAB_LMS_MATRIX, components);
		lms[0] = lms[0] * lms[0] * lms[0];
		lms[1] = lms[1] * lms[1] * lms[1];
		lms[2] = lms[2] * lms[2] * lms[2];
		return ColorSpace.multiplyMatrix(OKLAB_LMS_TO_XYZ_D65_MATRIX, lms);
	}

	parse(color) {
		if (!color.startsWith('oklab')) {
			return null;
		}
		const m = COLOR_PATTERN_OKLAB.exec(color);
		if (!m) {
			return null;
		}
		const ol = ColorSpace.parseToRatio(m[1], 1.0);
		const oa = ColorSpace.parseScaledValue(m[2], 0.4);
		const ob = ColorSpace.parseScaledValue(m[3], 0.4);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([ol, oa, ob], alpha);
	}

	defaultFormat(components, alpha) {
		const [ol, oa, ob] = components;
		const parts = ['oklab('];
		ColorFormatter.appendRoundString(parts, ol * 100.0, 2, ROUND_HALF_UP);
		parts.push('% ');
		ColorFormatter.appendRoundString(parts, oa, 4, ROUND_HALF_UP);
		parts.push(' ');
		ColorFormatter.appendRoundString(parts, ob, 4, ROUND_HALF_UP);
		if (alpha < 1.0) {
			parts.push(' / ');
			ColorFormatter.appendRoundString(parts, alpha, 2, ROUND_HALF_UP);
		}
		parts.push(')');
		return parts.join('');
	}

	computeComponents(components) {
		return [ColorSpace.clamp01(components[0]), components[1], components[2]];
	}
}

const COLOR_PATTERN_OKLCH = /^oklch\s*\(\s*([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+%?)(?:\s*,\s*|\s+)([+-]?[0-9.]+)(?:deg)?(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;
const OKLCH_POWERLESS_HUE_CHROMA_EPSILON = 0.000004;

export class ColorSpaceOklch extends AbstractColorSpaceXyz {
	convertFromXyz(xyz) {
		const [ol, oa, ob] = OKLAB.convertFromXyz(xyz);
		const oc = Math.sqrt(oa * oa + ob * ob);
		const oh = ColorSpace.normalizeHue((Math.atan2(ob, oa) * 180.0) / Math.PI);
		return [ol, oc, oh];
	}

	convertToXyz(components) {
		const ol = components[0];
		const oc = components[1];
		const oh = ColorSpace.normalizeHue(components[2]);
		const oa = oc * Math.cos((oh * Math.PI) / 180.0);
		const ob = oc * Math.sin((oh * Math.PI) / 180.0);
		return OKLAB.convertToXyz([ol, oa, ob]);
	}

	parse(color) {
		if (!color.startsWith('oklch')) {
			return null;
		}
		const m = COLOR_PATTERN_OKLCH.exec(color);
		if (!m) {
			return null;
		}
		const ol = ColorSpace.parseToRatio(m[1], 1.0);
		const oc = ColorSpace.parseScaledValue(m[2], 0.4);
		const oh = parseDoubleStrict(m[3]);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([ol, oc, oh], alpha);
	}

	defaultFormat(components, alpha) {
		const [ol, oc, oh] = components;
		const parts = ['oklch('];
		ColorFormatter.appendRoundString(parts, ol * 100.0, 2, ROUND_HALF_UP);
		parts.push('% ');
		ColorFormatter.appendRoundString(parts, oc, 4, ROUND_HALF_UP);
		parts.push(' ');
		ColorFormatter.appendRoundString(parts, oh, 2, ROUND_HALF_UP);
		parts.push('deg');
		if (alpha < 1.0) {
			parts.push(' / ');
			ColorFormatter.appendRoundString(parts, alpha, 2, ROUND_HALF_UP);
		}
		parts.push(')');
		return parts.join('');
	}

	computeComponents(components) {
		const ol = ColorSpace.clamp01(components[0]);
		const oc = ColorSpace.snapToZero(Math.max(components[1], 0.0), OKLCH_POWERLESS_HUE_CHROMA_EPSILON);
		let oh = ColorSpace.normalizeHue(components[2]);
		if (oc === 0.0) {
			oh = 0.0;
		}
		return [ol, oc, oh];
	}
}

const COLOR_PATTERN_CMY = /^(?:device-)?cmya?\s*\(\s*(\+?[0-9.]+%?)(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;

export class ColorSpaceCmy extends AbstractColorSpaceRgb {
	convertFromRgb(rgb) {
		return [1.0 - rgb[0], 1.0 - rgb[1], 1.0 - rgb[2]];
	}

	convertToRgb(components) {
		return [1.0 - components[0], 1.0 - components[1], 1.0 - components[2]];
	}

	parse(color) {
		if (!color.startsWith('cmy') && !color.startsWith('device-cmy')) {
			return null;
		}
		const m = COLOR_PATTERN_CMY.exec(color);
		if (!m) {
			return null;
		}
		const c = ColorSpace.parseToRatio(m[1], 1.0);
		const mm = ColorSpace.parseToRatio(m[2], 1.0);
		const y = ColorSpace.parseToRatio(m[3], 1.0);
		const alpha = ColorSpace.parseToRatio(m[4] ?? null, 1.0, 1.0);
		return this.newColor([c, mm, y], alpha);
	}

	defaultFormat(components, alpha) {
		const [c, m, y] = components;
		const parts = ['cmy('];
		ColorFormatter.appendRoundString(parts, c * 100.0, 2, ROUND_HALF_UP);
		parts.push('% ');
		ColorFormatter.appendRoundString(parts, m * 100.0, 2, ROUND_HALF_UP);
		parts.push('% ');
		ColorFormatter.appendRoundString(parts, y * 100.0, 2, ROUND_HALF_UP);
		parts.push('%');
		if (alpha < 1.0) {
			parts.push(' / ');
			ColorFormatter.appendRoundString(parts, alpha, 2, ROUND_HALF_UP);
		}
		parts.push(')');
		return parts.join('');
	}

	computeComponents(components) {
		return [ColorSpace.clamp01(components[0]), ColorSpace.clamp01(components[1]), ColorSpace.clamp01(components[2])];
	}
}

const COLOR_PATTERN_CMYK = /^(?:device-)?cmyka?\s*\(\s*(\+?[0-9.]+%?)(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*,\s*|\s+)(\+?[0-9.]+%?)(?:\s*[,/]\s*(\+?[0-9.]+%?))?\s*\)$/;

export class ColorSpaceCmyk extends AbstractColorSpaceRgb {
	static FORMATTER = ColorFormatters.functionPercentage('device-cmyk', 2);

	convertFromRgb(rgb) {
		const [r, g, b] = rgb;
		const k = 1.0 - Math.max(r, g, b);
		if (k === 1.0) {
			return [0.0, 0.0, 0.0, 1.0];
		}
		return [
			ColorSpace.clamp01((1.0 - r - k) / (1.0 - k)),
			ColorSpace.clamp01((1.0 - g - k) / (1.0 - k)),
			ColorSpace.clamp01((1.0 - b - k) / (1.0 - k)),
			ColorSpace.clamp01(k),
		];
	}

	convertToRgb(components) {
		const [c, m, y, k] = components;
		return [
			ColorSpace.clamp01((1.0 - c) * (1.0 - k)),
			ColorSpace.clamp01((1.0 - m) * (1.0 - k)),
			ColorSpace.clamp01((1.0 - y) * (1.0 - k)),
		];
	}

	parse(color) {
		if (!color.startsWith('cmyk') && !color.startsWith('device-cmyk')) {
			return null;
		}
		const m = COLOR_PATTERN_CMYK.exec(color);
		if (!m) {
			return null;
		}
		const c = ColorSpace.parseToRatio(m[1], 1.0);
		const mm = ColorSpace.parseToRatio(m[2], 1.0);
		const y = ColorSpace.parseToRatio(m[3], 1.0);
		const k = ColorSpace.parseToRatio(m[4], 1.0);
		const alpha = ColorSpace.parseToRatio(m[5] ?? null, 1.0, 1.0);
		return this.newColor([c, mm, y, k], alpha);
	}

	defaultFormat(components, alpha) {
		return ColorSpaceCmyk.FORMATTER.format(components, alpha);
	}

	computeComponents(components) {
		return [ColorSpace.clamp01(components[0]), ColorSpace.clamp01(components[1]), ColorSpace.clamp01(components[2]), ColorSpace.clamp01(components[3])];
	}
}

export const RGB = new ColorSpaceRgb();
export const RGB_NAME = new ColorSpaceRgbName();
export const SRGB_LINEAR = new ColorSpaceSrgbLinear();
export const A98_RGB = new ColorSpaceA98Rgb();
export const DISPLAY_P3 = new ColorSpaceDisplayP3();
export const PROPHOTO_RGB = new ColorSpaceProphotoRgb();
export const REC2020 = new ColorSpaceRec2020();
export const XYZ = new ColorSpaceXyz();
export const XYZ_D50 = new ColorSpaceXyzD50();
export const HSL = new ColorSpaceHsl();
export const HSV = new ColorSpaceHsv();
export const HWB = new ColorSpaceHwb();
export const LAB = new ColorSpaceLab();
export const LCH = new ColorSpaceLch();
export const OKLAB = new ColorSpaceOklab();
export const OKLCH = new ColorSpaceOklch();
export const CMY = new ColorSpaceCmy();
export const CMYK = new ColorSpaceCmyk();

ColorSpace.RGB = RGB;
ColorSpace.RGB_NAME = RGB_NAME;
ColorSpace.SRGB_LINEAR = SRGB_LINEAR;
ColorSpace.A98_RGB = A98_RGB;
ColorSpace.DISPLAY_P3 = DISPLAY_P3;
ColorSpace.PROPHOTO_RGB = PROPHOTO_RGB;
ColorSpace.REC2020 = REC2020;
ColorSpace.XYZ = XYZ;
ColorSpace.XYZ_D50 = XYZ_D50;
ColorSpace.HSL = HSL;
ColorSpace.HSV = HSV;
ColorSpace.HWB = HWB;
ColorSpace.LAB = LAB;
ColorSpace.LCH = LCH;
ColorSpace.OKLAB = OKLAB;
ColorSpace.OKLCH = OKLCH;
ColorSpace.CMY = CMY;
ColorSpace.CMYK = CMYK;
