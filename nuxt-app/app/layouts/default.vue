<template>
  <UApp>
    <div class="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
      <header class="sticky top-0 z-50 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
        <div class="flex items-center justify-between px-6 h-16">
          <div class="flex items-center gap-3">
            <UIcon name="i-heroicons-cog-6-tooth" class="text-primary-500 w-6 h-6" />
            <span class="font-bold text-lg text-gray-900 dark:text-white">OpenclawSet</span>
            <UBadge
              v-if="systemInfo"
              :label="systemInfo.osType"
              :color="systemInfo.osType === 'macOS' ? 'purple' : 'blue'"
              variant="soft"
              size="sm"
            />
            <UBadge
              v-if="!systemInfo"
              label="加载中..."
              color="neutral"
              variant="soft"
              size="sm"
            />
          </div>

          <div class="flex items-center gap-4">
            <div class="flex items-center gap-2 text-sm">
              <span
                class="w-2.5 h-2.5 rounded-full"
                :class="gatewayOnline ? 'bg-green-500' : 'bg-red-500'"
              />
              <span class="text-gray-500 dark:text-gray-400">
                Gateway {{ gatewayOnline ? '在线' : '离线' }}
                <span v-if="gatewayPort" class="text-gray-400">(:{{ gatewayPort }})</span>
              </span>
            </div>

            <UButton
              color="warning"
              variant="soft"
              icon="i-heroicons-arrow-path"
              size="sm"
              :loading="restarting"
              @click="showRestartModal = true"
            >
              重启 Gateway
            </UButton>

            <UButton
              to="/promo"
              color="primary"
              variant="soft"
              icon="i-heroicons-megaphone"
              size="sm"
            >
              宣传页
            </UButton>

            <UButton
              color="neutral"
              variant="ghost"
              icon="i-heroicons-arrow-right-on-rectangle"
              size="sm"
              @click="logout"
            />
          </div>
        </div>
      </header>

      <div class="flex flex-1 overflow-hidden">
        <aside class="w-52 shrink-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 pt-4 flex flex-col gap-1 px-3">
          <p class="text-xs text-gray-400 uppercase font-semibold px-2 mb-1">配置管理</p>
          <UButton
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :icon="item.icon"
            :label="item.label"
            variant="ghost"
            color="neutral"
            class="justify-start w-full"
            :class="$route.path === item.to ? 'bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400' : ''"
            size="sm"
          />

          <div v-if="scanResult" class="mt-4">
            <p class="text-xs text-gray-400 uppercase font-semibold px-2 mb-1">目录扫描</p>
            <div class="px-2 text-xs text-gray-500 dark:text-gray-400 space-y-0.5">
              <div v-if="scanResult.hasAgentsDir" class="flex items-center gap-1">
                <UIcon name="i-heroicons-folder" class="w-3.5 h-3.5 text-yellow-500" />
                <span>agents/ ({{ scanResult.agents.length }})</span>
              </div>
              <div v-for="ws in scanResult.workspaces" :key="ws" class="flex items-center gap-1">
                <UIcon name="i-heroicons-rectangle-stack" class="w-3.5 h-3.5 text-blue-500" />
                <span class="truncate">{{ ws }}/</span>
              </div>
            </div>
          </div>
        </aside>

        <main class="flex-1 overflow-auto p-8">
          <slot />
        </main>
      </div>
    </div>

    <UModal v-model:open="showRestartModal">
      <template #content>
        <div class="p-6 space-y-4">
          <div class="flex items-center gap-3">
            <UIcon name="i-heroicons-exclamation-triangle" class="text-warning-500 w-6 h-6" />
            <h3 class="text-base font-semibold text-gray-900 dark:text-white">确认重启 Gateway？</h3>
          </div>
          <p class="text-sm text-gray-500">
            将执行 <code class="bg-gray-100 dark:bg-gray-800 px-1 rounded">openclaw gateway restart</code>，重启期间服务将短暂中断。
          </p>

          <div
            v-if="restartOutput"
            class="bg-gray-900 text-green-400 rounded-lg p-4 text-xs font-mono whitespace-pre-wrap max-h-48 overflow-auto"
          >{{ restartOutput }}</div>

          <div v-if="restartError" class="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-3 text-sm text-red-600 dark:text-red-400">
            {{ restartError }}
          </div>

          <div v-if="restartDone" class="flex items-center gap-2 text-sm font-medium" :class="restartSuccess ? 'text-green-600' : 'text-red-600'">
            <UIcon :name="restartSuccess ? 'i-heroicons-check-circle' : 'i-heroicons-x-circle'" class="w-5 h-5" />
            {{ restartSuccess ? '重启成功' : '重启失败' }}
          </div>

          <div class="flex justify-end gap-3 pt-2">
            <UButton color="neutral" variant="ghost" @click="closeRestartModal">取消</UButton>
            <UButton
              v-if="!restartDone"
              color="warning"
              :loading="restarting"
              icon="i-heroicons-arrow-path"
              @click="doRestart"
            >
              确认重启
            </UButton>
            <UButton v-else color="neutral" @click="closeRestartModal">关闭</UButton>
          </div>
        </div>
      </template>
    </UModal>
  </UApp>
