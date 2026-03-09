<template>
  <div class="max-w-7xl mx-auto space-y-8">
    <div class="flex items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <UIcon name="i-simple-icons-telegram" class="text-sky-500" />
          Telegram 配置
        </h1>
        <p class="text-sm text-gray-500 mt-1">依据 OpenClaw 官方文档创建标准 Telegram 渠道配置</p>
      </div>
      <UButton color="primary" icon="i-heroicons-check" :loading="saving" @click="saveConfig">
        保存配置
      </UButton>
    </div>

    <div v-if="loading" class="flex justify-center py-16">
      <UIcon name="i-heroicons-arrow-path" class="animate-spin w-8 h-8 text-primary-500" />
    </div>

    <UAlert
      v-else-if="!systemOk"
      color="error"
      title="未找到 openclaw 配置目录"
      description="请先安装并初始化 openclaw，确保 ~/.openclaw/openclaw.json 存在。"
      icon="i-heroicons-folder-open"
    />

    <template v-else>
      <div class="rounded-2xl border border-gray-200/70 dark:border-gray-800 bg-white/80 dark:bg-gray-900/70 p-2">
        <div class="grid gap-2 sm:grid-cols-4">
          <UButton
            v-for="tab in tabs"
            :key="tab.value"
            :color="activeTab === tab.value ? 'primary' : 'neutral'"
            :variant="activeTab === tab.value ? 'solid' : 'ghost'"
            :icon="tab.icon"
            block
            @click="activeTab = tab.value"
          >
            {{ tab.label }}
          </UButton>
        </div>
      </div>

      <div v-if="activeTab === 'basic'" class="space-y-6">
        <UCard>
          <template #header>
            <div class="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
              <UIcon name="i-heroicons-cog-6-tooth" class="text-sky-500 w-5 h-5" />
              基础设置
            </div>
          </template>
          <div class="grid gap-6 md:grid-cols-2 items-start">
            <UFormField label="启用 Telegram">
              <div class="flex items-center gap-3 mt-1">
                <USwitch v-model="telegram.enabled" size="md" />
                <span class="text-sm text-gray-500">{{ telegram.enabled ? '已启用' : '已禁用' }}</span>
              </div>
            </UFormField>
            <UFormField label="连接模式" hint="官方默认长轮询；设置 webhookUrl 时启用 Webhook">
              <USelect v-model="telegram.connectionMode" :items="connectionModeOptions" class="w-full" />
            </UFormField>

            <UFormField label="Bot Token" hint="BotFather 提供的标准 bot token">
              <UInput v-model="telegram.botToken" class="w-full" placeholder="123456789:ABCDEF..." />
            </UFormField>
            <UFormField label="Token File" hint="也可从服务器文件路径读取 token">
              <UInput v-model="telegram.tokenFile" class="w-full" placeholder="/root/.secrets/telegram.token" />
            </UFormField>

            <template v-if="telegram.connectionMode === 'webhook'">
              <UFormField label="Webhook URL" hint="公网可访问地址，启用 Webhook 必填" class="md:col-span-2">
                <UInput v-model="telegram.webhookUrl" class="w-full" placeholder="https://example.com/telegram-webhook" />
              </UFormField>
              <UFormField label="Webhook Secret" hint="官方文档要求 webhookUrl 配置时同时设置">
                <UInput v-model="telegram.webhookSecret" class="w-full" placeholder="your-webhook-secret" />
              </UFormField>
              <UFormField label="Webhook Path" hint="默认 /telegram-webhook">
                <UInput v-model="telegram.webhookPath" class="w-full" placeholder="/telegram-webhook" />
              </UFormField>
              <UFormField label="Webhook Host" hint="默认 127.0.0.1">
                <UInput v-model="telegram.webhookHost" class="w-full" placeholder="127.0.0.1" />
              </UFormField>
            </template>

            <UFormField label="配置写入 (configWrites)" hint="允许群组迁移和 /config set|unset 自动写回配置">
              <div class="flex items-center gap-3 mt-1">
                <USwitch v-model="telegram.configWrites" size="md" />
                <span class="text-sm text-gray-500">{{ telegram.configWrites ? '允许' : '禁用' }}</span>
              </div>
            </UFormField>
          </div>
        </UCard>
      </div>

      <div v-else-if="activeTab === 'access'" class="space-y-6">
        <UCard>
          <template #header>
            <div class="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
              <UIcon name="i-heroicons-shield-check" class="text-sky-500 w-5 h-5" />
              访问控制
            </div>
          </template>
          <div class="grid gap-6 md:grid-cols-2 items-start">
            <UFormField label="私信策略 (dmPolicy)">
              <USelect v-model="telegram.dmPolicy" :items="dmPolicyOptions" class="w-full" />
            </UFormField>
            <UFormField label="群组策略 (groupPolicy)">
              <USelect v-model="telegram.groupPolicy" :items="groupPolicyOptions" class="w-full" />
            </UFormField>

            <UFormField label="私信白名单 (allowFrom)" hint="支持数字用户 ID 或 @username；open 模式通常填写 *" class="md:col-span-2">
              <UInput v-model="telegram.allowFromRaw" class="w-full" placeholder="123456789, @alice, *" />
            </UFormField>

            <UFormField label="群组发送者白名单 (groupAllowFrom)" hint="groupPolicy=allowlist 时使用" class="md:col-span-2">
              <UInput v-model="telegram.groupAllowFromRaw" class="w-full" placeholder="123456789, @alice" />
            </UFormField>

            <UFormField
              label="群组允许列表与提及规则 (groups)"
              hint='JSON 对象；例如 {"*":{"requireMention":true},"-1001234567890":{"requireMention":false}}'
              class="md:col-span-2"
            >
              <UTextarea v-model="telegram.groupsJson" :rows="8" class="w-full font-mono" />
            </UFormField>
          </div>
        </UCard>
      </div>

      <div v-else-if="activeTab === 'behavior'" class="space-y-6">
        <UCard>
          <template #header>
            <div class="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
              <UIcon name="i-heroicons-bolt" class="text-sky-500 w-5 h-5" />
              消息与流式
            </div>
          </template>
          <div class="grid gap-6 md:grid-cols-2 items-start">
            <UFormField label="回复引用模式 (replyToMode)">
              <USelect v-model="telegram.replyToMode" :items="replyToModeOptions" class="w-full" />
            </UFormField>
            <UFormField label="链接预览 (linkPreview)">
              <div class="flex items-center gap-3 mt-1">
                <USwitch v-model="telegram.linkPreview" size="md" />
                <span class="text-sm text-gray-500">{{ telegram.linkPreview ? '开启' : '关闭' }}</span>
              </div>
            </UFormField>

            <UFormField label="文本分块大小 (textChunkLimit)" hint="官方默认 4000">
              <UInput v-model="telegram.textChunkLimit" type="number" class="w-full" placeholder="4000" />
            </UFormField>
            <UFormField label="分块模式 (chunkMode)">
              <USelect v-model="telegram.chunkMode" :items="chunkModeOptions" class="w-full" />
            </UFormField>

            <UFormField label="媒体大小上限 (mediaMaxMb)" hint="官方默认 5 MB">
              <UInput v-model="telegram.mediaMaxMb" type="number" class="w-full" placeholder="5" />
            </UFormField>
            <UFormField label="超时秒数 (timeoutSeconds)">
              <UInput v-model="telegram.timeoutSeconds" type="number" class="w-full" placeholder="30" />
            </UFormField>

            <UFormField label="草稿流式模式 (streaming)">
              <USelect v-model="telegram.streaming" :items="streamingOptions" class="w-full" />
            </UFormField>
            <UFormField label="分块流式消息 (blockStreaming)" hint="与草稿流式不同，默认通常关闭">
              <div class="flex items-center gap-3 mt-1">
                <USwitch v-model="telegram.blockStreaming" size="md" />
                <span class="text-sm text-gray-500">{{ telegram.blockStreaming ? '开启' : '关闭' }}</span>
              </div>
            </UFormField>

            <UFormField label="群组历史轮数 (historyLimit)" hint="0 表示禁用，默认 50">
              <UInput v-model="telegram.historyLimit" type="number" class="w-full" placeholder="50" />
            </UFormField>
            <UFormField label="私信历史轮数 (dmHistoryLimit)">
              <UInput v-model="telegram.dmHistoryLimit" type="number" class="w-full" placeholder="20" />
            </UFormField>

            <UFormField label="内联按钮能力 (capabilities.inlineButtons)">
              <USelect v-model="telegram.inlineButtons" :items="inlineButtonsOptions" class="w-full" />
            </UFormField>
            <UFormField label="Draft Chunk (draftChunk)" hint='仅 streaming=block 时使用；JSON，如 {"minChars":200,"maxChars":800}'>
              <UTextarea v-model="telegram.draftChunkJson" :rows="4" class="w-full font-mono" />
            </UFormField>
          </div>
        </UCard>
      </div>

      <div v-else class="space-y-6">
        <UCard>
          <template #header>
            <div class="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
              <UIcon name="i-heroicons-command-line" class="text-sky-500 w-5 h-5" />
              命令与高级项
            </div>
          </template>
          <div class="grid gap-6 md:grid-cols-2 items-start">
            <UFormField label="原生命令 (commands.native)">
              <div class="flex items-center gap-3 mt-1">
                <USwitch v-model="telegram.commandsNative" size="md" />
                <span class="text-sm text-gray-500">{{ telegram.commandsNative ? '启用' : '禁用' }}</span>
              </div>
            </UFormField>
            <UFormField label="发送消息工具 (actions.sendMessage)">
              <USwitch v-model="telegram.actionsSendMessage" size="md" />
            </UFormField>
            <UFormField label="消息反应工具 (actions.reactions)">
              <USwitch v-model="telegram.actionsReactions" size="md" />
            </UFormField>

            <UFormField label="删除消息工具 (actions.deleteMessage)">
              <USwitch v-model="telegram.actionsDeleteMessage" size="md" />
            </UFormField>
            <UFormField label="贴纸工具 (actions.sticker)" hint="官方默认关闭">
              <USwitch v-model="telegram.actionsSticker" size="md" />
            </UFormField>

            <UFormField
              label="自定义命令 (customCommands)"
              hint='JSON 数组；例如 [{"command":"backup","description":"Git 备份"}]'
              class="md:col-span-2"
            >
              <UTextarea v-model="telegram.customCommandsJson" :rows="8" class="w-full font-mono" />
            </UFormField>

            <UFormField
              label="重试策略 (retry)"
              hint='JSON 对象；临时网络错误和 429 重试策略'
              class="md:col-span-2"
            >
              <UTextarea v-model="telegram.retryJson" :rows="6" class="w-full font-mono" />
            </UFormField>
          </div>
        </UCard>
      </div>
    </template>

    <UNotifications />
  </div>
