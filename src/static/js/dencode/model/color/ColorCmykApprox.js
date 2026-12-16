import { AbstractColorSpaceXyz, CSS_D50_WHITE_X, CSS_D50_WHITE_Y, CSS_D50_WHITE_Z, ColorFormatters, ColorSpace } from './ColorSpace.js';
import { LAB } from './ColorSpaces.js';

function escapeRegExp(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class AbstractColorSpaceCmykProfile extends AbstractColorSpaceXyz {
	constructor(cssColorSpaceName) {
		super();
		this.cssColorSpaceName = cssColorSpaceName;
		this.colorPatternCmyk = new RegExp(
			`^color\\s*\\(\\s*${escapeRegExp(cssColorSpaceName)}\\s+(\\+?[0-9.]+%?)\\s+(\\+?[0-9.]+%?)\\s+(\\+?[0-9.]+%?)\\s+(\\+?[0-9.]+%?)(?:\\s*\\/\\s*(\\+?[0-9.]+%?))?\\s*\\)$`,
		);
		this.defaultFormatter = null;
	}

	convertToXyz(components) {
		return ColorSpace.xyzD50ToD65(this.convertToXyzD50(this.computeComponents(components)));
	}

	_formatter() {
		if (this.defaultFormatter === null) {
			this.defaultFormatter = ColorFormatters.functionPercentage('color', 2, this.cssColorSpaceName);
		}
		return this.defaultFormatter;
	}

	parse(color) {
		if (!color.startsWith('color')) {
			return null;
		}
		const m = this.colorPatternCmyk.exec(color);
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
		return this._formatter().format(components, alpha);
	}

	computeComponents(components) {
		return [
			ColorSpace.clamp01(components[0]),
			ColorSpace.clamp01(components[1]),
			ColorSpace.clamp01(components[2]),
			ColorSpace.clamp01(components[3]),
		];
	}
}

const INVERSE_MAX_ITERATIONS = 42;
const INVERSE_MIN_STEP = 1.0 / 65536.0;
const INVERSE_SEED_VALUES = [0.0, 0.25, 0.5, 0.75, 1.0];
const LAB_ERROR_WEIGHT = 1.0;
const XYZ_ERROR_WEIGHT = 1200.0;
const NATURAL_SEPARATION_WEIGHT = 0.85;
const NEUTRAL_SEPARATION_WEIGHT = 0.18;

function interpolateTone(curve, value) {
	const v = ColorSpace.clamp01(value);
	for (let i = 1; i < curve.length; i++) {
		const x0 = curve[i - 1][0];
		const x1 = curve[i][0];
		if (v <= x1) {
			const y0 = curve[i - 1][1];
			const y1 = curve[i][1];
			if (x1 <= x0) {
				return ColorSpace.clamp01(y1);
			}
			const t = (v - x0) / (x1 - x0);
			return ColorSpace.clamp01(y0 + t * (y1 - y0));
		}
	}
	return ColorSpace.clamp01(curve[curve.length - 1][1]);
}

function xyzD50Error(a, b) {
	const dx = a[0] - b[0];
	const dy = a[1] - b[1];
	const dz = a[2] - b[2];
	return dx * dx + dy * dy + dz * dz;
}

function xyzD50ToLab(xyzD50) {
	return LAB.convertFromXyz(ColorSpace.xyzD50ToD65(xyzD50));
}

function labError(a, b) {
	const dl = a[0] - b[0];
	const da = a[1] - b[1];
	const db = a[2] - b[2];
	return dl * dl + da * da + db * db;
}

function naturalSeparationPenalty(naturalCmyk, saturation, cmyk) {
	if (saturation <= 0.0) {
		return 0.0;
	}
	const dc = naturalCmyk[0] - cmyk[0];
	const dm = naturalCmyk[1] - cmyk[1];
	const dy = naturalCmyk[2] - cmyk[2];
	const dk = naturalCmyk[3] - cmyk[3];
	return NATURAL_SEPARATION_WEIGHT * saturation * saturation * (dc * dc + dm * dm + dy * dy + 0.35 * dk * dk);
}

function neutralSeparationPenalty(naturalCmyk, blackPreference, cmyk) {
	if (blackPreference <= 0.0) {
		return 0.0;
	}
	const dk = naturalCmyk[3] - cmyk[3];
	const cmyImbalance = Math.max(cmyk[0], cmyk[1], cmyk[2]) - Math.min(cmyk[0], cmyk[1], cmyk[2]);
	return NEUTRAL_SEPARATION_WEIGHT * blackPreference * (dk * dk + cmyImbalance * cmyImbalance);
}

function naiveCmykFromRgb(rgb) {
	const r = ColorSpace.clamp01(rgb[0]);
	const g = ColorSpace.clamp01(rgb[1]);
	const b = ColorSpace.clamp01(rgb[2]);
	const k = 1.0 - Math.max(r, g, b);
	if (k >= 1.0) {
		return [0.0, 0.0, 0.0, 1.0];
	}
	return [
		ColorSpace.clamp01((1.0 - r - k) / (1.0 - k)),
		ColorSpace.clamp01((1.0 - g - k) / (1.0 - k)),
		ColorSpace.clamp01((1.0 - b - k) / (1.0 - k)),
		ColorSpace.clamp01(k),
	];
}

function clampRgb(rgb) {
	return [ColorSpace.clamp01(rgb[0]), ColorSpace.clamp01(rgb[1]), ColorSpace.clamp01(rgb[2])];
}

function rgbSaturation(rgb) {
	const max = Math.max(rgb[0], rgb[1], rgb[2]);
	const min = Math.min(rgb[0], rgb[1], rgb[2]);
	return max <= 0.0 ? 0.0 : (max - min) / max;
}

export class AbstractColorSpaceCmykApprox extends AbstractColorSpaceCmykProfile {
	constructor(cssColorSpaceName, neugebauerPrimariesXyzD50, toneCurves, normalizePaperWhite, yuleNielsenN = 1.0) {
		super(cssColorSpaceName);
		this.neugebauerPrimariesXyzD50 = neugebauerPrimariesXyzD50.map((row) => row.slice());
		this.toneCurves = toneCurves.map((c) => c.map((pt) => pt.slice()));
		this.normalizePaperWhite = normalizePaperWhite;
		this.yuleNielsenN = yuleNielsenN;
	}

	convertFromXyz(xyz) {
		const rawTarget = ColorSpace.xyzD65ToD50(xyz);
		const target = [Math.max(rawTarget[0], 0.0), Math.max(rawTarget[1], 0.0), Math.max(rawTarget[2], 0.0)];
		const targetLab = xyzD50ToLab(target);
		const targetRgb = clampRgb(ColorSpace.xyzToRgb(ColorSpace.xyzD50ToD65(target)));
		const naturalCmyk = naiveCmykFromRgb(targetRgb);
		const saturation = rgbSaturation(targetRgb);
		const blackPreference = 1.0 - saturation;

		let cmyk = this._initialInverseSeed(target, targetLab, naturalCmyk, saturation, blackPreference);
		let bestError = this._inverseError(target, targetLab, naturalCmyk, saturation, blackPreference, cmyk);
		let step = 0.25;

		for (let iteration = 0; iteration < INVERSE_MAX_ITERATIONS && step >= INVERSE_MIN_STEP; iteration++) {
			let improved = false;
			for (let component = 0; component < 4; component++) {
				for (let direction = -1; direction <= 1; direction += 2) {
					const candidate = cmyk.slice();
					candidate[component] = ColorSpace.clamp01(candidate[component] + direction * step);
					const error = this._inverseError(target, targetLab, naturalCmyk, saturation, blackPreference, candidate);
					if (error < bestError) {
						cmyk = candidate;
						bestError = error;
						improved = true;
					}
				}
			}
			if (!improved) {
				step *= 0.5;
			}
		}
		return cmyk;
	}

	_initialInverseSeed(target, targetLab, naturalCmyk, saturation, blackPreference) {
		let best = [0.0, 0.0, 0.0, 0.0];
		let bestError = this._inverseError(target, targetLab, naturalCmyk, saturation, blackPreference, best);

		const naturalError = this._inverseError(target, targetLab, naturalCmyk, saturation, blackPreference, naturalCmyk);
		if (naturalError < bestError) {
			best = naturalCmyk.slice();
			bestError = naturalError;
		}

		for (const c of INVERSE_SEED_VALUES) {
			for (const m of INVERSE_SEED_VALUES) {
				for (const y of INVERSE_SEED_VALUES) {
					for (const k of INVERSE_SEED_VALUES) {
						const candidate = [c, m, y, k];
						const error = this._inverseError(target, targetLab, naturalCmyk, saturation, blackPreference, candidate);
						if (error < bestError) {
							best = candidate;
							bestError = error;
						}
					}
				}
			}
		}
		return best;
	}

	convertToXyzD50(cmyk) {
		const areas = [
			interpolateTone(this.toneCurves[0], cmyk[0]),
			interpolateTone(this.toneCurves[1], cmyk[1]),
			interpolateTone(this.toneCurves[2], cmyk[2]),
			interpolateTone(this.toneCurves[3], cmyk[3]),
		];

		let x = 0.0;
		let yy = 0.0;
		let z = 0.0;
		for (let mask = 0; mask < this.neugebauerPrimariesXyzD50.length; mask++) {
			let weight = 1.0;
			for (let component = 0; component < 4; component++) {
				const area = areas[component];
				weight *= (mask & (1 << component)) === 0 ? 1.0 - area : area;
			}
			x += weight * this._yuleNielsenEncode(this.neugebauerPrimariesXyzD50[mask][0]);
			yy += weight * this._yuleNielsenEncode(this.neugebauerPrimariesXyzD50[mask][1]);
			z += weight * this._yuleNielsenEncode(this.neugebauerPrimariesXyzD50[mask][2]);
		}

		x = this._yuleNielsenDecode(x);
		yy = this._yuleNielsenDecode(yy);
		z = this._yuleNielsenDecode(z);

		if (this.normalizePaperWhite) {
			const paper = this.neugebauerPrimariesXyzD50[0];
			x *= CSS_D50_WHITE_X / paper[0];
			yy *= CSS_D50_WHITE_Y / paper[1];
			z *= CSS_D50_WHITE_Z / paper[2];
		}

		return [
			Math.max(ColorSpace.snapToZero(x, 1e-12), 0.0),
			Math.max(ColorSpace.snapToZero(yy, 1e-12), 0.0),
			Math.max(ColorSpace.snapToZero(z, 1e-12), 0.0),
		];
	}

	_yuleNielsenEncode(value) {
		if (this.yuleNielsenN === 1.0) {
			return value;
		}
		return Math.pow(Math.max(value, 1e-12), 1.0 / this.yuleNielsenN);
	}

	_yuleNielsenDecode(value) {
		if (this.yuleNielsenN === 1.0) {
			return value;
		}
		return Math.pow(Math.max(value, 0.0), this.yuleNielsenN);
	}

	_inverseError(targetXyzD50, targetLab, naturalCmyk, saturation, blackPreference, cmyk) {
		const candidateXyzD50 = this.convertToXyzD50(cmyk);
		const candidateLab = xyzD50ToLab(candidateXyzD50);
		return (
			LAB_ERROR_WEIGHT * labError(targetLab, candidateLab) +
			XYZ_ERROR_WEIGHT * xyzD50Error(targetXyzD50, candidateXyzD50) +
			naturalSeparationPenalty(naturalCmyk, saturation, cmyk) +
			neutralSeparationPenalty(naturalCmyk, blackPreference, cmyk)
		);
	}
}

const SWOP_V2_PRIMARIES = [
	[0.7101, 0.7373, 0.5718],
	[0.1544, 0.2365, 0.4564],
	[0.3063, 0.1614, 0.1459],
	[0.0613, 0.048, 0.1534],
	[0.5977, 0.6468, 0.0768],
	[0.0952, 0.1993, 0.0762],
	[0.2869, 0.1582, 0.0298],
	[0.0418, 0.0424, 0.0341],
	[0.0259, 0.0266, 0.0209],
	[0.0132, 0.0166, 0.0213],
	[0.0171, 0.0127, 0.0104],
	[0.0102, 0.0089, 0.0122],
	[0.0209, 0.0229, 0.0099],
	[0.0117, 0.0167, 0.0105],
	[0.0172, 0.0141, 0.0078],
	[0.0097, 0.0101, 0.008],
];
const SWOP_V2_TONE_CURVES = [
	[[0.0, 0.0], [0.03, 0.088521120118], [0.07, 0.148435574554], [0.1, 0.191672170664], [0.15, 0.263825426359], [0.2, 0.333585188743], [0.25, 0.396243207356], [0.3, 0.465590260597], [0.4, 0.577496705983], [0.5, 0.67814043562], [0.6, 0.757795277149], [0.7, 0.836589681423], [0.8, 0.900793399617], [0.9, 0.961500996128], [1.0, 1.0]],
	[[0.0, 0.0], [0.03, 0.08624868502], [0.07, 0.140396131363], [0.1, 0.177892433136], [0.15, 0.247864085162], [0.2, 0.316224025051], [0.25, 0.379297827105], [0.3, 0.445382145826], [0.4, 0.562124461699], [0.5, 0.660225179122], [0.6, 0.741383004777], [0.7, 0.816024804424], [0.8, 0.888016907078], [0.9, 0.952383887314], [1.0, 1.0]],
	[[0.0, 0.0], [0.03, 0.093525712069], [0.07, 0.147109200034], [0.1, 0.190071553645], [0.15, 0.262254410556], [0.2, 0.324482641933], [0.25, 0.383175060876], [0.3, 0.451383645589], [0.4, 0.569639250993], [0.5, 0.671134444031], [0.6, 0.752364681687], [0.7, 0.825914676692], [0.8, 0.911033529412], [0.9, 0.96627380398], [1.0, 1.0]],
	[[0.0, 0.0], [0.03, 0.106594868796], [0.07, 0.17202836038], [0.1, 0.205827523037], [0.15, 0.296738352682], [0.2, 0.352517263631], [0.25, 0.434064901284], [0.3, 0.50512826295], [0.4, 0.613973046883], [0.5, 0.713958546185], [0.6, 0.788763783713], [0.7, 0.854582009795], [0.8, 0.91499414673], [0.9, 0.966141104794], [1.0, 1.0]],
];

export class ColorSpaceCmykApproxSwopV2 extends AbstractColorSpaceCmykApprox {
	constructor() {
		super('--swop-v2', SWOP_V2_PRIMARIES, SWOP_V2_TONE_CURVES, true);
	}
}

const FOGRA51_PRIMARIES = [
	[0.852871327436, 0.876183294723, 0.793092611955],
	[0.162124400614, 0.240321810119, 0.570615346714],
	[0.334768904695, 0.168417352223, 0.159445098224],
	[0.058731161743, 0.04332006567, 0.168133007188],
	[0.694976860307, 0.740370680548, 0.071638595929],
	[0.077939786774, 0.179620121152, 0.071502282205],
	[0.317190327034, 0.167865853458, 0.02762111061],
	[0.0364443794, 0.038768314337, 0.034429255351],
	[0.020274363674, 0.020993070647, 0.017634154256],
	[0.012676727214, 0.014336693432, 0.016960268464],
	[0.019057566504, 0.01611494744, 0.0102017933],
	[0.014705817557, 0.013222191874, 0.010902772359],
	[0.017749051577, 0.019777417812, 0.011212172776],
	[0.012271501266, 0.015544320297, 0.010635676316],
	[0.018174523042, 0.017419124236, 0.009276698759],
	[0.014808256905, 0.015160921875, 0.009156208896],
];
const FOGRA51_TONE_CURVES = [
	[[0.0, 0.0], [0.1, 0.141209973594], [0.2, 0.276884313271], [0.3, 0.402322080331], [0.4, 0.518408011012], [0.55, 0.676572035375], [0.7, 0.816560737721], [0.85, 0.927779460273], [1.0, 1.0]],
	[[0.0, 0.0], [0.1, 0.146061472148], [0.2, 0.282620239041], [0.3, 0.40871429767], [0.4, 0.525060296175], [0.55, 0.68150908274], [0.7, 0.81804011635], [0.85, 0.927868693387], [1.0, 1.0]],
	[[0.0, 0.0], [0.1, 0.156716621782], [0.2, 0.299950356724], [0.3, 0.429408197225], [0.4, 0.546122156333], [0.55, 0.702136913704], [0.7, 0.833916381361], [0.85, 0.936456930978], [1.0, 1.0]],
	[[0.0, 0.0], [0.1, 0.160275548175], [0.2, 0.303659706811], [0.3, 0.433713084411], [0.4, 0.552004313441], [0.7, 0.839789267223], [0.85, 0.940000108187], [1.0, 1.0]],
];

export class ColorSpaceCmykApproxFogra51 extends AbstractColorSpaceCmykApprox {
	constructor() {
		super('--fogra51', FOGRA51_PRIMARIES, FOGRA51_TONE_CURVES, true, 1.15);
	}
}

const FOGRA52_PRIMARIES = [
	[0.824065086372, 0.841140200885, 0.810257321212],
	[0.207523882861, 0.267047082573, 0.571082728519],
	[0.372425987471, 0.224870454831, 0.205925582666],
	[0.112816809508, 0.103537615333, 0.205695590194],
	[0.675957749476, 0.713607894373, 0.124039408841],
	[0.122813581296, 0.201176775117, 0.122629423804],
	[0.335328976579, 0.20673234974, 0.082262313571],
	[0.080724381333, 0.083049121774, 0.079032378163],
	[0.07258232573, 0.073951222188, 0.060777948667],
	[0.059060692391, 0.062684973062, 0.058607728093],
	[0.066758480721, 0.061710612817, 0.046582300274],
	[0.055634581655, 0.054313731637, 0.045224008783],
	[0.069760842466, 0.073632728848, 0.048023262259],
	[0.053935449613, 0.059397707199, 0.045372579878],
	[0.057492256802, 0.055358915944, 0.038438586103],
	[0.048124247759, 0.048696067038, 0.037992204166],
];
const FOGRA52_TONE_CURVES = [
	[[0.0, 0.0], [0.02, 0.039086084053], [0.03, 0.058597308945], [0.05, 0.096223724541], [0.07, 0.133541053466], [0.1, 0.187630158538], [0.15, 0.267737087544], [0.2, 0.342955864856], [0.25, 0.410662376006], [0.3, 0.474546686381], [0.4, 0.587651702916], [0.5, 0.685334889257], [0.55, 0.729972367116], [0.6, 0.771768590589], [0.7, 0.849424189101], [0.75, 0.883727848831], [0.8, 0.915824782993], [0.85, 0.942470359575], [0.9, 0.967874533187], [0.95, 0.985697463463], [0.98, 0.994280006439], [1.0, 1.0]],
	[[0.0, 0.0], [0.02, 0.039577573567], [0.03, 0.059138787858], [0.05, 0.097334741285], [0.07, 0.135204636527], [0.1, 0.189782190978], [0.15, 0.2707545493], [0.2, 0.346586324179], [0.25, 0.414816769615], [0.3, 0.479262143671], [0.4, 0.592599721895], [0.5, 0.689392039961], [0.55, 0.733604746812], [0.6, 0.774983689976], [0.7, 0.851588656163], [0.75, 0.885597038825], [0.8, 0.917295063566], [0.85, 0.943771018604], [0.9, 0.968500368811], [0.95, 0.986069495961], [0.98, 0.994592647354], [1.0, 1.0]],
	[[0.0, 0.0], [0.02, 0.04272802861], [0.03, 0.063992071825], [0.05, 0.105028109331], [0.07, 0.145222795659], [0.1, 0.20340025836], [0.15, 0.288518955049], [0.2, 0.36769838847], [0.25, 0.438376826096], [0.3, 0.503754849295], [0.4, 0.617644670642], [0.5, 0.714253514838], [0.55, 0.757591272779], [0.6, 0.797494836007], [0.7, 0.869248656106], [0.75, 0.900264127862], [0.8, 0.928687552869], [0.85, 0.951839647956], [0.9, 0.973159118745], [0.95, 0.988244724606], [0.98, 0.995410387935], [1.0, 1.0]],
	[[0.0, 0.0], [0.02, 0.043747769458], [0.03, 0.065046285422], [0.05, 0.106680847369], [0.07, 0.147776157269], [0.1, 0.206749452693], [0.15, 0.293408310804], [0.2, 0.373285751333], [0.25, 0.444505726851], [0.3, 0.510467808927], [0.4, 0.624309717321], [0.5, 0.721878878024], [0.6, 0.805154968317], [0.7, 0.875688142374], [0.75, 0.906263097548], [0.8, 0.933206142498], [0.85, 0.955607680456], [0.9, 0.975384341924], [0.95, 0.989137568518], [0.98, 0.995738210761], [1.0, 1.0]],
];

export class ColorSpaceCmykApproxFogra52 extends AbstractColorSpaceCmykApprox {
	constructor() {
		super('--fogra52', FOGRA52_PRIMARIES, FOGRA52_TONE_CURVES, true, 1.11);
	}
}

export const CMYK_APPROX_SWOP_V2 = new ColorSpaceCmykApproxSwopV2();
export const CMYK_APPROX_FOGRA51 = new ColorSpaceCmykApproxFogra51();
export const CMYK_APPROX_FOGRA52 = new ColorSpaceCmykApproxFogra52();