</template>

<script setup lang="ts">
import { apiGet, apiPost } from '~/composables/useApi'

interface SystemInfo {
  osType: string
  systemName?: string
  openclawDir: string
  openclawDirExists: boolean
  configFileExists: boolean
}

interface ScanResult {
  openclawDir: string
  hasAgentsDir: boolean
  hasDefaultWorkspace: boolean
  agents: string[]
  workspaces: string[]
}

interface ApiResponse<T> {
  success: boolean
  data: T
}

interface GatewayHealth {
  online: boolean
  host: string
  port: number | null
}

const route = useRoute()
const router = useRouter()

const systemInfo = ref<SystemInfo | null>(null)
const scanResult = ref<ScanResult | null>(null)
const gatewayOnline = ref(false)
const gatewayPort = ref<number | null>(null)

const showRestartModal = ref(false)
const restarting = ref(false)
const restartOutput = ref('')
const restartError = ref('')
const restartDone = ref(false)
const restartSuccess = ref(false)

const navItems = [
  { to: '/feishu', icon: 'i-heroicons-chat-bubble-left-right', label: '飞书配置' },
  { to: '/telegram', icon: 'i-simple-icons-telegram', label: 'Telegram 配置' },
  { to: '/agents', icon: 'i-heroicons-cpu-chip', label: 'Agents' },
  { to: '/workspace', icon: 'i-heroicons-rectangle-stack', label: 'Workspace' },
  { to: '/promo', icon: 'i-heroicons-megaphone', label: '宣传海报' },
]

useHead(() => ({
  title: systemInfo.value?.systemName?.trim() || 'OpenclawSet'
}))

async function loadSystemInfo() {
  try {
    const res = await apiGet<ApiResponse<SystemInfo>>('/api/system/info')
    systemInfo.value = res.data
  } catch { /* ignore */ }
}

async function loadScan() {
  try {
    const res = await apiGet<ApiResponse<ScanResult>>('/api/config/scan')
    scanResult.value = res.data
  } catch { /* ignore */ }
}

async function checkGatewayStatus() {
  try {
    const res = await apiGet<ApiResponse<GatewayHealth>>('/api/gateway/health')
    gatewayPort.value = res.data?.port ?? null
    gatewayOnline.value = Boolean(res.data?.online)
  } catch { /* ignore */ }
}

async function doRestart() {
  restarting.value = true
  restartOutput.value = ''
  restartError.value = ''
  restartDone.value = false
  try {
    const res = await apiPost<{ success: boolean; data: { stdout: string; stderr: string }; error?: string }>('/api/gateway/restart', {})
    restartOutput.value = [res.data?.stdout, res.data?.stderr].filter(Boolean).join('\n')
    restartSuccess.value = res.success
    restartDone.value = true
    if (res.success) {
      setTimeout(() => checkGatewayStatus(), 3000)
    } else {
      restartError.value = res.error ?? '未知错误'
    }
  } catch (e: unknown) {
    restartError.value = (e as Error)?.message ?? '请求失败'
    restartDone.value = true
    restartSuccess.value = false
  } finally {
    restarting.value = false
  }
}

function closeRestartModal() {
  showRestartModal.value = false
  restartDone.value = false
  restartOutput.value = ''
  restartError.value = ''
}

function logout() {
  localStorage.removeItem('openclaw_token')
  router.push('/login')
}

onMounted(async () => {
  await Promise.all([loadSystemInfo(), loadScan(), checkGatewayStatus()])
})
</script>
