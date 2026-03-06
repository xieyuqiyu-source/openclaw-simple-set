import { defineEventHandler, readBody, createError } from 'h3'
import fs from 'fs'
import { resolveOpenclawPaths, readOpenclawConfig, getSavedGatewayToken } from '../../utils/openclaw'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const token = body?.token as string

  if (!token) {
    throw createError({ statusCode: 400, message: 'Token 不能为空' })
  }

  const { configFile, configCandidates } = resolveOpenclawPaths()

  if (!fs.existsSync(configFile)) {
    const searched = configCandidates?.join(' | ') || configFile
    throw createError({ statusCode: 404, message: `未找到 openclaw.json 配置文件（已查找：${searched}）` })
  }

  let config: Record<string, unknown>
  try {
    config = readOpenclawConfig(configFile)
  } catch {
    throw createError({ statusCode: 500, message: '配置文件解析失败' })
  }

  const correctToken = getSavedGatewayToken(config)

  if (!correctToken || token !== correctToken) {
    throw createError({ statusCode: 401, message: 'Token 不正确' })
  }

  return { success: true, data: { verified: true } }
})
