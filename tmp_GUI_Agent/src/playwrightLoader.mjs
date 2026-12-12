import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

async function canAccess(filePath) {
  try {
    await fs.access(filePath)
    return true
  } catch {
    return false
  }
}

export async function loadPlaywright() {
  try {
    const mod = await import('playwright')
    return mod.default || mod
  } catch {
    // Fallback: resolve from fake-apps local node_modules
  }

  const __filename = fileURLToPath(import.meta.url)
  const __dirname = path.dirname(__filename)
  const repoRoot = path.resolve(__dirname, '..', '..')

  const candidates = [
    path.join(repoRoot, 'fake-apps', 'node_modules', 'playwright', 'index.mjs'),
    path.join(repoRoot, 'fake-apps', 'node_modules', 'playwright', 'index.js'),
  ]

  for (const candidate of candidates) {
    if (await canAccess(candidate)) {
      const mod = await import(pathToFileURL(candidate).href)
      return mod.default || mod
    }
  }

  throw new Error('无法加载 Playwright，请先在 fake-apps 安装依赖：npm i -D playwright')
}
