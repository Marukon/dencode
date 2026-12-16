import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DENCODER_DEFS } from '../src/static/js/dencode/DencodeMapper.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PAGES_SRC_DIR = path.join(ROOT_DIR, 'src/main/webapp/WEB-INF/pages');
const MSG_FILE = path.join(ROOT_DIR, 'src/main/resources/messages_zh_CN.properties');
const OUT_DIR = path.join(ROOT_DIR, 'src/static');
const PUBLIC_DIR = path.join(OUT_DIR, 'public');

const BASE_URL = 'https://dencode.com';

const MESSAGE_OVERRIDES = {
	'string.japanese-kana.title': '日文假名 / 罗马字在线转换',
	'cipher.all.desc': '可以进行多种古典密码的加密与解密，例如凯撒密码 / ROT / 恩尼格玛密码等。',
	'label.ok': '确定',
};

const POLICY_HTML_ZH_CN = `<h3>本地运行与隐私保护</h3>
<p>本工具的所有编码、解码、哈希计算与色彩空间转换均完全在您的浏览器本地执行，不会向任何服务器发送或上传您输入的文本、文件或图片内容。</p>

<h3>本地存储</h3>
<p>为保留您的常用编码器选项、界面设置以及跨页面切换时的输入文本，本工具仅在浏览器的 <code>localStorage</code> 和 <code>sessionStorage</code> 中保存必要的本地状态。</p>

<h3>第三方脚本与离线识别</h3>
<p>本纯静态版本已移除访问统计与第三方广告脚本，不使用追踪 Cookie。仅当您主动点击“从图片读取文字”或“从条形码/二维码图片读取”时，浏览器才会按需从公共 CDN 加载本地 OCR（Tesseract.js）或扫码（ZXing）组件在本地完成识别。</p>`;

function decodeJavaProperties(content) {
	const rawLines = content.split(/\r?\n/);
	const logicalLines = [];
	let current = '';
	for (const raw of rawLines) {
		if (!current && (!raw.trim() || raw.trimStart().startsWith('#') || raw.trimStart().startsWith('!'))) {
			continue;
		}
		let trimmedTrailing = raw;
		let backslashes = 0;
		for (let i = raw.length - 1; i >= 0 && raw[i] === '\\'; i--) {
			backslashes++;
		}
		const isContinued = backslashes % 2 === 1;
		if (isContinued) {
			trimmedTrailing = raw.slice(0, -1);
			current += (current ? raw.replace(/^\s+/, '') : trimmedTrailing);
			if (current && raw !== trimmedTrailing) {
				// handled above only if !current; normalize properly:
			}
		} else {
			current += (current ? raw.replace(/^\s+/, '') : raw);
			logicalLines.push(current);
			current = '';
		}
	}
	if (current) logicalLines.push(current);

	// Re-join cleanly for line continuations
	const props = Object.create(null);
	const cleanLines = [];
	let acc = '';
	let continuing = false;
	for (const line of rawLines) {
		const s = continuing ? line.replace(/^[ \t\f]+/, '') : line;
		if (!continuing && (!s.trim() || s.trimStart().startsWith('#') || s.trimStart().startsWith('!'))) {
			continue;
		}
		let bs = 0;
		for (let i = s.length - 1; i >= 0 && s[i] === '\\'; i--) bs++;
		if (bs % 2 === 1) {
			acc += s.slice(0, -1);
			continuing = true;
		} else {
			acc += s;
			cleanLines.push(acc);
			acc = '';
			continuing = false;
		}
	}
	if (acc) cleanLines.push(acc);

	for (const line of cleanLines) {
		const eqIdx = line.search(/(?<!\\)[=:]/);
		if (eqIdx === -1) continue;
		const key = unescapeProp(line.slice(0, eqIdx).trim());
		const val = unescapeProp(line.slice(eqIdx + 1).replace(/^[ \t]+/, ''));
		props[key] = val;
	}
	return props;
}

