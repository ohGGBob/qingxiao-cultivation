# 《青霄问道》首卷 · 最终测试报告

**结果**　2026-12-19，严格 TypeScript 检查和两种构建通过。当前源码与测试集合的指纹前缀为 `0a8f1b3522cf`，20 组 Node 回归全部通过。两次从新档出发的连续路线均完成主线并恢复存档。样本内未发现阻断主线的错误。最新版的真实显卡画面、帧率和系统文件下载仍需另行验证。

**版本范围**　前七阶段在 Windows 的独立 Chrome 中实际运行过，图形设备为 AMD Radeon 780M，ANGLE / D3D11。旧浏览器套件因指针锁定问题中断。后续版本采用 Node 构建、内存场景和 CPU 投影验证，不接入桌面输入、音频设备或浏览器。

## 验收表

表内「浏览器」指前期实测。「离屏」指交付版的内存验证。阶段性证据各自保留，早期浏览器数据不能保证后续改动后的画面或速度。

| 项 | 验收目标 | 结果和证据 |
|---:|---|---|
| 1 | 正常启动 | 浏览器断网打开过单文件。当前包[入口与依赖检查](evidence/node/release-check.json)通过，实际执行内联脚本到 WebGL 2 请求并检查不可用时的恢复页 |
| 2 | 进入三维世界 | [浏览器山门](evidence/browser/ui1366-play.png)及[交付版开场、实景对象和菜单](evidence/node/flow.txt) |
| 3 | 自由移动 | 两条离屏主线均从出生点自行行进，另通过 [14 条通行线路及地图边界](evidence/node/terrain.txt) |
| 4 | 奔跑、跳跃、御剑 | [移动与境界动作](evidence/node/ascension.txt)、[360 种下降组合](evidence/node/systems.txt)、[两次送灯](evidence/node/lantern.txt)及[早期飞行实景](evidence/browser/offline-flight.png) |
| 5 | 探索地形建筑 | 71 个交互点、6,492 个跟随镜头位置、140 次降落、204,000 步边界移动、[192 个屋面落点](evidence/node/roofs.txt)和[四景读碑](evidence/node/vistas.txt) |
| 6 | 与 NPC 交互 | [顾长老](evidence/node/campaign.txt)和[林清漪、周师兄](evidence/node/side-node.txt)对话、领取、交付及交易 |
| 7 | 接取与完成任务 | [早期浏览器完整路线](evidence/browser/journey.json)、[离屏键鼠路线](evidence/node/node-journey.json)、[离屏纯键盘路线](evidence/node/key-journey.json)均到达「雾散见山」 |
| 8 | 采集资源 | 三次实采使阶段推进，重复采集受冷却限制。买药不计入任务，已消耗的采集材料仍计入进度 |
| 9 | 背包与使用 | 服药、交易、装备、研习、[21 种图标](evidence/node/item-art.txt)和全部物品获取路径通过。听泉铃取得、属性、旧档补领均复测 |
| 10 | 技能 | [三连斩、蓄力、剑气、剑阵](evidence/node/duels-node.txt)验证冷却、灵力、碰撞、十二次飞剑命中和最终爆发 |
| 11 | 普通敌人 | 青纹狼被击杀并掉落狼牙。单独隔离时山魈重击和灵体幽焰各造成 27 和 18 点伤害，随后均可击败 |
| 12 | Boss | 主线打过半血强化，另有[四档回响](evidence/node/echoes.txt)、[旧版五种攻击实测](evidence/browser/duel.txt)及[第二阶段画面](evidence/browser/boss-phase2.png) |
| 13 | 战利品 | 得镇山鉴、妖核、修为和灵石。复命得长风心法，重复击败回调和回响重战均未多发首胜奖 |
| 14 | 修为与境界 | 通过书册七页切换、五境属性、神通及灵根数据检查。可从行囊转到研习或炼丹页 |
| 15 | 境界突破 | 新档用采集与实战所得炼丹、筑基。更高三境通过奖励事件组合与真实界面消耗验证，详见下文 |
| 16 | 保存读取 | 自动、手动、标题恢复、备份回退、[存储被拒时的导出及导入](evidence/node/portability.txt)、飞行和试炼途中恢复均通过 |
| 17 | 无阻断性故障 | 已测路线没有遇到阻断。另验证死亡复苏、失焦与隐藏页停绘、[模拟渲染异常的停机与存档](evidence/node/recovery.txt)。未覆盖所有硬件与操作顺序 |

