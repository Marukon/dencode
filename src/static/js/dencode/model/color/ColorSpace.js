import { BigDec } from '../../utils/BigDec.js';

export const ROUND_HALF_UP = BigDec.ROUND_HALF_UP;

const PlainDec = BigDec.clone({
	toExpNeg: -1000,
	toExpPos: 1000,
	rounding: BigDec.ROUND_HALF_UP,
});

// CSS Color 4 lin_sRGB()/gam_sRGB() transfer function constants.
const SRGB_TRANSFER_ALPHA = 1.055;
const SRGB_TRANSFER_BETA = 0.055;
const SRGB_TRANSFER_GAMMA = 2.4;
const SRGB_LINEAR_SCALE = 12.92;
const SRGB_TO_LINEAR_THRESHOLD = 0.04045;
const LINEAR_TO_SRGB_THRESHOLD = 0.0031308;

// CSS Color 4 standard white points:
// D50 = [0.3457 / 0.3585, 1.0, (1.0 - 0.3457 - 0.3585) / 0.3585].
export const CSS_D50_WHITE_X = 0.9642956764295677;
export const CSS_D50_WHITE_Y = 1.0;
export const CSS_D50_WHITE_Z = 0.8251046025104602;

// D65 = [0.3127 / 0.3290, 1.0, (1.0 - 0.3127 - 0.3290) / 0.3290].
export const CSS_D65_WHITE_X = 0.9504559270516716;
export const CSS_D65_WHITE_Y = 1.0;
export const CSS_D65_WHITE_Z = 1.0890577507598784;

const LINEAR_SRGB_TO_XYZ_D65_MATRIX = [
	[0.41239079926595934, 0.357584339383878, 0.1804807884018343],
	[0.21263900587151027, 0.715168678767756, 0.07219231536073371],
	[0.01933081871559182, 0.11919477979462598, 0.9505321522496607],
];

const XYZ_D65_TO_LINEAR_SRGB_MATRIX = [
	[3.2409699419045226, -1.5373831775700935, -0.4986107602930033],
	[-0.9692436362808798, 1.8759675015077202, 0.04155505740717557],
	[0.05563007969699361, -0.20397695888897655, 1.0569715142428786],
];

const XYZ_D65_TO_D50_BRADFORD_MATRIX = [
	[1.0479297925449969, 0.022946870601609652, -0.05019226628920524],
	[0.02962780877005599, 0.9904344267538799, -0.017073799063418826],
	[-0.009243040646204504, 0.015055191490298152, 0.7518742814281371],
];

const XYZ_D50_TO_D65_BRADFORD_MATRIX = [
	[0.955473421488075, -0.02309845494876471, 0.06325924320057072],
	[-0.0283697093338637, 1.0099953980813041, 0.021041441191917323],
	[0.012314014864481998, -0.020507649298898964, 1.330365926242124],
];

export function formatRoundString(d, scale, roundingMode = ROUND_HALF_UP) {
	if (!Number.isFinite(d)) {
		return String(d);
	}
	const ri = Math.rint ? Math.rint(d) : Math.round(d);
	if (d === ri && Number.isSafeInteger(d)) {
		return String(d === 0 ? 0 : d);
	}
	const rounded = new PlainDec(String(d)).toDecimalPlaces(scale, roundingMode);
	if (rounded.isZero()) {
		return '0';
	}
	return rounded.toString();
}

export const ColorFormatter = {
	appendRoundString(parts, d, scale, roundingMode = ROUND_HALF_UP) {
		parts.push(formatRoundString(d, scale, roundingMode));
	},
};

export function parseDoubleStrict(s) {
	if (typeof s !== 'string' || s.length === 0) {
		throw new Error('Invalid number: ' + s);
	}
	if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
		throw new Error('Invalid number: ' + s);
	}
	const v = Number(s);
	if (!Number.isFinite(v)) {
		throw new Error('Invalid number: ' + s);
	}
	return v;
}