function unescapeProp(str) {
	return str.replace(/\\u([0-9a-fA-F]{4})|\\([tnfr\\"'=: ])/g, (_, hex, esc) => {
		if (hex) return String.fromCharCode(parseInt(hex, 16));
		switch (esc) {
			case 't': return '\t';
			case 'n': return '\n';
			case 'r': return '\r';
			case 'f': return '\f';
			default: return esc;
		}
	});
}

function escapeHtml(str) {
	return String(str ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function buildRoutes() {
	const types = ['cipher', 'color', 'date', 'hash', 'number', 'string'];
	const methodsByType = Object.create(null);
	for (const t of types) methodsByType[t] = [];

	const routes = [
		{ type: 'all', method: 'all.all', currentPath: '', outFile: 'index.html' },
	];

	for (const m of Object.keys(DENCODER_DEFS)) {
		if (m === '*' || m === 'all.all' || m.endsWith('.all')) continue;
		const [t] = m.split('.');
		if (methodsByType[t]) methodsByType[t].push(m);
	}

	for (const t of types) {
		routes.push({
			type: t,
			method: `${t}.all`,
			currentPath: `${t}/`,
			outFile: `${t}/index.html`,
		});
		for (const m of methodsByType[t]) {
			const rel = m.replace('.', '/') + '/';
			routes.push({
				type: t,
				method: m,
				currentPath: rel,
				outFile: `${rel}index.html`,
			});
		}
	}
	return { routes, types, methodsByType };
}

function findTopLevelChar(s, target, from = 0) {
	let p = 0;
	let b = 0;
	let inSq = false;
	for (let i = from; i < s.length; i++) {
		const ch = s[i];
		if (ch === "'" && s[i - 1] !== '\\') {
			inSq = !inSq;
		} else if (!inSq) {
			if (ch === '(') p++;
			else if (ch === ')') p--;
			else if (ch === '[') b++;
			else if (ch === ']') b--;
			else if (p === 0 && b === 0 && s.startsWith(target, i)) {
				return i;
			}
		}
	}
	return -1;
}

function splitTopLevel(s, sep) {
	const parts = [];
	let start = 0;
	while (true) {
		const idx = findTopLevelChar(s, sep, start);
		if (idx === -1) {
			parts.push(s.slice(start));
			break;
		}
		parts.push(s.slice(start, idx));
		start = idx + sep.length;
	}
	return parts;
}

function evalExpr(expr, ctx) {
	let s = expr.trim();
	while (s.startsWith('(') && s.endsWith(')')) {
		let depth = 0;
		let wrapsWhole = true;
		let inSq = false;
		for (let i = 0; i < s.length; i++) {
			if (s[i] === "'" && s[i - 1] !== '\\') inSq = !inSq;
			else if (!inSq) {
				if (s[i] === '(') depth++;
				else if (s[i] === ')') depth--;
				if (depth === 0 && i < s.length - 1) {
					wrapsWhole = false;
					break;
				}
			}
		}
		if (!wrapsWhole || depth !== 0) break;
		s = s.slice(1, -1).trim();
	}

	const qIdx = findTopLevelChar(s, '?');
	if (qIdx !== -1) {
		const colonIdx = findTopLevelChar(s, ':', qIdx + 1);
		if (colonIdx !== -1) {
			const cond = evalExpr(s.slice(0, qIdx), ctx);
			return evalExpr(cond ? s.slice(qIdx + 1, colonIdx) : s.slice(colonIdx + 1), ctx);
		}
	}

	const orParts = splitTopLevel(s, ' or ');
	if (orParts.length > 1) {
		return orParts.some((part) => evalExpr(part, ctx));
	}

	const concatParts = splitTopLevel(s, '+=');
	if (concatParts.length > 1) {
		return concatParts.map((part) => evalExpr(part, ctx)).join('');
	}

	if (s.startsWith('dc:h(') && s.endsWith(')')) {
		return escapeHtml(evalExpr(s.slice(5, -1), ctx));
	}
	if (s === 'baseURL') return ctx.baseURL;
	if (s === 'basePath' || s === 'pageContext.request.contextPath') return '';
	if (s === 'currentPath') return ctx.currentPath;
	if (s === 'type') return ctx.type;
	if (s === 'method') return ctx.method;
	if (s === 'v') return '';
	if (s === 'oe') return 'UTF-8';
	if (s === 'oex') return ctx.msg['oe.ext.default'] || 'GB18030';
	if (s === 'nl') return 'lf';
	if (s === 'tz') return 'UTC';
	if (s === 'hasEncoder') return ctx.def.hasEncoder;
	if (s === 'hasDecoder') return ctx.def.hasDecoder;
	if (s === 'dencoderDefsJson') return ctx.dencoderDefsJson;
	if (s === 'methodDescIncPagePath') return ctx.vars.methodDescIncPagePath;

	const eqMatch = /^(.+?)\s+(eq|ne)\s+'([^']+)'$/.exec(s);
	if (eqMatch) {
		const lhs = evalExpr(eqMatch[1], ctx);
		return eqMatch[2] === 'eq' ? lhs === eqMatch[3] : lhs !== eqMatch[3];
	}

	const containsMatch = /^(types|methods)\.contains\('([^']+)'\)$/.exec(s);
	if (containsMatch) {
		const set = containsMatch[1] === 'types' ? ctx.availableTypes : ctx.availableMethods;
		return set.includes(containsMatch[2]);
	}

	const startsEnds = /^(.+?)\.endsWith\('([^']+)'\)$/.exec(s);
	if (startsEnds) {
		return String(evalExpr(startsEnds[1], ctx)).endsWith(startsEnds[2]);
	}

	const fileExistsMatch = /^dc:fileExists\(pageContext,\s*(.+)\)$/.exec(s);
	if (fileExistsMatch) {
		const p = evalExpr(fileExistsMatch[1], ctx);
		const rel = p.replace(/^\/WEB-INF\/pages\//, '');
		return fs.existsSync(path.join(PAGES_SRC_DIR, rel));
	}

	if (s.startsWith("msg['") && s.endsWith("']") && findTopLevelChar(s, "'", 5) === s.length - 2) {
		const k = s.slice(5, -2);
		if (!(k in ctx.msg)) {
			throw new Error(`Missing message key: ${k}`);
		}
		return ctx.msg[k];
	}
	const msgDynMatch = /^msg\[(.+)\]$/.exec(s);
	if (msgDynMatch) {
		const k = evalExpr(msgDynMatch[1], ctx);
		if (!(k in ctx.msg)) {
			throw new Error(`Missing dynamic message key: ${k}`);
		}
		return ctx.msg[k];
	}

	if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
		return s.slice(1, -1);
	}

	throw new Error(`Unsupported EL expression: ${expr}`);
}

