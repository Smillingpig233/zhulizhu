# 助理猪 · Office Workbench

A **front-end-only, ready-to-use web toolbox**: the homepage highlights **24 essential tools**, and the full catalog contains **336 tools**. No registration, no backend — just open it in a browser and it works. Most tools process files **locally in the browser** and do not proactively upload user data.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/badge/release-v1.0.0-blue)](https://github.com/Smillingpig233/zhulizhu/releases/latest)
[![Tools](https://img.shields.io/badge/tools-336-orange)](#features)
[![Frontend](https://img.shields.io/badge/frontend-only·no-backend-brightgreen)](#features)
[![中文](https://img.shields.io/badge/中文-README-8A2BE2)](README.md)

🌐 **Live demo**: <https://zhulizhu.gg-bond.top/>

> **For the Chinese version, see [README.md](README.md).**

## ✨ Features

- **Office documents**: Word ↔ Excel, Word ↔ PDF, Excel → PDF, PDF → Word / image / text, etc. (local processing)
- **Images**: compression (up to 10 at once, batch download), format conversion, resizing
- **Text & encoding**: text processing, encoding conversion, writing / SEO helpers, formatting & code tools
- **Date · Finance · Health**: date calculation, finance & health reference tools
- **Developer tools**: math, text encoding, development helpers
- **Mini games & creativity**: built-in "mini-game arcade" and creative tools
- **Audio & video**: audio and video format / processing
- **Web queries**: some online lookups (requests go to the service noted in the UI)

## 📸 Preview

| Homepage | Mobile |
| --- | --- |
| ![Homepage preview](首页预览.png?v=20261218) | ![Mobile preview](手机预览.png?v=20261218) |

## 🚀 Quick start

This is a **pure static site** with no build step and no dependencies. Start a static server in the project root:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000/>.

> ⚠️ Do not double-click `index.html` directly (some features are limited under the `file://` protocol).

## ☁️ Deployment

- **Cloudflare Pages**: set this directory as the publish directory, entry `index.html`.
- **GitHub Pages**: publish this directory with Actions, or copy it to the repo root / `docs/`.
- Include **all site files** (`index.html`, `*.js`, `*.css`, images, and the complete `vendor/` directory) — do not upload only the homepage.

## 📁 Project structure

```
├── index.html            site entry
├── pig.js / ui.js / ...  page logic & tool registration
├── *.css                 styles (pig, ui, studio, workbench, polish, apple-refresh, forms)
├── vendor/               local deps (pdf.js, pdf-lib, lamejs — keep the structure)
├── tests/                dev test scripts (not required at runtime)
├── 使用说明.md            usage notes & browser limitations
├── 首页预览.png           homepage preview
├── 手机预览.png           mobile preview
└── LICENSE               MIT license
```

## 🔒 Privacy & limitations

- Most tools process files **locally in the browser** and do not proactively upload them; Office conversions and PDF → image / text also run locally.
- Only a limited set of newer Office formats and basic content are supported; Word → PDF requires choosing "Save as PDF" in the print preview.
- PDF → image / text may need to load fonts and character-map resources online for some complex PDFs.
- Use the latest Edge or Chrome; date, finance, and health estimates are for reference only.

## 🤝 Contributing

Issues and pull requests are welcome — improvements, bug fixes, and new tools. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## 📄 License

Released under the [MIT License](LICENSE).