</template>

<script setup lang="ts">
import { apiGet, apiPost } from '~/composables/useApi'

interface OpenclawConfig {
  channels?: {
    telegram?: Record<string, unknown>
    [key: string]: unknown
  }
  [key: string]: unknown
}

interface ApiResponse<T> {
  success: boolean
  data: T
}

type TabValue = 'basic' | 'access' | 'behavior' | 'advanced'

const tabs = [
  { value: 'basic' as TabValue, label: '基础设置', icon: 'i-heroicons-cog-6-tooth' },
  { value: 'access' as TabValue, label: '访问控制', icon: 'i-heroicons-shield-check' },
  { value: 'behavior' as TabValue, label: '消息行为', icon: 'i-heroicons-bolt' },
  { value: 'advanced' as TabValue, label: '高级配置', icon: 'i-heroicons-command-line' },
]

const toast = useToast()

const loading = ref(true)
const saving = ref(false)
const systemOk = ref(false)
const activeTab = ref<TabValue>('basic')
const rawConfig = ref<OpenclawConfig>({})

const telegram = ref({
  enabled: true,
  connectionMode: 'polling',
  botToken: '',
  tokenFile: '',
  webhookUrl: '',
  webhookSecret: '',
  webhookPath: '/telegram-webhook',
  webhookHost: '127.0.0.1',
  configWrites: true,
  dmPolicy: 'pairing',
  groupPolicy: 'allowlist',
  allowFromRaw: '',
  groupAllowFromRaw: '',
  groupsJson: '',
  replyToMode: 'off',
  linkPreview: true,
  textChunkLimit: 4000,
  chunkMode: 'length',
  mediaMaxMb: 5,
  timeoutSeconds: 30,
  streaming: 'partial',
  blockStreaming: false,
  historyLimit: 50,
  dmHistoryLimit: 20,
  inlineButtons: 'allowlist',
  draftChunkJson: '',
  commandsNative: true,
  actionsSendMessage: true,
  actionsReactions: true,
  actionsDeleteMessage: true,
  actionsSticker: false,
  customCommandsJson: '',
  retryJson: '',
})

