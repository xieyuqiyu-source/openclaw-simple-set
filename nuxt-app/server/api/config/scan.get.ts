import { defineEventHandler, createError } from 'h3'
import os from 'os'
import fs from 'fs'
import path from 'path'

export default defineEventHandler((event) => {
  const token = event.headers.get('authorization')?.replace('Bearer ', '')?.trim()

  const configFile = path.join(os.homedir(), '.openclaw', 'openclaw.json')
  let savedToken = ''
  if (fs.existsSync(configFile)) {
    try {
      const config = JSON.parse(fs.readFileSync(configFile, 'utf-8'))
      savedToken = config?.gateway?.auth?.token ?? ''
    } catch { /* ignore */ }
  }

  if (savedToken && token !== savedToken) {
    throw createError({ statusCode: 401, message: '未授权' })
  }

  const openclawDir = path.join(os.homedir(), '.openclaw')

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
