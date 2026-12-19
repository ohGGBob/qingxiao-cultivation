# 资源与许可

本项目从空目录建立。未使用以往项目的代码、地图、人物、音频或其他游戏的受保护资源。

| 内容 | 来源 |
|---|---|
| 霁月、几何工具、项目印记 | 本项目原创建模与 SVG |
| 地形、建筑、匾额、岩石、剑冢、浮山、草木、鹿与鹤 | 本项目程序化网格、Canvas 叶片图集和手写 GLSL |
| 角色、发束、眼睛、衣纹、骨骼、动作 | 本项目手工定义的曲面截面、Canvas 笔画、蒙皮权重与运行时姿态，没有外部模型和动作文件 |
| 水面 | 本项目波纹与河床着色器。平面镜的斜截面算法参考 Three.js examples/jsm/objects/Water.js，MIT |
| 渲染库与后处理 | three 0.180.0，MIT，见 node_modules/three/LICENSE |
| 界面字形 | 依本机已安装字体回退，未打包商业字体文件 |
| 图标、标题、饰线与纹样 | 自绘 SVG、CSS、Canvas 与曲面，标题优先使用本机华文行楷 |
| 配乐与音效 | 本项目原创 `src/audio/Score.ts` 与 Web Audio 合成音色。无外部曲目和采样 |

21 件物品插图由 `src/ui/ItemArt.ts` 逐件绘制。殿中卷轴为 `src/world/InkScroll.ts` 生成的画作。鹤、鹿、送灯灯门和仙家建筑的网格及配色均在项目内生成。没有外部模型、联网素材请求或运行时字体下载。

Three.js 的 MIT 声明随静态包保存在 [THREE-LICENSE.txt](../dist/THREE-LICENSE.txt)，并嵌入离线 HTML 尾部。依赖版本和分发元数据见 [package-lock.json](../package-lock.json)。开发工具包括 TypeScript、Vite、类型声明、Playwright Core、linkedom、@napi-rs/canvas 与 fflate。后四项分别用于历史浏览器验收、内存 DOM、软件画布和压缩包，不进入游戏执行文件。

测试证据中的浏览器截图和 CPU 近似投影均来自本项目。它们只用于记录验收，游戏不会加载这些图片。