function processCIf(html, ctx) {
	// Resolve innermost <c:if ...>...</c:if> iteratively
	const openRe = /<c:if\s+test="\$\{([^"]+)\}">/g;
	const closeTag = '</c:if>';
	let cur = html;

	while (true) {
		let lastMatch = null;
		openRe.lastIndex = 0;
		let m;
		while ((m = openRe.exec(cur)) !== null) {
			const nextOpen = cur.indexOf('<c:if ', m.index + m[0].length);
			const nextClose = cur.indexOf(closeTag, m.index + m[0].length);
			if (nextClose !== -1 && (nextOpen === -1 || nextClose < nextOpen)) {
				lastMatch = { match: m, closeIdx: nextClose };
				break;
			}
		}
		if (!lastMatch) break;
		const { match, closeIdx } = lastMatch;
		const condResult = Boolean(evalExpr(match[1], ctx));
		const inner = condResult ? cur.slice(match.index + match[0].length, closeIdx) : '';
		cur = cur.slice(0, match.index) + inner + cur.slice(closeIdx + closeTag.length);
	}

	if (cur.includes('<c:if') || cur.includes('</c:if>')) {
		throw new Error('Unbalanced <c:if> remaining in template');
	}
	return cur;
}

function processCChoose(html, ctx) {
	return html.replace(/<c:choose>([\s\S]*?)<\/c:choose>/g, (_, body) => {
		const whenRe = /<c:when\s+test="\$\{([^"]+)\}">([\s\S]*?)<\/c:when>/g;
		let m;
		while ((m = whenRe.exec(body)) !== null) {
			if (evalExpr(m[1], ctx)) {
				return m[2];
			}
		}
		const otherwiseMatch = /<c:otherwise>([\s\S]*?)<\/c:otherwise>/.exec(body);
		return otherwiseMatch ? otherwiseMatch[1] : '';
	});
}

