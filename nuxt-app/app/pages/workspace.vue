<template>
  <div class="mx-auto max-w-7xl space-y-8">
    <div class="overflow-hidden rounded-[1.75rem] border border-emerald-500/20 bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.16),transparent_34%),linear-gradient(180deg,#0b1220_0%,#0f172a_100%)] p-6 shadow-[0_24px_60px_rgba(2,6,23,0.45)]">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div class="flex items-center gap-3">
            <UIcon name="i-heroicons-rectangle-stack" class="h-6 w-6 text-emerald-400" />
            <h1 class="text-2xl font-semibold text-white">Workspace 文档配置</h1>
          </div>
          <p class="mt-3 text-sm leading-6 text-slate-300">
            为每个工作区管理 Markdown 文档。每份文档都可以直接编辑内容，并从三种模板中选择一个起稿，再按页面指引补齐关键信息。
          </p>
        </div>

        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
            <p class="text-xs uppercase tracking-[0.2em] text-slate-400">工作区</p>
            <p class="mt-2 text-2xl font-semibold text-white">{{ workspaces.length }}</p>
          </div>
          <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
            <p class="text-xs uppercase tracking-[0.2em] text-slate-400">推荐文档</p>
            <p class="mt-2 text-2xl font-semibold text-emerald-400">7</p>
          </div>
          <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
            <p class="text-xs uppercase tracking-[0.2em] text-slate-400">模板数量</p>
            <p class="mt-2 text-2xl font-semibold text-emerald-400">3</p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center py-16">
      <UIcon name="i-heroicons-arrow-path" class="h-8 w-8 animate-spin text-emerald-400" />
    </div>

    <div v-else class="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside class="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <div class="rounded-[1.5rem] border border-white/10 bg-slate-900 p-4 shadow-[0_20px_50px_rgba(15,23,42,0.32)]">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-semibold text-white">工作区列表</h2>
              <p class="text-xs text-slate-400">先选工作区，再在右侧顶部切换对应文档。</p>
            </div>
            <UBadge color="success" variant="soft" :label="`${workspaces.length} 个`" />
          </div>

          <div class="mt-4 space-y-3">
            <button
              v-for="workspace in workspaces"
              :key="workspace.name"
              type="button"
              class="w-full cursor-pointer rounded-2xl border px-4 py-3 text-left transition-colors duration-200"
              :class="selectedWorkspaceName === workspace.name
                ? 'border-emerald-400/40 bg-emerald-500/10'
                : 'border-white/8 bg-white/4 hover:border-white/15 hover:bg-white/8'"
              @click="selectWorkspace(workspace.name)"
            >
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <p class="font-medium text-white">{{ workspace.name }}</p>
                    <UBadge
                      v-if="workspace.name === 'workspace'"
                      color="success"
                      variant="soft"
                      label="默认"
                      size="xs"
                    />
                  </div>
                  <p class="mt-1 text-xs text-slate-400">{{ workspace.path }}</p>
                </div>
                <UIcon
                  name="i-heroicons-chevron-right"
                  class="mt-0.5 h-4 w-4 shrink-0"
                  :class="selectedWorkspaceName === workspace.name ? 'text-emerald-400' : 'text-slate-600'"
                />
              </div>

              <div class="mt-3 flex items-center justify-between text-xs text-slate-400">
                <span>{{ workspace.docs.length }} 个文档</span>
                <span class="text-emerald-300">{{ workspace.agentName || '未绑定 Agent' }}</span>
              </div>
            </button>
          </div>
        </div>
      </aside>

      <section class="space-y-4">
        <div
          v-if="selectedWorkspace && selectedDocSummary"
          class="rounded-[1.5rem] border border-white/10 bg-slate-900 p-5 shadow-[0_24px_60px_rgba(15,23,42,0.32)]"
        >
          <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-xl font-semibold text-white">{{ selectedDocSummary.name }}</h2>
                <UBadge color="neutral" variant="outline" :label="selectedWorkspace.name" />
                <UBadge
                  :color="selectedDocExists ? 'success' : 'warning'"
                  variant="soft"
                  :label="selectedDocExists ? '已存在' : '新建中'"
                />
              </div>
              <p class="mt-2 text-sm leading-6 text-slate-300">{{ docGuide.summary }}</p>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <div class="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
                {{ selectedWorkspace.agentName || '未绑定 Agent' }}
              </div>
              <UButton color="success" icon="i-heroicons-check" :loading="saving" @click="saveDoc">
                保存文档
              </UButton>
            </div>
          </div>

          <div class="mt-6 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h3 class="font-semibold text-white">文档清单</h3>
                <p class="text-xs text-slate-400">横向切换当前工作区文档，编辑区保持不跳层。</p>
              </div>
              <UBadge color="success" variant="soft" :label="selectedWorkspace.name" />
            </div>

            <div class="mt-4 flex gap-3 overflow-x-auto pb-1">
              <button
                v-for="doc in selectedWorkspace.docs"
                :key="doc.name"
                type="button"
                class="min-w-[220px] shrink-0 cursor-pointer rounded-xl border px-3 py-3 text-left transition-colors duration-200"
                :class="selectedFileName === doc.name
                  ? 'border-emerald-400/40 bg-emerald-500/10'
                  : 'border-white/8 bg-white/4 hover:border-white/15 hover:bg-white/8'"
                @click="selectDoc(doc.name)"
              >
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <p class="text-sm font-medium text-white">{{ doc.name }}</p>
                      <UBadge
                        :color="doc.exists ? 'success' : 'warning'"
                        variant="soft"
                        :label="doc.exists ? '已存在' : '待创建'"
                        size="xs"
                      />
                    </div>
                    <p class="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">{{ doc.summary }}</p>
                  </div>
                </div>
                <div class="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{{ doc.lineCount }} 行</span>
                  <span>{{ doc.updatedAt ? '已更新' : '未创建' }}</span>
                </div>
              </button>
            </div>
          </div>

          <div v-if="docLoading" class="flex justify-center py-16">
            <UIcon name="i-heroicons-arrow-path" class="h-8 w-8 animate-spin text-emerald-400" />
          </div>

          <div v-else class="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_300px]">
            <div class="space-y-4">
              <div>
                <div class="mb-3 flex items-center justify-between">
                  <div>
                    <h3 class="font-semibold text-white">模板选择</h3>
                    <p class="text-xs text-slate-400">选择一种模板作为起稿结构，再按右侧指引完善内容。</p>
                  </div>
                  <UBadge color="success" variant="soft" :label="currentTemplateLabel" />
                </div>

                <div class="grid gap-3 md:grid-cols-3">
                  <div
                    v-for="template in templates"
                    :key="template.id"
                    class="cursor-pointer rounded-2xl border p-4 text-left transition-colors duration-200"
                    :class="selectedTemplateId === template.id
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : 'border-white/8 bg-white/4 hover:border-white/15 hover:bg-white/8'"
                    @click="selectedTemplateId = template.id"
                  >
                    <div class="flex items-center justify-between">
                      <p class="font-medium text-white">{{ template.label }}</p>
                      <UIcon
                        name="i-heroicons-swatch"
                        class="h-4 w-4"
                        :class="selectedTemplateId === template.id ? 'text-emerald-400' : 'text-slate-600'"
                      />
                    </div>
                    <p class="mt-2 text-xs leading-5 text-slate-400">{{ template.description }}</p>
                    <UButton color="success" variant="soft" size="xs" class="mt-4" @click.stop="applyTemplate(template.id)">
                      应用模板
                    </UButton>
                  </div>
                </div>
              </div>

              <div class="rounded-2xl border border-white/10 bg-slate-950">
                <div class="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div>
                    <h3 class="font-semibold text-white">文档内容</h3>
                    <p class="text-xs text-slate-400">支持直接编辑 Markdown 内容。</p>
                  </div>
                  <div class="text-xs text-emerald-300">
                    {{ editorStats }}
                  </div>
                </div>

                <div class="p-4">
                  <textarea
                    v-model="editorContent"
                    class="min-h-[620px] w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-4 font-mono text-sm leading-6 text-white outline-none transition-colors duration-200 focus:border-emerald-400/40 focus:bg-slate-950"
                    spellcheck="false"
                    placeholder="选择模板后开始填写 Markdown 内容"
                  />
                </div>
              </div>
            </div>

            <div class="space-y-4">
              <div class="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
                <p class="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">填写指引</p>
                <h3 class="mt-2 font-semibold text-white">{{ docGuide.title }}</h3>
                <p class="mt-2 text-sm leading-6 text-slate-300">{{ docGuide.summary }}</p>
              </div>

              <div class="rounded-2xl border border-white/10 bg-slate-950 p-4">
                <h3 class="font-semibold text-white">建议先回答的问题</h3>
                <ul class="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                  <li v-for="prompt in docGuide.prompts" :key="prompt" class="rounded-xl border border-white/8 bg-white/4 px-3 py-2">
                    {{ prompt }}
                  </li>
                </ul>
              </div>

              <div class="rounded-2xl border border-white/10 bg-slate-950 p-4">
                <h3 class="font-semibold text-white">填写建议</h3>
                <ul class="mt-3 space-y-2 text-sm leading-6 text-slate-300">
                  <li v-for="tip in docGuide.tips" :key="tip" class="flex gap-2">
                    <UIcon name="i-heroicons-check-circle" class="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{{ tip }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { apiGet, apiPost } from '~/composables/useApi'

