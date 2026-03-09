<template>
  <div class="promo-grid relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-gray-200/80 bg-[radial-gradient(circle_at_top,#eff6ff,transparent_32%),linear-gradient(180deg,#ffffff_0%,#f8fafc_58%,#eef2ff_100%)] px-5 py-6 sm:px-8 sm:py-8">
    <div class="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(circle_at_top,rgba(14,165,233,0.16),transparent_58%)]" />

    <section class="relative grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_420px] lg:items-start">
      <div class="space-y-6">
        <div class="flex flex-wrap items-center gap-3">
          <UBadge color="primary" variant="soft" label="Promo Kit" />
          <span class="rounded-full border border-sky-200 bg-white/85 px-3 py-1 text-xs font-semibold tracking-[0.24em] text-sky-700 uppercase">
            OpenClawSet
          </span>
        </div>

        <div class="max-w-3xl space-y-4">
          <h1 class="font-brand-display text-4xl leading-none text-slate-950 sm:text-5xl lg:text-6xl">
            把 OpenClaw 后台
            <span class="block text-sky-700">做成一页能讲清楚的产品素材。</span>
          </h1>
          <p class="max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            这一页不是单纯下载区。它同时承担展示、讲解和导出三种用途，适合直接给同事、客户或群内做产品介绍。
          </p>
        </div>

        <div class="grid gap-3 sm:grid-cols-3">
          <div
            v-for="metric in summaryMetrics"
            :key="metric.label"
            class="rounded-[1.4rem] border border-white/80 bg-white/80 p-4 shadow-[0_18px_45px_rgba(15,23,42,0.08)] backdrop-blur"
          >
            <p class="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">{{ metric.label }}</p>
            <p class="mt-3 text-2xl font-semibold text-slate-950">{{ metric.value }}</p>
            <p class="mt-2 text-sm leading-6 text-slate-600">{{ metric.description }}</p>
          </div>
        </div>

        <div class="flex flex-wrap gap-3">
          <UButton color="primary" icon="i-heroicons-arrow-down-tray" :loading="downloadingAll" @click="downloadAll">
            一键下载三张
          </UButton>
          <UButton color="neutral" variant="soft" icon="i-heroicons-photo" @click="scrollToPosters">
            查看海报
          </UButton>
        </div>
      </div>

      <aside class="rounded-[1.75rem] border border-slate-200/80 bg-slate-950 p-5 text-white shadow-[0_24px_60px_rgba(15,23,42,0.25)]">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs uppercase tracking-[0.22em] text-sky-200/80">Narrative</p>
            <h2 class="mt-2 text-2xl font-semibold">这一套素材讲什么</h2>
          </div>
          <div class="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
            3 posters
          </div>
        </div>

        <div class="mt-6 space-y-4">
          <div
            v-for="story in storyBlocks"
            :key="story.title"
            class="rounded-[1.25rem] border border-white/10 bg-white/5 p-4"
          >
            <p class="text-xs uppercase tracking-[0.18em] text-sky-200/70">{{ story.kicker }}</p>
            <h3 class="mt-2 text-lg font-semibold">{{ story.title }}</h3>
            <p class="mt-2 text-sm leading-6 text-white/72">{{ story.body }}</p>
          </div>
        </div>

        <div class="mt-6 rounded-[1.25rem] border border-emerald-400/20 bg-emerald-400/10 p-4">
          <p class="text-xs uppercase tracking-[0.2em] text-emerald-200/80">Recommended use</p>
          <p class="mt-2 text-sm leading-6 text-white/82">
            先把页面发出去做预览，再按场景下载单张 PNG。这样既能保留讲解上下文，也能快速输出单独物料。
          </p>
        </div>
      </aside>
    </section>

    <section class="relative mt-10 space-y-4" ref="posterSection">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.26em] text-slate-400">Poster board</p>
          <h2 class="mt-2 font-brand-display text-3xl text-slate-950">三张海报，三段产品价值</h2>
          <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            每张海报都单独强化一个核心卖点，但页面整体仍然保持统一品牌语气和节奏。
          </p>
        </div>
        <div class="rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs text-slate-500 shadow-sm">
          建议在手机预览后再导出 PNG
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-3">
        <section
          v-for="poster in posters"
          :key="poster.id"
          class="group space-y-4 rounded-[1.75rem] border border-white/70 bg-white/70 p-4 shadow-[0_16px_40px_rgba(15,23,42,0.08)] backdrop-blur transition-colors duration-200 hover:border-slate-300"
        >
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">{{ poster.kicker }}</p>
              <h3 class="mt-1 text-lg font-semibold text-slate-950">{{ poster.downloadTitle }}</h3>
            </div>
            <span class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
              {{ poster.badge }}
            </span>
          </div>

          <div class="rounded-[1.6rem] border border-slate-200/70 bg-slate-100/70 p-3">
            <div
              :ref="(el) => setPosterRef(poster.id, el)"
              class="poster-shell mx-auto w-full max-w-[390px] overflow-hidden rounded-[1.75rem]"
              :style="posterStyle(poster)"
            >
              <div class="relative min-h-[780px] px-6 py-6 text-white">
                <div class="absolute inset-0 opacity-50" :style="posterOverlay(poster)" />
                <div class="absolute -right-14 top-20 h-44 w-44 rounded-full bg-white/12 blur-3xl" />
                <div class="absolute -left-12 bottom-24 h-36 w-36 rounded-full bg-black/15 blur-3xl" />

                <div class="relative z-10 flex min-h-[748px] flex-col">
                  <div class="flex items-center justify-between gap-3">
                    <div class="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.24em]">
                      OPENCLAWSET
                    </div>
                    <div class="rounded-full border border-white/10 bg-black/10 px-3 py-1 text-[11px] font-medium text-white/80">
                      {{ poster.kicker }}
                    </div>
                  </div>

                  <div class="mt-8 space-y-5">
                    <div class="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] text-white/75">
                      {{ poster.eyebrow }}
                    </div>
                    <div>
                      <h2 class="whitespace-pre-line text-[2.2rem] font-black leading-[1.02] tracking-tight">
                        {{ poster.title }}
                      </h2>
                      <p class="mt-4 max-w-[17rem] text-sm leading-6 text-white/82">
                        {{ poster.subtitle }}
                      </p>
                    </div>
                  </div>

                  <div class="mt-7 grid auto-rows-fr gap-3">
                    <div
                      v-for="point in poster.points"
                      :key="point"
                      class="flex min-h-[88px] items-start rounded-[1.35rem] border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm"
                    >
                      <div class="flex items-start gap-3">
                        <div class="mt-1 h-2.5 w-2.5 rounded-full" :style="{ background: poster.dot }" />
                        <p class="text-sm leading-6 text-white/92">{{ point }}</p>
                      </div>
                    </div>
                  </div>

                  <div class="mt-auto space-y-4 pt-5">
                    <div class="grid grid-cols-2 gap-3">
                      <div class="min-h-[96px] rounded-[1.3rem] border border-white/15 bg-black/15 p-4 backdrop-blur-sm">
                        <p class="text-[11px] uppercase tracking-[0.2em] text-white/55">核心标签</p>
                        <p class="mt-3 text-lg font-semibold leading-6">{{ poster.statLabel }}</p>
                      </div>
                      <div class="min-h-[96px] rounded-[1.3rem] border border-white/15 bg-black/15 p-4 backdrop-blur-sm">
                        <p class="text-[11px] uppercase tracking-[0.2em] text-white/55">适用场景</p>
                        <p class="mt-3 text-lg font-semibold leading-6">{{ poster.statValue }}</p>
                      </div>
                    </div>

                    <div class="rounded-[1.4rem] border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-md">
                      <p class="text-xs uppercase tracking-[0.18em] text-white/60">一句话亮点</p>
                      <p class="mt-3 text-sm font-semibold leading-6 text-white">
                        {{ poster.footer }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="grid gap-3 rounded-[1.4rem] border border-slate-200 bg-slate-50/80 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div>
              <p class="text-sm font-semibold text-slate-950">{{ poster.downloadTitle }}</p>
              <p class="mt-1 text-sm leading-6 text-slate-600">{{ poster.downloadHint }}</p>
            </div>
            <UButton
              color="neutral"
              variant="soft"
              icon="i-heroicons-arrow-down-tray"
              :loading="downloadingId === poster.id"
              @click="downloadPoster(poster.id)"
            >
              下载 PNG
            </UButton>
          </div>
        </section>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { toPng } from 'html-to-image'

interface Poster {
  id: string
  kicker: string
  eyebrow: string
  title: string
  subtitle: string
  points: string[]
  statLabel: string
  statValue: string
  footer: string
  badge: string
  downloadTitle: string
  downloadHint: string
  background: string
  overlay: string
  dot: string
}

definePageMeta({
  title: '宣传页',
})

useSeoMeta({
  title: 'OpenClawSet 宣传页',
  description: '展示并导出 OpenClawSet 的三张宣传海报，用于讲解飞书配置、Agent 管理与 Workspace 控制台。',
})

const summaryMetrics = [
  { label: '输出内容', value: '3 张 PNG', description: '直接下载、适合转发、适合继续做二次排版。' },
  { label: '讲解主线', value: '配置 / Agent / 运维', description: '三张图分别对应后台最核心的三段价值。' },
  { label: '预览方式', value: '移动端优先', description: '卡片比例按手机海报预览优化，页面端也可直接演示。' },
]

const storyBlocks = [
  { kicker: '01', title: '先讲配置聚合', body: '把飞书 Bot 账号、域名、访问策略和性能参数集中到一个后台，强调“从分散配置到统一管理”。' },
  { kicker: '02', title: '再讲 Agent 操作门槛', body: '创建 Agent、选择模型、绑定工作目录和 Bot 关系都在页面可视化完成，减少命令行心智负担。' },
  { kicker: '03', title: '最后讲运维可见性', body: '目录扫描、端口状态和 Gateway 重启能力放进统一面板，适合把“可控性”作为收口。' },
]

const posters: Poster[] = [
  {
    id: 'bot-config',
    kicker: 'Poster 01',
    eyebrow: '飞书机器人配置',
    title: '机器人配置\n一屏完成',
    subtitle: '多 Bot、连接模式、访问策略与性能开关，统一收进一个后台。',
    points: [
      '集中维护 Bot 账号、App ID、Secret 与域名',
      '私聊策略、群组白名单、默认账号可视化配置',
      '流式输出、打字提示、消息分块一键开关'
    ],
    statLabel: '多账号管理',
    statValue: '飞书接入',
    footer: '把分散配置收回到同一套控制台。',
    badge: 'BOT OPS',
    downloadTitle: '海报一 · 机器人配置',
    downloadHint: '适合介绍飞书 Bot 接入、权限控制与全局参数收口。',
    background: 'linear-gradient(180deg, #0f3b7a 0%, #0a6cff 42%, #6fc7ff 100%)',
    overlay: 'radial-gradient(circle at 20% 10%, rgba(255,255,255,0.32), transparent 30%), radial-gradient(circle at 85% 30%, rgba(255,255,255,0.18), transparent 22%), linear-gradient(180deg, rgba(255,255,255,0.05), rgba(0,0,0,0.1))',
    dot: '#a7f3d0'
  },
  {
    id: 'agent-config',
    kicker: 'Poster 02',
    eyebrow: '智能体配置',
    title: '智能体配置\n创建更简单',
    subtitle: 'Agent 创建、默认模型、工作目录与绑定关系，全部可视化管理。',
    points: [
      '查看 Agent 列表与默认模型，关键参数一眼可读',
      '快速填写 ID、名称、Workspace 与模型完成创建',
      'Bot 与 Agent 绑定关系同步展示，协作更清晰'
    ],
    statLabel: 'Agent 创建',
    statValue: '模型绑定',
    footer: '把复杂初始化流程压缩成后台操作。',
    badge: 'AGENT LAB',
    downloadTitle: '海报二 · 智能体配置',
    downloadHint: '适合介绍 Agent 管理、模型选择和默认配置流程。',
    background: 'linear-gradient(180deg, #1f1635 0%, #5b2cbf 45%, #ff7e5f 100%)',
    overlay: 'radial-gradient(circle at 15% 20%, rgba(255,255,255,0.16), transparent 28%), radial-gradient(circle at 80% 18%, rgba(255,126,95,0.35), transparent 24%), linear-gradient(180deg, rgba(255,255,255,0.04), rgba(0,0,0,0.16))',
    dot: '#fcd34d'
  },
  {
    id: 'workspace-control',
    kicker: 'Poster 03',
    eyebrow: '工作空间与控制台',
    title: '目录清晰可见\n状态实时可控',
    subtitle: '从 workspace 扫描到 Gateway 在线状态，把配置、运行与排查放在一个入口。',
    points: [
      '自动识别工作空间目录与默认绑定关系',
      '顶部实时显示 Gateway 在线状态与端口信息',
      '支持控制台内直接重启 Gateway，运维更集中'
    ],
    statLabel: 'Workspace',
    statValue: 'Gateway',
    footer: '让 OpenClaw 运维有一个统一面板。',
    badge: 'OPS VIEW',
    downloadTitle: '海报三 · 工作空间与控制台',
    downloadHint: '适合介绍目录扫描、状态监控和控制台运维入口。',
    background: 'linear-gradient(180deg, #0b1f1b 0%, #0f766e 46%, #83e8d0 100%)',
    overlay: 'radial-gradient(circle at 18% 14%, rgba(255,255,255,0.2), transparent 28%), radial-gradient(circle at 78% 22%, rgba(134,239,172,0.22), transparent 26%), linear-gradient(180deg, rgba(255,255,255,0.03), rgba(0,0,0,0.18))',
    dot: '#86efac'
  }
]

const posterRefs = ref<Record<string, HTMLElement | null>>({})
const posterSection = ref<HTMLElement | null>(null)
const downloadingId = ref<string | null>(null)
const downloadingAll = ref(false)

function setPosterRef(id: string, el: Element | null) {
  posterRefs.value[id] = el as HTMLElement | null
}

function posterStyle(poster: Poster) {
  return { background: poster.background }
}

function posterOverlay(poster: Poster) {
  return { background: poster.overlay }
}

function scrollToPosters() {
  posterSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function saveAsPng(id: string) {
  const node = posterRefs.value[id]
  if (!node || !import.meta.client) {
    return
  }

  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#ffffff'
  })

  const link = document.createElement('a')
  link.download = `openclawset-${id}.png`
  link.href = dataUrl
  link.click()
}

async function downloadPoster(id: string) {
  try {
    downloadingId.value = id
    await saveAsPng(id)
  } finally {
    downloadingId.value = null
  }
}

async function downloadAll() {
  try {
    downloadingAll.value = true
    for (const poster of posters) {
      await saveAsPng(poster.id)
      await new Promise(resolve => setTimeout(resolve, 180))
    }
  } finally {
    downloadingAll.value = false
  }
}
</script>
