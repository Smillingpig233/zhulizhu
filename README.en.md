# Zhulizhu · Browser Toolkit

[Open the toolkit](https://zhulizhu.gg-bond.top/) · [中文](README.md) · [User guide in Chinese](使用说明.md) · [Latest release](https://github.com/Smillingpig233/zhulizhu/releases/latest) · [Report an issue](https://github.com/Smillingpig233/zhulizhu/issues)

Zhulizhu brings **336 tools** to your browser. Merge PDFs, compress photos or extract audio from videos on your device without an account. The homepage starts with **24 tools** you can replace or rearrange. The interface is in Chinese.

[![Build and tests](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<p align="center"><img src="studio-pig.svg" alt="Zhulizhu wearing goggles and a headset" width="210"></p>

## Try a tool

| Tool | What to expect |
| --- | --- |
| [Merge PDFs](https://zhulizhu.gg-bond.top/#tool=pdf) | Merge documents, then send the result to the page extractor. |
| [Compress images](https://zhulizhu.gg-bond.top/#tool=compress) | Set a target size and process up to 10 photos per batch. Download the results as a ZIP. |
| [Convert Excel to PDF](https://zhulizhu.gg-bond.top/#tool=office-xlsx-pdf) | Export visible content using cached formula results. |
| [Extract audio from video](https://zhulizhu.gg-bond.top/#tool=medextract) | Available output formats depend on your browser’s codecs. |
| [Remove duplicate lines](https://zhulizhu.gg-bond.top/#tool=lines) | Keep the first occurrence of each line in its original order. |
| [Count words](https://zhulizhu.gg-bond.top/#tool=count) | See Chinese character, English word and line counts as you type. |

Press **Ctrl + K** or **⌘ + K** to search all tools. Try “PDF” and press Enter to open the first result. Choose **展开完整目录** in the sidebar to browse every category.

## Use the workspace

- **Continue with another tool.** [Crop an image](https://zhulizhu.gg-bond.top/#tool=docimgcrop), then choose **继续处理 → 压缩** to compress it without selecting the file again. Download any intermediate results you want to keep before switching.
- **Organize your tools.** Customize the homepage and group favorites by project. Export your settings to move them to another device. You can preview an import and undo the most recent one.
- **Share a tool.** Copied links open the tool without including files or input. Each of the 24 default tools also has a dedicated page with a three-step guide and FAQ.
- **Work offline.** Open **安装与离线** while online. Once **离线资源已就绪** appears, the workspace, guides and local tools are available offline.

## Privacy and limits

- IP lookups and exchange rates require network access. Some PDF tools may request fonts, character maps or fallback libraries from jsDelivr. Speech synthesis may use online services provided by your device.
- Settings backups include your homepage, favorites and groups, theme, view and sidebar preferences. Recent tool history, saved anniversaries and some games’ high scores stay in the current browser. Save important data before clearing site storage.
- Complex Office layouts may change during conversion. Excel exports skip hidden sheets, rows and columns. PDF to Word requires a text layer. Run OCR on scans first. For Word to PDF, select Save as PDF in the print dialog.

When upgrading from 1.0, existing tool links still work. Favorites carry over in the same browser on the same origin.

## Local preview and development

Run these commands from the repository root using Node.js 24. No package installation is required.

```sh
node scripts/build.mjs
node scripts/preview.cjs
```

Open the [workbench](http://127.0.0.1:8000/) or [image compressor](http://127.0.0.1:8000/tools/image-compress). The preview listens on the local machine only. Press Ctrl + C to stop it. Rebuild after editing the source. If an update is waiting, close all preview tabs and reopen the site.

See the [contribution guide](CONTRIBUTING.md) for test commands. [GitHub Actions](.github/workflows/check.yml) checks the build, tool dialogs, document and media processing, mobile layouts and offline access.

## License

[MIT](LICENSE). Third-party licenses are included in [vendor](vendor/).

MP3 encoding uses [lamejs 1.2.1](https://github.com/zhuker/lamejs/tree/260ecf8a2cf15b97e65442986c5c9149b0be7764), a standalone JavaScript port of [LAME](https://lame.sourceforge.io/). See the [license and source notice](vendor/lame-LICENSE.txt).