const connectionModeOptions = [
  { label: 'Long Polling（默认）', value: 'polling' },
  { label: 'Webhook', value: 'webhook' },
]
const dmPolicyOptions = [
  { label: 'pairing（默认，首次私信需审批）', value: 'pairing' },
  { label: 'allowlist（仅白名单）', value: 'allowlist' },
  { label: 'open（允许所有人）', value: 'open' },
  { label: 'disabled（禁用私信）', value: 'disabled' },
]
const groupPolicyOptions = [
  { label: 'allowlist（默认，仅允许白名单发送者）', value: 'allowlist' },
  { label: 'open（允许所有发送者）', value: 'open' },
  { label: 'disabled（禁用群组）', value: 'disabled' },
]
const replyToModeOptions = [
  { label: 'off（默认，不引用）', value: 'off' },
  { label: 'first（仅第一条引用）', value: 'first' },
  { label: 'all（每条都引用）', value: 'all' },
]
const chunkModeOptions = [
  { label: 'length（按长度分块）', value: 'length' },
  { label: 'newline（优先按空行分块）', value: 'newline' },
]
const streamingOptions = [
  { label: 'off（关闭草稿流式）', value: 'off' },
  { label: 'partial（默认，连续草稿更新）', value: 'partial' },
  { label: 'block（按块更新草稿）', value: 'block' },
]
const inlineButtonsOptions = [
  { label: 'off', value: 'off' },
  { label: 'dm', value: 'dm' },
  { label: 'group', value: 'group' },
  { label: 'all', value: 'all' },
  { label: 'allowlist（默认）', value: 'allowlist' },
]