export const ColorFormatters = {
	functionRatio(functionName, componentScale = 5, ...leadingComponents) {
		if (typeof componentScale === 'string') {
			leadingComponents = [componentScale, ...leadingComponents];
			componentScale = 5;
		}
		return {
			format(components, alpha) {
				const parts = [functionName, '('];
				let needsSeparator = false;
				for (const leading of leadingComponents) {
					if (needsSeparator) {
						parts.push(' ');
					}
					parts.push(leading);
					needsSeparator = true;
				}
				for (const component of components) {
					if (needsSeparator) {
						parts.push(' ');
					}
					parts.push(formatRoundString(component, componentScale, ROUND_HALF_UP));
					needsSeparator = true;
				}
				if (alpha < 1.0) {
					parts.push(' / ');
					parts.push(formatRoundString(alpha, 2, ROUND_HALF_UP));
				}
				parts.push(')');
				return parts.join('');
			},
		};
	},

	functionNumber255(functionName, componentScale = 0, ...leadingComponents) {
		if (typeof componentScale === 'string') {
			leadingComponents = [componentScale, ...leadingComponents];
			componentScale = 0;
		}
		return {
			format(components, alpha) {
				const parts = [functionName, '('];
				let needsSeparator = false;
				for (const leading of leadingComponents) {
					if (needsSeparator) {
						parts.push(' ');
					}
					parts.push(leading);
					needsSeparator = true;
				}
				for (const component of components) {
					if (needsSeparator) {
						parts.push(' ');
					}
					parts.push(formatRoundString(ColorSpace.clamp01(component) * 255.0, componentScale, ROUND_HALF_UP));
					needsSeparator = true;
				}
				if (alpha < 1.0) {
					parts.push(' / ');
					parts.push(formatRoundString(alpha, 2, ROUND_HALF_UP));
				}
				parts.push(')');
				return parts.join('');
			},
		};
	},

	functionPercentage(functionName, componentScale = 2, ...leadingComponents) {
		if (typeof componentScale === 'string') {
			leadingComponents = [componentScale, ...leadingComponents];
			componentScale = 2;
		}
		return {
			format(components, alpha) {
				const parts = [functionName, '('];
				let needsSeparator = false;
				for (const leading of leadingComponents) {
					if (needsSeparator) {
						parts.push(' ');
					}
					parts.push(leading);
					needsSeparator = true;
				}
				for (const component of components) {
					if (needsSeparator) {
						parts.push(' ');
					}
					parts.push(formatRoundString(component * 100.0, componentScale, ROUND_HALF_UP));
					parts.push('%');
					needsSeparator = true;
				}
				if (alpha < 1.0) {
					parts.push(' / ');
					parts.push(formatRoundString(alpha, 2, ROUND_HALF_UP));
				}
				parts.push(')');
				return parts.join('');
			},
		};
	},

	functionHuePercentage(functionName, hueScale, percentageScale) {
		return {
			format(components, alpha) {
				const parts = [functionName, '('];
				parts.push(formatRoundString(components[0], hueScale, ROUND_HALF_UP));
				parts.push('deg');
				for (let i = 1; i < components.length; i++) {
					parts.push(' ');
					parts.push(formatRoundString(components[i] * 100.0, percentageScale, ROUND_HALF_UP));
					parts.push('%');
				}
				if (alpha < 1.0) {
					parts.push(' / ');
					parts.push(formatRoundString(alpha, 2, ROUND_HALF_UP));
				}
				parts.push(')');
				return parts.join('');
			},
		};
	},
};

export class Color {
	constructor(colorSpace, components, alpha) {
		this._colorSpace = colorSpace;
		this._components = components.slice();
		this._alpha = alpha;
		this._rgb = null;
		this._xyz = null;
		this._str = null;
	}

	static from(colorSpace, components, alpha = 1.0) {
		const computed = colorSpace.computeComponents(components);
		const normAlpha = ColorSpace.normalizeAlpha(alpha);
		return new Color(colorSpace, computed, normAlpha);
	}

	colorSpace() {
		return this._colorSpace;
	}

	components() {
		return this._components.slice();
	}

	alpha() {
		return this._alpha;
	}

	rgb() {
		if (this._rgb === null) {
			this._rgb = this._colorSpace.convertToRgb(this._components);
		}
		return this._rgb.slice();
	}

	xyz() {
		if (this._xyz === null) {
			this._xyz = this._colorSpace.convertToXyz(this._components);
		}
		return this._xyz.slice();
	}

	toString() {
		if (this._str === null) {
			this._str = this._colorSpace.format(this._components, this._alpha);
		}
		return this._str;
	}
}

export class ColorSpace {
	static CSS_D50_WHITE_X = CSS_D50_WHITE_X;
	static CSS_D50_WHITE_Y = CSS_D50_WHITE_Y;
	static CSS_D50_WHITE_Z = CSS_D50_WHITE_Z;
	static CSS_D65_WHITE_X = CSS_D65_WHITE_X;
	static CSS_D65_WHITE_Y = CSS_D65_WHITE_Y;
	static CSS_D65_WHITE_Z = CSS_D65_WHITE_Z;

	constructor() {
		this.formatter = null;
	}

	with(formatter) {
		const clone = Object.create(Object.getPrototypeOf(this));
		Object.assign(clone, this);
		clone.formatter = formatter;
		return clone;
	}

	newColor(components, alpha = 1.0) {
		return Color.from(this, components, alpha);
	}

	parseColor(color) {
		if (color == null) {
			return null;
		}
		return this.parse(color);
	}

	format(components, alpha) {
		const normAlpha = ColorSpace.normalizeAlpha(alpha);
		if (this.formatter !== null) {
			return this.formatter.format(components, normAlpha);
		}
		return this.defaultFormat(components, normAlpha);
	}

	static xyzToRgb(xyz) {
		const lrgb = ColorSpace.xyzToLinearRgb(xyz);
		return ColorSpace.linearRgbToRgb(lrgb);
	}

