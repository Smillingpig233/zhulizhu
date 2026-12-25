# 助理猪 · 办公工具台

[打开工作台](https://zhulizhu.gg-bond.top/) · [使用说明](使用说明.md) · [下载最新版](https://github.com/Smillingpig233/zhulizhu/releases/latest) · [反馈问题](https://github.com/Smillingpig233/zhulizhu/issues) · [English](README.en.md)

助理猪把 **336 个工具**放进浏览器。无需注册，合并 PDF、压缩照片、从视频提取音频等常用操作都在本机完成。首页默认展示 **24 个常用工具**，你可以按自己的习惯更换和排序。

[![构建与测试](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Smillingpig233/zhulizhu/actions/workflows/check.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<p align="center"><img src="studio-pig.svg" alt="戴着护目镜和耳麦的助理猪" width="210"></p>

## 先试一个工具

| 想做什么 | 直接打开 | 使用提示 |
| --- | --- | --- |
| 把几份材料合成一份 | [合并 PDF](https://zhulizhu.gg-bond.top/#tool=pdf) | 合并后可点「继续处理」提取需要的页面。 |
| 缩小照片文件 | [图片压缩](https://zhulizhu.gg-bond.top/#tool=compress) | 设置目标大小，每批最多 10 张，可打包下载。 |
| 把表格发给同事查看 | [Excel 转 PDF](https://zhulizhu.gg-bond.top/#tool=office-xlsx-pdf) | 导出可见内容，公式使用已缓存的结果。 |
| 单独保存视频里的声音 | [提取视频音频](https://zhulizhu.gg-bond.top/#tool=medextract) | 输出格式取决于浏览器支持的编解码器。 |
| 整理一列重复的内容 | [文本去重](https://zhulizhu.gg-bond.top/#tool=lines) | 每行一项，保留首次出现的顺序。 |
| 检查稿件长度 | [字数统计](https://zhulizhu.gg-bond.top/#tool=count) | 粘贴后即可查看汉字数、英文单词数和行数。 |

按 **Ctrl + K** 或 **⌘ + K** 搜索全部工具。试试输入“照片变小”，按回车就能打开图片压缩。也可以在侧栏点击「展开完整目录」浏览所有分类。

## 用好工作台

- **连续处理文件**　例如在[图片裁剪](https://zhulizhu.gg-bond.top/#tool=docimgcrop)里选好区域，生成图片后点「继续处理」→「压缩」，无需重新选文件。若要保留未压缩的裁剪结果，请在切换前下载。
- **整理常用工具**　在「自定义首页」中拖动排序，在「我的收藏」中按项目分组。换设备前可在「备份与恢复」导出设置，导入时支持预览和撤销。
- **分享工具**　工具窗口的链接按钮只复制入口，不含文件和输入内容。默认的 24 个工具还各有独立页面、三步指南和常见问题。
- **离线使用**　首次联网打开「安装与离线」，等到显示“离线资源已就绪”。此后断网也能打开工作台、阅读指南和使用本地工具。

## 隐私与使用限制

- IP 查询和汇率换算需要联网。部分 PDF 工具可能从 jsDelivr 加载字体、字符映射或备用组件。语音朗读可能使用系统的网络语音服务。
- 设置备份包含首页顺序、收藏与分组、主题、视图和侧栏状态。最近使用记录、手动保存的纪念日和部分游戏的最高分仅保存在当前浏览器中。清理站点数据前请另存重要内容。
- Office 转换适合基础文档，复杂排版可能变化。Excel 导出跳过隐藏工作表、行和列。PDF 转 Word 需要文字层，扫描件请先做文字识别。Word 转 PDF 时请在打印窗口选择保存为 PDF。

各工具的文件上限和浏览器要求见[使用说明](使用说明.md)。从 1.0 升级时，旧版直达链接仍可用。在同一浏览器、同一站点下，原有收藏会保留。

## 本地预览与开发

在仓库根目录使用 Node.js 24 运行以下命令，无需安装 npm 依赖。

```sh
node scripts/build.mjs
node scripts/preview.cjs
```

打开[本地工作台](http://127.0.0.1:8000/)或[图片压缩独立页](http://127.0.0.1:8000/tools/image-compress)。预览服务只监听本机，按 Ctrl + C 停止。修改源码后请重新构建。若提示新版已就绪，请关闭所有预览标签页后重新打开。

开发与测试步骤见[贡献指南](CONTRIBUTING.md)。[GitHub Actions](.github/workflows/check.yml) 会构建网站，检查工具打开与关闭、文档和音视频处理、手机布局及断网访问。

## 许可证

项目代码采用 [MIT](LICENSE) 许可。第三方组件及各自的许可文件保留在 [vendor](vendor/) 目录。

MP3 编码使用 [LAME](https://lame.sourceforge.io/) 的 JavaScript 移植版 [lamejs 1.2.1](https://github.com/zhuker/lamejs/tree/260ecf8a2cf15b97e65442986c5c9149b0be7764)，以独立脚本提供。[许可与源码说明](vendor/lame-LICENSE.txt)。
