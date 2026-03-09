<template>
  <div class="max-w-7xl mx-auto space-y-8">
    <!-- 页面标题 -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <UIcon name="i-heroicons-chat-bubble-left-right" class="text-primary-500" />
          飞书配置
        </h1>
        <p class="text-sm text-gray-500 mt-1">管理飞书机器人账号及 Bot 与 Agent 的绑定关系</p>
      </div>
      <UButton
        color="primary"
        icon="i-heroicons-check"
        :loading="saving"
        @click="saveConfig"
      >
        保存配置
      </UButton>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center py-16">
      <UIcon name="i-heroicons-arrow-path" class="animate-spin w-8 h-8 text-primary-500" />
    </div>

    <!-- openclaw 目录不存在 -->
    <UAlert
      v-else-if="!systemOk"
      color="error"
      title="未找到 openclaw 配置目录"
      description="请先安装并初始化 openclaw，确保 ~/.openclaw/openclaw.json 存在。"
      icon="i-heroicons-folder-open"
    />

    <template v-else>
      <div class="space-y-6">
        <div class="rounded-2xl border border-gray-200/70 dark:border-gray-800 bg-white/80 dark:bg-gray-900/70 p-2">
          <div class="grid grid-cols-2 gap-2">
            <UButton
              :color="activeTab === 'global' ? 'primary' : 'neutral'"
              :variant="activeTab === 'global' ? 'solid' : 'ghost'"
              icon="i-heroicons-adjustments-horizontal"
              block
              @click="activeTab = 'global'"
            >
              全局配置
            </UButton>
            <UButton
              :color="activeTab === 'bots' ? 'primary' : 'neutral'"
              :variant="activeTab === 'bots' ? 'solid' : 'ghost'"
              icon="i-heroicons-user-group"
              block
              @click="activeTab = 'bots'"
            >
              Bot 账号管理
            </UButton>
          </div>
        </div>

        <div v-if="activeTab === 'global'" class="space-y-6">
          <!-- ① 基础配置 -->
          <UCard>
            <template #header>
              <div class="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                <UIcon name="i-heroicons-adjustments-horizontal" class="text-primary-500 w-5 h-5" />
                基础配置
              </div>
            </template>
            <div class="grid gap-6 md:grid-cols-2 items-start">
              <UFormField label="启用飞书">
                <div class="flex items-center gap-3 mt-1">
                  <USwitch v-model="feishuGlobal.enabled" size="md" />
                  <span class="text-sm text-gray-500">{{ feishuGlobal.enabled ? '已启用' : '已禁用' }}</span>
                </div>
              </UFormField>
              <UFormField label="域名">
                <USelect v-model="feishuGlobal.domain" :items="domainOptions" class="w-full" />
              </UFormField>
              <UFormField label="连接模式">
                <USelect v-model="feishuGlobal.connectionMode" :items="connectionModeOptions" class="w-full" />
              </UFormField>
              <UFormField label="默认出站账号" hint="多 Bot 时指定默认 accountId">
                <UInput v-model="feishuGlobal.defaultAccount" placeholder="如 main_bot" class="w-full" />
              </UFormField>
              <template v-if="feishuGlobal.connectionMode === 'webhook'">
                <UFormField label="Verification Token" hint="Webhook 模式必填">
                  <UInput v-model="feishuGlobal.verificationToken" type="password" class="w-full" placeholder="校验令牌" />
                </UFormField>
                <UFormField label="Webhook 监听地址" hint="默认 127.0.0.1">
                  <UInput v-model="feishuGlobal.webhookHost" class="w-full" placeholder="127.0.0.1" />
                </UFormField>
                <UFormField label="Webhook 端口" hint="默认 3000">
                  <UInput v-model="feishuGlobal.webhookPort" type="number" class="w-full" placeholder="3000" />
                </UFormField>
                <UFormField label="Webhook 路径" hint="默认 /feishu/events">
                  <UInput v-model="feishuGlobal.webhookPath" class="w-full" placeholder="/feishu/events" />
                </UFormField>
              </template>
            </div>
          </UCard>

          <!-- ② 访问控制 -->
          <UCard>
            <template #header>
              <div class="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                <UIcon name="i-heroicons-shield-check" class="text-primary-500 w-5 h-5" />
                访问控制
              </div>
            </template>
            <div class="grid gap-6 md:grid-cols-2 items-start">
              <UFormField label="私聊策略 (dmPolicy)">
                <USelect v-model="feishuGlobal.dmPolicy" :items="dmPolicyOptions" class="w-full" />
              </UFormField>
              <UFormField label="群组策略 (groupPolicy)">
                <USelect v-model="feishuGlobal.groupPolicy" :items="groupPolicyOptions" class="w-full" />
              </UFormField>
              <UFormField label="私聊白名单 (allowFrom)" hint="open_id 列表，逗号分隔；* 表示允许所有人" class="md:col-span-2">
                <UInput v-model="feishuGlobal.allowFromRaw" class="w-full" placeholder="ou_xxx, ou_yyy，或填 * 允许所有人" />
              </UFormField>
              <UFormField
                v-if="feishuGlobal.groupPolicy === 'allowlist'"
                label="群组白名单 (groupAllowFrom)"
                hint="chat_id 列表，逗号分隔"
                class="md:col-span-2"
              >
                <UInput v-model="feishuGlobal.groupAllowFromRaw" class="w-full" placeholder="oc_xxx, oc_yyy" />
              </UFormField>
            </div>
          </UCard>

          <!-- ③ 行为与性能 -->
          <UCard>
            <template #header>
              <div class="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                <UIcon name="i-heroicons-bolt" class="text-primary-500 w-5 h-5" />
                行为与性能
              </div>
            </template>
            <div class="grid gap-6 md:grid-cols-2 items-start">
              <UFormField label="流式卡片输出 (streaming)" hint="机器人实时更新卡片内容，边生成边显示">
                <div class="flex items-center gap-3 mt-1">
                  <USwitch v-model="feishuGlobal.streaming" size="md" />
                  <span class="text-sm text-gray-500">{{ feishuGlobal.streaming ? '开启' : '关闭' }}</span>
                </div>
              </UFormField>
              <UFormField label="块级流式 (blockStreaming)" hint="按段落块更新卡片，需开启流式输出">
                <div class="flex items-center gap-3 mt-1">
                  <USwitch v-model="feishuGlobal.blockStreaming" size="md" :disabled="!feishuGlobal.streaming" />
                  <span class="text-sm" :class="!feishuGlobal.streaming ? 'text-gray-300' : 'text-gray-500'">
                    {{ !feishuGlobal.streaming ? '（依赖流式输出）' : feishuGlobal.blockStreaming ? '开启' : '关闭' }}
                  </span>
                </div>
              </UFormField>
              <UFormField label="打字指示器 (typingIndicator)" :hint='`显示"正在输入"，关闭可减少 API 调用`'>
                <div class="flex items-center gap-3 mt-1">
                  <USwitch v-model="feishuGlobal.typingIndicator" size="md" />
                  <span class="text-sm text-gray-500">{{ feishuGlobal.typingIndicator ? '开启' : '关闭' }}</span>
                </div>
              </UFormField>
              <UFormField label="拉取发送者资料 (resolveSenderNames)" hint="获取用户名称，关闭可减少 API 调用">
                <div class="flex items-center gap-3 mt-1">
                  <USwitch v-model="feishuGlobal.resolveSenderNames" size="md" />
                  <span class="text-sm text-gray-500">{{ feishuGlobal.resolveSenderNames ? '开启' : '关闭' }}</span>
                </div>
              </UFormField>
              <UFormField label="消息引用模式 (replyToMode)" hint="回复是否引用原消息；启用流式卡片时此项无效">
                <USelect v-model="feishuGlobal.replyToMode" :items="replyToModeOptions" class="w-full" />
              </UFormField>
              <div class="hidden md:block" />
              <UFormField label="消息分块大小 (textChunkLimit)" hint="出站文本分块字符数，默认 2000">
                <UInput v-model="feishuGlobal.textChunkLimit" type="number" class="w-full" placeholder="2000" />
              </UFormField>
              <UFormField label="媒体大小限制 (mediaMaxMb)" hint="上传/下载媒体 MB 上限，默认 30">
                <UInput v-model="feishuGlobal.mediaMaxMb" type="number" class="w-full" placeholder="30" />
              </UFormField>
            </div>
          </UCard>
        </div>

        <!-- Bot 账号列表 -->
        <div v-else class="space-y-4">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <UIcon name="i-heroicons-user-group" class="text-primary-500 w-5 h-5" />
              Bot 账号管理
            </h2>
            <UButton
              color="primary"
              variant="soft"
              icon="i-heroicons-plus"
              size="sm"
              @click="openAddBotModal"
            >
              新增 Bot
            </UButton>
          </div>

          <div class="grid gap-4">
            <UCard
              v-for="(bot, accountId) in accounts"
              :key="accountId"
              class="group"
            >
              <div class="flex items-start justify-between gap-4">
                <div class="flex-1 grid gap-4 2xl:grid-cols-2 items-start">
                  <UFormField :label="`名称 (${accountId})`">
                    <UInput v-model="bot.name" class="w-full" placeholder="Bot 展示名称（UI 用）" />
                  </UFormField>
                  <UFormField label="Bot 名称 (botName)" hint="飞书应用内机器人名称">
                    <UInput v-model="bot.botName" class="w-full" placeholder="如：我的AI助手" />
                  </UFormField>

                  <UFormField label="App ID">
                    <UInput v-model="bot.appId" class="w-full" placeholder="cli_xxxxxxxx" />
                  </UFormField>
                  <UFormField label="App Secret">
                    <UInput
                      v-model="bot.appSecret"
                      :type="showSecrets[accountId as string] ? 'text' : 'password'"
                      class="w-full"
                      placeholder="App Secret"
                    >
                      <template #trailing>
                        <UButton
                          color="neutral"
                          variant="ghost"
                          size="xs"
                          :icon="showSecrets[accountId as string] ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'"
                          @click="toggleSecret(accountId as string)"
                        />
                      </template>
                    </UInput>
                  </UFormField>

                  <UFormField label="账号域名覆盖" hint="不填则继承全局设置">
                    <USelect
                      :model-value="bot.domain || '__inherit__'"
                      :items="[{label:'继承全局', value:'__inherit__'}, ...domainOptions]"
                      class="w-full"
                      @update:model-value="(v: string) => bot.domain = v === '__inherit__' ? undefined : v"
                    />
                  </UFormField>
                  <UFormField
                    label="绑定 Agent"
                    :hint="agentList.length <= 1 ? '单 Agent 无需绑定，消息自动路由到默认 Agent' : `共 ${agentList.length} 个 Agent，不绑定则走默认 Agent`"
                  >
                    <USelect
                      :model-value="getBoundAgentId(accountId as string) || '__none__'"
                      :items="agentSelectOptions"
                      class="w-full"
                      @update:model-value="(val: string) => setBoundAgent(accountId as string, val)"
                    />
                  </UFormField>

                  <UFormField label="启用此账号" class="2xl:col-span-2">
                    <USwitch v-model="bot.enabled" />
                  </UFormField>
                </div>

                <UButton
                  color="error"
                  variant="ghost"
                  icon="i-heroicons-trash"
                  size="sm"
                  class="mt-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  @click="deleteBot(accountId as string)"
                />
              </div>
            </UCard>

            <div v-if="Object.keys(accounts).length === 0" class="text-center py-8 text-gray-400">
              暂无 Bot 账号，点击「新增 Bot」添加
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 新增 Bot Modal -->
    <UModal v-model:open="showAddBotModal">
      <template #content>
        <div class="p-6 space-y-4">
          <h3 class="text-base font-semibold text-gray-900 dark:text-white">新增 Bot 账号</h3>
          <UFormField label="Account ID（唯一标识）" hint="如 main_bot、admin_bot">
            <UInput v-model="newBot.id" placeholder="my_bot" class="w-full" />
          </UFormField>
          <UFormField label="名称">
            <UInput v-model="newBot.name" placeholder="机器人展示名（UI 内部用）" class="w-full" />
          </UFormField>
          <UFormField label="Bot 名称 (botName)" hint="飞书应用内的机器人名称，选填">
            <UInput v-model="newBot.botName" placeholder="如：我的AI助手" class="w-full" />
          </UFormField>
          <UFormField label="App ID">
            <UInput v-model="newBot.appId" placeholder="cli_xxxxxxxx" class="w-full" />
          </UFormField>
          <UFormField label="App Secret">
            <UInput v-model="newBot.appSecret" type="password" placeholder="App Secret" class="w-full" />
          </UFormField>
          <UAlert v-if="addBotError" color="error" :description="addBotError" />
          <div class="flex justify-end gap-3">
            <UButton color="neutral" variant="ghost" @click="showAddBotModal = false">取消</UButton>
            <UButton color="primary" @click="confirmAddBot">添加</UButton>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 错误提示 -->
    <UNotifications />
  </div>
