# 黄金抛物线 (Golden Arc)

> 清爽 2.5D 极简矢量风物理生存小游戏 — 双手协同对抗水压衰减、晨勃回弹、星球重力、极寒结冰与侧风干扰。

## 在线试玩

* **GitHub Pages**：[https://helisz.github.io/pee-simulator/](https://helisz.github.io/pee-simulator/)

## 核心特性

* **PixiJS v8 + 逻辑 3D 物理引擎**：
  * 2.5D 斜视角投影（`1m = 180px`, `depthTilt = 0.55`），支持 WebGL 主渲染与自动 Canvas2D 降级。
  * Zero-GC 800 槽位游标对象池实时粒子流、三段式水压衰减曲线（爆发期 / 平稳期 / 收尾断流滴答）。
  * 像素级校准碰撞判定：精准区分**水面（`+100 PERFECT!`）**、**内壁（`+50 GOOD`）**、**马桶圈/立式马桶盖**、**后墙/侧墙**、**地板积水与结冰**及**吊灯漏电**。
  * 实时上涨水位：马桶内液面根据已入桶水量比例动态由蓝变黄并上涨，搭配金色水花爆发与波纹。
* **骨骼拆分与动态手电筒**：
  * 独立拆分人物身体（常态 / 80 岁大爷 / 滑倒态）与旋转手部+战术手电筒精灵，灯头实时跟随俯仰角旋转。
* **鬼泣（DMC）风格评价量表**：
  * 连续命中推进能量条并晋升：**`C` → `B` → `A` → `S` → `SS` → `SSS`**，失误或闲置会扣减/衰减，结算展示最高评级。
* **全随机星球环境与无尽种子关卡**：
  * 支持地球（`1.00g`）、月球（`0.16g`）、火星（`0.38g`，含火星基地实景背景 `bg_mars.jpg`）、木星（`2.52g`）、小行星（`0.05g`），每种星球拥有统一配色方案与窗外景观。
  * 随机词条：晨勃强制高压、双重分叉、醉酒摇晃、强侧风干扰、马桶圈放下（窄靶）、隐藏组合「老骥伏枥（80 岁 + 晨勃）」。
  * 5 种 Game Over：`滑冰高手`、`社会性死亡`、`水压失控`、`膀胱抗议`、`失重漂移`。
* **自动识别触屏 / 键鼠双端操作**：
  * 进场弹出操作说明框（支持一键切换键鼠 / 触屏说明）。
  * **准备阶段暂停瞄准**：可先走位调距（距离适中虚线稳定，太近/太远失准摆动），右半屏**按住上下拖动**定角，松手锁定后按空格或点击「开始发射」。
  * **动态浮动摇杆**：按住左半屏任意位置生成，松开隐藏。
* **纸张 + 四角钉子平面清新 UI**：
  * 顶部极简大号抖动液态进度条（右端液面发光）、海报风结算大标题与**事故现场俯视图**。
  * Web Audio API 程序化合成音效 + `localStorage` 历史快照榜单（支持复刻种子）。

## 技术栈

* **渲染与物理**：PixiJS v8 + TypeScript
* **界面与状态**：React 18 + Tailwind CSS v4 + Zustand + Lucide Icons
* **构建与部署**：Vite 6 + GitHub Actions → GitHub Pages

## 本地开发

```bash
npm install
npm run dev      # 启动本地开发服务 (http://localhost:5173)
npm run build    # TypeScript 校验并构建生产包到 dist/
```

## 资产说明

透明 PNG 精灵图与背景位于 `public/assets/`：
* 角色与手部：`char_normal_body.png`、`char_elder_body.png`、`char_slip.png`、`flashlight_hand.png`（及完整态备份）
* 马桶三态：`toilet_open.png`、`toilet_seat_down.png`、`toilet_lid_closed.png`
* 环境与贴花：`ice_decal.png`、`bg_mars.jpg`
