# OpenclawSet 需求文档

> 版本：v0.2.0  
> 日期：2026-03-04  
> 状态：待开发

---

## 一、项目概述

OpenclawSet 是一个基于 Nuxt 3 的 Web 可视化配置管理工具，用于替代手动编辑 JSON 文件的方式，帮助用户在 Mac 和 Linux 环境下方便地管理 `openclaw` 的各类配置。

---

## 二、运行环境支持

| 环境 | 支持 |
|------|------|
| macOS | ✅ |
| Linux | ✅ |
| Windows | ❌（暂不支持） |

- 应用启动时通过 Node.js `os.platform()` 自动检测当前操作系统类型，并在页面顶部徽标处显示 `macOS` 或 `Linux`。
- 配置文件根路径：两者当前均为 `~/.openclaw/`（`~` 取自 `os.homedir()`）。

---

## 三、全局布局

### 3.1 整体布局结构

```
┌──────────────────────────────────────────────────┐
│  Header：Logo、系统标识、Gateway 状态、重启按钮    │
├──────────────┬───────────────────────────────────┤
│  左侧导航    │  右侧内容区                        │
│  - 飞书配置  │  （对应模块的可视化配置表单/展示）  │
│  - Agents   │                                    │
│  - Workspace│                                    │
└──────────────┴───────────────────────────────────┘
```

### 3.2 顶部 Header

| 元素 | 说明 |
|------|------|
| Logo + 项目名 | OpenclawSet |
| 系统环境标识 | 徽标展示，如 `macOS` / `Linux` |
| Gateway 状态 | 绿点/红点，读取 `gateway.port` 做本地端口探测判断是否在线 |
| 重启 Gateway 按钮 | 执行 `openclaw gateway restart`，带二次确认 |

#### 一键重启流程

1. 用户点击「重启 Gateway」。
2. 弹出确认 Modal（防误操作）。
3. 确认后调用 `/api/gateway/restart`，服务端执行 `openclaw gateway restart`。
4. Modal 内展示命令完成后的标准输出（等待完成后一次性展示）。
5. 根据退出码显示「重启成功 ✅」或「重启失败 ❌ + 错误信息」。

---

## 四、配置文件自动识别

### 4.1 启动时扫描逻辑

服务端在接口 `/api/config/scan` 中执行以下扫描：

1. 读取 `os.homedir()` 得到 Home 目录。
2. 检查 `~/.openclaw/` 是否存在。
3. 读取 `~/.openclaw/openclaw.json`。
4. 扫描 `~/.openclaw/` 下的所有子目录，按以下规则分类：

| 目录名规则 | 分类 |
|------------|------|
| `agents` | Agent 根目录 |
| `workspace` | 默认工作空间 |
| `workspace-*`（以 `workspace-` 开头） | 自定义工作空间 |
| `extensions` | 插件目录（只读展示） |
| 其他 | 忽略 |

### 4.2 配置文件不存在时的处理

- `~/.openclaw/` 不存在 → 全页提示，引导用户先安装并初始化 openclaw。
- `openclaw.json` 不存在 → 对应模块显示「配置文件未找到」提示。

---

## 五、可视化配置模块

### 5.1 飞书配置（Phase 1 重点）

**数据来源：** `~/.openclaw/openclaw.json` → `channels.feishu`

#### 5.1.1 全局飞书设置

对应 JSON 路径：`channels.feishu`（非 accounts 字段）

| 字段 | JSON Key | 表单类型 | 说明 |
|------|----------|----------|------|
| 启用飞书 | `enabled` | Toggle 开关 | 是否启用飞书频道 |
| 私聊策略 | `dmPolicy` | Select | `open`（允许）/ `closed`（拒绝） |
| 群组策略 | `groupPolicy` | Select | `open`（允许）/ `closed`（拒绝） |
| 连接模式 | `connectionMode` | Select | `websocket` / `polling` |
| 域名 | `domain` | Select | `feishu`（国内）/ `lark`（海外） |

#### 5.1.2 Bot 账号管理（accounts）

对应 JSON 路径：`channels.feishu.accounts`

每个 Bot 账号为一张卡片，支持：
- **查看/编辑** Bot 的 `name`、`appId`、`appSecret`
- **appSecret** 使用密码框，支持点击切换显示/隐藏
- **新增** Bot 账号（输入 accountId 作为 key + 填写表单）
- **删除** Bot 账号（需同步删除对应的 bindings 条目）

Bot 卡片展示样例：

```
┌─────────────────────────────────────────────────┐
│  主管理员 (main_bot)               [编辑] [删除] │
│  App ID:     cli_a92d012bf578dced               │
│  App Secret: ••••••••••••••••  [👁]             │
│  绑定 Agent: 主智能体 (main)                     │
└─────────────────────────────────────────────────┘
```

#### 5.1.3 Bot 与 Agent 绑定关系

对应 JSON 路径：`bindings[]`

- 在每个 Bot 卡片底部展示当前绑定的 Agent（从 `bindings` 中查找 `match.accountId === accountId` 的条目）。
- 支持修改绑定关系（下拉选择 `agents.list` 中的 agent）。
- 新增 Bot 时，同步引导用户配置绑定关系。

#### 5.1.4 保存逻辑