function prepareTemplateSkeleton(rawJsp) {
	let tpl = rawJsp;

	// Strip top JSP page & taglib directives
	tpl = tpl.replace(/^(<%@[\s\S]*?%>)+/m, '');

	// Remove multi-language alternate links & locale switcher
	tpl = tpl.replace(/\t*<c:forEach var="loc"[\s\S]*?<\/c:forEach>\r?\n/, '');
	tpl = tpl.replace(/\t*<link rel="alternate" hreflang="x-default"[^\n]*\r?\n/, '');
	tpl = tpl.replace(/\t*<div id="localeMenu"[\s\S]*?<\/div>\s*\r?\n\t*\r?\n/, '');

	// Head additions & updates
	tpl = tpl.replace(
		'<meta name="viewport" content="width=device-width, initial-scale=1" />',
		'<meta name="viewport" content="width=device-width, initial-scale=1" />\n\t<meta name="color-scheme" content="light dark" />\n\t<link rel="canonical" href="${baseURL}/${currentPath}" />',
	);
	tpl = tpl.replace(
		'<link rel="icon" type="image/png" sizes="192x192" href="${pageContext.request.contextPath}/static/img/icons/icon-192.png" />',
		'<link rel="icon" href="/favicon.ico" sizes="any" />\n\t<link rel="icon" type="image/png" sizes="192x192" href="/static/img/icons/icon-192.png" />',
	);
	tpl = tpl.replace(
		/<link rel="stylesheet" href="\$\{pageContext\.request\.contextPath\}\/static\/css\/main\.css[^"]*" \/>/,
		'<link rel="stylesheet" href="/css/main.css" />',
	);
	tpl = tpl.replace(
		/<script defer src="\$\{pageContext\.request\.contextPath\}\/static\/js\/all\.min\.js[^"]*"><\/script>/,
		'<script type="module" src="/js/main.js"></script>',
	);

	// Localize navbar tagline
	tpl = tpl.replace(
		'<span class="navbar-text">Enjoy encoding &amp; decoding!</span>',
		'<span class="navbar-text">乐享编码与解码之美！</span>',
	);

	// Replace #tzMenuItems loop with lightweight UTC SSR fallback
	tpl = tpl.replace(
		/<ul id="tzMenuItems">[\s\S]*?<\/ul>/,
		'<ul id="tzMenuItems"><li data-tz="UTC" tabindex="0">+00:00 UTC</li></ul>',
	);

	// Add single semantic h1 inside <main>
	tpl = tpl.replace(
		'<main role="main">',
		`<main role="main">\n\t\t<h1 class="visually-hidden">\${dc:h(method eq 'all.all' ? msg['site.name'] : msg[method += '.title'])}</h1>`,
	);

	// Remove ads (#adBottom and #adMiddleTmpl)
	tpl = tpl.replace(/\t*<div id="adBottom"[\s\S]*?<\/div>\s*\r?\n\t*\r?\n/, '');
	tpl = tpl.replace(/\t*<template id="adMiddleTmpl">[\s\S]*?<\/template>\s*\r?\n\t*\r?\n/, '');

	// Localize CMYK profiles
	tpl = tpl
		.replaceAll('<option value="naive">Naive CMYK</option>', '<option value="naive">简单 CMYK（线性公式）</option>')
		.replaceAll('<option value="swop-v2">U.S. Web Coated (SWOP) v2 (Approx.)</option>', '<option value="swop-v2">U.S. Web Coated (SWOP) v2（近似）</option>')
		.replaceAll('<option value="fogra51">FOGRA51 - Coated (Approx.)</option>', '<option value="fogra51">FOGRA51 - 涂布纸（近似）</option>')
		.replaceAll('<option value="fogra52">FOGRA52 - Uncoated (Approx.)</option>', '<option value="fogra52">FOGRA52 - 非涂布纸（近似）</option>');

	// Localize Enigma machine labels concisely
	const enigmaLabels = [
		['<option value="M4" data-reflectors="UKW-B,UKW-C,UKW-D" data-rotors="I,II,III,IV,V,VI,VII,VIII" data-has="4wheels,plugboard,ukwd">Enigma M4 (U-boat Enigma)</option>',
		 '<option value="M4" data-reflectors="UKW-B,UKW-C,UKW-D" data-rotors="I,II,III,IV,V,VI,VII,VIII" data-has="4wheels,plugboard,ukwd">Enigma M4（潜艇型号）</option>'],
		['<option value="Norway" data-reflectors="UKW" data-rotors="I,II,III,IV,V" data-has="plugboard">Norway Enigma "Norenigma"</option>',
		 '<option value="Norway" data-reflectors="UKW" data-rotors="I,II,III,IV,V" data-has="plugboard">Norway Enigma "Norenigma"（挪威版）</option>'],
		['<option value="Sonder" data-reflectors="UKW" data-rotors="I,II,III" data-has="plugboard">Sondermaschine (Special machine)</option>',
		 '<option value="Sonder" data-reflectors="UKW" data-rotors="I,II,III" data-has="plugboard">Sondermaschine（特种型号）</option>'],
		['<option value="D" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Enigma D (Commercial Enigma A26)</option>',
		 '<option value="D" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Enigma D（商用 A26）</option>'],
		['<option value="K" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Enigma K (Commercial Enigma A27)</option>',
		 '<option value="K" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Enigma K（商用 A27）</option>'],
		['<option value="KD" data-reflectors="UKW,UKW-D" data-rotors="I,II,III" data-has="ukwd">Enigma KD (Enigma K with UKW-D)</option>',
		 '<option value="KD" data-reflectors="UKW,UKW-D" data-rotors="I,II,III" data-has="ukwd">Enigma KD（带 UKW-D 的 K 型）</option>'],
		['<option value="Swiss-K" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Swiss-K (Swiss Enigma K variant)</option>',
		 '<option value="Swiss-K" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Swiss-K（瑞士 Enigma K 变体）</option>'],
		['<option value="Railway" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Railway Enigma "Rocket I"</option>',
		 '<option value="Railway" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">铁路恩尼格玛 "Rocket I"</option>'],
		['<option value="T" data-reflectors="UKW" data-rotors="I,II,III,IV,V,VI,VII,VIII" data-has="settable-reflector">Enigma T "Tirpitz" (Japanese Enigma)</option>',
		 '<option value="T" data-reflectors="UKW" data-rotors="I,II,III,IV,V,VI,VII,VIII" data-has="settable-reflector">Enigma T "Tirpitz"（日军型号）</option>'],
		['<option value="Spanish-D" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Spanish Enigma, wiring D</option>',
		 '<option value="Spanish-D" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">西班牙恩尼格玛（D 线序）</option>'],
		['<option value="Spanish-F" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">Spanish Enigma, wiring F</option>',
		 '<option value="Spanish-F" data-reflectors="UKW" data-rotors="I,II,III" data-has="settable-reflector">西班牙恩尼格玛（F 线序）</option>'],
		['<option value="Spanish-Delta" data-reflectors="UKW" data-rotors="I,II,III,IV,V" data-has="settable-reflector">Spanish Enigma, Delta (A 16081)</option>',
		 '<option value="Spanish-Delta" data-reflectors="UKW" data-rotors="I,II,III,IV,V" data-has="settable-reflector">西班牙恩尼格玛 Delta (A 16081)</option>'],
		['<option value="Spanish-S" data-reflectors="UKW" data-rotors="I,II,III,IV,V" data-has="plugboard,settable-reflector">Spanish Enigma, Sonderschaltung / Delta (A 16101)</option>',
		 '<option value="Spanish-S" data-reflectors="UKW" data-rotors="I,II,III,IV,V" data-has="plugboard,settable-reflector">西班牙恩尼格玛 Sonderschaltung / Delta (A 16101)</option>'],
	];
	for (const [src, dst] of enigmaLabels) {
		tpl = tpl.replaceAll(src, dst);
	}

	// Add closedby="any" on modal dialogs and update policy modal content
	tpl = tpl
		.replace('<dialog id="messageDialog" class="modal">', '<dialog id="messageDialog" class="modal" closedby="any">')
		.replace('<dialog id="policyDialog" class="modal">', '<dialog id="policyDialog" class="modal" closedby="any">')
		.replace(
			/<div class="modal-body">\s*<c:choose>[\s\S]*?<\/c:choose>\s*<\/div>/,
			`<div class="modal-body">\n${POLICY_HTML_ZH_CN}\n\t</div>`,
		);

	// Ensure clean trailing slashes on #typeMenu links (except root "/")
	tpl = tpl.replace(/(<ul id="typeMenu"[\s\S]*?<\/nav>)/, (navBlock) =>
		navBlock.replace(/href="\$\{dc:h\(basePath\)\}(\/[a-z0-9-]+(?:\/[a-z0-9-]+)?)"/g, 'href="$1/"')
			.replace(/href="\$\{dc:h\(basePath\)\}\/"/g, 'href="/"'),
	);

	// Remove unused #scriptTesseract / #scriptZXing broken whitespace if desired, keep clean tags intact

	return tpl;
}