## 回归方法

- 原始记录见 [20 组结果与日志摘要](evidence/node/index.json)。命令为 `npm run test:all`。各组串行运行。Vite 仅在内存中转换 TS，无监听端口。使用 linkedom、软件 Canvas、内存存储与模拟计时器，替换 WebGL 输出边界。场景使用实际游戏中的 Three.js 几何、骨架、碰撞、状态机、菜单与存档实现。
- [输入隔离](evidence/node/input.txt)模拟 120 个启停周期，即便设置请求锁定，测试环境的原生锁定和释放计数均为零。浏览器脚本需要显式选用专门入口，已取消桌面浏览器回退。离屏场景一旦请求桌面捕获、释放或音频设备，该组就会失败。
- [键鼠路线](evidence/node/campaign.txt)只观察位置和战斗状态来决定下一次虚拟输入。没有直接赋值坐标、物品或任务阶段。返回宗门使用玩家可用的地图传送。[键盘路线](evidence/node/keyboard.txt)改用 K 出剑，在内存 DOM 中以方向键移动焦点，并模拟浏览器回车激活按钮的默认行为。
- 独立动作、单种敌人、地图、四景、宝匣等测试会将人物或对手放在指定位置，缩短重复路程。回响测试预设主线完成条件，再实战五次。五境测试通过现有奖励函数各结算一次所有药点、宝箱、敌人和主线，以检验经济供应。这部分没有手动走遍全图。高阶突破仍经炼丹、扣款、确认、特效、能力与读档检查。
- 渲染异常通过主动抛出绘制错误验证。留影检查到无 HUD 的 PNG 请求，JSON 与图片下载用内存链接和模拟数据验收，未触发系统文件选择器或下载弹窗。

## 主线数值复核

| 节点 | 境界 | 可用修为 | 灵石 |
|---|---|---:|---:|
| 初入山门 | 炼气 | 0 | 32 |
| 顾长老领命 | 炼气 | 18 | 32 |
| 采完第三株 | 炼气 | 72 | 41 |
| 击败青纹狼 | 炼气 | 141 | 63 |
| 炼丹并突破 | 筑基 | 21 | 21 |
| 调查星纹石碑 | 筑基 | 63 | 40 |
| 击败裂山妖猿 | 筑基 | 311 | 155 |
| 复命并读档 | 筑基 | 531 | 281 |

一次基础地图奖励组合在突破前可得 3,470 修为、1,099 灵石。按四张丹方逐次突破到化神，余 390 修为和 288 灵石。五境剑阵依次为 12、14、14、16、20 柄。额外的送灯、四景与回响奖励未计入这组消费预算。

## 动作与地图抽样

| 检查 | 记录 |
|---|---|
| [手、足与握剑](evidence/node/pose-qa.txt) | 20 组动作阶段抽样，覆盖走跑、起落、三式、蓄力、受伤、倒地、御剑和突破。[动作投影](evidence/studio/pose-check.png) |
| [支撑脚](evidence/node/footwork.txt) | 站、走、跑、冲刺、斜坡、转弯六种条件。坡面支撑期足底采样平均绝对误差 0.26 厘米。该数据只反映取样骨点，不能证明所有衣物与鞋底都无穿插 |
| 屋面高度 | 八处建筑共 192 个样本，与实际三角面射线相交值比较，最大绝对误差约 0.077 米 |
| [生态](evidence/node/ecology.txt) | 15 只鹤共 12,300 个飞行采样，反向和障碍相交均为零。11 只鹿受惊后均避开，25 份网格数据供 166 个节点复用 |
| [送灯净空](evidence/node/lamp-clearance.txt) | 航线中心和灯门边缘共 3,413 个采样，未检测到通路受阻。两次飞行模拟用时 29.0 秒和 24.3 秒，含中途保存、读档和重试 |
| [四重回响](evidence/node/echoes.txt) | 分别挑战 1,510、2,220、3,080、4,430 气血的妖猿，重复第一重核对奖励，另测中断和进度恢复 |

## 浏览器历史数据