function stringifyJson(value: unknown): string {
  if (!value || (typeof value === 'object' && !Array.isArray(value) && Object.keys(value as Record<string, unknown>).length === 0)) {
    return ''
  }
  if (Array.isArray(value) && value.length === 0) {
    return ''
  }
  return JSON.stringify(value, null, 2)
}

function parseList(raw: string): string[] {
  return raw.split(',').map(s => s.trim()).filter(Boolean)
}

function parseJsonField(raw: string, label: string): unknown {
  const value = raw.trim()
  if (!value) return undefined
  try {
    return JSON.parse(value)
  } catch {
    throw new Error(`${label} 不是合法 JSON`)
  }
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

    const current = (res.data?.channels?.telegram ?? {}) as Record<string, unknown>
    const commands = (current.commands ?? {}) as Record<string, unknown>
    const actions = (current.actions ?? {}) as Record<string, unknown>
    const capabilities = (current.capabilities ?? {}) as Record<string, unknown>

    telegram.value = {
      enabled: (current.enabled as boolean | undefined) ?? true,
      connectionMode: current.webhookUrl ? 'webhook' : 'polling',
      botToken: (current.botToken as string | undefined) ?? '',
      tokenFile: (current.tokenFile as string | undefined) ?? '',
      webhookUrl: (current.webhookUrl as string | undefined) ?? '',
      webhookSecret: (current.webhookSecret as string | undefined) ?? '',
      webhookPath: (current.webhookPath as string | undefined) ?? '/telegram-webhook',
      webhookHost: (current.webhookHost as string | undefined) ?? '127.0.0.1',
      configWrites: (current.configWrites as boolean | undefined) ?? true,
      dmPolicy: (current.dmPolicy as string | undefined) ?? 'pairing',
      groupPolicy: (current.groupPolicy as string | undefined) ?? 'allowlist',
      allowFromRaw: Array.isArray(current.allowFrom) ? (current.allowFrom as string[]).join(', ') : '',
      groupAllowFromRaw: Array.isArray(current.groupAllowFrom) ? (current.groupAllowFrom as string[]).join(', ') : '',
      groupsJson: stringifyJson(current.groups),
      replyToMode: (current.replyToMode as string | undefined) ?? 'off',
      linkPreview: (current.linkPreview as boolean | undefined) ?? true,
      textChunkLimit: Number((current.textChunkLimit as number | undefined) ?? 4000),
      chunkMode: (current.chunkMode as string | undefined) ?? 'length',
      mediaMaxMb: Number((current.mediaMaxMb as number | undefined) ?? 5),
      timeoutSeconds: Number((current.timeoutSeconds as number | undefined) ?? 30),
      streaming: (current.streaming as string | undefined) ?? (current.streamMode as string | undefined) ?? 'partial',
      blockStreaming: (current.blockStreaming as boolean | undefined) ?? false,
      historyLimit: Number((current.historyLimit as number | undefined) ?? 50),
      dmHistoryLimit: Number((current.dmHistoryLimit as number | undefined) ?? 20),
      inlineButtons: (capabilities.inlineButtons as string | undefined) ?? 'allowlist',
      draftChunkJson: stringifyJson(current.draftChunk),
      commandsNative: (commands.native as boolean | undefined) ?? true,
      actionsSendMessage: (actions.sendMessage as boolean | undefined) ?? true,
      actionsReactions: (actions.reactions as boolean | undefined) ?? true,
      actionsDeleteMessage: (actions.deleteMessage as boolean | undefined) ?? true,
      actionsSticker: (actions.sticker as boolean | undefined) ?? false,
      customCommandsJson: stringifyJson(current.customCommands),
      retryJson: stringifyJson(current.retry),
    }
  } catch {
    systemOk.value = false
  } finally {
    loading.value = false
  }
}