function renderMethodDesc(incRelPath) {
	const fullPath = path.join(PAGES_SRC_DIR, incRelPath);
	if (!fs.existsSync(fullPath)) return '';
	let html = fs.readFileSync(fullPath, 'utf8');
	html = html.replace(/^(<%@[\s\S]*?%>)+/m, '');
	html = html.replace(/\$\{dc:h\(basePath\)\}(\/[a-z0-9-]+\/[a-z0-9-]+)"/g, '$1/"');
	html = html.replaceAll('${dc:h(basePath)}', '');
	return html;
}

function renderRoute(skeleton, route, allTypes, methodsByType, msg, dencoderDefsJson) {
	const availableTypes = route.type === 'all' ? allTypes : [route.type];
	const availableMethods = route.type === 'all'
		? Object.values(methodsByType).flat()
		: (route.method.endsWith('.all') ? methodsByType[route.type] : [route.method]);

	const def = DENCODER_DEFS[route.method];
	if (!def) {
		throw new Error(`Missing definition in DencodeMapper for ${route.method}`);
	}

	const ctx = {
		baseURL: BASE_URL,
		type: route.type,
		method: route.method,
		currentPath: route.currentPath,
		def,
		availableTypes,
		availableMethods,
		msg,
		dencoderDefsJson,
		vars: {},
	};

	let out = skeleton;

	// Resolve <c:set var="methodDescIncPagePath" ... /> and following <c:if>+<jsp:include>
	out = out.replace(
		/<c:set var="methodDescIncPagePath" value="([^"]+)" scope="request" \/>\s*<c:if test="\$\{([^"]+)\}">([\s\S]*?)<jsp:include page="\$\{([^"]+)\}" \/>\s*<\/c:if>/,
		(_, valTpl, condExpr, beforeInc, incExpr) => {
			ctx.vars.methodDescIncPagePath = valTpl.replace(/\$\{([^}]+)\}/g, (__, e) => String(evalExpr(e, ctx)));
			if (!evalExpr(condExpr, ctx)) return '';
			const frag = renderMethodDesc(evalExpr(incExpr, ctx));
			return beforeInc + frag;
		},
	);

	out = processCChoose(out, ctx);
	out = processCIf(out, ctx);

	// Evaluate remaining ${...} expressions
	out = out.replace(/\$\{([^}]+)\}/g, (_, expr) => String(evalExpr(expr, ctx)));

	// Safety check: no unresolved JSP / JSTL / EL tokens
	for (const forbidden of ['<c:', '</c:', '<jsp:', '<%@', '${']) {
		if (out.includes(forbidden)) {
			throw new Error(`Unresolved JSP token "${forbidden}" in ${route.outFile}`);
		}
	}

	return out;
}

