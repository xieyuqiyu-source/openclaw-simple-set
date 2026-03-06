import { defineEventHandler, getQuery, createError } from 'h3'
import fs from 'fs'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../../utils/openclaw'
import { getDeleteSession } from '../../../utils/agentDeleteSession'

export default defineEventHandler((event) => {
  const token = getTokenFromHeader(event)
  const sessionId = (getQuery(event).sessionId as string)?.trim()

  if (!sessionId) {
    throw createError({ statusCode: 400, message: 'sessionId 不能为空' })
  }

  const { configFile } = resolveOpenclawPaths()
  if (!fs.existsSync(configFile)) {
    throw createError({ statusCode: 404, message: 'openclaw.json 不存在' })
  }

  try {
    const config = readOpenclawConfig(configFile)
    const savedToken = getSavedGatewayToken(config)
    if (savedToken && token !== savedToken) {
      throw createError({ statusCode: 401, message: '未授权' })
    }
  } catch (e: unknown) {
    if ((e as { statusCode?: number })?.statusCode === 401) throw e
    throw createError({ statusCode: 500, message: '配置文件解析失败' })
  }

  const session = getDeleteSession(sessionId)
  if (!session) {
    throw createError({ statusCode: 404, message: '删除会话不存在或已过期' })
  }

  return {
    success: true,
    data: {
      sessionId: session.id,
      agentId: session.agentId,
      command: session.command,
      status: session.status,
      logs: session.logs,
      error: session.error,
      exitCode: session.exitCode,
      waitingInputLabel: session.waitingInputLabel
    }
  }
})
