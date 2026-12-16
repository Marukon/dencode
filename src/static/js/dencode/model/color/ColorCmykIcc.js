import instantiateLcms, {
	BYTES_SH,
	CHANNELS_SH,
	COLORSPACE_SH,
	FLOAT_SH,
	INTENT_RELATIVE_COLORIMETRIC,
	PT_CMYK,
	PT_XYZ,
} from 'lcms-wasm';
import { ColorSpace } from './ColorSpace.js';
import { AbstractColorSpaceCmykProfile } from './ColorCmykApprox.js';

const TYPE_XYZ_FLT = FLOAT_SH(1) | COLORSPACE_SH(PT_XYZ) | CHANNELS_SH(3) | BYTES_SH(4);
const TYPE_CMYK_FLT = FLOAT_SH(1) | COLORSPACE_SH(PT_CMYK) | CHANNELS_SH(4) | BYTES_SH(4);

let cmsPromise = null;
let customProfileLoader = null;

export function setIccProfileLoader(loaderFn) {
	customProfileLoader = loaderFn;
}

async function getLcmsInstance() {
	if (!cmsPromise) {
		cmsPromise = instantiateLcms();
	}
	return cmsPromise;
}

async function defaultLoadProfileBytes(fileName) {
	if (customProfileLoader) {
		return customProfileLoader(fileName);
	}
	if (typeof window !== 'undefined' && typeof fetch === 'function') {
		const res = await fetch(`/static/color_profiles/${fileName}`);
		if (!res.ok) {
			throw new Error(`Failed to fetch ICC profile ${fileName}: ${res.status}`);
		}
		return new Uint8Array(await res.arrayBuffer());
	}
	// Node environment (unit tests / SSR checks)
	const fsSpec = 'node:' + 'fs/promises';
	const pathSpec = 'node:' + 'path';
	const urlSpec = 'node:' + 'url';
	const [fs, path, { fileURLToPath }] = await Promise.all([
		import(/* @vite-ignore */ fsSpec),
		import(/* @vite-ignore */ pathSpec),
		import(/* @vite-ignore */ urlSpec),
	]);
	const __dirname = path.dirname(fileURLToPath(import.meta.url));
	const candidates = [
		path.resolve(__dirname, '../../../../../main/resources/color_profiles', fileName),
		path.resolve(__dirname, '../../../../public/static/color_profiles', fileName),
	];
	for (const candidate of candidates) {
		try {
			return new Uint8Array(await fs.readFile(candidate));
		} catch {
			// try next candidate
		}
	}
	throw new Error(`ICC profile resource not found: ${fileName}`);
}

export class AbstractColorSpaceCmykIcc extends AbstractColorSpaceCmykProfile {
	constructor(cssColorSpaceName, iccProfileResourceName) {
		super(cssColorSpaceName);
		this.iccProfileResourceName = iccProfileResourceName;
		this._cms = null;
		this._transformXyzToCmyk = 0;
		this._transformCmykToXyz = 0;
		this._loadPromise = null;
	}

	isLoaded() {
		return this._cms !== null && this._transformXyzToCmyk !== 0 && this._transformCmykToXyz !== 0;
	}

