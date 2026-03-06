<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <UIcon name="i-heroicons-cpu-chip" class="text-primary-500" />
          Agents
        </h1>
        <p class="text-sm text-gray-500 mt-1">查看并创建 Agent（调用 openclaw 官方命令）</p>
      </div>
      <UButton color="primary" icon="i-heroicons-plus" @click="openCreateModal">
        创建 Agent
      </UButton>
    </div>

    <div v-if="loading" class="flex justify-center py-16">
      <UIcon name="i-heroicons-arrow-path" class="animate-spin w-8 h-8 text-primary-500" />
    </div>

    <template v-else>
      <!-- 默认配置 -->
      <UCard>
        <template #header>
          <span class="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-squares-2x2" class="text-primary-500 w-5 h-5" />
            默认配置 (agents.defaults)
          </span>
        </template>
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p class="text-gray-500 mb-1">默认主模型</p>
            <UBadge color="primary" variant="soft" :label="defaults?.model?.primary ?? '-'" />
          </div>
          <div>
            <p class="text-gray-500 mb-1">默认工作空间</p>
            <code class="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded block truncate">{{ defaults?.workspace ?? '-' }}</code>
          </div>
          <div>
            <p class="text-gray-500 mb-1">最大并发数</p>
            <UBadge color="neutral" variant="soft" :label="String(defaults?.maxConcurrent ?? '-')" />
          </div>
          <div>
            <p class="text-gray-500 mb-1">子 Agent 最大并发</p>
            <UBadge color="neutral" variant="soft" :label="String((defaults?.subagents as Record<string, unknown>)?.maxConcurrent ?? '-')" />
          </div>
          <div>
            <p class="text-gray-500 mb-1">压缩模式</p>
            <UBadge color="neutral" variant="soft" :label="String((defaults?.compaction as Record<string, unknown>)?.mode ?? '-')" />
          </div>
        </div>
      </UCard>

      <!-- Agent 列表 -->
      <div class="grid gap-4">
        <UCard v-for="agent in agentList" :key="agent.id">
          <div class="flex items-start gap-4">
            <div class="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-950 flex items-center justify-center shrink-0">
              <UIcon name="i-heroicons-cpu-chip" class="text-primary-500 w-5 h-5" />
            </div>
            <div class="flex-1 space-y-2">
              <div class="flex items-center gap-2">
                <span class="font-semibold text-gray-900 dark:text-white">{{ agent.name }}</span>
                <UBadge color="neutral" variant="outline" :label="agent.id" size="sm" />
              </div>
              <div class="grid grid-cols-1 gap-1 text-xs text-gray-500">
                <div class="flex items-center gap-1">
                  <UIcon name="i-heroicons-rectangle-stack" class="w-3.5 h-3.5" />
                  <span class="font-medium">Workspace:</span>
                  <code class="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded ml-1">{{ agent.workspace }}</code>
                </div>
                <div class="flex items-center gap-1">
                  <UIcon name="i-heroicons-folder" class="w-3.5 h-3.5" />
                  <span class="font-medium">Agent Dir:</span>
                  <code class="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded ml-1">{{ agent.agentDir }}</code>
                </div>
                <div v-if="getBoundBot(agent.id)" class="flex items-center gap-1">
                  <UIcon name="i-heroicons-link" class="w-3.5 h-3.5 text-blue-500" />
                  <span class="font-medium">绑定 Bot:</span>
                  <UBadge color="blue" variant="soft" :label="getBoundBot(agent.id)!" size="xs" class="ml-1" />
                </div>
              </div>
            </div>
            <UButton
              color="error"
              variant="soft"
              icon="i-heroicons-trash"
              size="xs"
              class="shrink-0"
              @click="openDeleteModal(agent)"
            >
              删除
            </UButton>
          </div>
        </UCard>

        <div v-if="agentList.length === 0" class="text-center py-8 text-gray-400">
          暂无 Agent 配置
        </div>
      </div>
    </template>

    <UModal v-model:open="showCreateModal">
      <template #content>
        <div class="p-6 space-y-4">
          <h3 class="text-base font-semibold text-gray-900 dark:text-white">创建 Agent</h3>
          <UFormField label="Agent ID" hint="仅支持字母、数字、下划线、中划线">
            <UInput v-model="newAgent.id" placeholder="如: web_agent" class="w-full" />
          </UFormField>
          <UFormField label="显示名称（可选）" hint="不填时由 openclaw 使用默认名称">
            <UInput v-model="newAgent.name" placeholder="如: 前端工程师 Agent" class="w-full" />
          </UFormField>
          <UFormField label="Workspace（可选）" :hint="`不填默认: ${suggestedWorkspace}`">
            <UInput v-model="newAgent.workspace" placeholder="留空自动生成" class="w-full" />
          </UFormField>
          <UFormField label="Agent Dir（可选）" :hint="`不填默认: ${suggestedAgentDir}`">
            <UInput v-model="newAgent.agentDir" placeholder="留空自动生成" class="w-full" />
          </UFormField>
          <UFormField label="模型（可选）" hint="例如 minimax-portal/MiniMax-M2.5">
            <UInput v-model="newAgent.model" placeholder="留空使用默认模型" class="w-full" />
          </UFormField>
          <UAlert v-if="createError" color="error" :description="createError" />
          <div class="flex justify-end gap-3">
            <UButton color="neutral" variant="ghost" :disabled="creating" @click="showCreateModal = false">取消</UButton>
            <UButton color="primary" :loading="creating" @click="createAgent">创建</UButton>
          </div>
        </div>
      </template>
    </UModal>

    <UModal v-model:open="showDeleteModal">
      <template #content>
        <div class="p-6 space-y-4">
          <h3 class="text-base font-semibold text-gray-900 dark:text-white">删除 Agent</h3>
          <p class="text-sm text-gray-600">
            目标:
            <span class="font-medium text-gray-900">{{ deletingAgent?.name }} ({{ deletingAgent?.id }})</span>
          </p>
          <p class="text-xs text-gray-500">将执行官方命令并返回原始日志：</p>
          <code class="block text-xs bg-gray-100 dark:bg-gray-800 rounded px-2 py-1">{{ deleteCommand || '-' }}</code>

          <div v-if="deleteLogs" class="space-y-2">
            <p class="text-xs text-gray-500">命令日志</p>
            <pre class="bg-gray-100 dark:bg-gray-800 rounded p-3 text-xs max-h-64 overflow-auto whitespace-pre-wrap">{{ deleteLogs }}</pre>
          </div>

          <UAlert v-if="deleteError" color="error" :description="deleteError" />
          <UAlert v-if="deleteStatus === 'done'" color="success" description="删除完成" />

          <UAlert
            v-if="deleteStatus === 'awaiting_input'"
            color="warning"
            :description="deleteWaitingLabel || '命令等待你的确认输入'"
          />

          <div class="flex justify-end gap-3">
            <UButton color="neutral" variant="ghost" :disabled="deleting" @click="closeDeleteModal">关闭</UButton>
            <UButton
              v-if="!deleteSessionId"
              color="error"
              :loading="deleting"
              @click="startDeleteFlow"
            >
              执行删除命令
            </UButton>
            <UButton
              v-if="deleteStatus === 'awaiting_input'"
              color="error"
              :loading="deleting"
              @click="sendDeleteAction('confirm')"
            >
              确认删除 (y)
            </UButton>
            <UButton
              v-if="deleteStatus === 'awaiting_input'"
              color="neutral"
              variant="soft"
              :loading="deleting"
              @click="sendDeleteAction('cancel')"
            >
              取消 (n)
            </UButton>
          </div>
        </div>
      </template>
    </UModal>

    <UNotifications />
  </div>
