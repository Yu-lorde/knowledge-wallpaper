# Knowledge Wallpaper · 知识壁纸

把每天关心的论文、行业动态和学习知识放到 Windows 桌面上。左侧是自己选择的背景图，右侧是可互动、按日更新的知识面板。

> **使用前：请先安装软件 Lively Wallpaper（免费、开源）。**
> - [Microsoft Store 官方版](https://apps.microsoft.com/store/detail/9NTM2QC6QWS7)：打开页面，点击获取/安装。
> - [GitHub 官方安装包](https://github.com/lively-community/lively/releases/latest)：打开 Releases，在 Assets 中下载 Windows 安装程序（`lively_setup_*.exe`），双击安装。
> - 本地部署还需要 [Python 3.10 或更新版本](https://www.python.org/downloads/windows/)。已有软件可跳过安装。

[实际效果](#实际效果) · [部署指南](#部署指南) · [自定义与每日更新](#自定义与每日更新) · [常见问题](#常见问题)

## 实际效果

- **桌面阅读**：切换知识栏目、按日期回看、展开内容、收藏条目并打开原始来源。
- **个性化**：更换背景图、调整左右比例、字体与配色；最多 8 个自定义栏目。
- **内容更新**：论文、新闻、知识笔记三种内容可独立开启、任意组合。可由有联网和定时能力的 AI 助手协助采集，也可手动更新。

![用户自定义壁纸效果示例](docs/desktop-example.png)

**[▶ 观看交互演示视频（20 秒 · 3.5 MB）](docs/wallpaper-demo.mp4)**

<sub>上图及视频为自定义壁纸实例，插画仅作效果展示，权利属于原作者，不包含在本项目 MIT 授权的默认素材中。模板默认使用抽象山景。</sub>

### 可视化工作室

左侧设置背景、布局、颜色和栏目，右侧实时预览，保存后应用到桌面。

<img src="docs/studio-default.jpg" width="760" alt="壁纸工作室实际运行截图">

<details>
<summary>查看烟粉配色与独立多选（3 篇论文、2 条新闻、1 个知识点）的示例</summary>

![工作室自定义效果](docs/studio-customized.jpg)

</details>

## 部署指南

先决定壁纸网页在哪里运行：

| 方式 | 适合谁 | 内容更新条件 |
| --- | --- | --- |
| **本地版** | 所有可安装 Python 的 Windows 用户；配置简单，不需要云服务 | 电脑开机、服务运行时可显示；自动采集另需定时任务 |
| **私有云端版** | AI 助手支持私有站点、持久存储和授权写入 | 配置独立云端定时任务后，电脑关机时也可继续更新 |

两种方式均使用软件 **Lively Wallpaper** 将网页设为桌面壁纸。只需选择其中一种部署方式。

### 方案 A：本地部署（Windows）

**第 1 步：下载项目和安装环境**

1. 在本仓库点击 `Code → Download ZIP`，或[直接下载 ZIP](https://github.com/Yu-lorde/knowledge-wallpaper/archive/refs/heads/main.zip)。
2. 将 ZIP 解压到一个固定目录，例如 `D:\Knowledge-Wallpaper`，不要直接在压缩包中运行。
3. 如果未安装 Python 或 Lively Wallpaper，按照 README 顶部的官方下载地址安装。在新打开的 PowerShell 中运行 `py -3 --version`，或 `python --version`，确认版本不低于 3.10。

**第 2 步：启动网页与设置壁纸**

1. 在解压后的项目根目录双击 `Start-Wallpaper.cmd`。它会启动本地网页服务并打开工作室；先保持命令行窗口运行。
2. 在工作室选择默认配置或自行调整，点击「保存配置」。
3. 浏览器打开 [本地壁纸预览](http://127.0.0.1:8765/wallpaper.html)，确认页面正常显示。
4. 打开软件 **Lively Wallpaper** → 添加壁纸（＋）→ 粘贴 `http://127.0.0.1:8765/wallpaper.html` → 确认并设为桌面壁纸。
5. 在 Lively Wallpaper 的「设置 → 壁纸 → 交互」中确认壁纸输入为「鼠标」（[官方交互说明](https://github.com/lively-community/lively/wiki/Web-Guide-IV-%3A-Interaction)）。现在可以在桌面悬停展开卡片，单击标题固定展开，再点解除。若滚轮无响应，使用内容超出屏幕时出现的上下翻页控件。

**第 3 步：按需设置登录后自动启动**

先确认第 2 步已完成：壁纸已添加且正常显示。如果不需要后台自启动，每次使用时手动运行 `Start-Wallpaper.cmd` 即可。

1. 在软件 **Lively Wallpaper** 的设置中开启其随 Windows 启动选项。
2. 关闭第 2 步的本地服务终端（壁纸可能暂时空白），双击 `Enable-Autostart.cmd`。
3. 按提示输入 `y` 并回车。脚本仅为当前 Windows 用户注册本模板的启动项，并尝试静默启动本地服务。
4. 打开 [壁纸预览](http://127.0.0.1:8765/wallpaper.html) 确认服务已恢复；若桌面未刷新，在 Lively Wallpaper 切换另一张壁纸再切回。下次登录 Windows 时再验证一次。

| 文件 | 用途 |
| --- | --- |
| `Check-Autostart.cmd` | 查看启动项是否已启用和日志路径 |
| `Disable-Autostart.cmd` | 取消本模板以后自动启动，不删除数据或停止当前服务 |

> 脚本不需要管理员权限，不会修改其他软件的启动项。它在本地服务健康时尝试使用 Lively Wallpaper 官方命令重载已有壁纸；部分安装方式可能需要手动重载。实际 Windows 登录恢复需在使用者的电脑上确认。[进阶参数和故障排查](docs/advanced.md#自动启动与排查)。

### 方案 B：私有云端部署（AI 助手协作）

适合希望电脑关闭时，日报仍可由云端任务更新的用户。需要有能够访问私有站点、持久存储及授权写入、联网检索和定时执行的 AI 助手；并非所有 AI 助手或账号都具备这些能力。

1. 将本项目完整仓库交给 AI 助手，要求它先检查上述能力并阅读 [云端部署指南](cloud/README.md) 和 [配套 Skill](skill/SKILL.md)。
2. 让它创建**你自己账号下仅本人可访问的站点**，使用仓库的云适配器部署，验证设置保存、数据存储和读回。
3. 在助手提供的正式站点地址后添加 `/settings.html`，打开工作室配置背景及栏目。再把该站点的 `/wallpaper.html` 地址添加到软件 **Lively Wallpaper**，登录自己的账号并设置为壁纸，参照方案 A 第 2 步的交互设置。
4. 让 AI 助手按你的时区建立独立的每日定时任务；先验证样例日报写入及网页显示，再确认自动更新。

云端技术路线为：私有网页 → 持久化数据存储（R2）→ 授权 API/MCP → 云端定时检索及写入 → 桌面显示。仓库提供适配 ChatGPT Sites 的 Worker 和 [详细技术指南](cloud/README.md)，不是现成公共网站。如果助手不能部署或没有权限，请使用方案 A，不要公开私人内容来绕过登录。

## 自定义与每日更新

### 修改外观与栏目

本地版打开 [工作室](http://127.0.0.1:8765/settings.html)；云端版打开你自己的站点 `/settings.html`。

1. 选择背景图片（PNG / JPG / WebP，5 MB 以内），设置左右宽度、字体、强调色、论文色和新闻色。
2. 添加、重命名或排序栏目；可独立勾选「论文」「新闻」「知识笔记」（至少一项，可多选），每种内容分别设置条数。
3. 查看右侧实时预览，保存配置。若桌面外观未更新，在软件 Lively Wallpaper 切换壁纸再切回。

### 更新日报内容

**模板本身不自带联网搜索模型、付费 API 密钥或已配置的自动推送服务。** 如果需要日更，请在支持联网、定时运行和必要数据访问的 AI 助手中设置任务。

可以把下面的话交给 AI 助手，再根据自己的需求修改：

> 阅读本仓库的 `skill/SKILL.md`，帮助我配置知识壁纸。按我设置的栏目和条数，每天北京时间上午 9 点检索论文及可靠新闻或知识点，附原始来源链接；写入当天日报并验证页面已更新。如果缺少必要访问权限或定时能力，请说明，不要假装完成。

手动更新也可以：按照 [数据格式](docs/advanced.md#日报数据格式) 创建 `issue.json`，在项目根目录执行：

```powershell
python tools/update_issue.py issue.json
```

脚本会校验内容并按日期归档、更新索引。网页按设置的刷新间隔读取已有数据；刷新间隔不是 AI 自动采集频率。

## 常见问题

- **壁纸显示空白？** 先用浏览器打开对应网址；本地版确认服务运行且 8765 端口无冲突，云端版确认已正常登录。然后在 Lively Wallpaper 重新选择壁纸。
- **鼠标或滚轮不响应？** 在 Lively Wallpaper 确认壁纸输入为鼠标；滚轮无法转发时点击页面上下翻页控件。
- **电脑关闭后还会更新吗？** 本地版不会；只有部署成功且独立的云端定时任务可继续运行时，云端版才可能持续更新。
- **为什么显示 2000 年的内容？** 这是随模板提供的演示数据，不是实时资讯，正式使用时请按上述方法更新。
- **macOS/Linux 能用吗？** 可运行 `python3 tools/serve.py` 在浏览器预览，但桌面壁纸引擎仅面向 Windows 的 Lively Wallpaper，其他系统未验证。

## 项目资料与许可

[部署技术细节、数据格式、进阶配置](docs/advanced.md) · [云端部署与验收](cloud/README.md#云端验收与自检) · [AI Skill](skill/SKILL.md) · [更新日志](CHANGELOG.md)

项目采用 [MIT 许可证](LICENSE)。请只使用自己有权分享的素材，并勿将私人日报或凭证提交到公开仓库。Lively Wallpaper 为独立第三方软件。

当前版本 v0.4：Windows/Linux 本地测试、构建产物检查和独立私有 Sites 云端验收均已通过。实际 Windows 登录恢复和每位使用者的账号权限仍需确认。

## English

Knowledge Wallpaper is a customizable interactive desktop journal for Windows. Install the free [Lively Wallpaper](https://github.com/lively-community/lively/releases/latest) application and [Python 3.10+](https://www.python.org/downloads/windows/), download this repository, and run `Start-Wallpaper.cmd`. Add `http://127.0.0.1:8765/wallpaper.html` as a web wallpaper in Lively Wallpaper. For customization and optional private cloud deployment, see the guide above. Scheduled AI research requires a separately configured and authorized scheduler.