async function saveConfig() {
  try {
    if (telegram.value.enabled && !telegram.value.botToken.trim() && !telegram.value.tokenFile.trim()) {
      toast.add({ title: '校验失败', description: '启用 Telegram 时，Bot Token 和 Token File 至少填写一个', color: 'error' })
      return
    }
    if (telegram.value.connectionMode === 'webhook') {
      if (!telegram.value.webhookUrl.trim()) {
        toast.add({ title: '校验失败', description: 'Webhook 模式必须填写 Webhook URL', color: 'error' })
        return
      }
      if (!telegram.value.webhookSecret.trim()) {
        toast.add({ title: '校验失败', description: 'Webhook 模式必须填写 Webhook Secret', color: 'error' })
        return
      }
    }

    const groups = parseJsonField(telegram.value.groupsJson, 'groups')
    const draftChunk = parseJsonField(telegram.value.draftChunkJson, 'draftChunk')
    const customCommands = parseJsonField(telegram.value.customCommandsJson, 'customCommands')
    const retry = parseJsonField(telegram.value.retryJson, 'retry')

    saving.value = true

    const nextTelegram: Record<string, unknown> = {
      ...(rawConfig.value?.channels?.telegram ?? {}),
      enabled: telegram.value.enabled,
      dmPolicy: telegram.value.dmPolicy,
      groupPolicy: telegram.value.groupPolicy,
      replyToMode: telegram.value.replyToMode,
      linkPreview: telegram.value.linkPreview,
      textChunkLimit: Number(telegram.value.textChunkLimit),
      chunkMode: telegram.value.chunkMode,
      mediaMaxMb: Number(telegram.value.mediaMaxMb),
      timeoutSeconds: Number(telegram.value.timeoutSeconds),
      streaming: telegram.value.streaming,
      blockStreaming: telegram.value.blockStreaming,
      historyLimit: Number(telegram.value.historyLimit),
      dmHistoryLimit: Number(telegram.value.dmHistoryLimit),
      configWrites: telegram.value.configWrites,
      capabilities: {
        ...(((rawConfig.value?.channels?.telegram as Record<string, unknown> | undefined)?.capabilities as Record<string, unknown> | undefined) ?? {}),
        inlineButtons: telegram.value.inlineButtons,
      },
      commands: {
        ...(((rawConfig.value?.channels?.telegram as Record<string, unknown> | undefined)?.commands as Record<string, unknown> | undefined) ?? {}),
        native: telegram.value.commandsNative,
      },
      actions: {
        ...(((rawConfig.value?.channels?.telegram as Record<string, unknown> | undefined)?.actions as Record<string, unknown> | undefined) ?? {}),
        sendMessage: telegram.value.actionsSendMessage,
        reactions: telegram.value.actionsReactions,
        deleteMessage: telegram.value.actionsDeleteMessage,
        sticker: telegram.value.actionsSticker,
      },
    }

    if (telegram.value.botToken.trim()) nextTelegram.botToken = telegram.value.botToken.trim()
    else delete nextTelegram.botToken

    if (telegram.value.tokenFile.trim()) nextTelegram.tokenFile = telegram.value.tokenFile.trim()
    else delete nextTelegram.tokenFile

    const allowFrom = parseList(telegram.value.allowFromRaw)
    if (allowFrom.length) nextTelegram.allowFrom = allowFrom
    else delete nextTelegram.allowFrom

    const groupAllowFrom = parseList(telegram.value.groupAllowFromRaw)
    if (groupAllowFrom.length) nextTelegram.groupAllowFrom = groupAllowFrom
    else delete nextTelegram.groupAllowFrom

    if (groups !== undefined) nextTelegram.groups = groups
    else delete nextTelegram.groups

    if (customCommands !== undefined) nextTelegram.customCommands = customCommands
    else delete nextTelegram.customCommands

    if (retry !== undefined) nextTelegram.retry = retry
    else delete nextTelegram.retry

    if (draftChunk !== undefined && telegram.value.streaming === 'block') nextTelegram.draftChunk = draftChunk
    else delete nextTelegram.draftChunk

    const nextCommands = (nextTelegram.commands as Record<string, unknown> | undefined) ?? {}
    delete nextCommands.config
    nextTelegram.commands = nextCommands
    delete nextTelegram.streamMode

    if (telegram.value.connectionMode === 'webhook') {
      nextTelegram.webhookUrl = telegram.value.webhookUrl.trim()
      nextTelegram.webhookSecret = telegram.value.webhookSecret.trim()
      if (telegram.value.webhookPath.trim()) nextTelegram.webhookPath = telegram.value.webhookPath.trim()
      else delete nextTelegram.webhookPath
      if (telegram.value.webhookHost.trim()) nextTelegram.webhookHost = telegram.value.webhookHost.trim()
      else delete nextTelegram.webhookHost
    } else {
      delete nextTelegram.webhookUrl
      delete nextTelegram.webhookSecret
      delete nextTelegram.webhookPath
      delete nextTelegram.webhookHost
    }

    const payload: OpenclawConfig = {
      ...rawConfig.value,
      channels: {
        ...(rawConfig.value?.channels ?? {}),
        telegram: nextTelegram,
      },
    }

    await apiPost('/api/config/save', payload)
    rawConfig.value = payload
    toast.add({ title: 'Telegram 配置已保存', color: 'success', duration: 3000 })
  } catch (e: unknown) {
    toast.add({ title: '保存失败', description: (e as Error)?.message ?? '写入文件失败', color: 'error' })
  } finally {
    saving.value = false
  }
}

onMounted(loadConfig)
</script>
