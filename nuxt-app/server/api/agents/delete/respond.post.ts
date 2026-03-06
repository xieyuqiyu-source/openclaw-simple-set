import { defineEventHandler, readBody, createError } from 'h3'
import fs from 'fs'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../../utils/openclaw'
import { getDeleteSession, touchDeleteSession } from '../../../utils/agentDeleteSession'

export default defineEventHandler(async (event) => {
  const token = getTokenFromHeader(event)
  const body = await readBody(event)
  const sessionId = (body?.sessionId as string)?.trim()
  const action = (body?.action as string)?.trim()

  if (!sessionId) {
    throw createError({ statusCode: 400, message: 'sessionId 不能为空' })
  }
  if (!action || !['confirm', 'cancel', 'raw'].includes(action)) {
    throw createError({ statusCode: 400, message: 'action 不合法' })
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

  const session = getDeleteSession(sessionId)
  if (!session) {
    throw createError({ statusCode: 404, message: '删除会话不存在或已过期' })
  }
  if (!session.process) {
    throw createError({ statusCode: 409, message: '删除会话已结束，无法继续输入' })
  }

  const input = action === 'confirm'
    ? 'y\n'
    : action === 'cancel'
      ? 'n\n'
      : `${(body?.rawInput as string)?.trim() || ''}\n`

  session.status = 'running'
  session.waitingInputLabel = ''
  touchDeleteSession(session)

  session.process.stdin.write(input)

  return {
    success: true,
    data: {
      sessionId: session.id,
      accepted: true
    }
  }
})
