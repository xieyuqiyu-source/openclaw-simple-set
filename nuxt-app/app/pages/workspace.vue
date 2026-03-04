<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <div>
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
        <UIcon name="i-heroicons-rectangle-stack" class="text-primary-500" />
        Workspace
      </h1>
      <p class="text-sm text-gray-500 mt-1">已识别的工作空间目录（只读）</p>
    </div>

    <div v-if="loading" class="flex justify-center py-16">
      <UIcon name="i-heroicons-arrow-path" class="animate-spin w-8 h-8 text-primary-500" />
    </div>

    <template v-else>
      <!-- 汇总信息 -->
      <div class="grid grid-cols-3 gap-4">
        <UCard class="text-center">
          <p class="text-3xl font-bold text-primary-500">{{ workspaces.length }}</p>
          <p class="text-sm text-gray-500 mt-1">工作空间数量</p>
        </UCard>
        <UCard class="text-center">
          <p class="text-3xl font-bold text-blue-500">{{ agentList.length }}</p>
          <p class="text-sm text-gray-500 mt-1">已配置 Agent</p>
        </UCard>
        <UCard class="text-center">
          <code class="text-xs text-gray-500 break-all">{{ openclawDir }}</code>
          <p class="text-sm text-gray-500 mt-1">配置根目录</p>
        </UCard>
      </div>

      <!-- Workspace 列表 -->
      <div class="grid gap-3">
        <UCard
          v-for="ws in workspaces"
          :key="ws"
        >
          <div class="flex items-center gap-4">
            <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              :class="ws === 'workspace' ? 'bg-blue-100 dark:bg-blue-950' : 'bg-purple-100 dark:bg-purple-950'"
            >
              <UIcon
                name="i-heroicons-rectangle-stack"
                class="w-5 h-5"
                :class="ws === 'workspace' ? 'text-blue-500' : 'text-purple-500'"
              />
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <span class="font-medium text-gray-900 dark:text-white">{{ ws }}</span>
                <UBadge
                  v-if="ws === 'workspace'"
                  color="blue"
                  variant="soft"
                  label="默认"
                  size="xs"
                />
              </div>
              <code class="text-xs text-gray-400">{{ openclawDir }}/{{ ws }}</code>
            </div>
            <!-- 绑定的 Agent -->
            <div class="text-right">
              <template v-if="getBoundAgent(ws)">
                <p class="text-xs text-gray-400 mb-1">绑定 Agent</p>
                <UBadge color="primary" variant="soft" :label="getBoundAgent(ws)!" />
              </template>
              <UBadge v-else color="neutral" variant="outline" label="未绑定" size="sm" />
            </div>
          </div>
        </UCard>

        <div v-if="workspaces.length === 0" class="text-center py-8 text-gray-400">
          未识别到任何 workspace 目录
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
}

interface ApiResponse<T> { success: boolean; data: T }

const loading = ref(true)
const workspaces = ref<string[]>([])
const openclawDir = ref('')
const agentList = ref<Agent[]>([])

function getBoundAgent(wsDir: string): string | null {
  const fullPath = `${openclawDir.value}/${wsDir}`
  const agent = agentList.value.find(a => a.workspace === fullPath)
  return agent ? `${agent.name} (${agent.id})` : null
}

async function load() {
  loading.value = true
  try {
    const [scanRes, configRes] = await Promise.all([
      apiGet<ApiResponse<{ openclawDir: string; workspaces: string[] }>>('/api/config/scan'),
      apiGet<ApiResponse<Record<string, unknown>>>('/api/config/read'),
    ])
    openclawDir.value = scanRes.data?.openclawDir ?? ''
    workspaces.value = scanRes.data?.workspaces ?? []
    const agents = configRes.data?.agents as Record<string, unknown>
    agentList.value = (agents?.list as Agent[]) ?? []
  } catch { /* ignore */ } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