interface WorkspaceDocSummary {
  name: string
  title: string
  summary: string
  exists: boolean
  bytes: number
  updatedAt: string | null
  lineCount: number
}

interface WorkspaceItem {
  name: string
  path: string
  agentId: string | null
  agentName: string | null
  docs: WorkspaceDocSummary[]
}

interface TemplateOption {
  id: 'quick' | 'standard' | 'deep'
  label: string
  description: string
  content: string
}

interface DocGuide {
  title: string
  summary: string
  prompts: string[]
  tips: string[]
}

interface ApiResponse<T> {
  success: boolean
  data: T
}

const loading = ref(true)
const docLoading = ref(false)
const saving = ref(false)
const workspaces = ref<WorkspaceItem[]>([])
const selectedWorkspaceName = ref('')
const selectedFileName = ref('')
const editorContent = ref('')
const selectedTemplateId = ref<'quick' | 'standard' | 'deep'>('standard')
const templates = ref<TemplateOption[]>([])
const lastLoadedContent = ref('')
const docGuide = ref<DocGuide>({
  title: '',
  summary: '',
  prompts: [],
  tips: [],
})
const selectedDocExists = ref(false)
const toast = useToast()

const selectedWorkspace = computed(() => workspaces.value.find(item => item.name === selectedWorkspaceName.value) ?? null)
const selectedDocSummary = computed(() => selectedWorkspace.value?.docs.find(doc => doc.name === selectedFileName.value) ?? null)
const currentTemplateLabel = computed(() => templates.value.find(item => item.id === selectedTemplateId.value)?.label ?? '未选择模板')
const editorStats = computed(() => {
  const chars = editorContent.value.length
  const lines = editorContent.value ? editorContent.value.split(/\r?\n/).length : 0
  return `${chars} 字符 / ${lines} 行`
})
const isDirty = computed(() => editorContent.value !== lastLoadedContent.value)

