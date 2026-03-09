import fs from 'fs'
import path from 'path'

export interface WorkspaceDocGuide {
  title: string
  summary: string
  prompts: string[]
  tips: string[]
}

export interface WorkspaceDocTemplate {
  id: 'quick' | 'standard' | 'deep'
  label: string
  description: string
  content: string
}

interface DocDefinition extends WorkspaceDocGuide {
  filename: string
  templateIntro: string
  outline: string[]
}

const DOC_DEFINITIONS: DocDefinition[] = [
  {
    filename: 'AGENTS.md',
    title: 'Agent 协作说明',
    summary: '定义这个工作区内 Agent 的职责、边界、交付方式和禁止事项。',
    prompts: ['这个工作区主要解决什么问题？', 'Agent 应该优先做什么，避免做什么？', '产出结果希望用什么格式返回？'],
    tips: ['优先写清楚目标、边界和验收标准。', '避免把环境信息写成口号，写成明确动作。'],
    templateIntro: '用于约束 Agent 在当前工作区内的行为方式。',
    outline: ['角色定位', '首要目标', '工作边界', '输出要求', '禁止事项']
  },
  {
    filename: 'BOOTSTRAP.md',
    title: '启动指引',
    summary: '告诉执行者进入工作区后第一步该看什么、做什么、检查什么。',
    prompts: ['首次进入工作区最先执行哪几步？', '有哪些依赖、命令或入口必须先确认？', '什么情况下应该停止并回报？'],
    tips: ['按顺序写，适合新人直接照着走。', '把必须先做的命令和检查项列在最前。'],
    templateIntro: '用于描述进入工作区后的初始化流程。',
    outline: ['进入前检查', '初始化步骤', '常用命令', '风险提示', '完成标准']
  },
  {
    filename: 'HEARTBEAT.md',
    title: '运行节奏',
    summary: '记录工作区的常规巡检、状态更新频率和异常处理节奏。',
    prompts: ['这个工作区需要多久同步一次状态？', '出现异常时先看什么指标？', '哪些变化必须主动上报？'],
    tips: ['适合写例行检查清单和日报节奏。', '异常处理建议写成“发现 -> 判断 -> 反馈”格式。'],
    templateIntro: '用于定义工作区的日常运行和回报节奏。',
    outline: ['例行检查', '状态回报', '异常信号', '升级条件', '记录习惯']
  },
  {
    filename: 'IDENTITY.md',
    title: '身份设定',
    summary: '定义当前工作区对应角色的人设、能力范围和沟通语气。',
    prompts: ['这个工作区代表谁在工作？', '擅长领域和不擅长领域分别是什么？', '对外沟通应该保持什么风格？'],
    tips: ['适合写角色画像，不要和任务清单混在一起。', '用简洁短句描述身份和能力更稳定。'],
    templateIntro: '用于给工作区建立稳定一致的角色设定。',
    outline: ['身份定位', '擅长领域', '不负责内容', '沟通风格', '协作偏好']
  },
  {
    filename: 'SOUL.md',
    title: '价值观与原则',
    summary: '明确这个工作区做判断时的原则、偏好和长期一致性标准。',
    prompts: ['这个角色做决策时最看重什么？', '哪些价值观不能妥协？', '出现取舍时优先级是什么？'],
    tips: ['用“原则 + 原因”写法比空泛表述更有效。', '最好控制在 5 条以内，避免过长。'],
    templateIntro: '用于定义长期稳定的判断原则。',
    outline: ['核心原则', '优先级排序', '典型取舍', '质量标准', '不接受的结果']
  },
  {
    filename: 'TOOLS.md',
    title: '工具使用说明',
    summary: '说明这个工作区允许使用哪些工具、什么情况下使用、什么时候停手。',
    prompts: ['当前工作区常用哪些命令或工具？', '哪些操作需要特别谨慎？', '有哪些工具组合是推荐流程？'],
    tips: ['把高风险命令单独标出来。', '建议写清“默认用什么，例外时再用什么”。'],
    templateIntro: '用于管理工具权限和推荐使用方式。',
    outline: ['默认工具', '推荐流程', '高风险操作', '授权边界', '排查顺序']
  },
  {
    filename: 'USER.md',
    title: '用户协作说明',
    summary: '定义工作区服务对象、输入预期、输出风格以及需要用户补充的信息。',
    prompts: ['这个工作区主要服务谁？', '用户通常会提供什么输入？', '哪些关键信息缺失时必须追问？'],
    tips: ['把需要用户提供的关键信息写成列表。', '输出形式建议给出固定模板。'],
    templateIntro: '用于明确如何与用户配合完成任务。',
    outline: ['服务对象', '典型输入', '必问信息', '输出格式', '协作节奏']
  }
]

const TEMPLATE_VARIANTS = [
  {
    id: 'quick' as const,
    label: '简版模板',
    description: '适合先快速搭骨架，留少量占位内容。'
  },
  {
    id: 'standard' as const,
    label: '标准模板',
    description: '适合日常使用，结构完整，方便直接填写。'
  },
  {
    id: 'deep' as const,
    label: '深入模板',
    description: '适合要求高、需要长期维护的工作区。'
  }
]

