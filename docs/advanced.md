# 进阶配置与技术参考

普通使用者请先遵循[主部署指南](../README.md#部署指南)。以下供手动配置、开发和处理异常时参考。

## 自动启动与排查

- 登录时，脚本尝试启动或复用本模板的本地网页服务，确认 HTTP 健康状态、安装身份和资源后，请求 Lively Wallpaper 官方 CLI 重载当前壁纸。不弹出设置页。可能会重载所有正在使用的壁纸。
- 查看 `.runtime/boot.log` 和 `.runtime/server.log` 定位启动问题。`Check-Autostart.cmd` 检查注册状态；若本地网页不可访问，运行 `Start-Wallpaper.cmd` 查看终端错误。
- 若 8765 端口已被其他实例或程序占用，脚本会停止，不杀死进程。关闭已确认属于旧版模板的服务终端即可。
- 如需指定软件 Lively Wallpaper 的官方命令工具，在项目根目录的 PowerShell 中运行：
  ```powershell
  .\Enable-Autostart.cmd --lively-exe "C:\Program Files\Lively Wallpaper\Lively.exe"
  ```
  按实际安装位置填写（也可使用官方 `Livelycu.exe`）；见[官方命令文档](https://github.com/lively-community/lively/wiki/Command-Line-Controls)。
- 仅需启动本地服务、不希望请求壁纸重载时，运行 `.\Enable-Autostart.cmd --no-reload`。
- 停用脚本只删除本模板自己的登录启动项，不停止当前服务或删除配置。移动模板目录前先停用，移动后再启用。
- 如已启用自动启动但壁纸未恢复，保持 Lively Wallpaper 自己的开机启动处于开启状态，确认本地服务可访问，然后手动重新选择壁纸。实际 Windows 登录、Microsoft Store 版本 CLI 兼容性需在目标电脑验证。

## 直接编辑配置文件

也可编辑 `web/config.json`（编码 UTF-8），不需要修改网页源代码。

| 字段 | 含义 |
| --- | --- |
| name | 日报名称 |
| artwork.file | 授权使用的 JPG/PNG/SVG 放入 web/assets，使用例如 assets/my-wallpaper.jpg 的相对地址 |
| artwork.fit / widthPercent | contain 完整显示、cover 铺满；左侧宽度 20–70% |
| theme.font | serif 宋体/衬线、sans 无衬线 |
| theme.paper / news / accent / artBackground | 6 位十六进制色值，如 #315A7B |
| topics | 1–8 个栏目；id 唯一，由小写英文、数字和连字符组成；contentTypes 为 papers、news、notes 的任意非空组合 |
| papersCount / newsCount / notesCount | 各栏目期望条数 |
| refreshSeconds | 页面读取已有数据的间隔（30–3600 秒），非采集周期 |

新增栏目示例：

```json
{"id":"biomed","label":"医工交叉","title":"医工交叉日报","eyebrow":"BIOMEDICAL ENGINEERING","contentTypes":["papers","news"]}
```

## 日报数据格式

文件 `issue.json` 由日期及栏目组成；栏目键必须与配置中的 id 对应。每个栏目需包含其 contentTypes 中选中的数组（无可靠条目可为空数组），不要写入未选中的类别。旧版研究栏目 kind=research 自动兼容为 papers + news，kind=notes 兼容为 notes；下次工作室保存时迁移为 contentTypes。更改选择不删除已有日报文件。

```json
{
  "date": "2026-01-01",
  "sections": {
    "ai": {
      "recommendation": "今天建议先读……",
      "papers": [{"title":"论文标题","summary":"通俗摘要","link":"https://example.org/"}],
      "news": []
    },
    "learning": {
      "notes": [{"title":"知识点","summary":"解释","method":"举例","result":"应用与局限","link":"https://example.org/"}]
    }
  }
}
```

示例链接仅展示格式。正式内容应使用真实、可打开的原始 HTTPS 来源；每条包含 title、summary、link。可选字段：subtitle、source、date、method、result、project（HTTPS）、highlights（正文中实际出现的重点短语列表）。

```powershell
python tools/update_issue.py issue.json
```

脚本校验、原子写入日期归档和日期索引，并读回验证。更正已有日期时确认后使用 `--replace`。本机数据保存在 `web/data/issues/`，历史不会自动删除；勿将实际私人日报加入公开仓库。自动运行必须具有同一目录的真实访问权限、联网检索能力和独立定时任务。

## 目录与测试

- `web/`：前端、壁纸、普通阅读页、可视化工作室、配置与素材。
- `tools/serve.py`：不依赖第三方 Python 包的本地回环 HTTP 服务、设置保存 API。
- `tools/update_issue.py`：校验归档与数据索引更新。
- `cloud/`：可选私有云 Worker、构建脚本与[部署指南](../cloud/README.md)。
- `skill/SKILL.md`：给 AI 助手的可复用工作流，不会自动安装到个人技能目录或开通外部权限。
- `tests/`：本地数据、设置、启动逻辑和模拟云存储测试。

```powershell
python -m unittest discover -s tests -v
node tests/test_cloud.mjs
node tests/test_cloud_artifact.mjs
```

后两条需要 Node.js，用于云端逻辑与真正构建产物的模拟测试。模板的云端模式不是已部署的公共服务。不要把 API 密钥写入配置、HTML、日报或仓库。