async function loadWorkspaces() {
  loading.value = true
  try {
    const res = await apiGet<ApiResponse<{ openclawDir: string; workspaces: WorkspaceItem[] }>>('/api/workspaces/docs')
    workspaces.value = res.data?.workspaces ?? []

    if (workspaces.value.length > 0) {
      selectedWorkspaceName.value = workspaces.value[0].name
      selectedFileName.value = workspaces.value[0].docs[0]?.name ?? ''
      if (selectedFileName.value) {
        await loadDoc()
      }
    }
  } finally {
    loading.value = false
  }
}

async function loadDoc() {
  if (!selectedWorkspaceName.value || !selectedFileName.value) return

  docLoading.value = true
  try {
    const res = await apiGet<ApiResponse<{
      content: string
      exists: boolean
      guide: DocGuide
      selectedTemplate: 'quick' | 'standard' | 'deep'
      templates: TemplateOption[]
    }>>(`/api/workspaces/doc?workspace=${encodeURIComponent(selectedWorkspaceName.value)}&file=${encodeURIComponent(selectedFileName.value)}`)

    editorContent.value = res.data?.content ?? ''
    lastLoadedContent.value = editorContent.value
    docGuide.value = res.data?.guide ?? docGuide.value
    templates.value = res.data?.templates ?? []
    selectedTemplateId.value = res.data?.selectedTemplate ?? 'standard'
    selectedDocExists.value = Boolean(res.data?.exists)
  } finally {
    docLoading.value = false
  }
}

function confirmLoseChanges() {
  if (!import.meta.client) return true
  return window.confirm('当前文档有未保存修改，确定切换吗？')
}

async function selectWorkspace(name: string) {
  if (name === selectedWorkspaceName.value) return
  if (isDirty.value && !confirmLoseChanges()) return

  selectedWorkspaceName.value = name
  selectedFileName.value = workspaces.value.find(item => item.name === name)?.docs[0]?.name ?? ''
  await loadDoc()
}

async function selectDoc(name: string) {
  if (name === selectedFileName.value) return
  if (isDirty.value && !confirmLoseChanges()) return

  selectedFileName.value = name
  await loadDoc()
}

function applyTemplate(templateId: 'quick' | 'standard' | 'deep') {
  const template = templates.value.find(item => item.id === templateId)
  if (!template) return

  if (editorContent.value.trim() && import.meta.client) {
    const confirmed = window.confirm('应用模板会覆盖当前编辑内容，是否继续？')
    if (!confirmed) return
  }

  selectedTemplateId.value = templateId
  editorContent.value = template.content
}

async function saveDoc() {
  if (!selectedWorkspaceName.value || !selectedFileName.value) return

  saving.value = true
  try {
    await apiPost<ApiResponse<{ saved: boolean }>>('/api/workspaces/doc', {
      workspace: selectedWorkspaceName.value,
      file: selectedFileName.value,
      content: editorContent.value,
      templateId: selectedTemplateId.value,
    })

    const targetWorkspace = workspaces.value.find(item => item.name === selectedWorkspaceName.value)
    const targetDoc = targetWorkspace?.docs.find(doc => doc.name === selectedFileName.value)
    if (targetDoc) {
      targetDoc.exists = true
      targetDoc.bytes = editorContent.value.length
      targetDoc.lineCount = editorContent.value ? editorContent.value.split(/\r?\n/).length : 0
      targetDoc.updatedAt = new Date().toISOString()
    }
    lastLoadedContent.value = editorContent.value
    selectedDocExists.value = true

    toast.add({
      title: '保存成功',
      description: `${selectedFileName.value} 已写入 ${selectedWorkspaceName.value}`,
      color: 'success',
    })
  } catch (error: unknown) {
    const err = error as { data?: { message?: string }, message?: string }
    toast.add({
      title: '保存失败',
      description: err?.data?.message ?? err?.message ?? '请求失败',
      color: 'error',
    })
  } finally {
    saving.value = false
  }
}

onMounted(loadWorkspaces)
</script>
