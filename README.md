# 助理猪 · 办公工具台

一个纯前端、开箱即用的**网页工具箱**：首页精选 **24 个常用工具**，完整目录收录 **336 个工具**。无需注册、无需后端，浏览器打开即用；大部分工具在**本机处理文件**，不主动上传用户数据。

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[![Release](https://img.shields.io/badge/release-v1.0.0-blue)](https://github.com/Smillingpig233/zhulizhu/releases/latest)
[![Tools](https://img.shields.io/badge/tools-336-orange)](#功能特性)
[![Frontend](https://img.shields.io/badge/纯前端·无需后端-brightgreen)](#功能特性)
[![English](https://img.shields.io/badge/English-README-8A2BE2)](README.en.md)

🌐 **在线体验**：<https://zhulizhu.gg-bond.top/>

## 📑 目录

- [功能特性](#功能特性)
- [预览](#预览)
- [快速开始](#快速开始)
- [部署](#部署)
- [目录结构](#目录结构)
- [隐私与限制](#隐私与限制)
- [贡献](#贡献)
- [许可证](#许可证)

## ✨ 功能特性

- **办公文档**：Word ↔ Excel、Word ↔ PDF、Excel → PDF、PDF 转 Word / 图片 / 文本等（本机处理）
- **图片处理**：图片压缩（一次最多 10 张，支持打包下载）、格式转换、尺寸调整等
- **文本与编码**：文本处理、编码转换、写作 / SEO 辅助、格式与代码工具
- **日期 · 财务 · 健康**：日期计算、财务与健康估算等日常参考工具
- **开发者工具**：数学运算、文本编码、开发辅助等
- **小游戏 & 创意**：内置「小游戏乐园」与创意工具
- **音视频**：音频、视频格式与处理
- **网络查询**：部分联网查询（会向界面注明的服务发起请求）

## 📸 预览

| 首页 | 手机端 |
| --- | --- |
| ![首页预览](首页预览.png?v=20261218) | ![手机预览](手机预览.png?v=20261218) |

## 🚀 快速开始

本项目是**纯静态网站**，无需安装任何依赖。在项目根目录启动一个静态服务器：

```bash
python -m http.server 8000 --bind 127.0.0.1
```

浏览器打开 <http://127.0.0.1:8000/> 即可。

> ⚠️ 请勿直接双击 `index.html`（`file://` 协议下部分功能受限）。

## ☁️ 部署

- **Cloudflare Pages**：将本目录设为发布目录，入口为 `index.html`。
- **GitHub Pages**：用 Actions 把本目录内容发布到 Pages，或先复制到仓库根目录 / `docs/`。
- 上传时请包含**全部网站文件**（`index.html`、`*.js`、`*.css`、图片以及完整的 `vendor/` 目录），不要只上传首页。

## 📁 目录结构

```
├── index.html            网站入口
├── pig.js / ui.js / ...  页面逻辑与工具注册
├── *.css                 样式（pig、ui、studio、workbench、polish、apple-refresh、forms）
├── vendor/               本地依赖（pdf.js、pdf-lib、lamejs，保留目录结构）
├── tests/                开发测试脚本（网站运行不依赖，可不部署）
├── 使用说明.md            工具使用说明与浏览器限制
├── 首页预览.png           首页预览图
├── 手机预览.png           手机端预览图
└── LICENSE               MIT 许可证
```

## 🔒 隐私与限制

- 大部分工具在浏览器**本机处理文件**，不会主动上传用户文件；Office 互转、PDF 转图片/文本等同样在本机完成。
- 仅支持有限的新版 Office 格式与基础内容，不重现完整 Office 排版；Word 转 PDF 需在打印预览中选择「保存为 PDF」。
- PDF 转图片/文本在部分复杂 PDF 上可能需要联网加载字体与字符映射资源。
- 建议使用最新版 Edge 或 Chrome；日期、财务与健康估算仅供日常参考。

## 🤝 贡献

欢迎提交 Issue 与 Pull Request！改进建议、Bug 修复、新增工具都可以，动手前请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

- 🐛 **报 Bug**：在 [Issues](https://github.com/Smillingpig233/zhulizhu/issues) 描述现象与复现步骤
- 💡 **提建议 / 新工具**：说明用途与使用场景
- 🛠️ **写代码**：Fork → 新建分支 → 提交 → 发 PR，参考 `tools-*.js` 的注册方式

## 📄 许可证

本项目基于 [MIT License](LICENSE) 开源，欢迎自由使用、修改与分发。
