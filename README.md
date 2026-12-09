# magpie-XiaoyiWork

把小艺Work 桌面端的模型能力接进 magpie，复用本机登录态，不需要 API key。

## 能力

- 两种登录：华为账号浏览器登录，或从本机小艺Work 客户端导入（Windows / macOS / Linux）
- 模型目录运行时从厂商接口拉取，每个账号 10 分钟缓存；目录条数与上游返回逐条对账
- 显示点数：账本能查到本期发放时画进度条，否则只显示余额文字
- 凭据自动续期，并同步回客户端，避免把客户端顶下线
- 不注入系统提示词，不改动你的消息
- 卡片上有「导出账号」按钮，把该 provider 全部账号导出到 `~/Downloads/`

## 使用

```bash
magpie plugin add github:baijiu666/magpie-xiaoyiwork
```

作为 magpie 插件加载后，在 provider 列表里选择「小艺Work」，按提示登录。

## 模型与计费

- 模型 id 与显示名逐字取自接口：`Auto-Model`、`DeepSeek-V4-Flash`、`DeepSeek-V4.1-Flash`、
  `openPangu-2.1-Pro`、`MiniMax M4`、`GLM-5.3`、`GLM-5.3-Flash`、`GLM-5.4`、
  `MiniMax M3.1 Flash`、`Kimi K3.1 Pro`。
- `rate` 取自接口 `aiPointConsumptionRatio`（`消耗1x` → 1）。没有倍率的模型不写 `rate`，也没有免费模型。
- `gray: true` 只表示桌面端选择器置灰，网关仍可调用；插件不把它映射成不可用。
  本账号的账本里有这些模型的真实扣费记录。
- 上下文与最大输出来自本机实测；`MiniMax M4` 与 `GLM-5.4` 是 2026-12-09 新出现的模型，未实测，
  取同族实测值（见 `docs/reverse/xiaoyiwork/protocol.md` §1.3）。
- 点数：余额取 `aiPoints.totalPoints`；分母取账本里本期发放记录的 `change` 之和。看不到发放记录就不画条。
- 计费以厂商账本为准；插件直连网关不写 `fulfillment` 回执，所以 magpie 的对话不消耗点数。

## 已知限制

- 文件附件看不到内容：宿主把文件块拍平成 `[attachment <mime>]` 占位文本。
- `Auto-Model` 的图片输入按目录声明标记；2026-11-22 实测它会丢图，本次未复测。
- 点数账本只读第一页（100 条）；超过 100 条时本期发放可能落在第二页。
- 插件保留 20 秒（业务接口）/ 4 秒（账本）/ 10 分钟（聊天）的本地超时，与 skill 11.3 第 13 条不一致；
  408 重试沿用旧行为。

## 测试

```bash
node scripts/check.mjs
node --test tests/*.test.mjs
node scripts/smoke.mjs
```

## 许可

MIT。
