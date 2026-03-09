import { createError, defineEventHandler } from 'h3'
import fs from 'fs'
import net from 'net'
import { getSavedGatewayToken, getTokenFromHeader, readOpenclawConfig, resolveOpenclawPaths } from '../../utils/openclaw'

function checkTcpPort(host: string, port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = new net.Socket()

    const finish = (result: boolean) => {
      socket.removeAllListeners()
      socket.destroy()
      resolve(result)
    }

    socket.setTimeout(1500)
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
    socket.connect(port, host)
  })
}

export default defineEventHandler(async (event) => {
  const token = getTokenFromHeader(event)
  const { configFile } = resolveOpenclawPaths()

  if (!fs.existsSync(configFile)) {
    throw createError({ statusCode: 404, message: 'openclaw.json 不存在' })
  }

  const config = readOpenclawConfig(configFile)
  const savedToken = getSavedGatewayToken(config)

  if (savedToken && token !== savedToken) {
    throw createError({ statusCode: 401, message: '未授权' })
  }

  const gateway = (config.gateway as Record<string, unknown>) ?? {}
  const host = typeof gateway.host === 'string' && gateway.host.trim() ? gateway.host.trim() : '127.0.0.1'
  const port = typeof gateway.port === 'number' ? gateway.port : Number(gateway.port)

  if (!Number.isFinite(port) || port <= 0) {
    return {
      success: true,
      data: {
        online: false,
        host,
        port: null,
      },
    }
  }

  const online = await checkTcpPort(host, port)

  return {
    success: true,
    data: {
      online,
      host,
      port,
    },
  }
})
