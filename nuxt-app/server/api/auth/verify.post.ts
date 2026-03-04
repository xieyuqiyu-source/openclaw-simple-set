import { defineEventHandler, readBody, createError } from 'h3'
import os from 'os'
import fs from 'fs'
import path from 'path'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const token = body?.token as string

  if (!token) {
    throw createError({ statusCode: 400, message: 'Token 不能为空' })
  }

  const configFile = path.join(os.homedir(), '.openclaw', 'openclaw.json')

  if (!fs.existsSync(configFile)) {
    throw createError({ statusCode: 404, message: '未找到 openclaw.json 配置文件' })
  }

  let config: Record<string, unknown>
  try {
    config = JSON.parse(fs.readFileSync(configFile, 'utf-8'))
  } catch {
    throw createError({ statusCode: 500, message: '配置文件解析失败' })
  }

  const savedToken = (config?.gateway as Record<string, unknown>)?.auth as Record<string, unknown>
  const correctToken = savedToken?.token as string

  if (!correctToken || token !== correctToken) {
    throw createError({ statusCode: 401, message: 'Token 不正确' })
  }

  return { success: true, data: { verified: true } }
})