[较早的 1080p 基准](evidence/browser/benchmark-1920-high-auto.json)使用 AMD Radeon 780M、Chrome、ANGLE / D3D11 和高画质，每场景约 5.1 秒。开启动态分辨率，表内场景采样比例均为 1。此表早于角色细化、动物航线、灯门和恢复页改动。

| 位置 | 平均 FPS | 95% 帧耗时不超过 | 超过 50 毫秒的帧 |
|---|---:|---:|---:|
| 山门 | 57.65 | 20.8 毫秒 | 0 |
| 林间 | 59.09 | 21.4 毫秒 | 0 |
| 湖畔 | 71.08 | 21.1 毫秒 | 0 |
| 遗迹 | 69.53 | 18.8 毫秒 | 0 |
| 御剑 | 65.60 | 19.2 毫秒 | 0 |
| 妖猿战场 | 68.39 | 18.3 毫秒 | 2 |
| 返回山门 | 64.85 | 20.3 毫秒 | 0 |

- [八轮场景轮换](evidence/browser/soak.json)共约 213 秒，八轮结束时分别记录到相同的 528 份几何、38 张纹理、83 个程序、39 个声部与 4 个循环源，报错计数为 0。首轮有长帧，不能据此推断长时间没有内存增长。
- 切换低档的最差帧从[调整前](evidence/browser/first-before.json)的 2,364.9 毫秒缩短到[调整后](evidence/browser/first-after.json)的 18.7 毫秒。强制跳到 Boss 区域仍记录过 359.2 毫秒长帧。常规场景采样与首次加载单独统计。
- [声音总线](evidence/browser/audio.txt)记录了分区音量、连续触发和静音，静音采样峰值为 0。[页面检查](evidence/browser/screens.txt)记录的各页竖向溢出为 0，地图的外置地名会超出图钉按钮自身的边框。后续菜单变化未经真实窗口复看。
- [中断前的套件记录](evidence/browser/results.json)保留了 13 项已完成检查，含一项业务规则测试。不可把它计为整轮浏览器回归通过。主线通关和离线版实际启动属于另行完成的较早测试。

## 画面证据

| 早期浏览器实景 | 新版模型离屏投影 |
|---|---|
| [标题](evidence/browser/title-1440.png) · [青岚宗](evidence/browser/ui1366-play.png) · [星夜](evidence/browser/night-1440.png) | [四人服饰](evidence/studio/costume.png) · [五官](evidence/studio/face.png) · [全身](evidence/studio/outfit.png) |
| [行游地图](evidence/browser/ui1366-map.png) · [采集](evidence/browser/quest-harvesting.png) · [筑基](evidence/browser/quest-foundation.png) | [殿内](evidence/studio/inside.png) · [鹿与鹤](evidence/studio/wildlife.png) · [灯门](evidence/studio/lamp-gate.png) |
| [妖猿二阶段](evidence/browser/boss-phase2.png) · [复命](evidence/browser/quest-complete.png) · [离线恢复](evidence/browser/offline-restore.png) | [动作](evidence/studio/pose-check.png) · [五境](evidence/studio/stages.png) · [物品](evidence/studio/item-art.png) |

## 发行检查

`npm run build` 已执行严格 TS 检查、Vite 生产构建与离线打包。当前离线 HTML 共 **1,011,661 字节**，SHA-256 为 `7544f1103e17d8c3a679f8ebb5535c6e15dd1cbd4685743f9afe9fc613da26ad`。所有 136 份构建输入与 8 个输出文件均匹配[构建记录](../play/build.json)。更改源码后用先前的包校验，能识别不一致并阻止继续打包。

`npm run test:release` 检查脚本语法、外部资源引用、调试入口、静态资源依赖及许可，并直接在内存环境执行发行版的原始内联脚本。模拟无 WebGL 2 的设备时出现重载入口。单独执行同一文件内置的配乐生成器，左右声道各 1,227,130 个采样，22,050 Hz，峰值约 0.379，不调用真实声卡。

`npm run package` 将通过的离屏结果连同游戏、文档、源码打包。两个 ZIP 读回后逐文件核对摘要，明细位于项目根目录的 `release/校验清单.json`。上述步骤不等同于在用户的浏览器中复玩交付包。限制和处理建议见[已知问题](KNOWN_ISSUES.md)。
