import { createError, defineEventHandler, readBody } from 'h3'
import fs from 'fs'
import path from 'path'
import { requireAuthorizedConfig } from '../../utils/openclaw'
import { getWorkspaceDir, sanitizeDocFilename } from '../../utils/workspace-docs'

interface SaveWorkspaceDocBody {
  workspace?: string
  file?: string
  content?: string
  templateId?: string
}

export default defineEventHandler(async (event) => {
  const { openclawDir, configFile, config } = requireAuthorizedConfig(event)
  const body = await readBody<SaveWorkspaceDocBody>(event)
  const workspace = typeof body?.workspace === 'string' ? body.workspace.trim() : ''
  const file = sanitizeDocFilename(body?.file)
  const content = typeof body?.content === 'string' ? body.content : ''
  const templateId = typeof body?.templateId === 'string' ? body.templateId : 'standard'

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
  fs.writeFileSync(filePath, content, 'utf-8')

  const nextConfig = { ...config } as Record<string, unknown>
  const workspaceDocs = ((nextConfig.workspaceDocs as Record<string, unknown>) ?? {}) as Record<string, unknown>
  const templates = ((workspaceDocs.templates as Record<string, unknown>) ?? {}) as Record<string, unknown>
  const workspaceTemplates = ((templates[workspace] as Record<string, unknown>) ?? {}) as Record<string, unknown>
  workspaceTemplates[file] = templateId
  templates[workspace] = workspaceTemplates
  workspaceDocs.templates = templates
  nextConfig.workspaceDocs = workspaceDocs

  fs.writeFileSync(configFile, JSON.stringify(nextConfig, null, 2), 'utf-8')

  return {
    success: true,
    data: {
      saved: true,
      file,
      workspace,
      bytes: Buffer.byteLength(content, 'utf-8'),
    }
  }
})