</template>

<script setup lang="ts">
import { apiGet, apiPost } from '~/composables/useApi'

interface Agent {
  id: string
  name: string
  workspace: string
  agentDir: string
}

interface Binding {
  agentId: string
  match: { channel: string; accountId: string }
}

interface ApiResponse<T> { success: boolean; data: T }

const loading = ref(true)
const creating = ref(false)
const showCreateModal = ref(false)
const createError = ref('')
const deleting = ref(false)
const showDeleteModal = ref(false)
const deleteError = ref('')
const deleteSessionId = ref('')
const deleteCommand = ref('')
const deleteLogs = ref('')
const deleteStatus = ref<'running' | 'awaiting_input' | 'done' | 'error' | ''>('')
const deleteWaitingLabel = ref('')
const deletingAgent = ref<Agent | null>(null)
let deletePollingTimer: ReturnType<typeof setInterval> | null = null
const agentList = ref<Agent[]>([])
const defaults = ref<Record<string, unknown>>({})
const bindings = ref<Binding[]>([])
const openclawDir = ref('~/.openclaw')
const toast = useToast()
const newAgent = reactive({
  id: '',
  name: '',
  workspace: '',
  agentDir: '',
  model: ''
})

const suggestedWorkspace = computed(() => {
  const id = newAgent.id.trim()
  if (!id) return `${openclawDir.value}/workspace-<agent-id>`
  return `${openclawDir.value}/${id === 'main' ? 'workspace' : `workspace-${id}`}`
})

const suggestedAgentDir = computed(() => {
  const id = newAgent.id.trim() || '<agent-id>'
  return `${openclawDir.value}/agents/${id}/agent`
})

function openCreateModal() {
  createError.value = ''
  newAgent.id = ''
  newAgent.name = ''
  newAgent.workspace = ''
  newAgent.agentDir = ''
  newAgent.model = ''
  showCreateModal.value = true
}

function getErrorMessage(err: unknown) {
  const e = err as { data?: { message?: string }; message?: string }
  return e?.data?.message || e?.message || '创建失败'
}

