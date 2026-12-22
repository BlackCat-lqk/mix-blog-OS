# Lighthouse 性能分析与优化

## 结论

原报告为开发服务 `http://localhost:5173/`，Performance 为 73。实际瓶颈是开发依赖的传输量和首屏资源加载链，主线程并没有持续阻塞数秒。

在本机生产预览建立基线后，得分为 90；优化后独立测量三次为 **97、96、96**，中位数 **96**。三次的 Accessibility、Best Practices、SEO 均为 100，控制台错误审计为空。生产反调试保持开启，Live2D 模型和贴图也实际加载。

## 原报告证据

| 指标 | 用户提供的开发服务报告 |
| --- | ---: |
| Performance | 73 |
| FCP | 205ms |
| LCP（模拟限速） | 4,466ms |
| Speed Index | 2,184ms |
| Total Blocking Time | 4ms |
| CLS | 0.000115 |
| HTTP 传输量 | 5,292,468 字节 |

LCP 元素是桌面标题“日常，也有无限可能。”。原始 trace 观察到的 LCP 为 314ms；4,466ms 是 Lighthouse 网络模拟结果，不能理解为 JavaScript 连续阻塞了 4 秒。

主要发现：

- Vue 开发版约 1.26MB、Vue Router 约 883KB、Pinia 约 691KB、GSAP 开发模块约 631KB，另有约 225KB 的 Vite HMR 客户端。这些不是上线构建的大小。
- 7 个 Live2D SDK 脚本和样式直接出现在首页 HTML，传输了约 739KB；`defer` 仍然需要下载、解析并占用主线程，样式还在阻塞渲染链中。
- 默认壁纸约 459KB，应用图标的编码与尺寸也被报告列为优化机会。
- 报告包含浏览器扩展注入的脚本，并恢复了用户已有天气设置，触发 Open-Meteo 请求。评测时应保持扩展、存储、网络与视口条件一致。

## 已实施的优化

1. 从 HTML 移除 Live2D 脚本和样式。桌面加载完成后使用 `requestIdleCallback` 加载，SDK 仍按依赖顺序执行；失败不影响桌面，成功资源不会重复执行，离开桌面取消尚未开始的任务。
2. 宽度不超过 640px 时，原 CSS 就不展示看板娘，现在也不下载这部分 WebGL 资源；扩大窗口后正常加载。后台标签页与省流量模式同样跳过装饰性资源。
3. 修复旧 SDK 只监听 `DOMContentLoaded` / `load` 的初始化方式，使其支持在这些事件之后懒加载。报告确认模型、纹理、动作与物理资源正常返回。
4. 应用图标改用 WebP，限制在适合 40px 显示、2 倍像素密度的尺寸内，保留透明通道。
5. 系统壁纸生成 WebP 派生图，保持原分辨率并保留原始素材。默认壁纸由 459,109 字节降至 88,736 字节；最大的一张由 9,995,659 降至 421,706 字节。
6. 集中壁纸配置，迁移已持久化的旧 JPEG / PNG 和构建哈希 URL。自定义、远程、data URL 和 blob URL 保持原样。IndexedDB 不可用时完成初始化，允许桌面回退到默认壁纸。

没有针对 Lighthouse 的 UA、调试协议或审计状态设置特殊展示逻辑，也没有为评测关闭生产反调试。

## 生产环境对照

以下为同机生产预览 `http://127.0.0.1:5189/`。Lighthouse 13.6.0，Chrome 159 headless，桌面预设，1350×940，模拟 RTT 40ms、10Mbps、CPU 1 倍，独立 Chrome 配置、扩展关闭。优化前一次测量，优化后三次取中位数。

| 指标 | 优化前生产版 | 优化后生产版 |
| --- | ---: | ---: |
| Performance | 90 | 96（96–97） |
| LCP | 1,089ms | 390ms |
| Speed Index | 840ms | 690ms |
| Total Blocking Time | 233ms | 168ms |
| CLS | 0.004 | 0.004 |
| 传输量 | 1,532,607 字节 | 1,128,997 字节 |

用户原报告与本机 CLI 的 Chrome 版本、视口、存储和扩展条件不同，因此 73 与 96 不能作为严格的同环境前后对比。90 与优化后的结果才是本次同机生产对照；具体设备和网络下仍会波动。

剩余开销主要来自旧版 PIXI / Live2D 的脚本执行和渲染器初始化。要继续压低阻塞时间，需要评估兼容的 SDK 更新或明确的用户开关；没有通过无限延迟加载来掩盖这部分成本。

## 验证与复测

`npm run check` 已通过：格式、Oxlint / ESLint、类型检查、156 项测试、生产构建。依赖审计为 0 告警。新增测试覆盖加载时序、窄屏、后台、省流量、取消、失败重试和壁纸迁移。

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 5189
```

在另一个终端执行：

```sh
npm run perf:desktop -- http://127.0.0.1:5189/
```

命令生成 `artifacts/lighthouse/report.report.html` 和 `report.report.json`。本次原始生产基线保存为 `baseline-production.json`，前两次优化测量为 `optimized-production.report.json`、`optimized-repeat-2.json`；报告目录由 Git 忽略。不要用开发服务器的分数替代生产复测结果。

更换图片源文件后运行 `npm run images:optimize`，然后重新构建。性能 CLI 不自动启动服务器；已在运行的预览可直接复用。

## 玻璃材质回归

统一全站磨砂玻璃后，用上述相同生产预览与桌面预设复测：Performance **97**，Accessibility / Best Practices / SEO 均为 **100**；FCP 与 LCP 均为 0.4s，Speed Index 0.7s，TBT 150ms，CLS 0.004。这是桌面首屏测量，不代表所有设备、多窗口拖动与滚动的帧率。

窗口只建立一层背景模糊，内部卡片通过半透明填充共享材质；独立浮层与 Dock 使用自己的模糊层。应用总览只处理静态壁纸，避免重复模糊运行中的应用。`npm run test:glass-ui` 另外验证七个应用明暗主题、窄屏、窗口操作以及减少透明度和增强对比度回退。