</template>

<script setup lang="ts">
import { apiGet, apiPost } from '~/composables/useApi'

interface BotAccount {
  name: string
  botName?: string
  appId: string
  appSecret: string
  domain?: string
  enabled?: boolean
}

interface Binding {
  comment?: string
  agentId: string
  match: {
    channel: string
    accountId: string
  }
}

interface Agent {
  id: string
  name: string
  workspace: string
  agentDir: string
}

interface OpenclawConfig {
  channels?: {
    feishu?: {
      enabled?: boolean
      dmPolicy?: string
      groupPolicy?: string
      connectionMode?: string
      domain?: string
      accounts?: Record<string, BotAccount>
      [key: string]: unknown
    }
  }
  bindings?: Binding[]
  agents?: {
    list?: Agent[]
    defaults?: Record<string, unknown>
  }
  [key: string]: unknown
}

interface ApiResponse<T> {
  success: boolean
  data: T
}

const toast = useToast()

const loading = ref(true)
const saving = ref(false)
const systemOk = ref(false)
const showAddBotModal = ref(false)
const activeTab = ref<'global' | 'bots'>('global')

const rawConfig = ref<OpenclawConfig>({})

const feishuGlobal = ref({
  enabled: true,
  domain: 'feishu',
  connectionMode: 'websocket',
  defaultAccount: '',
  // Webhook 模式
  verificationToken: '',
  webhookHost: '127.0.0.1',
  webhookPort: 3000,
  webhookPath: '/feishu/events',
  // 访问控制
  dmPolicy: 'pairing',
  groupPolicy: 'open',
  allowFromRaw: '',      // allowFrom 数组 → 逗号分隔字符串
  groupAllowFromRaw: '', // groupAllowFrom 数组 → 逗号分隔字符串
  // 性能与行为
  streaming: true,
  blockStreaming: true,
  typingIndicator: true,
  resolveSenderNames: true,
  replyToMode: 'all',
  textChunkLimit: 2000,
  mediaMaxMb: 30,
})

