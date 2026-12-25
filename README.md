# Knowledge Wallpaper · 可交互的私人知识壁纸

把每天想学的东西变成 Windows 桌面壁纸：左侧放自己的图片，右侧是一份可切换、可收藏、可展开的知识日报。

这是独立、可自定义的开源候选模板，不依赖某个私人账号、ChatGPT Site、付费 API 或云服务。演示数据明确标为演示，不是实时新闻。

## 实际效果

![用户自定义壁纸效果示例](docs/desktop-example.png)

*自定义医工交叉日报的实际效果截图。截图中用户选用的插画仅用于展示排版，权利属于原作者，不属于本项目 MIT 授权或可分发的默认壁纸素材；程序默认使用独立抽象山景。*

**[▶ 观看完整交互演示视频（MP4 · 20 秒 · 3.5 MB）](docs/wallpaper-demo.mp4)**

视频展示日报栏目切换、卡片自动展开和固定查看。视频中的用户自选插画同样仅作为效果展示，不属于本项目 MIT 授权的素材。

### 可视化工作室

左侧自定义背景、分区比例、字体、配色和学习栏目；右侧实时预览，并可复制 Lively 壁纸地址。以下均为开源模板的实际运行截图，预览内的日期和内容仅作演示。

![壁纸工作室：默认莫兰迪配色与实时预览](docs/studio-default.jpg)

<details>
<summary>查看自定义效果：烟粉配色＋新增科研动态栏目</summary>

![壁纸工作室：烟粉配色与新增栏目演示](docs/studio-customized.jpg)

</details>

## 先选择部署方式

| 能力 | 云端私有版（推荐） | 本地免费版 |
|--|--|--|
| 有 ChatGPT Sites 或等效私有云网页、持久存储及授权写入 | 让 AI 助手搭建私人站点，电脑关闭也可由云端任务更新 | 可选 |
| 仅有电脑文件访问、无私有站点/云端定时能力 | 不要假装云端已配置；说明缺少的权限或服务 | 使用本地启动脚本 |
| 仅有普通浏览器，无助手定时或联网权限 | 可手工运营，不能承诺自动推送 | 手工导入 JSON |

云端版技术路线：**私有 Site → R2 持久化日期归档 → MCP 或授权 API 写入 → 独立定时搜索任务 → Lively 网页壁纸**。提供了完整 Worker 适配器、构建脚本和 AI 助手部署说明，见 [cloud/README.md](cloud/README.md)。由使用者自己的账号建站，绝不复用另一位使用者的私人 URL 或凭证。没有条件时本地版同样具备设置面板和阅读交互。

## 3 分钟启动（Windows）

