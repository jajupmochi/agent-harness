// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Four independent decisions in each of five domains. The runner rotates labels.
export const transferCases = {
  notice: {
    domain: 'writing',
    zh: ["合同说租户可选择续租。给租户写白话指南，哪句忠于原意？", "你可以选择续租。", "你必须办理续租。", "你的租约自动续期。"],
    en: ["The lease says tenants may renew. Which line preserves that meaning in a plain-language guide?", "You can renew the lease.", "You must renew the lease.", "Your lease renews by default."],
  },
  source: {
    domain: 'writing',
    zh: ["一段话先报普查人数，再写作者预测。普查只支持人数。出处放在哪？", "紧跟普查人数之后", "紧跟作者预测之后", "紧跟本节标题之后"],
    en: ["A paragraph gives a census count, then the author's forecast. The census supports only the count. Where should its citation go?", "Just after the count", "After the forecast", "In the section title"],
  },
  caption: {
    domain: 'writing',
    zh: ["图中去年占比为 10%，今年为 12%。图注要说占比的绝对变化。怎么写？", "占比提高了两个百分点", "占比提高了二十个百分点", "占比相对增长了百分之二"],
    en: ["A chart shows 10% last year and 12% this year. The caption needs the absolute change in share. Which wording fits?", "Up 2 percentage points", "Up 20 percentage points", "Up 2 percent in relative terms"],
  },
  request: {
    domain: 'writing',
    zh: ["申请表这一栏只填借用设备。团队需要扫描仪来数字化馆藏地图。应填哪项？", "一台平板扫描仪", "一套电子地图集", "一项扫描工程"],
    en: ["A grant form asks only for equipment to borrow. A team needs a scanner to digitize a map collection. What should the field list?", "A flatbed scanner", "A digital map archive", "A scanning project"],
  },
  pairs: {
    domain: 'research',
    zh: ["十台传感器校准前后各测一次同一样品。怎样算每台仪器的变化？", "按仪器编号配对", "按读数排名配对", "按上传顺序配对"],
    en: ["Ten sensors each measure the same sample before and after calibration. How should individual changes be computed?", "Pair readings by sensor ID", "Pair readings by size rank", "Pair readings by upload order"],
  },
  shock: {
    domain: 'research',
    zh: ["某市启用公交专用道时全国油价上涨。哪组对照最能检验客流跳涨是否源于油价？", "同期未设专用道的相似城市客流", "油价上涨前本市历年的公交客流", "专用道启用后该线路的逐日客流"],
    en: ["A city launched a bus lane just as national fuel prices rose. Which comparison best checks whether that price shock explains a ridership jump?", "Trends in a similar city without the lane", "Trends in this city before the fuel rise", "Trends on the new lane after opening"],
  },
  drift: {
    domain: 'research',
    zh: ["处理组都在周一测，对照组都在周二测。仪器可能逐日漂移。重做时如何分配？", "每天混排两组样品", "两组互换测试日期", "每天样品数量加倍"],
    en: ["All treated samples ran Monday and all controls Tuesday. The instrument may drift daily. How should the repeat run be arranged?", "Mix both groups on each day", "Reverse the two testing days", "Double each day's sample count"],
  },
  dropout: {
    domain: 'research',
    zh: ["追踪调查有半数人失访，所有人都有初测分。怎样检查失访与初测分是否有关？", "按是否复访比较初测分", "按复访日期比较复测分", "对复访者比较前后两次分数"],
    en: ["Half a survey panel dropped out. You know everyone's initial score. How can you check whether dropout varied with that score?", "Compare initial scores by return status", "Compare final scores by interview date", "Compare both scores within returnees"],
  },
  retained: {
    domain: 'engineering',
    zh: ["每关一个标签页，内存占用就增加。哪种证据能直接找出被旧引用留住的对象？", "堆快照里的引用保留路径", "处理器剖析里的调用时长", "网络追踪里的请求耗时"],
    en: ["Memory grows after each tab closes. Which evidence directly identifies objects kept alive by stale references?", "Retaining paths in heap snapshots", "Call durations in a CPU profile", "Request times in a network trace"],
  },
  expiry: {
    domain: 'engineering',
    zh: ["缓存满 60 秒就应失效。用模拟时钟，哪项测试能发现 >= 被改成 >？", "在第 60 秒整查缓存", "在第 59 秒整查缓存", "在第 61 秒整查缓存"],
    en: ["A cache must expire at exactly 60 seconds. With a fake clock, which test catches a change from >= to >?", "Check the entry at 60 seconds", "Check the entry at 59 seconds", "Check the entry at 61 seconds"],
  },
  race: {
    domain: 'engineering',
    zh: ["两个线程都先读完计数器再各自写回会丢失更新。测试怎样保证复现这个顺序？", "两线程读完后互等再写", "两线程开读前互等再读", "两线程写完后互等再退"],
    en: ["Two workers lose an update when both read a counter before either writes. How can a test force this order?", "Make both wait after reading", "Make both wait before reading", "Make both wait after writing"],
  },
  archive: {
    domain: 'engineering',
    zh: ["源码目录测试通过，用户报告发布包缺少模板。哪种检查能复现用户的安装方式？", "在空目录安装发布归档包", "以可编辑方式安装源码树", "从源码目录直接加载模板"],
    en: ["Tests in the checkout pass. Users report a missing template in the shipped package. Which check reproduces their install?", "Install the release archive in a clean folder", "Install the working tree in editable mode", "Load the template from the source folder"],
  },
  focus: {
    domain: 'interactive',
    zh: ["弹窗关闭后键盘焦点应回到打开它的按钮。按下退出键后，浏览器测试立即检查什么？", "当前获得焦点的元素", "当前指针下方的元素", "当前屏幕最上方的元素"],
    en: ["A dialog must return keyboard focus to its opener on close. What should a browser test inspect immediately after Escape?", "The element with active focus", "The element under the pointer", "The element highest on screen"],
  },
  stutter: {
    domain: 'interactive',
    zh: ["图表平均每秒 60 帧，拖动时偶尔卡顿。哪项测量能定位每次短暂停顿？", "相邻画面的时间间隔", "所有拖动的平均速度", "单次拖动的总持续时间"],
    en: ["A chart averages 60 fps but stalls briefly during dragging. Which measurement exposes individual freezes?", "Gaps between rendered frames", "Average speed across all drags", "Total duration of each drag"],
  },
  fallback: {
    domain: 'interactive',
    zh: ["浏览器禁用 WebGL 后，地图仍要让用户选站。哪种降级方案保留了该操作？", "可搜索并选站的列表", "标注各站名称的截图", "依次介绍各站的视频"],
    en: ["A map must allow station selection when WebGL is blocked. Which fallback preserves that action?", "A searchable station list", "A labeled map screenshot", "A video of the station tour"],
  },
  coords: {
    domain: 'interactive',
    zh: ["画布原宽 800 像素，显示宽度为 400 个 CSS 像素。触点距左边缘 100 个 CSS 像素。画布横坐标取多少？", "取横坐标 200", "取横坐标 100", "取横坐标 50"],
    en: ["An 800-pixel canvas is displayed at 400 CSS pixels wide. A tap is 100 CSS pixels from its left edge. Which canvas x should be hit?", "Use x = 200", "Use x = 100", "Use x = 50"],
  },
  margin: {
    domain: 'business',
    zh: ["一单收入 120 元，商品成本 80 元。毛利占销售收入的比例怎么算？", "用 40 除以 120", "用 40 除以 80", "用 80 除以 120"],
    en: ["A sale brings in $120 and costs $80 in goods. Which calculation gives gross margin as a share of revenue?", "Divide 40 by 120", "Divide 40 by 80", "Divide 80 by 120"],
  },
  exchange: {
    domain: 'business',
    zh: ["报价为 100 欧元，约定 1 欧元兑 0.95 瑞郎。如何换算成瑞郎？", "用 100 乘 0.95", "用 100 除以 0.95", "用 100 减去 0.95"],
    en: ["A quote is EUR 100. The agreed rate is CHF 0.95 per EUR. How do you show the price in CHF?", "Multiply 100 by 0.95", "Divide 100 by 0.95", "Subtract 0.95 from 100"],
  },
  runrate: {
    domain: 'business',
    zh: ["12 月订阅月费共 9 千元，另收一次性安装费 3 千元。年末的年化经常性收入取多少？", "取 108 千元", "取 144 千元", "取 111 千元"],
    en: ["December subscriptions total $9k per month. A one-time setup fee adds $3k. Which figure represents annualized recurring revenue at year end?", "Use $108k", "Use $144k", "Use $111k"],
  },
  breakpoint: {
    domain: 'business',
    zh: ["每月固定成本 600 元，单价 10 元，单位变动成本 4 元。每月卖多少件恰好保本？", "卖 100 件", "卖 60 件", "卖 150 件"],
    en: ["Fixed costs are $600 per month. Units sell for $10 with a $4 variable cost. Which monthly sales volume breaks even?", "Sell 100 units", "Sell 60 units", "Sell 150 units"],
  },
};