function build404Html(msg) {
	return `<!DOCTYPE html>
<html lang="${escapeHtml(msg['lang'])}" data-ui-theme="">
<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<meta name="color-scheme" content="light dark" />
	<meta name="robots" content="noindex, nofollow" />
	<link rel="icon" href="/favicon.ico" sizes="any" />
	<link rel="icon" type="image/svg+xml" sizes="any" href="/static/img/icons/icon.svg" />
	<link rel="stylesheet" href="/css/main.css" />
	<script>
		document.documentElement.setAttribute("data-ui-theme", (window.matchMedia?.("(prefers-color-scheme:dark)")?.matches) ? "dark" : "light");
	</script>
	<title>404 页面未找到 - ${escapeHtml(msg['site.name'])}</title>
</head>
<body>
<header role="banner">
	<nav class="navbar" role="navigation">
		<a id="brand" class="navbar-brand" href="/">${escapeHtml(msg['site.name'])}</a>
		<span class="navbar-text">乐享编码与解码之美！</span>
	</nav>
</header>
<div class="container">
	<main role="main" style="padding: 2rem 0;">
		<h1>404 页面未找到</h1>
		<p>抱歉，您访问的页面不存在或已被移除。</p>
		<p><a href="/" class="btn" style="display:inline-block;padding:0.4rem 0.9rem;text-decoration:none;">返回首页</a></p>
	</main>
</div>
</body>
</html>
`;
}