需要 [Python 3.10+](https://www.python.org/downloads/windows/) 和免费的 [Lively Wallpaper](https://github.com/rocksdanister/lively)。请从官方渠道安装。

1. 解压或复制项目到一个固定目录。
2. 双击 `Start-Wallpaper.cmd`，会自动打开可视化工作室。保留打开的终端（可最小化）。
3. 浏览器打开 **http://127.0.0.1:8765/wallpaper.html** 检查效果。
4. Lively → 添加壁纸（＋）→ 输入上述 URL → 设置为壁纸。
5. 壁纸输入设置为“鼠标”；鼠标悬停展开，点击标题固定，再点解除。滚轮在某些 Lively 桌面版本不转发，因此壁纸在内容超出屏幕时自带上下翻页控件。

普通阅读页面： http://127.0.0.1:8765/index.html 。关闭终端会停止服务；再次双击恢复。若希望开机自动启动，请先在 Lively 中应用壁纸，再双击 `Enable-Autostart.cmd` 并按提示输入 y 确认。详见下面的自动启动说明。仅在用户明确执行启用脚本后才修改当前 Windows 用户的启动项。

macOS/Linux 也能用 `python3 tools/serve.py` 在浏览器预览，但此版本没有测试非 Windows 动态壁纸引擎。Windows Lively 安装与实际输入需要在目标机器上复验。

## 一键开机启动（本地版）

首次安装时：先双击 `Start-Wallpaper.cmd`，确认设置页可打开；把网址添加到 Lively 并应用一次，再执行以下操作。

| 文件 | 功能 |
|--|--|
| `Enable-Autostart.cmd` | 明确确认后注册本用户的 Windows 登录启动项，并尝试立即启动后台服务 |
| `Disable-Autostart.cmd` | 只删除本模板自己的启动项，不关闭已有壁纸或服务 |
| `Check-Autostart.cmd` | 查看本模板启动项状态及日志位置 |

登录时的顺序：

```text
Windows 登录 → 后台服务启动或复用
             → 验证本安装的身份与网页资源 / 日期数据
             → Lively 官方 CLI 重载已应用的壁纸
             → 不弹设置页，可到 .runtime/boot.log 查看结果
```

- 不要求管理员权限，不更改其他软件的启动项、不替换 Lively 的已有壁纸配置。继续保持 Lively 自己的开机启动开启；本脚本会在服务准备好以后使用官方 `setwp --file reload` 请求重新加载，可能会重载所有正在使用的壁纸。CLI 无法自动检测时，仍会启动本地服务，并提示用户手动重载。
- 如需指定官方 Lively 命令工具，使用命令行，例如 `Enable-Autostart.cmd --lively-exe "C:\Program Files\Lively Wallpaper\Lively.exe"`；也可以使用官方 Livelycu.exe。详见[官方命令文档](https://github.com/lively-community/lively/wiki/Command-Line-Controls)。不会自行下载程序。
- 不希望脚本控制 Lively 时，执行 `Enable-Autostart.cmd --no-reload`；只启动本地网页服务。
- 发现 8765 端口属于其他服务时停下，不占用、不杀死其他进程；已经启动的是同一安装，则复用。服务不可用时不会请求 Lively 重载。命令失败只有限次重试；日志记录出错原因。若原 0.2 版还在运行，先关闭其服务终端。
- 停用自动启动并不删除本日日报或关闭当前桌面。移动模板目录前先运行停用脚本，新位置再启用。
- Windows 实机登录、Store 版 Lively 命令兼容性、实际桌面渲染仍须由用户验证；程序检查的是本安装的 HTTP 资源健康和 CLI 返回值，不保证所有 Windows 配置下都能恢复壁纸。断网不影响已保存的内容，联网检索仍需要用户的 AI 定时服务。

## 自定义

打开 **http://127.0.0.1:8765/settings.html**，选择背景图片、拖动左右占比、选择字体及颜色、添加/调整/删除栏目、修改每期条数。右侧实时预览；点击保存后配置和上传图片写入本机文件。刷新 Lively 壁纸即可应用。设置页只适用于本机启动脚本提供的服务，不能在普通静态托管上直接保存文件。

也可以直接编辑 `web/config.json`，不需要修改源代码：

| 字段 | 内容 |
|--|--|
| name | 日报名称 |
| artwork.file | 把你授权使用的 JPG/PNG/SVG 放进 web/assets，填写 ASCII 文件名，例如 assets/my-wallpaper.jpg |
| artwork.fit / widthPercent | contain 完整显示、cover 铺满；左侧宽度百分比 20–70 |
| theme.font | serif 宋体/衬线，sans 无衬线 |
| theme.paper / news / accent | 6位十六进制强调色，例如 #315A7B |
| theme.artBackground | 背景图区域底色 |
| topics | 1–8 个栏目，id 唯一且只用小写英文、数字、连字符；kind=research（论文+新闻）或 notes（知识笔记）；papersCount/newsCount/notesCount 指定各自期望条数 |
| refreshSeconds | 数据刷新间隔（30–3600 秒）。它不是联网采集频率 |

新增栏目示例：

```json
{"id":"biomed","label":"医工交叉","title":"医工交叉日报","eyebrow":"BIOMEDICAL ENGINEERING","kind":"research"}
```

更改 config 或网页源码后，在 Lively 切换壁纸再切回，重新载入页面。修改日报数据不需要重新加载，网页按配置定时读入。

## 让 AI 每天更新内容

本模板把内容采集和 UI 分开。模板本身**不包含搜索模型、API 密钥或自动联网任务**。可以用支持联网及定时任务的 AI 助手按需要更新，也可以手工生成 JSON：

```json
{
  "date": "2026-01-01",
  "sections": {
    "ai": {
      "recommendation": "今天建议先读……",
      "papers": [{"title":"真实论文标题","summary":"通俗摘要","link":"https://example.org/"}],
      "news": []
    },
    "learning": {
      "notes": [{"title":"知识点","summary":"解释","method":"举例","result":"应用与局限","link":"https://example.org/"}]
    }
  }
}
```

示例链接仅展示格式，正式内容使用实际可打开的原始出处。可选字段：subtitle（中文标题配英文原题）、source、date（原始发表日）、method、result、project（HTTPS）、highlights（正文中的重点短语列表）。

将当日内容保存为 `issue.json`，运行：

```bash
python tools/update_issue.py issue.json
```

脚本会校验数据、原子写入按日期归档、更新日期索引并读回验证。更正当天已存在的不同版本时，确认后使用 `--replace`。实际内容放在 `web/data/issues/`，历史不会被自动删除。建议不要将真实私有日报加入公开仓库。

给 AI 的示例指令（将主题、条数、时间和时区替换为自己的设置）：

> 每个工作日上午 9 点，阅读我的 config.json，检索各研究栏目过去 24–72 小时的最新论文和行业新闻各 3 条，笔记栏目各 3 个有来源的知识点。核实原文、日期、实际结果和局限，避免历史重复；不足就如实少写。生成同日 issue JSON，运行 update_issue.py，读回核对，通知我更新结果。

自动运行需要助手拥有同一个文件目录的访问权限和真实的定时执行能力；仅写一段 Prompt 不等于已经建立定时任务。电脑离线时，本地服务器和写入任务都可能不可用。如希望跨设备访问，选择支持访问控制的私有主机；若部署静态站点公开，数据和壁纸也会公开，务必先检查内容及素材授权。不要把 API key 写入 config、HTML 或日报。

## 配套 Skill

`skill/SKILL.md` 是可复用的仓库工作流说明，用于帮另一位 AI 助手配置、维护和验证这套功能。和完整模板一起分享；它不是已经装入个人 Skills 目录的技能，也不自动开启外部权限或定时任务。

## 目录

- `web/` 仅前端及公开/本机可读数据；壁纸页面、普通阅读页、可视化设置工作室、样式、交互、配置和素材。
- `tools/serve.py` 无第三方依赖、本机回环地址 HTTP 服务和同源配置保存 API。
- `tools/update_issue.py` 验证、归档和更新日期索引。
- `skill/SKILL.md` 自动化搭建与维护流程。
- `cloud/` 可选私有云 Worker、构建脚本和部署指南。
- `tests/` 数据更新与边界测试。

## License / 发布前检查

本项目采用 MIT 许可证，见 `LICENSE`。默认山景 SVG 为此模板生成的抽象图形。请只使用有权分享的自定义图片，勿提交私人资料、访问令牌、原用户壁纸或实际日记。Lively Wallpaper 是独立项目，并非此模板的一部分。

当前版本 v0.3：已测试本地数据、设置保存、启动逻辑及模拟云存储。实际 Windows/Lively 登录启动与独立云站部署需在目标环境验证。

## English quick start

Knowledge Wallpaper is a configurable personal-learning wallpaper for Windows. Use the desktop studio to choose artwork, split ratio, colors, topics and item counts. Hover for a preview; click to pin an article.

1. Install Python 3.10+ and official Lively Wallpaper.
2. Run `Start-Wallpaper.cmd`, open the local studio, customize and save.
3. Add `http://127.0.0.1:8765/wallpaper.html` in Lively as a web wallpaper.
4. Optionally run `Enable-Autostart.cmd` and confirm. The local server starts quietly, checks its health, and requests a Lively reload if the CLI is available.

An optional owner-private cloud adapter and agent workflow are in `cloud/` and `skill/`. Daily AI research requires an independently configured scheduler and access; no paid API key is bundled.

Tests: `python -m unittest discover -s tests -v` and `node tests/test_cloud.mjs`.
