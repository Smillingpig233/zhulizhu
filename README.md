# 助理猪 2.0 · 办公工具台

用浏览器处理文档、图片、音视频和文本。无需账号，常用文件处理在本机完成。首页默认显示 **24 个工具**，完整目录收录 **336 个工具**。

[在线体验](https://zhulizhu.gg-bond.top/) · [工具使用说明](使用说明.md) · [English](README.en.md) · [贡献指南](CONTRIBUTING.md) · [版本发布](https://github.com/Smillingpig233/zhulizhu/releases) · [反馈问题](https://github.com/Smillingpig233/zhulizhu/issues)

[![构建与测试](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<p align="center"><img src="studio-pig.svg" alt="助理猪" width="280"></p>

## 从 1.0 升级

2.0 保留原有的 336 个工具和旧版直达链接。使用同一浏览器和域名时，工作台会沿用已保存的收藏。新功能包括自定义首页、收藏分组、文件接力和离线访问。

## 从一份文件开始

- **图片** 支持拖入、粘贴、框选裁剪、调整尺寸、转格式和批量压缩。每次最多压缩 10 张，可下载 ZIP。
- **文档** 支持 PDF 合并、提取页面、旋转和文字提取，以及 Word、Excel 和 PDF 的基础转换。
- **继续处理** 可把上一步结果直接送到兼容工具。例如裁剪照片后继续压缩，或合并 PDF 后提取指定页面。
- **工作台** 支持全局搜索、收藏、最近使用、卡片或列表、深浅主题。按 Ctrl / ⌘ + K 搜索。用工具窗口的链接按钮分享入口，链接不含文件或输入。
- **更多工具** 包括音视频、文本整理、日期计算、单位换算、开发辅助、设计和小游戏。

## 按自己的习惯使用

- 点击「自定义首页」挑选工具，拖动或用上下箭头排序。在「我的收藏」中按项目分组。「备份与恢复」支持导出 JSON、预览导入内容和撤销上次导入。
- 默认的 24 个工具都有独立操作页、三步指南和常见问题。例如 `/tools/image-compress`。原有 `/#tool=compress` 等直达链接继续可用。
- 从「安装与离线」查看准备进度。看到“离线资源已就绪”后，即使没有网络也能打开工作台、查看指南和使用本机处理工具。浏览器可能清理缓存。请及时下载处理结果。

## 本地预览和测试

在仓库根目录使用 Node.js 24 运行以下命令，无需安装 npm 依赖。

```sh
node scripts/build.mjs
node scripts/preview.cjs
```

打开 [本地工作台](http://127.0.0.1:8000/) 或 [图片压缩独立页](http://127.0.0.1:8000/tools/image-compress)。预览服务只监听本机，按 Ctrl + C 停止。修改源码后请重新构建。若提示新版已就绪，请关闭所有预览标签页后重新打开。

```sh
node --test "*.test.js" "*.test.cjs" "tests/*.test.cjs"
node tests/new-dev-math.cjs
node tests/new-text-encode.cjs
```

GitHub Actions 配置见 [check.yml](.github/workflows/check.yml)，会运行源码与 Office 转换测试、构建网站，再使用 Chrome 检查发布版、移动布局和断网访问。手动运行浏览器脚本的方法见 [贡献指南](CONTRIBUTING.md)。

## 处理范围与隐私

- 收藏、最近打开的工具标识、界面偏好、手动保存的纪念日和部分游戏的最高分保存在当前浏览器。设置备份只包含首页顺序、收藏及分组、主题、视图和侧栏状态。清理浏览器数据前请另存重要内容。
- IP 查询和汇率换算需要联网。PDF 字体、字符映射或备用组件可能从 jsDelivr 加载。语音朗读可能使用系统的网络语音服务。界面会提示相关工具。
- Office 转换支持基础内容。Excel 导出跳过隐藏工作表、行和列，公式只读取已缓存的结果。复杂样式可能无法显示。PDF 转 Word 依赖文字层，扫描件需要另外识别。Word 转 PDF 需在打印窗口选择保存为 PDF。
- 更详细的文件上限、浏览器要求和兼容性说明请看 [使用说明](使用说明.md)。

## 许可证

项目代码采用 [MIT](LICENSE) 许可。第三方组件及各自的许可文件保留在 [vendor](vendor/) 目录。

MP3 编码使用 [LAME](https://lame.sourceforge.io/) 的 JavaScript 移植版 [lamejs 1.2.1](https://github.com/zhuker/lamejs/tree/260ecf8a2cf15b97e65442986c5c9149b0be7764)，以独立脚本提供。[许可与源码说明](vendor/lame-LICENSE.txt)。
