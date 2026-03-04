import { defineEventHandler, createError } from 'h3'
import os from 'os'
import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export default defineEventHandler(async (event) => {
  const token = event.headers.get('authorization')?.replace('Bearer ', '')?.trim()

  const configFile = path.join(os.homedir(), '.openclaw', 'openclaw.json')
  if (fs.existsSync(configFile)) {
    try {
      const config = JSON.parse(fs.readFileSync(configFile, 'utf-8'))
      const savedToken = config?.gateway?.auth?.token as string
      if (savedToken && token !== savedToken) {
        throw createError({ statusCode: 401, message: '未授权' })
      }
    } catch (e: unknown) {
      if ((e as Record<string, unknown>)?.statusCode === 401) throw e
    }
  }

  try {
    const { stdout, stderr } = await execFileAsync('openclaw', ['gateway', 'restart'], {
      timeout: 30000,
      env: { ...process.env }
    })
    return {
      success: true,
      data: {
        stdout: stdout || '',
        stderr: stderr || '',
      }
    }
  } catch (e: unknown) {
    const err = e as { stdout?: string; stderr?: string; message?: string }
    return {
      success: false,
      error: err?.stderr || err?.message || '执行失败',
      data: {
        stdout: err?.stdout || '',
        stderr: err?.stderr || '',
      }
    }
  }
})
