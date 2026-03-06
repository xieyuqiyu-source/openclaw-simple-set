import { defineEventHandler, readBody, createError } from 'h3'
import fs from 'fs'
import { spawn } from 'child_process'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../../utils/openclaw'
import { appendDeleteLog, createDeleteSession } from '../../../utils/agentDeleteSession'

interface AgentItem {
  id: string
}

export default defineEventHandler(async (event) => {
  const token = getTokenFromHeader(event)
  const body = await readBody(event)
  const agentId = (body?.agentId as string)?.trim()

  if (!agentId) {
    throw createError({ statusCode: 400, message: 'agentId 不能为空' })
  }

  const { configFile } = resolveOpenclawPaths()
  if (!fs.existsSync(configFile)) {
    throw createError({ statusCode: 404, message: 'openclaw.json 不存在' })
  }

  let config: Record<string, unknown>
  try {
    config = readOpenclawConfig(configFile)
  } catch {
    throw createError({ statusCode: 500, message: '配置文件解析失败' })
  }

  const savedToken = getSavedGatewayToken(config)
  if (savedToken && token !== savedToken) {
    throw createError({ statusCode: 401, message: '未授权' })
  }

  const agentList = ((config.agents as Record<string, unknown>)?.list as AgentItem[]) ?? []
  if (!agentList.some(agent => agent.id === agentId)) {
    throw createError({ statusCode: 404, message: `未找到 Agent: ${agentId}` })
  }

  const args = ['agents', 'delete', agentId, '--force']
  const proc = spawn('openclaw', args, {
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
    stdio: 'pipe'
  })

  const command = `openclaw ${args.join(' ')}`
  const session = createDeleteSession(agentId, command, proc)

  proc.stdout.on('data', (chunk: Buffer) => {
    appendDeleteLog(session, chunk.toString('utf-8'))
  })
  proc.stderr.on('data', (chunk: Buffer) => {
    appendDeleteLog(session, chunk.toString('utf-8'))
  })
  proc.on('error', (err: Error) => {
    session.status = 'error'
    session.error = err.message
    appendDeleteLog(session, `\n[process-error] ${err.message}\n`)
    session.process = null
  })
  proc.on('close', (code: number | null) => {
    session.exitCode = code
    session.status = code === 0 ? 'done' : 'error'
    if (code !== 0 && !session.error) {
      session.error = `删除命令退出码: ${String(code)}`
    }
    session.process = null
  })

  return {
    success: true,
    data: {
      sessionId: session.id,
      command: session.command,
      status: session.status
    }
  }
})
