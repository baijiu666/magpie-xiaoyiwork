# 小艺Work 协议与目录（2026-12-09 复核）

对象：小艺Work 桌面端 0.7.7（Electron 44.7.0 / Chrome 152.0.7977.130）使用的华为 HAG 网关。
宿主：magpie 0.1.5976。账号：本机 `xiaoyiwork` 一份（体验版）。

证据等级：抓包实证 / 反编译实证 / 配置实证 / 推断 / 未决。原始响应见 `captures/`。

## 0. 端点

| 端点 | 方法 | 用途 | 证据 |
|---|---|---|---|
| `https://hag-drcn.op.dbankcloud.com/user-ability-gallery/v1/agent/user/query` | POST | 模型目录 | `captures/models-20261209.json`（抓包实证） |
| `https://hag-drcn.op.dbankcloud.com/ability-billing/v1/agent-purchases-client/privilege/query` | POST | 点数余额与会员档 | `captures/billing-20261209.json`（抓包实证） |
| `https://hag-drcn.op.dbankcloud.com/ability-billing/v1/agent-purchases-client/order/operate` | POST | 点数账本（发放记录＝进度条分母） | `captures/ledger-20261209.json`（抓包实证） |
| `https://hag-drcn.op.dbankcloud.com/celia/v1/sse-api/chat/completions` | POST | 聊天，只回 SSE | `captures/chat-entitlement-20261209.txt`（抓包实证） |
| `https://hag-drcn.op.dbankcloud.com/celia/v1/sse-api/models` | GET | 不存在（404） | `../api-map.md` §0（抓包实证） |
| `https://hag-drcn.op.dbankcloud.com/user-credential/v1/business-credential/create` | POST | 华为 AT → businessCredential | `../api-map.md` §0（抓包实证） |
| `https://hag-drcn.op.dbankcloud.com/user-credential/v1/xiaoyiwork/refresh-token` | POST | 续期华为 AT | `../api-map.md` §0（抓包实证） |

清单只保存一个 origin（`package.json` → `magpie.providers.xiaoyiwork.origin`）；路径是 `src/config.mjs` 与 `src/desktop-api.mjs` 的常量。

单次实测延迟（2026-12-09，本机直连）：目录 643ms、余额 103ms、账本 168ms。

## 1. 模型目录

请求体与桌面端逐字一致（`src/desktop-api.mjs`）：`type: CELIA_CLAW_USER_MODEL_QUERY`，
`terminalInfo` 必带 `phoneType`（缺失时 HTTP 400 `terminalInfo.phoneType: must not be blank`，2026-12-09 实测），
`pagination: { limit: 500, start: "0" }`。

响应形状：`{ type, contents: [{ modelList, packageUpgrade }] }`。响应**没有** `total`/`cursor`/`next` 字段。

### 1.1 字段含义（原始 JSON + 代码读取点）

| 字段 | 含义 | 证据 |
|---|---|---|
| `modelValue` | 发给网关的 `model` id | 桌面端 `mapModelList()` 写 `models.json.value`（反编译实证，见 `../../api-map.md` §0.1） |
| `modelName` | 显示名 | 同上 |
| `modelDescription` | 悬浮说明 | 同上 |
| `gray` | 桌面端选择器是否置灰 | 同左；本账号 9 条 `true`、`Auto-Model` 为 `false`（抓包实证） |
| `aiPointConsumptionRatio` | 倍率文案，如 `消耗1x` | 同上 |
| `input` | 输入模态数组 | 本次只有 `Auto-Model` 返回 `["text","image"]`（抓包实证） |
| `contents[].packageUpgrade.description` | 升级提示 | `升级会员体验更强模型`（抓包实证） |

### 1.2 总数对账

| 项 | 值 | 证据 |
|---|---:|---|
| 上游返回条数（`modelList` 展开） | 10 | `captures/models-20261209.json` |
| `provider.models` 条数 | 10 | `tests/models.test.mjs`、`tests/contract.test.mjs` |
| 本地模型（推理在本机） | 0 | 网关全部远端推理 |
| 宿主不支持的输出类型 | 0 | 全为文本输出 |
| 排除 | 0 | 无 |

