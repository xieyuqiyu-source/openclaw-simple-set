import os from 'os'
import path from 'path'
import fs from 'fs'
import type { H3Event } from 'h3'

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

export function resolveOpenclawPaths() {
  const homeDir = os.homedir()
  const stateDirEnv = normalizeEnvPath(process.env.OPENCLAW_STATE_DIR)
  const configPathEnv = normalizeEnvPath(process.env.OPENCLAW_CONFIG_PATH)

  const openclawDir = stateDirEnv
    ? toAbsolutePath(stateDirEnv, homeDir)
    : configPathEnv
      ? path.dirname(toAbsolutePath(configPathEnv, homeDir))
      : path.join(homeDir, '.openclaw')

  const configFile = configPathEnv
    ? toAbsolutePath(configPathEnv, homeDir)
    : path.join(openclawDir, 'openclaw.json')

  return { homeDir, openclawDir, configFile }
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
