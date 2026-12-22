# 从资料到成片

## 环境与小样

在仓库根目录使用 Python 3.13、支持 Cycles 的 bpy、NumPy、Pillow 和 Node 22。当前小样测试组合为 Python 3.13 与 bpy 5.2.2。选择与平台匹配的 bpy wheel，或用安装版 Blender 后台运行建模与渲染脚本。普通网页仅需支持 WebGL 2 的浏览器。Three.js r160 和许可证随技能提供，运行时不访问 CDN。只在临时工作区保存私有输入与产物。

```powershell
py -3.13 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
$skill = ".agents/skills/home-tour-creator"
& $py tools/demo.py .local/studio
Start-Process .local/studio/site/index.html
```

macOS 或 Linux 可用 `python3.13 -m venv .venv` 和 `.venv/bin/python`。使用 Blender 时运行 `blender -b -t 8 --python-exit-code 1 --python <脚本> -- <参数>`。在没有 bpy 的环境也可执行校验和抽帧。样例只含 [几何配置](shell.json) 和 [机位配置](tour.json)，可在本机重建，未包含住宅成片。小样刻意使用非对称门窗、错位家具和反向机位，便于发现镜像错误。

## 处理资料

- 户型识别依赖 [house-plan-designer](https://github.com/ZWD11/house-plan-designer)。先看宿主已安装版本。需要时在独立的技能目录安装，读其 `SKILL.md` 和 `reference/spec-format.md`，在其 `scripts` 下安装 Node 依赖。Python 识别环境配备 numpy、pillow、opencv-python、scipy、pymupdf、ezdxf、pypdf。识别环境与 bpy 环境可分离。已给出经确认的毫米坐标时可直接使用。
- PDF 用 `cadvec.py` 提取矢量图，`cadsplit.py` 处理多图，原始和设计图用 `cadpair.py`、`align2.py` 对齐。DXF 先核对单位、图层、标注和块，用 `dxfinventory.py` 和 `dxf_prepare.py`。位图用 `rectify.py`、`analyze.py`、`dimocr.py`。具体参数按已安装版本的 `--help`。保留识别出的墙 ID，做 `build.py spec.json -o review.html`，检查叠图、尺寸链、门窗和家具。按适用范围运行 `wallaudit.py`、`coverage.py`、`doorcheck.py`、`furnoverlay.py` 与 `check.mjs`。DWG 先用可信转换器导出带单位的 DXF 或矢量 PDF。
- 视频抽帧依赖 PATH 中的 ffmpeg。`python scripts/frames.py source.mp4 frames --interval 2 --count 40` 按解码时间保存 JPEG 和 `timestamps.json`。快速扫查后按转身、进门、过窗、开柜动作加密取样。透视镜头的视差只能辅助判断方向与遮挡，禁止仅靠广角画面推定净宽。
- 在有 ImageGen 的宿主内查看原素材并按技能说明使用。可用的请求形式为“提取参考中浅灰暖调亚麻的纹理节奏，生成正视、边缘可平铺、漫反射均匀的材质图，去掉阴影、室内轮廓和文字”。提供物理尺寸、使用部件、纹理朝向、禁改区域。保存选中资产、来源、授权、哈希、UV 尺度、色彩空间。局部修饰后核对轮廓，影响空间关系时回到模型重做。工具由宿主提供，不在代码中保存密钥。

## 几何、材质与镜头

1. 将核准的单层 HouseSpec 转成 `shell.json`。单位毫米，原点在平面左上，x 向右、y 向下、h 向上。Blender 米坐标为 `(x,-y,h)/1000`，网页为 `(x,h,y)/1000`。正北角和地理位置另存，屏幕上方不默认是真北。
2. `height` 为层内高度。`floorPolygons` 每项是一个简单实心地面轮廓，天井、楼梯洞口须拆分为不相交的面。墙 `a,b` 为中心线端点，`t` 为厚度，偏置先换算成中心线。水平墙洞口 `from/to` 使用全局 x，竖墙用全局 y，斜墙用沿墙起点的距离。窗要有 `sill` 和 `head`，门要有 `head`。`volumes` 用中心 `at`、`w,d,h,z,rot,rgb` 描述校核体，`rgb` 是线性颜色。`lights` 是从帧 1 起按帧设定能量的下照面光样例。
3. `shell.py` 生成带 `tour_wall_id` 的校核白模，拒绝覆盖已有模型。把核对过的墙保留在工作副本，另建顶板、门框门扇、玻璃、窗台、墙脚、梁、柜内构造、真实家具、布艺、家电、反射面、室内外灯光和遮挡。墙实体保留标识，门窗扇和贴饰不带墙标识。原点、尺寸、开合轴、碰撞和净空核准后再定材质。使用准确的粗糙度、法线尺度、织物接缝、木纹连续性和窄边倒角。灯带要有实体遮光和可见受光面。避免外景贴穿窗框、漂浮光斑和过度降噪。
4. 统一渲染与视口的集合可见性和细分等级，冻结模拟、粒子及变化的修改器。打包外部库和纹理，关闭时间轴切换相机。远景物件加 `tour_exterior` 避免拉大平面包围盒。网页默认读取材质 `tour_rgb` 或 Principled 基色，支持 `POINT` 域 `tour_bake` 线性顶点颜色。预览灯读取场景灯位和能量，面灯为近似。真实材质预览需按 [框架说明](framework.md) 加入 UV、玻璃、PBR 与烘焙。只有完成成品建模与复核后，才能把成品文件的 `scene["tour_blockout"]` 设为 False。白模只供试渲。
5. `tour.json` 中所有路径相对配置文件。填写 `title,model,plan`，`plan` 指向核准的墙体输入。`stations` 记录唯一英文数字 ID、中文 label、room、at 三元组、yaw 顺时针角度、pitch 抬头为正、hfov 水平角和可通行邻站 links。零航向朝图上方。镜头避开墙体、门扇和过宽视角。`states` 每项有 id、label、frame，可带 `layout`。同一 layout 的三角形顶点必须一致，软装和灯光变体不可悄悄移动几何。门扇、帘、设备开合时为对应几何状态分别命名。禁止给全部状态随机分配 layout 来跳过检查。
6. 配置 `services` 的 label、detail、at、station 和可选本地图页 sheet。点位与相应模型物件和图册编号相连。`cut` 是正交剖切高度，默认 1250 mm。`far` 是离线相机远裁切距离，单位米。`quality` 默认独立静态 1920×1280、全景宽 4096、128 采样，按画幅、细节和性能调高。先测一组再计算总组合、磁盘和工时。

## 运行与验收

从技能目录调用，工作目录放在仓库之外或 `.local`。每次发布使用新目录，避免混入旧图。

```sh
python scripts/shell.py <工作目录>/shell.json <工作目录>/room.blend
python scripts/render.py <工作目录>/tour.json <工作目录>/proof --draft
python scripts/verify.py <工作目录>/tour.json <工作目录>/proof --allow-draft
# 完成成品建模并将配置指向打包后的文件
python scripts/render.py <工作目录>/tour.json <工作目录>/site
python scripts/verify.py <工作目录>/tour.json <工作目录>/site
```

- `wallcheck.py` 在声明了 plan 时从墙体两侧抽测中心段、端头、门窗上下和左右，检查面偏差和洞口，默认数值容差 2 mm。它只检查标识过的墙和给定坐标，不能证明原图识别和现场施工精度。仍要叠图检查家具、管井、开门、外景和遮挡。
- `verify.py` 核验源模型和配置指纹、视点矩阵、镜头、全状态、几何、尺寸、文件内容、离线包装和图页。它回投全景仅用于比对，报告 0–1 色值上的 MAE 与 P95，默认阈值 0.045 和 0.18。亮度接近的空墙可能掩盖错位，须另对照窗角、台面边、灯位等锚点。高误差优先核对投影、帧和模型，勿用放宽阈值掩盖问题。
- 在仓库根目录运行 `npm install`，设置 `CHROME_PATH` 为本机 Chrome 或 Edge 的完整路径。用 `node .agents/skills/home-tour-creator/scripts/smoke.mjs .local/studio/site` 和追加 `phone` 分别测试。复杂户型把量尺的两个点移到已知无遮挡位置。离线用目录，HTTP 用含协议的完整入口 URL。另测断网、慢网、连续切换、竖横屏、冷启动资源和真实触屏。
- 发布只复制校验通过的站点目录。`.jpg.js` 是本地文件协议下的全景载入包装，HTTP 直接取 JPEG。可部署双模式目录，离线不能漏掉包装文件。源文件、参考和离线缓存不放到公共根目录。
