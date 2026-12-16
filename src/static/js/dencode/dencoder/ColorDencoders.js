import { CMYK_APPROX_FOGRA51, CMYK_APPROX_FOGRA52, CMYK_APPROX_SWOP_V2 } from '../model/color/ColorCmykApprox.js';
import { CMYK_FOGRA39, CMYK_GRACOL2013, CMYK_SWOP2013_C3, getIccSpaceByProfileKey, preloadIccForColorString } from '../model/color/ColorCmykIcc.js';
import {
	A98_RGB,
	CMYK,
	ColorSpaceA98Rgb,
	ColorSpaceDisplayP3,
	ColorSpaceProphotoRgb,
	ColorSpaceRec2020,
	ColorSpaceRgb,
	ColorSpaceSrgbLinear,
	DISPLAY_P3,
	HSL,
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
} from '../model/color/ColorSpaces.js';
import { dencodeLines } from './DencodeUtils.js';

const RGB_HEX_RGBA = RGB.with(ColorSpaceRgb.FORMATTER_HEX_RGBA);
const RGB_HEX_ARGB = RGB.with(ColorSpaceRgb.FORMATTER_HEX_ARGB);
const RGB_PERCENTAGE = RGB.with(ColorSpaceRgb.FORMATTER_PERCENTAGE);
const SRGB_RATIO = RGB.with(ColorSpaceRgb.FORMATTER_COLOR_SRGB_RATIO);
const SRGB_PERCENTAGE = RGB.with(ColorSpaceRgb.FORMATTER_COLOR_SRGB_PERCENTAGE);
const SRGB_LINEAR_PERCENTAGE = SRGB_LINEAR.with(ColorSpaceSrgbLinear.FORMATTER_PERCENTAGE);
const DISPLAY_P3_PERCENTAGE = DISPLAY_P3.with(ColorSpaceDisplayP3.FORMATTER_PERCENTAGE);
const A98_RGB_PERCENTAGE = A98_RGB.with(ColorSpaceA98Rgb.FORMATTER_PERCENTAGE);
const PROPHOTO_RGB_PERCENTAGE = PROPHOTO_RGB.with(ColorSpaceProphotoRgb.FORMATTER_PERCENTAGE);
const REC2020_PERCENTAGE = REC2020.with(ColorSpaceRec2020.FORMATTER_PERCENTAGE);

function getRgbColorSpace(colorSpaceId, notation) {
	const percentage = notation === 'percentage';
	switch (colorSpaceId) {
		case 'srgb': return percentage ? SRGB_PERCENTAGE : SRGB_RATIO;
		case 'srgb-linear': return percentage ? SRGB_LINEAR_PERCENTAGE : SRGB_LINEAR;
		case 'display-p3': return percentage ? DISPLAY_P3_PERCENTAGE : DISPLAY_P3;
		case 'a98-rgb': return percentage ? A98_RGB_PERCENTAGE : A98_RGB;
		case 'prophoto-rgb': return percentage ? PROPHOTO_RGB_PERCENTAGE : PROPHOTO_RGB;
		case 'rec2020': return percentage ? REC2020_PERCENTAGE : REC2020;
		default: return percentage ? RGB_PERCENTAGE : RGB;
	}
}

function getCmykColorSpace(profile) {
	switch (profile) {
		case 'fogra39': return CMYK_FOGRA39;
		case 'gracol2013': return CMYK_GRACOL2013;
		case 'swop2013-c3': return CMYK_SWOP2013_C3;
		case 'swop-v2': return CMYK_APPROX_SWOP_V2;
		case 'fogra51': return CMYK_APPROX_FOGRA51;
		case 'fogra52': return CMYK_APPROX_FOGRA52;
		default: return CMYK;
	}
}

export async function ensureColorDependencies(cond) {
	await preloadIccForColorString(cond.value());
	const iccSpace = getIccSpaceByProfileKey(cond.option('color.cmyk.profile', 'naive'));
	if (iccSpace) {
		await iccSpace.ensureLoaded();
	}
}

export function encColorName(cond) {
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : RGB_NAME.format(color.rgb(), color.alpha())));
}

export function encColorRgbHex(cond) {
	const hexNotation = cond.option('color.rgb.hex-notation', 'rrggbbaa');
	const cs = hexNotation === 'aarrggbb' ? RGB_HEX_ARGB : RGB_HEX_RGBA;
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : cs.convert(color).toString()));
}

export function encColorRgb(cond) {
	const csId = cond.option('color.rgb.color-space', 'rgb');
	const notation = cond.option('color.rgb.notation', 'number');
	const cs = getRgbColorSpace(csId, notation);
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : cs.convert(color).toString()));
}

export function encColorHsl(cond) {
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : HSL.convert(color).toString()));
}

export function encColorHwb(cond) {
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : HWB.convert(color).toString()));
}

export function encColorLab(cond) {
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : LAB.convert(color).toString()));
}

export function encColorLch(cond) {
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : LCH.convert(color).toString()));
}

export function encColorOklab(cond) {
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : OKLAB.convert(color).toString()));
}

export function encColorOklch(cond) {
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : OKLCH.convert(color).toString()));
}

export function encColorCmyk(cond) {
	const profile = cond.option('color.cmyk.profile', 'naive');
	const cs = getCmykColorSpace(profile);
	return dencodeLines(cond.valueAsColors(), (color) => (color == null ? null : cs.convert(color).toString()));
}
