import { defineEventHandler, createError } from 'h3'
import fs from 'fs'
import path from 'path'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../utils/openclaw'

export default defineEventHandler((event) => {
  const token = getTokenFromHeader(event)
  const { openclawDir, configFile } = resolveOpenclawPaths()
  let savedToken = ''
  if (fs.existsSync(configFile)) {
    try {
      const config = readOpenclawConfig(configFile)
      savedToken = getSavedGatewayToken(config)
    } catch { /* ignore */ }
  }

  if (savedToken && token !== savedToken) {
    throw createError({ statusCode: 401, message: '未授权' })
  }

  if (!fs.existsSync(openclawDir)) {
    throw createError({ statusCode: 404, message: 'openclaw 目录不存在' })
  }

  const entries = fs.readdirSync(openclawDir, { withFileTypes: true })

  const agents: string[] = []
  const workspaces: string[] = []
  let hasAgentsDir = false
  let hasDefaultWorkspace = false

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (entry.name === 'agents') {
      hasAgentsDir = true
      // 扫描 agents 子目录
      const agentsPath = path.join(openclawDir, 'agents')
      const agentEntries = fs.readdirSync(agentsPath, { withFileTypes: true })
      for (const ag of agentEntries) {
        if (ag.isDirectory()) agents.push(ag.name)
      }
    } else if (entry.name === 'workspace') {
      hasDefaultWorkspace = true
      workspaces.push('workspace')
    } else if (entry.name.startsWith('workspace-')) {
      workspaces.push(entry.name)
    }
  }

  return {
    success: true,
    data: {
      openclawDir,
      hasAgentsDir,
      hasDefaultWorkspace,
      agents,
      workspaces,
    }
  }
})