function clearDeletePolling() {
  if (deletePollingTimer) {
    clearInterval(deletePollingTimer)
    deletePollingTimer = null
  }
}

function resetDeleteState() {
  deleting.value = false
  deleteError.value = ''
  deleteSessionId.value = ''
  deleteCommand.value = ''
  deleteLogs.value = ''
  deleteStatus.value = ''
  deleteWaitingLabel.value = ''
}

function openDeleteModal(agent: Agent) {
  clearDeletePolling()
  resetDeleteState()
  deletingAgent.value = agent
  showDeleteModal.value = true
}

function closeDeleteModal() {
  clearDeletePolling()
  showDeleteModal.value = false
}

function getBoundBot(agentId: string) {
  const b = bindings.value.find(b => b.agentId === agentId)
  return b?.match?.accountId ?? null
}

async function load() {
  loading.value = true
  try {
    const [res, system] = await Promise.all([
      apiGet<ApiResponse<Record<string, unknown>>>('/api/config/read'),
      apiGet<ApiResponse<{ openclawDir: string }>>('/api/system/info')
    ])
    const agents = res.data?.agents as Record<string, unknown>
    agentList.value = (agents?.list as Agent[]) ?? []
    defaults.value = (agents?.defaults as Record<string, unknown>) ?? {}
    bindings.value = (res.data?.bindings as Binding[]) ?? []
    openclawDir.value = system.data?.openclawDir || openclawDir.value
  } catch { /* ignore */ } finally {
    loading.value = false
  }
}

interface DeleteStartResponse {
  success: boolean
  data: {
    sessionId: string
    command: string
    status: 'running' | 'awaiting_input' | 'done' | 'error'
  }
}

interface DeleteStatusResponse {
  success: boolean
  data: {
    status: 'running' | 'awaiting_input' | 'done' | 'error'
    logs: string
    error: string
    waitingInputLabel: string
    exitCode: number | null
  }
}

async function pollDeleteStatus() {
  if (!deleteSessionId.value) return
  try {
    const res = await apiGet<DeleteStatusResponse>(`/api/agents/delete/status?sessionId=${encodeURIComponent(deleteSessionId.value)}`)
    deleteLogs.value = res.data.logs || ''
    deleteStatus.value = res.data.status
    deleteWaitingLabel.value = res.data.waitingInputLabel || ''
    deleteError.value = res.data.error || ''

    if (res.data.status === 'done') {
      clearDeletePolling()
      toast.add({ title: '删除完成', description: `Agent ${deletingAgent.value?.id ?? ''} 已删除`, color: 'success' })
      await load()
    }
    if (res.data.status === 'error') {
      clearDeletePolling()
      if (!deleteError.value) {
        deleteError.value = '删除失败'
      }
    }
  } catch (err: unknown) {
    clearDeletePolling()
    deleteError.value = getErrorMessage(err)
  }
}

async function startDeleteFlow() {
  if (!deletingAgent.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    const res = await apiPost<DeleteStartResponse>('/api/agents/delete/start', { agentId: deletingAgent.value.id })
    deleteSessionId.value = res.data.sessionId
    deleteCommand.value = res.data.command
    deleteStatus.value = res.data.status
    await pollDeleteStatus()
    clearDeletePolling()
    deletePollingTimer = setInterval(() => {
      void pollDeleteStatus()
    }, 1200)
  } catch (err: unknown) {
    deleteError.value = getErrorMessage(err)
  } finally {
    deleting.value = false
  }
}

async function sendDeleteAction(action: 'confirm' | 'cancel') {
  if (!deleteSessionId.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    await apiPost('/api/agents/delete/respond', {
      sessionId: deleteSessionId.value,
      action
    })
    deleteStatus.value = 'running'
    deleteWaitingLabel.value = ''
    await pollDeleteStatus()
  } catch (err: unknown) {
    deleteError.value = getErrorMessage(err)
  } finally {
    deleting.value = false
  }
}

async function createAgent() {
  const id = newAgent.id.trim()
  if (!id) {
    createError.value = 'Agent ID 不能为空'
    return
  }

  creating.value = true
  createError.value = ''
  try {
    await apiPost<ApiResponse<{ agent: Agent }>>('/api/agents/create', {
      id,
      name: newAgent.name.trim() || undefined,
      workspace: newAgent.workspace.trim() || undefined,
      agentDir: newAgent.agentDir.trim() || undefined,
      model: newAgent.model.trim() || undefined
    })
    showCreateModal.value = false
    toast.add({ title: '创建成功', description: `Agent ${id} 已创建`, color: 'success' })
    await load()
  } catch (err: unknown) {
    createError.value = getErrorMessage(err)
  } finally {
    creating.value = false
  }
}

onMounted(load)
onBeforeUnmount(() => {
  clearDeletePolling()
})
</script>