1. 点击「保存飞书配置」。
2. 前端做基础校验：所有 appId、appSecret 不为空。
3. 调用 `/api/config/save`，服务端先将 `openclaw.json` 备份为 `openclaw.json.bak`，再写入新内容。
4. 保存成功后弹出提示：「配置已保存，是否立即重启 Gateway？」。

---

### 5.2 Agents 管理（Phase 1 只读展示，Phase 2 可编辑）

**数据来源：** `~/.openclaw/openclaw.json` → `agents`

#### Phase 1：只读展示

列表展示 `agents.list` 中的每个 Agent：

| 字段 | JSON Key | 说明 |
|------|----------|------|
| Agent 名称 | `name` | 展示名 |
| Agent ID | `id` | 唯一标识 |
| 工作空间 | `workspace` | 关联的 workspace 路径 |
| Agent 目录 | `agentDir` | agent 配置目录路径 |

同时展示 `agents.defaults`：
- 默认主模型（`defaults.model.primary`）
- 默认工作空间（`defaults.workspace`）
- 最大并发数（`defaults.maxConcurrent`）
- 子 Agent 最大并发数（`defaults.subagents.maxConcurrent`）

#### Phase 2（预留）：可编辑

- 支持新增/删除 Agent。
- 支持修改 Agent 的 name、workspace、agentDir。
- 支持修改 defaults 配置。

---

### 5.3 Workspace 管理（Phase 1 只读展示，Phase 2 可编辑）

**数据来源：** 文件系统扫描结果 + `agents.list[].workspace` 关联

列表展示识别到的所有 workspace 目录，并通过 `agents.list[].workspace` 字段匹配显示绑定的 Agent 名称。

Phase 1：**仅展示，不可编辑。**

---

### 5.4 模型配置（预留，暂不开发）

对应 `models.providers`，展示已配置的模型 Provider 及模型列表，后续版本再开发。

---

## 六、访问鉴权

利用 `gateway.auth.token` 字段实现简单的访问保护：

1. 用户首次访问时，展示一个 Token 输入页。
2. 用户输入 Token，前端将其存入 `localStorage`。
3. 后续所有 API 请求在 Header 中携带 `Authorization: Bearer <token>`。
4. 服务端 Nuxt 中间件读取 `openclaw.json` 中的 `gateway.auth.token` 进行比对。
5. 比对失败返回 401，前端重定向至登录页。

> Token 即 `openclaw.json` → `gateway.auth.token`，无需额外配置。

---

## 七、服务端 API 设计（Nuxt Server API）

| 接口 | 方法 | 鉴权 | 功能 |
|------|------|------|------|
| `/api/system/info` | GET | 否 | 获取当前 OS 类型、Home 目录、openclaw 目录是否存在 |
| `/api/config/scan` | GET | 是 | 扫描 `~/.openclaw/` 目录结构，返回结构化结果 |
| `/api/config/read` | GET | 是 | 读取完整 `openclaw.json` 内容 |
| `/api/config/save` | POST | 是 | 备份并写入新的 `openclaw.json` |
| `/api/gateway/restart` | POST | 是 | 执行 `openclaw gateway restart`，返回输出结果 |
| `/api/auth/verify` | POST | 否 | 验证 Token 是否正确 |

**统一响应格式：**
```json
{ "success": true, "data": {}, "error": null }
```

---

## 八、技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 前端框架 | Nuxt 3 + Vue 3 | — |
| UI 组件库 | **Nuxt UI (`@nuxt/ui`)** | 官方 Nuxt 风格，基于 Tailwind CSS + Headless UI |
| 样式 | Tailwind CSS | Nuxt UI 内置 |
| 图标 | Heroicons | Nuxt UI 内置 |
| 服务端 | Nuxt Server API（Node.js） | — |
| 命令执行 | Node.js `child_process.execFile` | 安全执行 openclaw 命令 |
| 状态管理 | `useState` / Pinia（按需） | — |
| 包管理 | pnpm | — |

---

## 九、非功能性需求

- 访问地址绑定 `0.0.0.0`，支持局域网访问（已配置）。
- 页面风格简洁，面向运维/开发人员日常使用。
- 所有文件写入操作前自动备份为 `openclaw.json.bak`（覆盖式备份）。
- 配置文件读写失败时给出明确的错误提示，不静默失败。
- 不在前端代码中硬编码任何路径，路径全部由服务端接口下发。
- 敏感字段（`appSecret`、`gateway.auth.token`）在前端一律使用密码框展示。

---

## 十、开发阶段规划

| 阶段 | 内容 | 优先级 |
|------|------|--------|
| Phase 1 | 项目基础搭建：Nuxt UI 集成、整体布局、系统检测 API | 高 |
| Phase 2 | 顶部 Header：系统标识、Gateway 状态探测、一键重启 | 高 |
| Phase 3 | 左侧导航：配置目录扫描、目录树渲染 | 高 |
| Phase 4 | 飞书配置：全局设置 + Bot 账号管理 + 绑定关系 + 保存 | 高 |
| Phase 5 | 鉴权：Token 登录页 + 服务端中间件校验 | 高 |
| Phase 6 | Agents 展示（只读） | 中 |
| Phase 7 | Workspace 展示（只读） | 中 |
| Phase 8 | Agents / Workspace 可视化编辑 | 低 |
| Phase 9 | 模型配置可视化 | 低 |