	static rgbToXyz(rgb) {
		const lrgb = ColorSpace.rgbToLinearRgb(rgb);
		return ColorSpace.linearRgbToXyz(lrgb);
	}

	static rgbToLinearRgb(rgb) {
		return rgb.map((c) => {
			const abs = Math.abs(c);
			if (abs <= SRGB_TO_LINEAR_THRESHOLD) {
				return c / SRGB_LINEAR_SCALE;
			}
			const sign = c < 0.0 ? -1.0 : 1.0;
			return sign * Math.pow((abs + SRGB_TRANSFER_BETA) / SRGB_TRANSFER_ALPHA, SRGB_TRANSFER_GAMMA);
		});
	}

	static linearRgbToRgb(lrgb) {
		return lrgb.map((c) => {
			const abs = Math.abs(c);
			if (abs > LINEAR_TO_SRGB_THRESHOLD) {
				const sign = c < 0.0 ? -1.0 : 1.0;
				return sign * (SRGB_TRANSFER_ALPHA * Math.pow(abs, 1.0 / SRGB_TRANSFER_GAMMA) - SRGB_TRANSFER_BETA);
			}
			return SRGB_LINEAR_SCALE * c;
		});
	}

	static linearRgbToXyz(lrgb) {
		return ColorSpace.multiplyMatrix(LINEAR_SRGB_TO_XYZ_D65_MATRIX, lrgb);
	}

	static xyzToLinearRgb(xyz) {
		return ColorSpace.multiplyMatrix(XYZ_D65_TO_LINEAR_SRGB_MATRIX, xyz);
	}

	static xyzD65ToD50(xyz) {
		return ColorSpace.multiplyMatrix(XYZ_D65_TO_D50_BRADFORD_MATRIX, xyz);
	}

	static xyzD50ToD65(xyzD50) {
		return ColorSpace.multiplyMatrix(XYZ_D50_TO_D65_BRADFORD_MATRIX, xyzD50);
	}

	static multiplyMatrix(matrix, vector) {
		return [
			matrix[0][0] * vector[0] + matrix[0][1] * vector[1] + matrix[0][2] * vector[2],
			matrix[1][0] * vector[0] + matrix[1][1] * vector[1] + matrix[1][2] * vector[2],
			matrix[2][0] * vector[0] + matrix[2][1] * vector[1] + matrix[2][2] * vector[2],
		];
	}

	static clamp(d, min, max) {
		return Math.min(Math.max(d, min), max);
	}

	static clamp01(d) {
		return ColorSpace.clamp(d, 0.0, 1.0);
	}

	static clamp100(d) {
		return ColorSpace.clamp(d, 0.0, 100.0);
	}

	static normalizeHue(h) {
		let hue = h % 360.0;
		if (hue < 0.0) {
			hue += 360.0;
		}
		if (hue === 0.0) {
			return 0.0;
		}
		return hue;
	}

	static normalizeAlpha(alpha) {
		return ColorSpace.clamp01(alpha);
	}

	static snapToZero(value, threshold) {
		if (Math.abs(value) <= threshold) {
			return 0.0;
		}
		return value;
	}

	static parseToRatio(val, base, defaultVal = 0.0) {
		if (val == null) {
			return defaultVal;
		}
		if (val.endsWith('%')) {
			const v = val.slice(0, -1);
			return parseDoubleStrict(v) / 100.0;
		}
		const d = parseDoubleStrict(val);
		if (d < 1.0 || (d === 1.0 && val.indexOf('.') !== -1)) {
			return d;
		}
		return d / base;
	}

	static parseScaledValue(val, scale) {
		if (val == null) {
			return 0.0;
		}
		if (val.endsWith('%')) {
			const v = val.slice(0, -1);
			return (parseDoubleStrict(v) * scale) / 100.0;
		}
		return parseDoubleStrict(val);
	}
}

export class AbstractColorSpaceRgb extends ColorSpace {
	convert(color) {
		if (color.colorSpace() === this) {
			return color;
		}
		const rgb = color.rgb();
		const components = this.convertFromRgb(rgb);
		return this.newColor(components, color.alpha());
	}

	convertFromXyz(xyz) {
		return this.convertFromRgb(ColorSpace.xyzToRgb(xyz));
	}

	convertToXyz(components) {
		return ColorSpace.rgbToXyz(this.convertToRgb(components));
	}
}

export class AbstractColorSpaceXyz extends ColorSpace {
	convert(color) {
		if (color.colorSpace() === this) {
			return color;
		}
		const xyz = color.xyz();
		const components = this.convertFromXyz(xyz);
		return this.newColor(components, color.alpha());
	}

	convertFromRgb(rgb) {
		return this.convertFromXyz(ColorSpace.rgbToXyz(rgb));
	}

	convertToRgb(components) {
		return ColorSpace.xyzToRgb(this.convertToXyz(components));
	}
}
