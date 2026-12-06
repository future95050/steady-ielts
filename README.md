# 稳步 IELTS

适合iPhone的个人雅思学习网页：六周A类备考、60/90分钟任务、每日打卡、词汇间隔复习、统计、日历提醒及JSON备份。

目标总分7，单项不低于6.5；每周二、四、六核心学习，周一、三可选，周五、日休息。开始日期待定，不会自动开始或生成已完成记录。提醒默认北京时间20:30，可更改。

**在线使用：[稳步 IELTS](https://future95050.github.io/steady-ielts/)** · [GitHub源码](https://github.com/future95050/steady-ielts)

iPhone：在Safari打开上方网址 → 分享 → 添加到主屏幕。首次联网缓存后可离线使用，电脑无需保持开机。

![桌面预览](./desktop-preview.png)

## 开源许可

项目自有代码采用[MIT许可证](./LICENSE)，允许使用、修改和再分发，需保留版权和许可声明。第三方组件继续使用各自许可证，见`third-party/`。

## 运行

需要Node.js 24或以上版本。

```powershell
npm ci
npm run dev
```

打开 http://localhost:4173 。生产版本运行`npm.cmd run build`后运行`npm.cmd run preview`。质量检查：`npm.cmd test`、`npm.cmd run lint`、`npm.cmd run build`。

## 手机上使用

要让iPhone安装、离线使用，需要部署`dist/`到HTTPS静态站点，例如GitHub Pages、Cloudflare Pages或Netlify。`base: './'`支持子路径部署，不含登录或云数据库。部署会公开网页代码和示例计划；学习记录保留在使用者自己的浏览器，不会上传。

iPhone用Safari打开HTTPS站点，分享 → 添加到主屏幕。首次联网打开完成缓存后可离线使用。局域网HTTP地址只适合临时预览，不提供完整PWA/系统通知能力。

### GitHub Pages部署

仓库内置[自动检查与发布工作流](./.github/workflows/pages.yml)。首次启用：

1. 在GitHub仓库进入 **Settings → Pages → Build and deployment**，将Source选择为 **GitHub Actions**。
2. 推送到`main`分支，或在Actions页手动运行 **Check and deploy to GitHub Pages**。
3. 等待`build`和`deploy`都成功，打开部署输出的HTTPS网址。
4. 在iPhone Safari打开该网址，分享 → 添加到主屏幕。以后从主屏幕打开，先设置开始日期，再学习打卡。

Windows也可使用`npm.cmd`代替`npm`。开发与预览默认端口4173；遇到端口被占用，可用`npm run dev -- --port 4175`换端口。手机访问不了电脑的`localhost`，应使用已发布的HTTPS网址。

图标PNG已包含在仓库，无需重新生成。需要修改图标时，编辑`public/icon.svg`后运行`npm run icons`。

## 提醒的实际行为

- 开始日期未确定时，不生成正式提醒。
- 在设置保存一个周一作为六周起点，首个核心日为周二。以周一为周起点便于固定周二四六节奏；具体开始日由用户选定。
- 默认20:30（Asia/Shanghai）；导出ICS含核心学习日事件，可勾选加入可选日。每个事件在设定的开始时间提醒。
- 导入iPhone系统日历后，检查首个事件日期、20:30开始时间与同一时间的提醒。下载ICS不等于已导入；可经Mac日历同步、邮件附件或支持ICS导入的工具完成。
- 修改排期后需要移除旧日历事件，再导入新日历；导入文件不是持续同步的订阅。
- 网页内提示依赖页面运行；系统通知需浏览器权限和支持。本版本没有推送服务器，关闭网页/挂起后不会可靠定时唤醒。iPhone Web Push还要求兼容iOS版本、主屏幕安装及真实推送后端。

## 学习与记录

计划细节在[六周备考说明.md](./六周备考说明.md)和网页“六周计划”中。题目使用自己的剑桥资料，网站不包含原题、音频或答案。高考成绩不换算雅思分数；诊断用于调整训练，不保证六周达到7分。

勾选任务是草稿；点击“记录今日学习”并保存后才算打卡。已有打卡的任务勾选可即时保存。记录实际时长、词汇量、听读正确数/总题数、写作口语产出、困难和下一步。过去核心日未记录标记“未反馈”，休息日不算缺卡，可选日不算核心缺卡。未来日期不能打卡。

词汇间隔1、3、7、14、30天，从实际复习日计算。“还不熟”重置为次日；“记住了”推进下一档，最终保持每30天复习。休息日无需清空到期词；下个学习日按时间上限复习，超时则减少新词。词汇卡记录与打卡中的自报词汇量分别保存，支持使用外部背词软件。

网页使用localStorage，手机/电脑、不同浏览器和网址各自保存。清理网站数据会丢记录；请定期导出JSON。导入前先校验并展示记录量，再由用户确认替换。异常存储数据不会自动覆盖。网页不会自动向对话发送数据；“复制记录给教练”后粘贴到原对话，可请求每周分析及后续调整。

## 开源检索与实际复用

检索日期：2026-11-28。仅复用适合本项目的模块。

| 项目 | 许可证 | 采用情况 |
|---|---|---|
| [Vite](https://github.com/vitejs/vite) | MIT | 实际采用React/TypeScript模板与构建工具 |
| [vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) | MIT | 实际采用安装、服务工作线程和离线缓存 |
| [Lucide](https://github.com/lucide-icons/lucide) | ISC及图标来源许可 | 实际采用界面图标 |
| [Synapse](https://github.com/vincenzo-afk/Synapse) | MIT | 调研本地保存、计划和PWA；未复制代码，整体模块较多 |
| [HabitSync](https://github.com/jofoerster/habitsync) | BSD-3-Clause | 调研打卡和提醒；Java服务端、数据库和通知服务对本机版过重 |
| [momo](https://github.com/jp1337/momo) | MIT | 调研任务和Web Push；需要数据库、登录及定时服务 |
| [PrepPlanner](https://github.com/mahmudulashev/PrepPlanner) | MIT | 调研雅思错题记录；Swift/macOS不能直接作为网页模板 |
| [知学计划小程序](https://github.com/jieruizhao/ai-study-planner-wechat) | 未发现许可证 | 只参考功能，未复制源码；需要微信AppID和云服务 |

许可文本保留在`third-party/`。React等依赖的完整许可随npm包附带。自有界面、排期与记录逻辑按本次需求实现。

## 目录

- `src/lib/planner.ts`：六周任务、排期和ICS。
- `src/lib/vocabulary.ts`：词汇及间隔复习。
- `src/lib/storage.ts`：本机记录和导入校验。
- `src/App.tsx`：学习、打卡、复习、统计和设置。
- `tests/`：排期、数据边界和复习规则测试。

未验证事项：真实iPhone上的主屏幕安装、系统日历导入及通知授权，需要部署HTTPS地址后用实际设备验收。