const accounts = ref<Record<string, BotAccount>>({})
const bindings = ref<Binding[]>([])
const agentList = ref<Agent[]>([])
const showSecrets = ref<Record<string, boolean>>({})

const newBot = ref({ id: '', name: '', botName: '', appId: '', appSecret: '' })
const addBotError = ref('')

const connectionModeOptions = [
  { label: 'WebSocket（推荐，长连接，无需公网）', value: 'websocket' },
  { label: 'Webhook（需要公网 URL）', value: 'webhook' },
]
const dmPolicyOptions = [
  { label: 'pairing（默认，陌生用户需审批）', value: 'pairing' },
  { label: 'allowlist（仅白名单用户）', value: 'allowlist' },
  { label: 'open（允许所有人）', value: 'open' },
  { label: 'disabled（禁止私聊）', value: 'disabled' },
]
const groupPolicyOptions = [
  { label: 'open（允许所有群组，默认）', value: 'open' },
  { label: 'allowlist（仅白名单群组）', value: 'allowlist' },
  { label: 'disabled（禁止群组消息）', value: 'disabled' },
]
const domainOptions = [
  { label: '飞书（国内）', value: 'feishu' },
  { label: 'Lark（海外）', value: 'lark' },
]
const replyToModeOptions = [
  { label: 'off（不引用原消息）', value: 'off' },
  { label: 'first（仅第一条回复引用）', value: 'first' },
  { label: 'all（每条回复都引用，群聊默认）', value: 'all' },
]

