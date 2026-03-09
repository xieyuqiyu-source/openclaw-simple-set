import { createError, defineEventHandler, getQuery } from 'h3'
import fs from 'fs'
import path from 'path'
import { requireAuthorizedConfig } from '../../utils/openclaw'
import { buildWorkspaceDocTemplates, getWorkspaceDir, getWorkspaceDocGuide, sanitizeDocFilename } from '../../utils/workspace-docs'

export default defineEventHandler((event) => {
  const { openclawDir, config } = requireAuthorizedConfig(event)
  const query = getQuery(event)
  const workspace = typeof query.workspace === 'string' ? query.workspace.trim() : ''
  const file = sanitizeDocFilename(query.file)

  if (!workspace) {
    throw createError({ statusCode: 400, message: '缺少 workspace 参数' })
  }

  if (!file) {
    throw createError({ statusCode: 400, message: '缺少合法的文件名' })
  }

  const workspaceDir = getWorkspaceDir(openclawDir, workspace)
  if (!fs.existsSync(workspaceDir)) {
    throw createError({ statusCode: 404, message: '工作区不存在' })
  }

  const filePath = path.join(workspaceDir, file)
  const content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : ''
  const agents = ((config.agents as Record<string, unknown>)?.list as Array<Record<string, unknown>> | undefined) ?? []
  const boundAgent = agents.find(agent => agent.workspace === workspaceDir)
  const metadata = (((config.workspaceDocs as Record<string, unknown>)?.templates as Record<string, unknown>)?.[workspace] as Record<string, unknown> | undefined) ?? {}
  const selectedTemplate = typeof metadata[file] === 'string' ? metadata[file] : 'standard'

  return {
    success: true,
    data: {
      workspace,
      file,
      content,
      exists: fs.existsSync(filePath),
      guide: getWorkspaceDocGuide(file),
      selectedTemplate,
      templates: buildWorkspaceDocTemplates(file, workspace, typeof boundAgent?.name === 'string' ? boundAgent.name : null),
    }
  }
})
