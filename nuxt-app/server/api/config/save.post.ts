import { defineEventHandler, readBody, createError } from 'h3'
import fs from 'fs'
import path from 'path'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../utils/openclaw'

export default defineEventHandler(async (event) => {
  const token = getTokenFromHeader(event)
  const { openclawDir, configFile } = resolveOpenclawPaths()
  const backupFile = path.join(openclawDir, 'openclaw.json.bak')

  if (!fs.existsSync(configFile)) {
    throw createError({ statusCode: 404, message: 'openclaw.json 不存在' })
  }

  let currentConfig: Record<string, unknown>
  try {
    currentConfig = readOpenclawConfig(configFile)
  } catch {
    throw createError({ statusCode: 500, message: '当前配置文件解析失败' })
  }

  const savedToken = getSavedGatewayToken(currentConfig)
  if (savedToken && token !== savedToken) {
    throw createError({ statusCode: 401, message: '未授权' })
  }

  const body = await readBody(event)
  if (!body || typeof body !== 'object') {
    throw createError({ statusCode: 400, message: '请求体不合法' })
  }

  // 备份原文件
  try {
    fs.copyFileSync(configFile, backupFile)
  } catch {
    throw createError({ statusCode: 500, message: '备份配置文件失败' })
  }

  // 写入新配置
  const newConfig = { ...currentConfig, ...body }
  try {
    fs.writeFileSync(configFile, JSON.stringify(newConfig, null, 2), 'utf-8')
  } catch {
    throw createError({ statusCode: 500, message: '写入配置文件失败' })
  }

  return { success: true, data: { saved: true } }
})
