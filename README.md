# DeepAI Code 中文汉化包

给 [DeepAI Code](https://deepai.org/) 桌面客户端（Electron 应用，Windows）加上中文界面。**非官方项目**，只包含一层翻译注入脚本，不包含、不修改、不重新分发官方任何代码或资源。

> 官方客户端没有语言设置，`locales` 目录里只有 `en-US.pak`，`app.asar` 里也没有 i18n 词表，社区也没有可用的汉化包。所以这里换了个思路：**不动语言包，改在渲染进程里挂一层中文词典**。

## 效果

主界面、侧栏、账号菜单、用量页、新标签页工具栏、设置页的全部 8 个分类（通用 / 外观 / 快捷键 / 快照 / 提供方 / 集成 / 定时任务 / 版本控制 / 存储 / 连接 / 归档）都已中文化，包括长描述、下拉选项、按钮与输入框占位符。

有意保留英文的内容：品牌名（DeepAI Code）、模型名与 ID（`GLM 5.3 Flash`、`deepai/glm-5.3-flash`）、第三方版本号（`git 2.56.0`、`gh 2.97.0`）、快捷键条件表达式（`!terminalFocus`）、主题与字体名（`Modern`、`Consolas`）、账号邮箱与订阅名。这些中文化反而会看不懂。

## 原理

1. 把客户端 `resources\app.asar` 解包成 `resources\app\` 目录。Electron 优先加载 `app.asar`，它不存在时才会加载同级的 `app` 目录，正好用来放解包后的应用。
2. 在原包旁边保留备份 `app.asar.bak`，随时可还原。
3. 在解包出来的 `apps\desktop\dist-electron\preload.cjs` 末尾注入 `zh-cn.js`。它运行在 preload 的隔离世界里，通过 `MutationObserver` 监听 DOM，把文本节点、`placeholder`、`title`、`aria-label` 等替换成中文。

不改前端 bundle、不动签名、不碰用户数据；登录状态、项目、设置和历史对话都不受影响。

## 安装

普通用户权限即可，**不需要安装 Node.js**（解包脚本借用客户端自带的 Electron 运行时执行）。

```powershell
# 自动探测默认安装位置（%LOCALAPPDATA%\Programs\deepai-code-desktop）
powershell -ExecutionPolicy Bypass -File .\install.ps1

# 装在别处时手动指定
powershell -ExecutionPolicy Bypass -File .\install.ps1 -AppPath "D:\Apps\Utilities\deepai-code-desktop"
```

脚本会依次：关闭正在运行的客户端 → 备份 `app.asar` → 解包到 `resources\app` → 备份并重写 `preload.cjs` → 启动客户端。

## 卸载

```powershell
powershell -ExecutionPolicy Bypass -File .\uninstall.ps1
```

删除 `resources\app`，把 `app.asar.bak` 还原成 `app.asar`，恢复 100% 原版英文界面。

## 文件说明

| 路径 | 作用 |
| --- | --- |
| `install.ps1` | 一键安装：解包 + 注入 + 备份 |
| `uninstall.ps1` | 一键卸载：删除解包目录 + 还原原始包 |
| `extract-asar.js` | 零依赖 asar 解包器（含 unpacked 资源回填） |
| `zh-cn.js` | 预构建的翻译层，直接注入 preload |
| `src/build.js` | 由词典生成 `zh-cn.js` |
| `src/dict/*.tsv` | 词表与动态规则（`英文<TAB>中文`） |

## 自己改词表

词条是 `src/dict/*.tsv`，每行 `英文<TAB>中文`，按文件名顺序合并，后面的覆盖前面的。

```powershell
# 有 Node.js 时
node src/build.js src/dict zh-cn.js
# 没有 Node.js 时借用客户端自带的 Electron
$env:ELECTRON_RUN_AS_NODE=1
& "C:\...\DeepAI Code.exe" src\build.js src\dict zh-cn.js
```

生成 `zh-cn.js` 后重跑 `install.ps1` 即可生效（脚本每次都会基于 `preload.cjs.orig` 重新注入，不会叠加）。

`src/build.js` 里的 `RULES` 是动态规则，用来处理数字、复数、`A：B` 这类拼接文案，比逐条写死更抗版本变化。

## 已知限制

- **客户端更新后需要重跑 `install.ps1`**：更新会写回新的 `app.asar`，Electron 会优先加载它，界面回到英文。重跑即可，脚本会先清掉旧的 `resources\app`。
- 安装会额外占用约 50MB（解包出的应用目录）加一份 `app.asar.bak`。
- 翻译层只处理界面文案，不碰代码块、输入框内容、终端输出与文件内容。
- 新版功能、新增文案可能一时没有词条，属正常现象，补一行 tsv 即可。
- 若启动异常，先跑 `uninstall.ps1` 回到原版，再提 issue。

## 免责声明

本项目与 DeepAI 官方无关，不包含官方任何二进制、源码或素材；改装的是用户本机已安装的客户端，风险自负。请自行确认所在地区与服务条款允许此类本地修改。

## License

MIT
