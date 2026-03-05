import { defineEventHandler, createError } from 'h3'
import fs from 'fs'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../utils/openclaw'

export default defineEventHandler((event) => {
  const token = getTokenFromHeader(event)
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

  return { success: true, data: config }
})
