import { defineEventHandler, readBody, createError } from 'h3'
import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../utils/openclaw'

const execFileAsync = promisify(execFile)

interface AgentItem {
  id: string
  name: string
  workspace: string
  agentDir: string
}

export default defineEventHandler(async (event) => {
  const token = getTokenFromHeader(event)
  const body = await readBody(event)

  const id = (body?.id as string)?.trim()
  const name = (body?.name as string)?.trim()
  const workspaceInput = (body?.workspace as string)?.trim()
  const agentDirInput = (body?.agentDir as string)?.trim()
  const model = (body?.model as string)?.trim()

  if (!id) {
    throw createError({ statusCode: 400, message: 'Agent ID 不能为空' })
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    throw createError({ statusCode: 400, message: 'Agent ID 仅支持字母、数字、下划线和中划线' })
  }

  const { openclawDir, configFile } = resolveOpenclawPaths()
  if (!fs.existsSync(configFile)) {
    throw createError({ statusCode: 404, message: 'openclaw.json 不存在' })
  }

  let currentConfig: Record<string, unknown>
  try {
    currentConfig = readOpenclawConfig(configFile)
  } catch {
    throw createError({ statusCode: 500, message: '配置文件解析失败' })
  }

  const savedToken = getSavedGatewayToken(currentConfig)
  if (savedToken && token !== savedToken) {
    throw createError({ statusCode: 401, message: '未授权' })
  }

  const currentAgents = ((currentConfig.agents as Record<string, unknown>)?.list as AgentItem[]) ?? []
  if (currentAgents.some(agent => agent.id === id)) {
    throw createError({ statusCode: 409, message: `Agent ID 已存在: ${id}` })
  }

  const workspace = workspaceInput || path.join(openclawDir, id === 'main' ? 'workspace' : `workspace-${id}`)
  const agentDir = agentDirInput || path.join(openclawDir, 'agents', id, 'agent')

  const args = ['agents', 'add', id, '--workspace', workspace, '--agent-dir', agentDir, '--non-interactive']
  if (model) args.push('--model', model)

  try {
    await execFileAsync('openclaw', args, {
      timeout: 30000,
      env: { ...process.env }
    })
  } catch (e: unknown) {
    const err = e as { stderr?: string; message?: string }
    throw createError({
      statusCode: 500,
      message: err?.stderr?.trim() || err?.message || '创建 Agent 失败'
    })
  }

  let latestConfig: Record<string, unknown>
  try {
    latestConfig = readOpenclawConfig(configFile)
  } catch {
    throw createError({ statusCode: 500, message: '创建成功，但读取新配置失败' })
  }

  const latestAgents = ((latestConfig.agents as Record<string, unknown>)?.list as AgentItem[]) ?? []
  const created = latestAgents.find(agent => agent.id === id)
  if (!created) {
    throw createError({ statusCode: 500, message: '创建成功，但未在配置中找到新 Agent' })
  }

  if (name && name !== created.name) {
    created.name = name
    try {
      fs.writeFileSync(configFile, JSON.stringify(latestConfig, null, 2), 'utf-8')
    } catch {
      throw createError({ statusCode: 500, message: 'Agent 已创建，但写入显示名称失败' })
    }
  }

  return {
    success: true,
    data: {
      agent: {
        ...created,
        name: name || created.name
      }
    }
  }
})
