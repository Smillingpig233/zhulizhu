# 贡献指南 · Contributing

感谢你的关注！欢迎通过 Issue 和 Pull Request 参与本项目。

## 报告问题（Issue）

提交 Bug 报告时请尽量包含：

1. 浏览器及版本（Edge / Chrome / Firefox …）
2. 复现步骤（越具体越好）
3. 期望结果与实际结果
4. 控制台报错（F12 → Console，如有）

## 提交代码（Pull Request）

1. Fork 本仓库并克隆到本地
2. 从 `main` 新建一个描述清晰的分支，例如 `fix/pdf-word`、`feat/new-tool`
3. 修改后运行相关测试：`node tests/xxx.test.js`
4. 提交（提交信息简洁，说明「为什么」而不是「做了什么」）
5. 推送到你的 Fork 并发起 Pull Request

## 新增一个工具

工具以「分类包」形式注册，例如 `image-pack.js`、`text-pack.js`、`tools-*.js`：

1. 在对应分类的 `*-pack.js` / `tools-*.js` 中，仿照现有条目注册：名称、图标、分类、关键词、执行函数
2. 执行函数用纯前端实现；处理文件时优先在浏览器本机完成，避免上传用户数据
3. 新增或修改工具时，补充 / 更新对应的 `*.test.js`
4. 确保 `node tests/<对应>.test.js` 通过

## 约定

- 纯原生 JavaScript（无框架、无构建步骤），保持与现有代码风格一致
- 新增第三方依赖时放入 `vendor/`，并保留其目录结构与许可证
- 用户文件默认**本机处理**，不主动上传；需要联网的功能要在界面上注明去向
- 提交与文档默认使用中文；README 的中英文版本需同步更新

## 联系方式

有问题先到 [Issues](https://github.com/Smillingpig233/zhulizhu/issues) 讨论。
