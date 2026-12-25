# Zhulizhu 2.0 · Office Toolkit

A browser-based toolbox with 24 featured tools and a catalogue of 336 utilities. No account or backend is required. Most file operations run locally.

[中文](README.md) · [Live site](https://zhulizhu.gg-bond.top/) · [Usage notes in Chinese](使用说明.md) · [Releases](https://github.com/Smillingpig233/zhulizhu/releases) · [Issues](https://github.com/Smillingpig233/zhulizhu/issues)

[![Build and tests](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml)

## Upgrading from 1.0

Version 2.0 keeps all 336 tools and existing direct links. Favorites carry over in the same browser on the same origin.

## Highlights

- Merge and rearrange PDFs, extract pages, and convert basic Word, Excel and PDF documents.
- Drop or paste images, crop visually, resize, convert and compress batches of up to 10 images.
- Send a generated file straight to a compatible tool. Save other results before switching tools.
- Press Ctrl or Cmd + K to search. Star tools, revisit recent tools, switch themes or copy a direct tool link. Links omit user files and input.
- Explore media, text, date, design, developer and recreational tools.

## Make the workspace yours

- Customize the homepage and organize favorites into groups. Export settings as JSON, preview an import or undo the latest import. Backups exclude files, input and recent history.
- Each of the 24 default tools has its own page with a three-step guide and FAQ. Both `/tools/image-compress` and `/#tool=compress` work.
- Use the installation panel to check offline readiness, install on supported devices and check for updates. Save results and close all open app tabs before switching versions. The offline cache contains public site assets only.

## Local preview

```sh
node scripts/build.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8000/>. For a basic static server, open <http://127.0.0.1:8000/tools/image-compress.html>. Installation and offline access require HTTPS or localhost. For test commands see [CONTRIBUTING.md](CONTRIBUTING.md). The GitHub workflow runs tests and checks the built site online and offline in headless Chrome.

## Privacy and limits

Preferences, favorites and recent tool IDs are stored in the browser. IP lookups and exchange rates use third-party services. Some PDF tools may request fonts, character maps or fallback libraries from jsDelivr. System voices may use online speech services. The interface identifies these cases.

Office exports are limited to basic content. Excel exports skip hidden sheets, rows and columns and read cached formula results. Unsupported custom formats may use raw values. Word to PDF uses the browser print dialog. PDF to Word needs a text layer and flags pages without extracted text.

[MIT](LICENSE). Third-party licenses are included in [vendor](vendor/).