	async ensureLoaded() {
		if (this.isLoaded()) {
			return this;
		}
		if (!this._loadPromise) {
			this._loadPromise = (async () => {
				const [cms, iccBytes] = await Promise.all([
					getLcmsInstance(),
					defaultLoadProfileBytes(this.iccProfileResourceName),
				]);

				const ptr = cms._malloc(iccBytes.length);
				let hCmyk = 0;
				try {
					cms.HEAPU8.set(iccBytes, ptr);
					hCmyk = cms._cmsOpenProfileFromMem(ptr, iccBytes.length);
				} finally {
					cms._free(ptr);
				}
				if (!hCmyk) {
					throw new Error(`Failed to open ICC profile: ${this.iccProfileResourceName}`);
				}

				const hXyz = cms.cmsCreateXYZProfile();
				if (!hXyz) {
					cms.cmsCloseProfile(hCmyk);
					throw new Error('Failed to create XYZ profile in lcms-wasm');
				}

				const xyzToCmyk = cms.cmsCreateTransform(
					hXyz,
					TYPE_XYZ_FLT,
					hCmyk,
					TYPE_CMYK_FLT,
					INTENT_RELATIVE_COLORIMETRIC,
					0,
				);
				const cmykToXyz = cms.cmsCreateTransform(
					hCmyk,
					TYPE_CMYK_FLT,
					hXyz,
					TYPE_XYZ_FLT,
					INTENT_RELATIVE_COLORIMETRIC,
					0,
				);
				cms.cmsCloseProfile(hXyz);
				cms.cmsCloseProfile(hCmyk);

				if (!xyzToCmyk || !cmykToXyz) {
					if (xyzToCmyk) cms.cmsDeleteTransform(xyzToCmyk);
					if (cmykToXyz) cms.cmsDeleteTransform(cmykToXyz);
					throw new Error(`Failed to create LittleCMS transforms for ${this.iccProfileResourceName}`);
				}

				this._cms = cms;
				this._transformXyzToCmyk = xyzToCmyk;
				this._transformCmykToXyz = cmykToXyz;
				return this;
			})().catch((err) => {
				this._loadPromise = null;
				throw err;
			});
		}
		return this._loadPromise;
	}

	convertFromXyz(xyz) {
		if (!this.isLoaded()) {
			throw new Error(`ICC profile not loaded yet: ${this.iccProfileResourceName}`);
		}
		const xyzD50 = ColorSpace.xyzD65ToD50(xyz);
		const input = new Float32Array([xyzD50[0], xyzD50[1], xyzD50[2]]);
		const out = this._cms.cmsDoTransform(this._transformXyzToCmyk, input, 1);
		return [out[0] / 100.0, out[1] / 100.0, out[2] / 100.0, out[3] / 100.0];
	}

	convertToXyzD50(cmyk) {
		if (!this.isLoaded()) {
			throw new Error(`ICC profile not loaded yet: ${this.iccProfileResourceName}`);
		}
		const input = new Float32Array([cmyk[0] * 100.0, cmyk[1] * 100.0, cmyk[2] * 100.0, cmyk[3] * 100.0]);
		const out = this._cms.cmsDoTransform(this._transformCmykToXyz, input, 1);
		return [out[0], out[1], out[2]];
	}
}

export class ColorSpaceCmykFogra39 extends AbstractColorSpaceCmykIcc {
	constructor() {
		super('--fogra39', 'Coated_Fogra39L_VIGC_300.icc');
	}
}

export class ColorSpaceCmykGracol2013 extends AbstractColorSpaceCmykIcc {
	constructor() {
		super('--gracol2013', 'GRACoL2013_CRPC6.icc');
	}
}

export class ColorSpaceCmykSwop2013C3 extends AbstractColorSpaceCmykIcc {
	constructor() {
		super('--swop2013-c3', 'SWOP2013C3_CRPC5.icc');
	}
}

export const CMYK_FOGRA39 = new ColorSpaceCmykFogra39();
export const CMYK_GRACOL2013 = new ColorSpaceCmykGracol2013();
export const CMYK_SWOP2013_C3 = new ColorSpaceCmykSwop2013C3();

const ICC_SPACES_BY_PREFIX = [
	['--fogra39', CMYK_FOGRA39],
	['--gracol2013', CMYK_GRACOL2013],
	['--swop2013-c3', CMYK_SWOP2013_C3],
];

export function getIccSpaceByProfileKey(profileKey) {
	switch (profileKey) {
		case 'fogra39':
		case '--fogra39':
			return CMYK_FOGRA39;
		case 'gracol2013':
		case '--gracol2013':
			return CMYK_GRACOL2013;
		case 'swop2013-c3':
		case '--swop2013-c3':
			return CMYK_SWOP2013_C3;
		default:
			return null;
	}
}

export async function preloadIccForColorString(val) {
	if (!val || typeof val !== 'string') {
		return;
	}
	const lower = val.trim().toLowerCase();
	if (!lower.startsWith('color')) {
		return;
	}
	for (const [token, space] of ICC_SPACES_BY_PREFIX) {
		if (lower.includes(token)) {
			await space.ensureLoaded();
		}
	}
}