2026-11-22 的同接口只有 8 条。2026-12-09 新增 `MiniMax_M4`、`GLM_5.4_VE`，并给 `Auto-Model` 补了 `input`。
静态表停在 8 条会漏掉这两个模型；现在目录每个账号实时拉取，条数恒等于接口返回。

### 1.3 全量清单

| # | id（`modelValue`） | 显示名 | 倍率 | 上下文 | 最大输出 | 视觉 | 工具 | 可用状态 |
|---:|---|---|---:|---:|---:|:--:|:--:|---|
| 1 | `Auto-Model` | Auto-Model | — | 200,000 | 131,072 | 是（目录声明） | 实测 | 可调用（实测） |
| 2 | `LLM_DeepSeekV4_Think` | DeepSeek-V4-Flash | 1x | 500,000 | 393,216 | 否 | 实测 | 可调用（实测） |
| 3 | `DeepSeek_V4.1_Flash_VE` | DeepSeek-V4.1-Flash | 1x | 1,000,000 | 393,216 | 是（实测） | 实测 | 可调用（实测） |
| 4 | `OpenPanguV2-Pro` | openPangu-2.1-Pro | 1x | 500,000 | 131,072 | 未判定 | 实测 | 可调用（实测） |
| 5 | `MiniMax_M4` | MiniMax M4 | 5x | 900,000（同族） | 524,288（同族） | 未实测 | 未实测 | 未实测 |
| 6 | `LLM_GLM5.3` | GLM-5.3 | 8x | 500,000 | 131,072 | 否 | 实测 | 可调用（实测） |
| 7 | `GLM_5.3_FLASH_VE` | GLM-5.3-Flash | 0.8x | 700,000 | 131,072 | 是（实测） | 实测 | 可调用（实测） |
| 8 | `GLM_5.4_VE` | GLM-5.4 | 8x | 500,000（同族） | 131,072（同族） | 未实测 | 未实测 | 未实测 |
| 9 | `MiniMax_M3.1_Flash` | MiniMax M3.1 Flash | 1x | 900,000 | 524,288 | 是（实测） | 实测 | 可调用（实测） |
| 10 | `Kimi_K3.1_Pro_VE` | Kimi K3.1 Pro | 13x | 700,000 | 1,048,576 | 是（实测） | 实测 | 可调用（实测） |

- 上下文与输出：第 1–4、6–7、9–10 行来自本机实测（`findings/limits-measure.md`、`findings/capabilities-20261123.md`）。
- `MiniMax_M4`、`GLM_5.4_VE` 是 2026-12-09 新出现的模型，**未实测**：账号点数为 0，任何聊天请求都回 `111110 用户权益校验失败`。
  上下文与输出取同族实测值（MiniMax 系 900k/512k、GLM 系 500k/128k），代码注释性文档见 `../api-map.md` §0.1。
- 视觉：`Auto-Model` 按目录 `input` 声明填 `true`；2026-11-22 实测它是「静默丢图」，与本次声明冲突，标为未复测。
  其余模型的视觉来自 `findings/image-capability.md` 的 64×64 纯红 PNG 实测。
- `gray: true` 只表示桌面端选择器置灰，不代表网关拒绝：本账号在 2026-12-01 至 12-06 的账本里有
  `GLM_5.3`、`GLM_5.3-Flash`、`Kimi K3.1 Pro`、`OpenPangu` 等模型的真实扣费记录（`captures/ledger-20261209.json`）。
  因此插件不把 `gray` 映射成 `disabled`。
- 别名：`auto` / `default` → `Auto-Model`；显示名与 id 都参与解析（大小写、空格与下划线归一）。

## 2. 额度

`privilege/query` 响应里可当额度的字段只有 `aiPoints` 的 6 个余额键：

