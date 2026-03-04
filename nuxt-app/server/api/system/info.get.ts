import { defineEventHandler } from 'h3'
import os from 'os'
import fs from 'fs'
import path from 'path'

export default defineEventHandler(() => {
  const platform = os.platform()
  const osType = platform === 'darwin' ? 'macOS' : platform === 'linux' ? 'Linux' : platform
  const homeDir = os.homedir()
  const openclawDir = path.join(homeDir, '.openclaw')
  const configFile = path.join(openclawDir, 'openclaw.json')

  return {
    success: true,
    data: {
      osType,
      platform,
      homeDir,
      openclawDir,
      openclawDirExists: fs.existsSync(openclawDir),
      configFileExists: fs.existsSync(configFile),
    }
  }
})
