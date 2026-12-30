# Daymark 待办

Daymark 是一个轻量的待办与提醒应用，用 Expo Router + React Native + TypeScript 构建。它只想把最基础的事情做可靠：记任务、拆子任务、到点提醒，不要求注册账号，也不依赖沉重的云服务。

> 状态：早期阶段，单人维护。目前主要在 Android 上自用和迭代，尚未正式发布到应用商店。欢迎提 issue 和 PR。

<!-- 截图占位：后续补充首页、任务详情、提醒自检的真机截图到 docs/screenshots/ -->

## 功能

- 任务增删改、完成/撤销，默认先看待办
- 子任务、优先级、标签、备注、截止日期、重复规则
- 多维筛选（紧急度 / 截止日期 / 标签 / 重复）
- 可选提醒时间，本地通知投递；完成、撤销、删除时同步取消或恢复通知
- 提醒自检卡：查看通知权限、已排提醒数和下一条提醒，可一键重新同步
- 导出备份：任务（含子任务）导出为 JSON
- 深色模式适配，暖纸色品牌视觉
- 按设备匿名安装标识隔离数据，不展示其他设备的清单

## 技术栈

- Expo SDK 57 / React Native 0.86 / React 19
- Expo Router（文件路由）、NativeWind（Tailwind 风格样式）
- tRPC + Express 服务端，Drizzle ORM + MySQL
- expo-notifications 本地通知
- Vitest 测试，TypeScript 全量类型检查

## 本地运行

需要 Node.js 和 pnpm 9。

```bash
pnpm install
```

服务端需要环境变量（不要把真实值提交进仓库）：

```bash
DATABASE_URL=           # MySQL 连接串
MANUS_JWT_SECRET=       # 会话签名密钥
MANUS_OAUTH_API_URL=    # OAuth 服务地址
MANUS_PROJECT_ID=       # 项目 ID
```

初始化数据库并启动：

```bash
pnpm db:push   # 生成并应用 Drizzle 迁移
pnpm dev       # 同时启动 API 服务（3000）和 Metro（8081）
```

常用命令：

```bash
pnpm check     # tsc --noEmit
pnpm lint      # expo lint
pnpm test      # vitest run
pnpm android   # 在 Android 上打开
pnpm ios       # 在 iOS 上打开
```

注意：`assets/images/` 下的图标与启动图是二进制文件，未包含在本仓库的首次源码快照中；本地构建前请自行放置 `icon.png`、自适应图标和 `splash-icon.png`，或按 `app.config.ts` 的引用路径补齐。

## 已知限制

- 提醒依赖 Expo Notifications 的系统本地通知调度，不是自研的精确 AlarmManager 实现；Web 预览不会投递系统通知。
- 尚无桌面小组件（Jetpack Glance）、原生 Material You 动态取色。
- 数据保存在托管 MySQL 中，离线优先和多设备同步尚未实现；导出 JSON 是目前的备份方式。
- 账号体系为可选的 Manus OAuth，日常使用不登录也可以（按安装标识隔离）。

## 路线图

- [ ] 真机截图与使用说明补齐
- [ ] 提醒可靠性实测（重启恢复、准时投递）并记录结果
- [ ] 导入备份（JSON 还原）
- [ ] 评估离线优先存储与同步方案
- [ ] 桌面小组件可行性验证

## 参与贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。小项目、单人维护，回复可能不快，但每个 issue 都会看。

## License

[MIT](LICENSE) © 2026 Lynn Chan (LychV1)
