import { CMYK_APPROX_FOGRA51, CMYK_APPROX_FOGRA52, CMYK_APPROX_SWOP_V2 } from '../model/color/ColorCmykApprox.js';
import { CMYK_FOGRA39, CMYK_GRACOL2013, CMYK_SWOP2013_C3, preloadIccForColorString } from '../model/color/ColorCmykIcc.js';
import {
	A98_RGB,
	CMY,
	CMYK,
	DISPLAY_P3,
	HSL,
	HSV,
	HWB,
	LAB,
	LCH,
	OKLAB,
	OKLCH,
	PROPHOTO_RGB,
	REC2020,
	RGB,
	RGB_NAME,
	SRGB_LINEAR,
	XYZ,
	XYZ_D50,
} from '../model/color/ColorSpaces.js';

const COLOR_MAX_LENGTH = 80;

const PARSE_ORDER = [
	RGB_NAME,
	RGB,
	SRGB_LINEAR,
	A98_RGB,
	DISPLAY_P3,
	PROPHOTO_RGB,
	REC2020,
	HSL,
	HSV,
	HWB,
	LAB,
	LCH,
	OKLAB,
	OKLCH,
	XYZ,
	XYZ_D50,
	CMYK,
	CMYK_FOGRA39,
	CMYK_GRACOL2013,
	CMYK_SWOP2013_C3,
	CMYK_APPROX_SWOP_V2,
	CMYK_APPROX_FOGRA51,
	CMYK_APPROX_FOGRA52,
	CMY,
];

export function parseColor(val) {
	if (val == null || val.length === 0) {
		return null;
	}
	if (COLOR_MAX_LENGTH < val.length) {
		return null;
	}
	const v = val.trim().toLowerCase();
	for (const space of PARSE_ORDER) {
		try {
			const color = space.parseColor(v);
			if (color !== null) {
				return color;
			}
		} catch {
			return null;
		}
	}
	return null;
}

export async function parseColorAsync(val) {
	await preloadIccForColorString(val);
	return parseColor(val);
}
