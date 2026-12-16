# DenCode（纯静态简体中文改造版）

本项目是基于 [DenCode](https://github.com/mozq/dencode) 改造的**纯静态、简体中文化 Web 应用**，将原有 Java/Servlet 后端计算逻辑完整迁移至浏览器端，无需后端服务器即可运行与部署。

## 改造特性

- **纯静态架构**：字符串、数值、日期时间、颜色空间（含基于 WebAssembly 的 LittleCMS ICC 配置文件转换）、古典密码与哈希摘要均在用户浏览器本地完成计算，可直接托管于任意静态站点托管服务、CDN 或 Nginx 等静态文件服务器。
- **零服务端数据上传**：所有输入文本、文件与色彩/时间计算均在本地执行，已移除第三方访问统计与广告脚本。
- **全面简体中文化**：页面界面、编码器标题与说明文档、输入选项提示、本地隐私声明及 404 页面均已完成简体中文化（`zh-CN`）。
- **完整静态路由与离线识别**：通过静态页面生成脚本与 Vite 多页构建生成全部 79 个独立工具路由目录（`/string/bin/`、`/color/cmyk/`、`/cipher/enigma/` 等）、`404.html` 及 `sitemap.xml`；图片 OCR 与扫码识别在用户主动选择图片时按需在本地运行。

## 本地开发与构建

环境要求：Node.js 20+（已在 Node.js v26.15.0 验证通过）。

```bash
# 安装依赖
npm install

# 生成简体中文静态页面模板并启动本地开发服务器
npm run dev

# 生成静态 HTML 并执行 Vite 生产构建（产物输出至 dist/ 目录）
npm run build

# 本地预览生产构建产物
npm run preview
```

如仅需重新生成 `src/static/` 下的静态页面而不打包，可运行：

```bash
npm run generate
```

### 运行单元测试

```bash
npm test
```

## 静态部署说明

本项目的生产构建输出目录为 `dist/`，兼容任意标准静态网站托管服务与 HTTP 静态服务器：

- **安装命令**：`npm install`
- **构建命令**：`npm run build`
- **发布目录**：`dist`

构建产物中各功能页面均生成了对应的目录索引文件（如 `dist/string/base64/index.html`）以及根级 `dist/404.html`、`dist/sitemap.xml` 与 `dist/static/color_profiles/*.icc`。

## 支持的编解码与工具类别

- **字符串（String）**：二进制、十六进制、HTML 转义、URL 编码、Punycode、Base32、Base45（支持 HC1/COSE CBOR）、Base64（支持 RFC 2047）、Ascii85（Z85 / Adobe / btoa）、Quoted-Printable、Unicode 转义（含字符名称 `\N{...}`）、字符串字面量、摩尔斯电码、盲文（UEB / 日语点字）、圣书体象形文字、命名规范（驼峰 / 蛇形 / 短横线）、大小写转换、半角全角、日文假名与罗马字、Unicode 正规化（NFC / NFKC）、Unicode 艺术字、文本反转、行排序、行去重
- **数值（Number）**：十进制、二进制、八进制、十六进制、任意 N 进制（2~36）、分数、英文数字、汉字数字、罗马数字
- **日期时间（DateTime）**：UNIX 时间戳、W3C-DTF、ISO 8601（基本 / 扩展 / 星期 / 年积日）、RFC 2822、CTime、日本和历（支持本地时区切换）
- **颜色（Color）**：颜色名称、RGB / sRGB / Display P3 / Adobe RGB / ProPhoto RGB / Rec.2020、HSL、HWB、Lab、LCH、Oklab、Oklch、CMYK（支持简单线性公式及 SWOP / FOGRA / GRACoL ICC 配置文件）
- **加密与古典密码（Cipher）**：凯撒密码、ROT13、ROT18、ROT47、阿特巴希密码、仿射密码、维吉尼亚密码、普莱费尔密码、培根密码、恩尼格玛密码机（Enigma 19 种机型）、JIS 键盘转换、斯巴达密码棒、栅栏密码
- **哈希算法（Hash）**：MD2、MD5、SHA-1、SHA-256、SHA-384、SHA-512、SHA-3（224 / 256 / 384 / 512）、CRC32

## 许可证与第三方声明

- 源码遵循上游 [LICENSE.txt](LICENSE.txt)（Apache License 2.0）及 [NOTICE.txt](NOTICE.txt)。
- CMYK ICC 色彩配置文件保留原始未经修改的授权文件重新分发，详见 `THIRD-PARTY-NOTICES/` 目录：
  - `THIRD-PARTY-NOTICES/Coated_Fogra39L_VIGC_300.txt`
  - `THIRD-PARTY-NOTICES/GRACoL2013_CRPC6.txt`
  - `THIRD-PARTY-NOTICES/SWOP2013C3_CRPC5.txt`