const agentSelectOptions = computed(() => [
  { label: '不绑定', value: '__none__' },
  ...agentList.value.map(a => ({ label: `${a.name || a.id} (${a.id})`, value: a.id }))
])

function getBoundAgentId(accountId: string): string {
  return bindings.value.find(b => b.match?.accountId === accountId)?.agentId ?? ''
}

function setBoundAgent(accountId: string, agentId: string) {
  if (agentId === '__none__') {
    bindings.value = bindings.value.filter(b => b.match?.accountId !== accountId)
    return
  }
  const idx = bindings.value.findIndex(b => b.match?.accountId === accountId)
  if (idx >= 0) {
    bindings.value[idx].agentId = agentId
  } else {
    bindings.value.push({
      agentId,
      match: { channel: 'feishu', accountId }
    })
  }
}

function toggleSecret(id: string) {
  showSecrets.value[id] = !showSecrets.value[id]
}

function deleteBot(accountId: string) {
  delete accounts.value[accountId]
  bindings.value = bindings.value.filter(b => b.match?.accountId !== accountId)
}

function openAddBotModal() {
  newBot.value = { id: '', name: '', botName: '', appId: '', appSecret: '' }
  addBotError.value = ''
  showAddBotModal.value = true
}

function confirmAddBot() {
  const id = newBot.value.id.trim()
  if (!id) { addBotError.value = 'Account ID 不能为空'; return }
  if (accounts.value[id]) { addBotError.value = 'Account ID 已存在'; return }
  if (!newBot.value.appId.trim()) { addBotError.value = 'App ID 不能为空'; return }
  if (!newBot.value.appSecret.trim()) { addBotError.value = 'App Secret 不能为空'; return }
  accounts.value[id] = {
    name: newBot.value.name.trim() || id,
    botName: newBot.value.botName?.trim() || undefined,
    appId: newBot.value.appId.trim(),
    appSecret: newBot.value.appSecret.trim(),
    enabled: true,
  }
  showAddBotModal.value = false
}

