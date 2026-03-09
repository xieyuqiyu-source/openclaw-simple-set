import { defineEventHandler, createError } from 'h3'
import fs from 'fs'
import os from 'os'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { resolveOpenclawPaths, readOpenclawConfig, getTokenFromHeader, getSavedGatewayToken } from '../../utils/openclaw'

const execFileAsync = promisify(execFile)

function buildGatewayCommandEnv() {
  const env = { ...process.env }
  const uid = typeof process.getuid === 'function' ? process.getuid() : 0
  const runtimeDir = env.XDG_RUNTIME_DIR || `/run/user/${uid}`

  env.HOME = env.HOME || os.homedir()
  env.USER = env.USER || os.userInfo().username
  env.XDG_RUNTIME_DIR = runtimeDir
  env.DBUS_SESSION_BUS_ADDRESS = env.DBUS_SESSION_BUS_ADDRESS || `unix:path=${runtimeDir}/bus`

  return env
}

export default defineEventHandler(async (event) => {
  const token = getTokenFromHeader(event)

  const { configFile } = resolveOpenclawPaths()
  if (fs.existsSync(configFile)) {
    try {
      const config = readOpenclawConfig(configFile)
      const savedToken = getSavedGatewayToken(config)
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
      env: buildGatewayCommandEnv()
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
