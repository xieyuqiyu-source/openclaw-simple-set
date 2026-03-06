import type { ChildProcessWithoutNullStreams } from 'child_process'
import crypto from 'crypto'

export type DeleteSessionStatus = 'running' | 'awaiting_input' | 'done' | 'error'

export interface DeleteSession {
  id: string
  agentId: string
  command: string
  status: DeleteSessionStatus
  logs: string
  exitCode: number | null
  error: string
  createdAt: number
  updatedAt: number
  waitingInputLabel: string
  process: ChildProcessWithoutNullStreams | null
}

const SESSION_TTL_MS = 10 * 60 * 1000
const ANSI_ESCAPE_PATTERN = /\u001b\[[0-9;?]*[ -/]*[@-~]/g

function getStore(): Map<string, DeleteSession> {
  const g = globalThis as typeof globalThis & {
    __openclawDeleteSessions?: Map<string, DeleteSession>
  }
  if (!g.__openclawDeleteSessions) {
    g.__openclawDeleteSessions = new Map<string, DeleteSession>()
  }
  return g.__openclawDeleteSessions
}

export function cleanupDeleteSessions() {
  const store = getStore()
  const now = Date.now()
  for (const [id, session] of store.entries()) {
    const expired = now - session.updatedAt > SESSION_TTL_MS
    if (!expired) continue
    if (session.process) {
      try {
        session.process.kill('SIGTERM')
      } catch { /* ignore */ }
    }
    store.delete(id)
  }
}

export function createDeleteSession(agentId: string, command: string, proc: ChildProcessWithoutNullStreams) {
  cleanupDeleteSessions()
  const id = crypto.randomUUID()
  const session: DeleteSession = {
    id,
    agentId,
    command,
    status: 'running',
    logs: '',
    exitCode: null,
    error: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    waitingInputLabel: '',
    process: proc
  }
  getStore().set(id, session)
  return session
}

export function getDeleteSession(id: string): DeleteSession | undefined {
  cleanupDeleteSessions()
  return getStore().get(id)
}

export function touchDeleteSession(session: DeleteSession) {
  session.updatedAt = Date.now()
}

export function isInteractivePrompt(chunk: string): boolean {
  const text = stripAnsi(chunk).toLowerCase()
  return (
    /\(\s*y\s*\/\s*n\s*\)/.test(text) ||
    /\[\s*y\s*\/\s*n\s*\]/.test(text) ||
    /\(\s*y\s*\/\s*no\s*\)/.test(text) ||
    /\[\s*y\s*\/\s*no\s*\]/.test(text) ||
    /\byes\/no\b/.test(text) ||
    /are you sure/.test(text) ||
    /confirm/.test(text)
  )
}

export function stripAnsi(text: string): string {
  return text.replace(ANSI_ESCAPE_PATTERN, '')
}

export function appendDeleteLog(session: DeleteSession, text: string) {
  const normalizedText = stripAnsi(text)
  session.logs += normalizedText
  if (session.logs.length > 80_000) {
    session.logs = session.logs.slice(-80_000)
  }
  if (isInteractivePrompt(normalizedText) && session.status === 'running') {
    session.status = 'awaiting_input'
    session.waitingInputLabel = '官方命令需要确认，是否继续删除？'
  }
  touchDeleteSession(session)
}
