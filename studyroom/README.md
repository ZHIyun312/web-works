# 昀的图书自习室 · 校园共享自习室预约系统

> Web 程序设计课程实训作业（24 物联网专本班）
> 原生 HTML5 + CSS3 + JavaScript（ES Modules），**不依赖任何框架、构建工具或后端**。

---

## 一、怎么运行

**不能直接双击 `index.html` 打开。** 本项目使用 ES Modules（`import` / `export`），
浏览器对 `file://` 协议下的模块加载有安全限制，直接双击会看到
`Failed to load module script` 之类的报错。

必须用本地静态服务器。**三种方式，任选一种：**

**方式一（最省事）：双击 `start.bat`**

会自动起服务器（8080 端口）并打开浏览器。
任务栏会出现一个最小化的黑窗口 `JY-Server-DoNotClose`——**那就是服务器本体**，
关掉它网站就停了。

**方式二：命令行**

```bash
cd 工程文件
python -m http.server 8080
```

**方式三：VS Code 的 Live Server 插件**

右键 `index.html` → Open with Live Server。

然后浏览器访问：

```
http://127.0.0.1:8080/index.html
```

**推荐环境**：Edge / Chrome 110 及以上（用到 `<dialog>`、`color-mix()`、`ResizeObserver`）。
Firefox 从 98 起支持 `<dialog>`，也可用。**不支持 IE。**

---

## 二、目录说明

```
昀的图书自习室/
├─ index.html                 预约页：日期 / 时段 / 座位图 / 摘要 / 三个弹窗
├─ records.html               我的预约：状态筛选、按日期分组、取消
├─ stats.html                 使用统计：4 个 KPI、Canvas 柱状图、数据表
│
├─ css/
│  ├─ tokens.css              设计令牌：颜色、圆角、阴影、间距、字号（含暗色主题）
│  ├─ base.css                重置、排版、可访问性基础（跳过链接、focus-visible）
│  ├─ layout.css              页头、主容器、两栏工作区、三档断点
│  ├─ components.css          按钮、卡片、日期卡、时间片、座位、摘要、弹窗、Toast
│  └─ pages.css               只在具体页面用的微调（Hero、统计网格、≤360px 座位 5 列）
│
├─ js/
│  ├─ theme-init.js           首帧前写 data-theme，避免亮色闪一下
│  ├─ core/                   ★ 领域逻辑，全是纯函数，不碰 DOM
│  │  ├─ date.js              本地日期、时间与分钟互转、候选项生成、半开区间重叠
│  │  ├─ booking.js           状态机、冲突判定、完整校验、统计、近 7 天
│  │  ├─ storage.js           唯一读写 localStorage 的地方（版本、备份、订阅）
│  │  └─ migrate.js           v1 → v2 迁移 + v2 结构校验
│  ├─ data/
│  │  ├─ seats.js             64 个座位（3 区域、6 个维修位）由数组驱动生成
│  │  └─ seed.js              演示数据，只在 __JY__.seed() 时手动调用
│  ├─ ui/
│  │  ├─ dialog.js            原生 <dialog> 封装：锁滚动、补宽度、还焦点
│  │  ├─ toast.js             Toast（替代 alert）
│  │  ├─ theme.js             主题切换与广播
│  │  ├─ profile.js           资料校验与清洗
│  │  ├─ shell.js             三页共用外壳：当前页高亮、待使用角标
│  │  ├─ seat-map.js          座位图：一次建 DOM、漫游焦点、筛选不重建
│  │  └─ bar-chart.js         Canvas 柱状图：DPR、ResizeObserver、主题重绘
│  └─ pages/
│     ├─ index.js             预约页入口（只管"什么时候调哪条规则"）
│     ├─ records.js           记录页入口
│     └─ stats.js             统计页入口
│
├─ data/
│  └─ legacy-v1.json          旧版（v1）数据样例，用于验证迁移
│
├─ tests/
│  ├─ date.test.mjs           日期与时段规则（含东八区凌晨、相邻不冲突）
│  ├─ booking.test.mjs        状态机、冲突、统计
│  └─ migrate.test.mjs        v1 → v2 迁移与坏数据跳过
│
├─ assets/                    预留（图标等，目前为空）
├─ README.md
└─ package.json               只有 scripts，没有依赖
```

---

## 三、跑测试

```bash
node --test tests/date.test.mjs tests/booking.test.mjs tests/migrate.test.mjs
```

或

```bash
npm test
```

> Node 24 起 `node --test tests/` 会把目录当模块解析而报错，
> 所以这里显式列文件，兼容各版本。

共 **54 条**单元测试，覆盖日期边界、半开区间、状态临界、迁移脏数据。

---

## 四、调试入口

三个页面都在 `window.__JY__` 上挂了调试方法，打开控制台即可：

```js
__JY__.state()        // 当前内存里的完整状态（深拷贝）
__JY__.selection()    // 预约页：当前选中的日期/时段/座位
__JY__.report()       // 预约页：各状态座位数量
__JY__.seed()         // 载入演示数据（截图用）
__JY__.reset()        // 清空 localStorage 并刷新
__JY__.chartData()    // 统计页：柱状图的原始数据
__JY__.filter('pending')  // 记录页：切到某个筛选
```

---

## 五、几处设计取舍（详细说明见《项目说明书》）

| 决定 | 为什么 |
| --- | --- |
| 用半开区间 `[start, end)` 判断冲突 | 相邻时段（14–16 与 16–18）必须能连着约 |
| `base.css` 不用 `* { margin: 0 }` | 那会让原生 `<dialog>` 丢掉 UA 的 `margin:auto`，弹窗跑到左上角 |
| 座位图只建一次 DOM | 64 个按钮重建会产生 64 次布局，切时段肉眼可见地卡 |
| 已约/维修座位用 `aria-disabled` 不用 `disabled` | `disabled` 的按钮不可聚焦，键盘用户听不到"为什么不能点" |
| Canvas 每次重绘都重读 CSS 变量 | Canvas 是像素，不会跟着 `data-theme` 自动变色 |
| 首次不做自动灌数据 | 否则"清空后仍是空的"这条验收没法解释 |

---

## 六、已知限制

- 纯前端，两个标签页**同时**提交同一座位存在极小的竞争窗口（storage 事件是异步的），
  真实系统需要服务端事务或唯一约束。
- `localStorage` 有容量上限（约 5MB），浏览器隐私模式下可能直接不可用——已做降级。
- 统计口径按"自然日 + 分钟"，跨零点的预约不计入拆分。
- 未做多用户：一台设备一份数据，换设备要重新约。

---

## 七、AI 使用声明

见同目录《AI使用声明.md》。**调试记录见《调试记录.pdf》，每条都附了复现步骤与截图编号。**