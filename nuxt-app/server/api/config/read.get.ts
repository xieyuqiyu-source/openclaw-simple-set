import { defineEventHandler, createError } from 'h3'
import os from 'os'
import fs from 'fs'
import path from 'path'

export default defineEventHandler((event) => {
  const token = event.headers.get('authorization')?.replace('Bearer ', '')?.trim()

  const configFile = path.join(os.homedir(), '.openclaw', 'openclaw.json')

  if (!fs.existsSync(configFile)) {
    throw createError({ statusCode: 404, message: 'openclaw.json 不存在' })
  }

  let config: Record<string, unknown>
  try {
    config = JSON.parse(fs.readFileSync(configFile, 'utf-8'))
  } catch {
    throw createError({ statusCode: 500, message: '配置文件解析失败' })
  }

  const savedToken = config?.gateway?.auth?.token as string
  if (savedToken && token !== savedToken) {
    throw createError({ statusCode: 401, message: '未授权' })
  }

  return { success: true, data: config }
})