function buildSitemapXml(routes) {
	const urls = routes.map((r) => `  <url>\n    <loc>${BASE_URL}/${r.currentPath}</loc>\n  </url>`).join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function main() {
	const propsRaw = fs.readFileSync(MSG_FILE, 'utf8');
	const msg = { ...decodeJavaProperties(propsRaw), ...MESSAGE_OVERRIDES };

	// Verify DENCODER_DEFS entries serialized without '*' dummy key if unneeded (IndexServlet actually includes all entries keyed by method)
	const dencoderDefsJson = JSON.stringify(DENCODER_DEFS);
	const rawJsp = fs.readFileSync(path.join(PAGES_SRC_DIR, 'index.jsp'), 'utf8');
	const skeleton = prepareTemplateSkeleton(rawJsp);
	const { routes, types, methodsByType } = buildRoutes();

	fs.mkdirSync(OUT_DIR, { recursive: true });
	fs.mkdirSync(PUBLIC_DIR, { recursive: true });

	for (const route of routes) {
		const html = renderRoute(skeleton, route, types, methodsByType, msg, dencoderDefsJson);
		const outPath = path.join(OUT_DIR, route.outFile);
		fs.mkdirSync(path.dirname(outPath), { recursive: true });
		fs.writeFileSync(outPath, html, 'utf8');
	}

	fs.writeFileSync(path.join(OUT_DIR, '404.html'), build404Html(msg), 'utf8');
	fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), buildSitemapXml(routes), 'utf8');

	console.log(`Generated ${routes.length} pages + 404.html + sitemap.xml in ${OUT_DIR}`);
}

main();
