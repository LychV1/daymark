# Daymark 待办增强计划

## 实现范围与平台边界

当前项目是 Manus 固定的 Expo Router + React Native + TypeScript + NativeWind starter，保留既有路由、安装标识、托管 MySQL、tRPC、Expo 本地通知与暖纸品牌。此次按现有 starter 能力交付跨平台移动应用功能；不把项目改造成原生 Android 工程。

可以在当前工程直接交付：扩展任务模型和 Drizzle 迁移、服务端 Repository/DAO 逻辑、多条件查询、优先级、标签、备注、截止日期、重复规则、子任务、筛选、编辑、排序字段、底部 Snackbar 撤销、Expo 本地通知闭环、RNGH/Reanimated 的移动端手势和列表动画、系统深色模式适配。

不能在当前固定 Expo starter 中声称已完成的原生专属能力：Jetpack Glance 桌面小组件、直接使用 Android WorkManager/AlarmManager/ItemTouchHelper、原生 Material You 动态取色、R8/ProGuard 与 shrinkResources、baseline.prof。现有 Expo Notifications 会在原生设备上调用系统本地通知调度，但它不是本项目自定义的精确 AlarmManager/WorkManager 实现；Expo Web 预览也不会投递系统通知。这些限制会在代码注释、TODO 和交付说明中明确，不伪装成已实现。

## 数据与服务端实现

- `tasks` 表新增 `dueDate`、`priority`、`tags`、`note`、`repeatRule`、`sortOrder`，保留旧字段和旧数据；默认优先级为 medium，旧任务标签为空、备注为空、无截止日期和重复规则。
- 新增 `taskSubtasks` 表，以 `taskId` 关联父任务，保存子任务标题、完成状态、排序和时间戳；读取任务时由服务端组装 `subtasks` 数组。
- 将任务读写封装在 `server/db.ts` 的任务 Repository 函数中；列表按完成状态、截止日期、排序字段和创建时间排序，并提供 update、reorder、subtask toggle/create/remove 操作。tRPC 输入统一校验优先级、标签长度、日期和重复规则。
- 迁移只新增可空/带默认值字段和新表，不破坏原有任务记录；`pnpm db:push` 应用迁移。

## 客户端结构与交互

- 扩展 `TaskRecord` 和日期/重复规则格式化工具。
- 新增任务详情 Sheet：优先级 chips、标签输入、备注、截止日期预设、重复规则、子任务增删；同一 Sheet 支持新增草稿和已有任务编辑。
- 首页仍默认显示待办，增加“紧急度/截止日期/标签/重复”多维筛选条；任务行展示优先级、截止状态、标签、子任务进度和备注摘要。
- 删除或完成任务时先乐观更新并显示 4 秒 Snackbar；点击撤销恢复删除前记录或恢复完成前状态，失败时回滚并提示。删除确认 Sheet 仍保留作显式确认入口。
- 使用现有 Reanimated 进入/退出/布局动画；在原生移动端使用 React Native Gesture Handler 提供左滑显示删除、右滑完成/延期的手势入口，Web 端保留按钮回退。由于没有原生 ItemTouchHelper，长按拖拽排序不冒充原生实现，交付为可持久化排序字段和明确的平台差异说明。
- 颜色沿用 Daymark 暖纸品牌，并根据系统 `colorScheme` 提供深色配色；不声称是 Android 动态 Material You 色板。

## 主要文件职责

- `drizzle/schema.ts`、`drizzle/*.sql`：任务/子任务数据模型与迁移。
- `server/db.ts`、`server/routers.ts`：Repository/DAO 与 tRPC API。
- `lib/task-types.ts`、`lib/date.ts`、`lib/reminders.ts`：共享类型、时间/重复规则格式化、本地通知同步。
- `components/daymark/task-details-sheet.tsx`：新增/编辑详情表单。
- `components/daymark/task-row.tsx`、`filter-bar.tsx`、`snackbar.tsx`：任务行、筛选与撤销反馈。
- `app/(tabs)/index.tsx`：页面状态、查询、乐观更新、撤销栈、筛选和 Sheet 编排。
- `constants/daymark.ts`、`theme.config.js`：Light/Dark 视觉 token。

## 视觉设计

### 候选风格

1. Material You 纸感版：低饱和系统色块、圆角层级和明确状态色，概率 0.06。
2. 暖纸便签工作台：留白、琥珀重点、纸张层叠和轻微手工感，概率 0.91。
3. 黑白极简任务台：高对比、线性分隔和极少装饰，概率 0.03。

选择 **暖纸便签工作台**，在新增字段与复杂筛选中保持轻盈，不让管理能力破坏“今天只做一件小事”的核心体验。

- **Design Movement**：编辑过的纸张与现代移动 Material 层级融合。
- **Core Principles**：一眼看懂优先级；信息分层而非堆叠；高风险操作可撤销；动效只解释状态变化。
- **Color Philosophy**：琥珀表示行动与期限，深棕承载主要文字，冷静的蓝绿用于完成和正常状态；深色模式降低纸张亮度但保留琥珀品牌识别。
- **Layout Paradigm**：顶部保持今日焦点，详情与筛选采用底部 Sheet/横向 chips，任务列表沿内容流排列，不做复杂网格。
- **Signature Elements**：纸签式进度卡、琥珀优先级点、标签胶囊与轻量撤销 Snackbar。
- **Interaction Philosophy**：动作可逆、反馈即时、复杂属性按需展开；滑动是快捷路径，按钮是可靠回退。
- **Animation**：新增/删除使用淡入淡出和布局过渡，完成时轻微缩放和颜色变化，Snackbar 从底部进入；禁止装饰性循环动画。
- **Typography System**：沿用 Noto Sans SC/系统中文字体；标题 34/46，任务 15/22，元数据 10/14，优先级与标签用半粗小字。
- **Brand Essence**：给忙碌的人一个不吵闹、能记住下一步的小清单；安静、可靠、温暖。
- **Brand Voice**：标题说“先做好眼前这一件”；操作说“记下这件小事”“撤销刚才的动作”。
- **Wordmark & Logo**：保留现有带切角便签的 D 标记和 DAYMARK 字标。
- **Signature Brand Color**：#F59E0B 琥珀行动色。