async function loadConfig() {
  loading.value = true
  try {
    const sysRes = await $fetch<ApiResponse<{ openclawDirExists: boolean; configFileExists: boolean }>>('/api/system/info')
    if (!sysRes.data?.openclawDirExists || !sysRes.data?.configFileExists) {
      systemOk.value = false
      return
    }
    systemOk.value = true

    const res = await apiGet<ApiResponse<OpenclawConfig>>('/api/config/read')
    rawConfig.value = res.data
    const feishu = res.data?.channels?.feishu ?? {}
    feishuGlobal.value = {
      enabled: feishu.enabled ?? true,
      domain: feishu.domain ?? 'feishu',
      connectionMode: feishu.connectionMode ?? 'websocket',
      defaultAccount: feishu.defaultAccount ?? '',
      verificationToken: feishu.verificationToken ?? '',
      webhookHost: feishu.webhookHost ?? '127.0.0.1',
      webhookPort: feishu.webhookPort ?? 3000,
      webhookPath: feishu.webhookPath ?? '/feishu/events',
      dmPolicy: feishu.dmPolicy ?? 'pairing',
      groupPolicy: feishu.groupPolicy ?? 'open',
      allowFromRaw: Array.isArray(feishu.allowFrom) ? (feishu.allowFrom as string[]).join(', ') : '',
      groupAllowFromRaw: Array.isArray(feishu.groupAllowFrom) ? (feishu.groupAllowFrom as string[]).join(', ') : '',
      streaming: feishu.streaming ?? true,
      blockStreaming: feishu.blockStreaming ?? true,
      typingIndicator: feishu.typingIndicator ?? true,
      resolveSenderNames: feishu.resolveSenderNames ?? true,
      replyToMode: feishu.replyToMode ?? 'all',
      textChunkLimit: feishu.textChunkLimit ?? 2000,
      mediaMaxMb: feishu.mediaMaxMb ?? 30,
    }
    accounts.value = JSON.parse(JSON.stringify(feishu.accounts ?? {}))
    bindings.value = JSON.parse(JSON.stringify(res.data?.bindings ?? []))
    agentList.value = res.data?.agents?.list ?? []
  } catch {
    systemOk.value = false
  } finally {
    loading.value = false
  }
}

