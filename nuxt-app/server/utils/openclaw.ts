import os from 'os'
import path from 'path'
import fs from 'fs'
import { createError, type H3Event } from 'h3'

function normalizeEnvPath(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const val = raw.trim()
  return val
}

function expandHomePath(rawPath: string, homeDir: string): string {
  if (rawPath === '~') return homeDir
  if (rawPath.startsWith('~/')) return path.join(homeDir, rawPath.slice(2))
  return rawPath
}

function toAbsolutePath(rawPath: string, homeDir: string): string {
  return path.resolve(expandHomePath(rawPath, homeDir))
}

function uniquePaths(paths: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const p of paths) {
    if (!p || seen.has(p)) continue
    seen.add(p)
    result.push(p)
  }
  return result
}

function buildConfigCandidates(homeDir: string): string[] {
  const stateDirEnv = normalizeEnvPath(process.env.OPENCLAW_STATE_DIR)
  const configPathEnv = normalizeEnvPath(process.env.OPENCLAW_CONFIG_PATH)
  const envHome = normalizeEnvPath(process.env.HOME)
  const sudoUser = normalizeEnvPath(process.env.SUDO_USER)
  const xdgConfigHome = normalizeEnvPath(process.env.XDG_CONFIG_HOME)

  const candidates: string[] = []

  if (configPathEnv) {
    candidates.push(toAbsolutePath(configPathEnv, homeDir))
  }

  if (stateDirEnv) {
    candidates.push(path.join(toAbsolutePath(stateDirEnv, homeDir), 'openclaw.json'))
  }

  candidates.push(path.join(homeDir, '.openclaw', 'openclaw.json'))

  if (envHome) {
    candidates.push(path.join(toAbsolutePath(envHome, homeDir), '.openclaw', 'openclaw.json'))
  }

  if (xdgConfigHome) {
    candidates.push(path.join(toAbsolutePath(xdgConfigHome, homeDir), 'openclaw', 'openclaw.json'))
  }

  // Linux + sudo 时，进程常驻用户可能是 root，但真实配置在发起 sudo 的用户目录里。
  if (process.platform === 'linux' && sudoUser && sudoUser !== 'root') {
    candidates.push(path.join('/home', sudoUser, '.openclaw', 'openclaw.json'))
  }

  if (process.platform === 'linux') {
    candidates.push('/root/.openclaw/openclaw.json')
  }

  return uniquePaths(candidates.map((p) => path.resolve(p)))
}

export function resolveOpenclawPaths() {
  const homeDir = os.homedir()
  const candidates = buildConfigCandidates(homeDir)
  const matchedConfigFile = candidates.find((candidate) => fs.existsSync(candidate))
  const configFile = matchedConfigFile ?? candidates[0] ?? path.join(homeDir, '.openclaw', 'openclaw.json')
  const openclawDir = path.dirname(configFile)

  return { homeDir, openclawDir, configFile, configCandidates: candidates }
}

export function readOpenclawConfig(configFile: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(configFile, 'utf-8')) as Record<string, unknown>
}

export function getTokenFromHeader(event: H3Event): string {
  return event.headers.get('authorization')?.replace('Bearer ', '')?.trim() ?? ''
}

export function getSavedGatewayToken(config: Record<string, unknown>): string {
  const gateway = (config.gateway as Record<string, unknown>) ?? {}
  const auth = (gateway.auth as Record<string, unknown>) ?? {}
  return (auth.token as string) ?? ''
}

export function requireAuthorizedConfig(event: H3Event) {
  const token = getTokenFromHeader(event)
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

  return { openclawDir, configFile, config }
}
