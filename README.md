# Home Tour Creator

从户型图、CAD、实拍视频和风格参考生成单页看房应用。全景、独立精渲、3D 漫游、鸟瞰和平面图共用一套住宅模型与机位数据。

[技能使用指南](.agents/skills/home-tour-creator/README.md) · [建模与核验](.agents/skills/home-tour-creator/references/authoring.md) · [交互框架](.agents/skills/home-tour-creator/references/framework.md) · [MIT License](LICENSE)

## 项目效果图

| 客厅 · 12:00 | 餐厨 · 20:00 |
|:---:|:---:|
| [![客厅日景，落地窗与浅色沙发](.agents/skills/home-tour-creator/assets/previews/living-day.webp)](.agents/skills/home-tour-creator/assets/previews/living-day.webp) | [![餐厨夜景，岛台与餐桌吊灯](.agents/skills/home-tour-creator/assets/previews/dining-night.webp)](.agents/skills/home-tour-creator/assets/previews/dining-night.webp) |

两张图来自同一住宅项目的独立透视渲染，点击可放大。仓库只保留这两张预览和小型 JSON 示例，完整项目、模型和批量成片独立保管。

## 在 Codex 里使用

从仓库根目录打开新会话，调用 `$home-tour-creator`。入口见 [SKILL.md](.agents/skills/home-tour-creator/SKILL.md)。

> 使用 $home-tour-creator。读取我提供的户型图、CAD、实拍视频和风格参考。核对墙体、门窗和开合净空。把全景、独立精渲、3D 漫游、标注平面与水电图册做到同一主页。先验证典型机位，再按批准的状态组合批量出图。交付离线版、部署目录和一致性报告，项目文件放在仓库外。

## 先运行一个小样

以下 PowerShell 命令在仓库根执行。Python 3.13 可使用 bpy，也可按 [工具与建模说明](.agents/skills/home-tour-creator/references/authoring.md) 调用 Blender。首轮安装需联网。生成的文件只留在 `.local`。

```powershell
py -3.13 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
& $py tools/demo.py .local/studio
Start-Process .local/studio/site/index.html
```

小样包括两机位、两种光照、一组门窗和一个点位。它演示投影、跳转和量尺。正式场景还需按项目资料制作材质、实体构造、灯光、窗景与家具。全景与透视为独立离线渲染，通用 3D 预览用于尺寸核对。正式同质感漫游需配置实时纹理和光照。使用外部 `house-plan-designer`、ImageGen、视频工具、FFmpeg 和 PDF 工具的时机及操作见 [输入和核验](.agents/skills/home-tour-creator/references/authoring.md)。

## 测试与维护

```powershell
npm install
$env:CHROME_PATH = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$skill = ".agents/skills/home-tour-creator"
node "$skill/scripts/smoke.mjs" .local/studio/site
node "$skill/scripts/smoke.mjs" .local/studio/site phone
& $py framework/assemble.py --check
```

[完整交互框架](.agents/skills/home-tour-creator/references/framework.md) 保留现有系统的 26 个模块，可从已有应用数据重组入口。该框架读取项目专有 DB。新项目的通用配置示例见 [shell.json](.agents/skills/home-tour-creator/references/shell.json) 和 [tour.json](.agents/skills/home-tour-creator/references/tour.json)。

仓库无需 Git LFS。请将模型、户型图、个人参考资料和部署目录放在仓库外或 `.local/`。新建输出目录复测，避免旧图进入交付包。

## 许可

本项目采用 [MIT License](LICENSE)。Three.js 保留[原作者许可](.agents/skills/home-tour-creator/assets/THREE-LICENSE.txt)。
