# 南昌大学共青学院 · 数字校园 3D 可视化大屏

**校友个人作品 · 柳杉前端**　｜　使用 GPT Astra 6.3 辅助开发

我把记忆里从教学楼到图书馆的那段路，做成了一座可以走进去的数字校园。你可以从空中观察八处场所的人流量和用电情况，也可以沿着林荫道走进教室，听一节计算机图形学课，再借一本书去湖边读。

> 这是校友独立创作的个人技术实践，未经校方委托，不代表学校官方立场。项目未接入校方业务系统，人流量、用电、座席和课程均为模拟数据。

![校园总览，行政大楼与湖区居中，两侧展示教学、用电、图书馆座席等模拟数据](docs/screenshots/campus.webp)

本仓库包含 React 与 Three.js 源码、Blender 工程、Tripo 学生角色、场景资源及自动化测试。文中 9 张实机截图均来自无校徽网页版本。[成品仓库](https://github.com/liushan-github/gongqing-campus-demo)单独存放可直接托管的静态文件。

## 本地启动

使用 Node.js 20 系列（至少 20.19）或 22.12 及以上版本，建议使用支持 WebGL 2 并开启硬件加速的桌面浏览器。校园和人物模型已经随仓库提交，首次运行无需安装 Blender 或登录 Tripo。

```bash
git clone https://github.com/liushan-github/gongqing-digital-campus-3d.git
cd gongqing-digital-campus-3d
npm ci
npm run dev
```

打开 [本地大屏](http://127.0.0.1:5347/)。建议使用 16∶9 全屏体验。开发模式保留校徽，如需预览与截图一致的版本，请使用下方的网页构建命令。

## 校园导览

### 从空中看校园

点击右上角的 **数据模拟** 暂停更新，再切换底部图层，就能用同一时刻的数据对比各处的人流量与用电。点击建筑标签或左侧排行可以定位到对应场所。

| 人流量热力图 | 楼宇用电管网 |
| --- | --- |
| ![学生公寓、教学楼、图书馆等八处场所的模拟人流量热力分布](docs/screenshots/people.webp) | ![连接各栋楼宇的供电管网与楼内发光线路](docs/screenshots/energy.webp) |
| 选择 **场所人流**，从热力色带和人数排行中找出最繁忙的区域。 | 选择 **楼宇用电**，沿发光管线查看楼间连接、楼内立管和楼层支路。 |

### 从主路走进教室和图书馆

点击 **人物漫游**，在顶部打开 **校园体验**，选择第一教学楼、图书馆、湖畔长廊或五四主题雕塑。走近可交互的物体时，点击旁边的图标或按 `E` 操作。

| 第三人称漫游 | 全息视图 |
| --- | --- |
| ![学生沿校园主路走向行政大楼，左下角显示校园地图](docs/screenshots/walk.webp) | ![全息模式下的道路网、楼宇轮廓与湖区](docs/screenshots/hologram.webp) |
| 在校园主路上按 `V` 切换第一、第三人称，点击人物可以展开动作菜单。 | 在室外按 `H` 切换全息模式，按 `F` 飞到高处查看校园布局。 |

| 教室听课 | 图书馆借阅 |
| --- | --- |
| ![坐在教室内观看光照方向与明暗的投影示例](docs/screenshots/classroom.webp) | ![学生坐在图书馆窗边的阅览桌前翻书](docs/screenshots/library.webp) |
| 选座后点击 **播放讲解**，观察光照方向、粗糙度和金属度如何改变球体表面。 | 在书架旁选书，点击 **借阅** 和 **坐下阅读**。浏览器会在本地保存借阅记录和页码。 |

还可以带着借来的书去 **湖畔长廊**。在长椅上坐下，点击书本图标，就能接着上次的页码往下读。

### 光照与天气

点击底部时间，拖动时间轴或播放一昼夜。时间轴改变场景的日照和环境温度，教学日模拟数据独立更新。切换雨雪天气后，试着走过积水、在雪地上跳跃，或踏上冰面观察惯性滑动。

| 深夜的校园主路 | 正午的校园雪景 |
| --- | --- |
| ![夜间沿校园主路亮起的路灯](docs/screenshots/night.webp) | ![降雪后道路和树冠被积雪覆盖](docs/screenshots/snow.webp) |

<details>
<summary>查看键盘与鼠标操作</summary>

| 操作 | 按键 |
| --- | --- |
| 总览下旋转、平移、缩放 | 鼠标拖动、`Shift` 加拖动、滚轮 |
| 进入漫游或切换第一、第三人称 | `V` |
| 移动、加速、跳跃 | `W A S D`、`Shift`、空格 |
| 第三人称下切换角色、切换正面与跟随视角 | `C`、`P` |
| 与附近物体交互或起身 | `E` |
| 进入室外自由飞行，降低或升高 | `F`，飞行时按 `Q` 或 `E` |
| 关闭面板、起身或逐级返回 | `Esc` |

</details>

## 构建与验证

| 用途 | 运行命令 | 产物 |
| --- | --- | --- |
| 离线演示 | `npm run build` | `dist/index.html` 单文件，内嵌模型、图片与音频，保留校徽 |
| 静态网页 | `npm run build:pages` | `dist-pages/` 分开加载资源，移除校徽和官方书法字标，保留普通文字校名 |
| 独立人物查看器 | `npm run build:viewer` | `dist/characters/`，如需与离线版一起保留，请在离线构建完成后执行 |

**构建前请备份输出目录中需要保留的文件。** 离线构建会清空 `dist/`，网页构建会清空 `dist-pages/`。两种命令都只生成本地文件。

预览无校徽版本前，先停止占用 5347 端口的开发服务。

```bash
npm run build:pages
npm run preview -- --mode pages
```

打开 [网页预览](http://127.0.0.1:5347/)。部署时使用整个 `dist-pages/` 目录，包括 `.nojekyll` 和第三方声明。若更新成品仓库，请保留其中的 README 和截图目录。

### 自动化测试

首次运行浏览器测试时，先用 Playwright 安装 Chromium。下面的命令会在本地子路径下启动临时服务，检查发布文件、校徽排除、场景加载、角色切换、听课、借阅以及 WebGL 不可用时的备用画面。

```bash
npx playwright install chromium
npm run build:pages
npm run test:pages
```

离线版先执行 `npm run build`，再运行 `npm test`。测试会更新 `qa/` 中的截图和记录。调整大屏布局后，使用 Python 3 环境执行 `npm run layout` 重新生成配置，再运行 `npm run audit` 核对布局、组件与图片清单。

## 源码导读

| 想调整的内容 | 从这里开始 |
| --- | --- |
| 大屏容器与布局 | [设计清单](design/ownership.json) 定义区块和图片资源，[入口](src/main.tsx) 校验布局并注册组件，[Dashboard](src/Dashboard.tsx) 渲染图表与面板。 |
| 模拟数据 | [基础数据](src/data.ts) 定义场所、课程和座席，[模拟逻辑](src/simulation.tsx) 每 5 秒更新一次，图表和三维图层共用同一份数据。 |
| 校园建模与渲染 | [建筑加载](src/structures.ts) 读取 Blender 导出的模型，[场景引擎](src/engine.ts) 管理相机、光照和渲染循环，[后处理](src/film.ts) 处理景深与辉光。 |
| 人流量与用电 | [分析图层](src/analytics.ts) 绘制热力分布和管线效果，[楼宇供电](src/buildingPower.ts) 描述主干、立管和楼层支路。 |
| 人物与碰撞 | [人物加载](src/walker.ts) 处理男女角色和蒙皮，[动作控制](src/studentAnimation.ts) 驱动骨骼，[碰撞检测](src/collision.ts) 限制人物与相机的移动。 |
| 雨雪与地面反馈 | [天气系统](src/weather.ts) 控制光照与降水，[脚步反馈](src/footfalls.ts) 联动涟漪、雪地足迹和冰面滑动。 |
| 室内交互 | [教室](src/classroom.ts) 和 [图书馆](src/library.ts) 负责场景搭建，[校园活动](src/CampusLife.tsx) 管理入座、讲解和借阅状态。 |

仅在需要重新生成建筑时运行 `npm run model`。[重建脚本](scripts/blender/rebuild.mjs) 使用 Blender 5 和 BlenderMCP 插件，可通过 `BLENDER_BIN` 与 `BLENDER_MCP_ADDON` 指定位置。重建会改写 [Blender 工程与运行模型](model/blender/)。

## 资料与素材

校园基础资料和建筑参考来自[南昌大学共青学院官网](https://www.ncugqxy.edu.cn/)等公开网络渠道。部分建筑、室内布局和管线根据现有资料推算，仅供技术交流与学习，请以校园实景和学校公布的信息为准。

[环境素材来源](model/environment/sources.json) · [字体许可](model/sign/Noto.LICENSE) · [讲课语音工具许可](model/lecture/MeloTTS.LICENSE) · [组件第三方声明](vendor/aether-ui/THIRD-PARTY-NOTICES.txt)
