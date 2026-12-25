# 参与助理猪 2.0

## 复现与测试

反馈问题时请附浏览器版本、工具名称、操作步骤、期望和实际结果。使用不含个人信息的样例文件。

使用 Node.js 24，在仓库根目录执行以下命令，无需安装 npm 依赖。

```sh
node --test "*.test.js" "*.test.cjs" "tests/*.test.cjs"
node tests/new-dev-math.cjs
node tests/new-text-encode.cjs
node scripts/build.mjs
```

GitHub Actions 会在测试前设置 `EDGE_PATH`，使用 Chrome 执行五项 Office 浏览器检查。本地未设置时会跳过这五项。需要浏览器检查时，将它设为本机 Edge 或兼容 Chromium 浏览器可执行文件的绝对路径。各脚本使用独立的临时配置目录，运行结束后清理。以下命令检查构建产物，去掉 `dist/` 参数即可检查源码版。

```sh
node tests/分类审查.cjs dist/
node tests/new-integration.cjs dist/
node tests/开关全量审查.cjs dist/
node tests/audit-128.cjs dist/
node tests/video-audit.cjs dist/
```

构建后设置好 `EDGE_PATH`，运行 `node tests/pwa-browser.cjs`。该检查在本机临时托管 `dist/`，等离线资源准备好后关闭服务器，验证工作台、独立工具页和个人设置。

`SITE_URL` 可覆盖默认的正式域名 `https://zhulizhu.gg-bond.top`，仅接受 HTTPS 域名。构建脚本根据输入资源生成离线缓存版本。修改默认首页工具时，同步更新 `scripts/tool-guides.json` 中的 ID、网址标识、三个步骤和两组问答。已发布的网址标识应保持稳定。

构建完成后可以运行 `python tests/package-release.py` 重新构建并生成可直接上传的 ZIP。脚本默认拒绝覆盖已有的 ZIP。线上部署设置见 [README](README.md)。

## 新增工具

1. 在对应的分类脚本中实现工具，目录项依次为 ID、名称、分类、图标、颜色、描述。工具关闭时应释放对象 URL、事件、定时器和音视频资源。
2. 新增脚本时，在 `index.html` 按同类脚本的顺序引用，并在 `ui.js` 注册目录和挂载方法。必要时更新 `scripts/site.mjs` 中的分组规则。补充用户常搜的别名。
3. 默认本机处理文件。确需联网时在工具内说明服务和请求内容，同步更新 `ui.js` 的联网提示。第三方组件和许可放在 `vendor/`，同步加入发布清单。
4. 补充功能测试与边界样例，校验工具数量、搜索结果、手机版布局和关闭清理。修改文档时同步维护中英文 README。

请提交源文件和对应测试，不提交构建目录、ZIP、日志或本地浏览器配置。
