<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <div>
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
        <UIcon name="i-heroicons-cpu-chip" class="text-primary-500" />
        Agents
      </h1>
      <p class="text-sm text-gray-500 mt-1">当前已配置的 Agent 列表（只读）</p>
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
          </div>
        </UCard>

        <div v-if="agentList.length === 0" class="text-center py-8 text-gray-400">
          暂无 Agent 配置
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { apiGet } from '~/composables/useApi'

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
const agentList = ref<Agent[]>([])
const defaults = ref<Record<string, unknown>>({})
const bindings = ref<Binding[]>([])

function getBoundBot(agentId: string) {
  const b = bindings.value.find(b => b.agentId === agentId)
  return b?.match?.accountId ?? null
}

async function load() {
  loading.value = true
  try {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/api/config/read')
    const agents = res.data?.agents as Record<string, unknown>
    agentList.value = (agents?.list as Agent[]) ?? []
    defaults.value = (agents?.defaults as Record<string, unknown>) ?? {}
    bindings.value = (res.data?.bindings as Binding[]) ?? []
  } catch { /* ignore */ } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