| 键 | 本次值 | 含义 | 证据 |
|---|---:|---|---|
| `memberPoints` | 0.00 | 会员点数余额 | 抓包实证 |
| `purchasedPoints` | 0.00 | 购买点数余额 | 抓包实证 |
| `freePoints` | 0.00 | 免费点数余额 | 抓包实证 |
| `compstPoints` | 0.00 | 补偿点数余额 | 抓包实证 |
| `giftPoints` | 0.00 | 赠送点数余额 | 抓包实证 |
| `totalPoints` | 0.00 | 余额合计；桌面端唯一把它显示成「剩余点数」 | 抓包实证 + 反编译实证 |

会员档：`membership.skuGroupName = 小艺体验版`（抓包实证）。

「总量」只在账本 `order/operate` 的发放记录里：本次 22 条记录中有
`{"change":"+200.00","type":3,"bizTitle":"体验版会员新增","bizDescription":"有效期至：2026/12/31","createTime":"2026-12-01 00:00"}`
（抓包实证）。账本必须不带 `mediaIds` 才能查到这条（`findings/points-usage.md` §3.1，抓包实证）。

`auth.usage` 的输出规则：

| 情况 | 输出 | 依据 |
|---|---|---|
| 账本里有本期发放 | `{ name:"点数", unit:"点数", used, amount, limit, display }` 画条；`used = (limit − balance) / limit × 100` | 总量与余额都来自接口 |
| 账本没有正数发放 / 账本失败 | `{ name:"点数", display:"<余额>" }` 文字窗口，不给 `amount`/`limit`/`balance` | 只有余额就不能画条 |

`limit = max(本期发放, 余额)`，防止「余额大于本期发放」时出现负已用。账本 60 秒内有缓存，余额每次现取。

## 3. 聊天与错误

- 请求体是 OpenAI 兼容；上游只回 SSE，插件在本地把 SSE 翻成宿主需要的流或非流式聚合。
- 点数不足时上游回 **HTTP 200 + SSE 错误帧** `{"error":{"code":"111110","message":"用户权益校验失败"}}`
  （抓包实证，`captures/chat-entitlement-20261209.txt`）。插件映射为 402 `insufficient_quota`。
- 2026-12-09 账号点数为 0，10 个模型全部回 111110；因此「模型可用性」以 2026-11-22/23 的实测与账本扣费记录为准。

## 4. 并发

阶梯实测（2026-11-22，`findings/concurrency.md`，单账号、`Auto-Model`、非流式短请求）：

| N | 成功 | p50 | p95 | max |
|---:|---:|---:|---:|---:|
| 2 | 2/2 | 1300ms | 1533ms | 1533ms |
| 4 | 4/4 | 1074ms | 1377ms | 1377ms |
| 8 | 8/8 | 1197ms | 1417ms | 1417ms |
| 16 | 16/16 | 1189ms | 1855ms | 1855ms |
| 32 | 32/32 | 1571ms | 3673ms | 4211ms |
| 64 | 64/64 | 1570ms | 2239ms | 3874ms |

N=32 起 p95 相对 N=16 翻倍（1855 → 3673ms），按「延迟翻倍取前一档」定为 **16**。
2026-12-09 无法复测（点数为 0，所有请求在计费校验处被拒）。

## 5. 未决与未核实

| 项 | 状态 | 原因 |
|---|---|---|
| `MiniMax_M4` / `GLM_5.4_VE` 的可用性、上下文、输出、视觉、工具 | 未实测 | 账号点数为 0，请求全部 111110 |
| 目录是否存在第二页 | 未决 | 响应没有 `total`/`cursor`；本账号 10 条，请求 `limit: 500` |
| `Auto-Model` 的图片输入 | 未核实 | 目录声明 `["text","image"]`，2026-11-22 实测静默丢图，本次未复测 |
| 账本超过 100 条时的分母 | 未核实 | 本账号 22 条；只取第一页（新的在前） |
