import { defineEventHandler, getQuery, createError } from 'h3'
import fs from 'fs'
import { requireAuthorizedConfig } from '../../utils/openclaw'
import { getWorkspaceDir, listWorkspaceDocs } from '../../utils/workspace-docs'

export default defineEventHandler((event) => {
  const { openclawDir, config } = requireAuthorizedConfig(event)
  const query = getQuery(event)
  const workspace = typeof query.workspace === 'string' ? query.workspace.trim() : ''

  const workspaceNames = fs.readdirSync(openclawDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && (entry.name === 'workspace' || entry.name.startsWith('workspace-')))
    .map(entry => entry.name)
    .sort()

  const agents = ((config.agents as Record<string, unknown>)?.list as Array<Record<string, unknown>> | undefined) ?? []
  const workspaces = workspaceNames.map((name) => {
    const workspaceDir = getWorkspaceDir(openclawDir, name)
    const boundAgent = agents.find(agent => agent.workspace === workspaceDir)

    return {
      name,
      path: workspaceDir,
      agentId: typeof boundAgent?.id === 'string' ? boundAgent.id : null,
      agentName: typeof boundAgent?.name === 'string' ? boundAgent.name : null,
      docs: listWorkspaceDocs(workspaceDir),
    }
  })

  if (workspace) {
    const matched = workspaces.find(item => item.name === workspace)
    if (!matched) {
      throw createError({ statusCode: 404, message: '工作区不存在' })
    }
    return { success: true, data: matched }
  }

  return {
    success: true,
    data: {
      openclawDir,
      workspaces,
    }
  }
})