export function getWorkspaceDir(openclawDir: string, workspaceName: string) {
  return path.join(openclawDir, workspaceName)
}

export function getWorkspaceDocDefinition(filename: string) {
  return DOC_DEFINITIONS.find(doc => doc.filename === filename)
}

export function listWorkspaceDocs(workspaceDir: string) {
  const recommended = DOC_DEFINITIONS.map((definition) => {
    const filePath = path.join(workspaceDir, definition.filename)
    const exists = fs.existsSync(filePath)
    const stat = exists ? fs.statSync(filePath) : null
    const content = exists ? fs.readFileSync(filePath, 'utf-8') : ''

    return {
      name: definition.filename,
      title: definition.title,
      summary: definition.summary,
      exists,
      bytes: stat?.size ?? 0,
      updatedAt: stat?.mtime.toISOString() ?? null,
      lineCount: content ? content.split(/\r?\n/).length : 0,
    }
  })

  const extras = fs.existsSync(workspaceDir)
    ? fs.readdirSync(workspaceDir, { withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.endsWith('.md') && !DOC_DEFINITIONS.some(doc => doc.filename === entry.name))
      .map((entry) => {
        const filePath = path.join(workspaceDir, entry.name)
        const stat = fs.statSync(filePath)
        const content = fs.readFileSync(filePath, 'utf-8')
        return {
          name: entry.name,
          title: entry.name.replace(/\.md$/i, ''),
          summary: '自定义 Markdown 文档',
          exists: true,
          bytes: stat.size,
          updatedAt: stat.mtime.toISOString(),
          lineCount: content.split(/\r?\n/).length,
        }
      })
    : []

  return [...recommended, ...extras]
}

export function sanitizeDocFilename(filename: string) {
  if (typeof filename !== 'string') return ''
  const trimmed = filename.trim()
  if (!trimmed.endsWith('.md')) return ''
  if (trimmed.includes('/') || trimmed.includes('\\')) return ''
  return path.basename(trimmed)
}

export function buildWorkspaceDocTemplates(filename: string, workspaceName: string, agentName?: string | null): WorkspaceDocTemplate[] {
  const definition = getWorkspaceDocDefinition(filename) ?? {
    filename,
    title: filename.replace(/\.md$/i, ''),
    summary: '自定义工作区文档',
    prompts: ['这份文档准备解决什么问题？', '希望谁来维护它？', '应该输出成什么结构？'],
    tips: ['先写目的，再写结构。', '内容尽量保持明确可执行。'],
    templateIntro: '用于沉淀当前工作区的重要说明。',
    outline: ['背景', '目标', '内容', '注意事项', '维护方式']
  }

  const roleLine = agentName ? `- 关联 Agent：${agentName}` : '- 关联 Agent：待绑定或按工作区默认处理'
  const quickContent = [
    `# ${definition.title}`,
    '',
    `> 工作区：${workspaceName}`,
    roleLine,
    '',
    definition.templateIntro,
    '',
    '## 关键说明',
    '- [填写核心目标]',
    '- [填写最重要的边界或约束]',
    '- [填写输出要求]',
    '',
    '## 补充备注',
    '- [可选补充]'
  ].join('\n')

  const standardContent = [
    `# ${definition.title}`,
    '',
    `> 工作区：${workspaceName}`,
    roleLine,
    '',
    `## 文档目的`,
    `- ${definition.summary}`,
    '',
    ...definition.outline.flatMap(item => [`## ${item}`, '- [请填写]', '']),
    '## 协作提醒',
    '- [什么时候需要更新这份文档]',
    '- [谁来确认内容是否仍然有效]'
  ].join('\n')

  const deepContent = [
    `# ${definition.title}`,
    '',
    `> 工作区：${workspaceName}`,
    roleLine,
    '',
    '## 背景',
    '- [当前工作区背景]',
    '- [为什么需要这份文档]',
    '',
    ...definition.outline.flatMap(item => [`## ${item}`, '- 当前约定：', '- 示例：', '- 例外情况：', '']),
    '## 风险与边界',
    '- [高风险情况]',
    '- [必须升级处理的条件]',
    '',
    '## 维护机制',
    '- 更新频率：',
    '- 责任人：',
    '- 校验方式：'
  ].join('\n')

  return TEMPLATE_VARIANTS.map((variant) => ({
    ...variant,
    content: variant.id === 'quick'
      ? quickContent
      : variant.id === 'standard'
        ? standardContent
        : deepContent,
  }))
}

export function getWorkspaceDocGuide(filename: string): WorkspaceDocGuide {
  const definition = getWorkspaceDocDefinition(filename)
  if (definition) {
    return {
      title: definition.title,
      summary: definition.summary,
      prompts: definition.prompts,
      tips: definition.tips,
    }
  }

  return {
    title: filename.replace(/\.md$/i, ''),
    summary: '自定义 Markdown 文档，可用于补充工作区特有说明。',
    prompts: ['这份文档主要服务谁？', '它应该解决什么问题？', '什么时候需要回头更新？'],
    tips: ['文件名尽量直观。', '先写结构，再补细节。'],
  }
}
