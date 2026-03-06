import { defineEventHandler, readBody, createError } from 'h3'
import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../../utils/openclaw'
import { appendDeleteLog, createDeleteSession } from '../../../utils/agentDeleteSession'

interface AgentItem {
  id: string
  agentDir?: string
}

function removeIfEmpty(dirPath: string): boolean {
  if (!dirPath || !fs.existsSync(dirPath)) return false
  const stat = fs.statSync(dirPath)
  if (!stat.isDirectory()) return false
  const entries = fs.readdirSync(dirPath)
  if (entries.length > 0) return false
  fs.rmdirSync(dirPath)
  return true
}

function cleanupResidualAgentDirs(agentId: string, openclawDir: string, agentDir: string | undefined): string[] {
  const candidates = new Set<string>()
  candidates.add(path.join(openclawDir, 'agents', agentId))
  if (agentDir) {
    candidates.add(agentDir)
    candidates.add(path.dirname(agentDir))
  }

  const removed: string[] = []
  const sortedCandidates = [...candidates].sort((a, b) => b.length - a.length)
  for (const dir of sortedCandidates) {
    if (removeIfEmpty(dir)) {
      removed.push(dir)
    }
  }
  return removed
}

export default defineEventHandler(async (event) => {
  const token = getTokenFromHeader(event)
  const body = await readBody(event)
  const agentId = (body?.agentId as string)?.trim()

  if (!agentId) {
    throw createError({ statusCode: 400, message: 'agentId 不能为空' })
  }

  const { openclawDir, configFile } = resolveOpenclawPaths()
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
  const targetAgent = agentList.find(agent => agent.id === agentId)
  if (!targetAgent) {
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
    if (code === 0) {
      try {
        const removedDirs = cleanupResidualAgentDirs(agentId, openclawDir, targetAgent.agentDir)
        if (removedDirs.length > 0) {
          appendDeleteLog(session, `\n[cleanup] 已清理空目录:\n${removedDirs.map(d => `- ${d}`).join('\n')}\n`)
        }
      } catch (err: unknown) {
        const message = (err as Error)?.message || 'unknown cleanup error'
        appendDeleteLog(session, `\n[cleanup-warning] 清理残留目录失败: ${message}\n`)
      }
    }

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