async function saveConfig() {
  // 校验
  for (const [id, bot] of Object.entries(accounts.value)) {
    if (!bot.appId?.trim()) {
      toast.add({ title: '校验失败', description: `${id} 的 App ID 不能为空`, color: 'error' })
      return
    }
    if (!bot.appSecret?.trim()) {
      toast.add({ title: '校验失败', description: `${id} 的 App Secret 不能为空`, color: 'error' })
      return
    }
  }

  saving.value = true
  try {
    // 解析逗号分隔字符串为数组（去空）
    const parseList = (raw: string) => raw.split(',').map(s => s.trim()).filter(Boolean)

    const newFeishu: Record<string, unknown> = {
      ...rawConfig.value?.channels?.feishu,
      enabled: feishuGlobal.value.enabled,
      domain: feishuGlobal.value.domain,
      connectionMode: feishuGlobal.value.connectionMode,
      dmPolicy: feishuGlobal.value.dmPolicy,
      groupPolicy: feishuGlobal.value.groupPolicy,
      streaming: feishuGlobal.value.streaming,
      blockStreaming: feishuGlobal.value.blockStreaming,
      typingIndicator: feishuGlobal.value.typingIndicator,
      resolveSenderNames: feishuGlobal.value.resolveSenderNames,
      replyToMode: feishuGlobal.value.replyToMode,
      textChunkLimit: Number(feishuGlobal.value.textChunkLimit),
      mediaMaxMb: Number(feishuGlobal.value.mediaMaxMb),
      accounts: accounts.value,
    }
    // 选填字段：有值才写入，避免写入空字符串干扰
    if (feishuGlobal.value.defaultAccount) newFeishu.defaultAccount = feishuGlobal.value.defaultAccount
    const allowFromList = parseList(feishuGlobal.value.allowFromRaw)
    if (allowFromList.length) newFeishu.allowFrom = allowFromList
    const groupAllowFromList = parseList(feishuGlobal.value.groupAllowFromRaw)
    if (groupAllowFromList.length) newFeishu.groupAllowFrom = groupAllowFromList
    // Webhook 模式附加字段
    if (feishuGlobal.value.connectionMode === 'webhook') {
      newFeishu.verificationToken = feishuGlobal.value.verificationToken
      newFeishu.webhookHost = feishuGlobal.value.webhookHost
      newFeishu.webhookPort = Number(feishuGlobal.value.webhookPort)
      newFeishu.webhookPath = feishuGlobal.value.webhookPath
    }
    const payload: OpenclawConfig = {
      ...rawConfig.value,
      channels: {
        ...(rawConfig.value?.channels ?? {}),
        feishu: newFeishu,
      },
      bindings: bindings.value,
    }

    await apiPost('/api/config/save', payload)
    rawConfig.value = payload
    toast.add({ title: '配置已保存', color: 'success', duration: 3000 })
  } catch (e: unknown) {
    toast.add({ title: '保存失败', description: (e as Error)?.message ?? '写入文件失败', color: 'error' })
  } finally {
    saving.value = false
  }
}

onMounted(loadConfig)
</script>
