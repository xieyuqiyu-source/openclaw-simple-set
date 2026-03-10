import { defineEventHandler } from 'h3'
import os from 'os'
import fs from 'fs'
import { resolveOpenclawPaths } from '../../utils/openclaw'

export default defineEventHandler(() => {
  const platform = os.platform()
  const osType = platform === 'darwin' ? 'macOS' : platform === 'linux' ? 'Linux' : platform
  const { homeDir, openclawDir, configFile } = resolveOpenclawPaths()

  return {
    success: true,
    data: {
      osType,
      platform,
      systemName: os.hostname(),
      homeDir,
      openclawDir,
      openclawDirExists: fs.existsSync(openclawDir),
      configFileExists: fs.existsSync(configFile),
    }
  }
})
