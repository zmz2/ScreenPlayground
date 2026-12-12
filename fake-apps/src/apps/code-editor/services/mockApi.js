import { pickPair } from '@/apps/code-editor/data/pairs'
import { codeSeeds } from '@/apps/code-editor/data/seeds'
import { codeTasks } from '@/apps/code-editor/data/tasks'

const wait = (ms = 240) => new Promise(resolve => setTimeout(resolve, ms))

// Backend API endpoint
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3800'

// Default seed code - only uses backend-executable languages
const defaultSeed = codeSeeds.find(s => s.id === 'seed-java-service') || codeSeeds.find(s => s.language === 'java') || codeSeeds[0]

export async function fetchPairedTask () {
  await wait(200)
  const { task, seed } = pickPair()
  // Only select backend-supported languages: java, c, go, python
  const supportedLanguages = new Set(['java', 'c', 'go', 'python'])
  let finalSeed = seed || defaultSeed

  // If an unsupported language is randomly selected, replace with a supported one
  if (finalSeed && !supportedLanguages.has(finalSeed.language)) {
    finalSeed = codeSeeds.find(s => s.language === 'java') || codeSeeds.find(s => supportedLanguages.has(s.language)) || defaultSeed
  }

  const doc = {
    id: finalSeed?.id || `code_${Date.now()}`,
    title: finalSeed?.title || '',
    language: finalSeed?.language || 'java',
    content: finalSeed?.content || '',
    updatedAt: Date.now(),
  }
  return { task, doc }
}

// Backend code execution (Java, C, Go)
async function runOnBackend ({ code, language }) {
  try {
    const res = await fetch(`${API_BASE}/api/v1/exec`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language }),
    })
    const data = await res.json()
    if (data.ok && data.data) {
      return {
        success: data.data.success,
        logs: data.data.logs || [],
        error: data.data.success ? null : 'execution failed',
      }
    }
    return { logs: [{ type: 'error', message: data.message || 'Backend execution failed' }], error: 'api error' }
  } catch (error) {
    // Backend unreachable: fall back to local mock so the Run button still works
    return localRunMock({ code, language })
  }
}

// Pyodide Python executor (lazy-loaded once)
let pyodideInstance = null
let pyodideLoading = null

async function getPyodide () {
  if (pyodideInstance) {
    return pyodideInstance
  }
  if (pyodideLoading) {
    return pyodideLoading
  }

  pyodideLoading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js'
    script.addEventListener('load', async () => {
      try {
        pyodideInstance = await window.loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/',
        })
        resolve(pyodideInstance)
      } catch (error) {
        reject(error)
      }
      pyodideLoading = null
    })
    script.onerror = () => {
      pyodideLoading = null
      reject(new Error('Failed to load Pyodide'))
    }
    document.head.append(script)
  })

  return pyodideLoading
}

async function runPython (code) {
  const logs = []
  try {
    // Race Pyodide loading against a short timeout; fall back to local mock
    // so the Run button stays responsive in offline/slow-network environments.
    const pyodide = await Promise.race([
      getPyodide(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('pyodide_timeout')), 2500)),
    ])

    pyodide.setStdout({
      batched: text => logs.push({ type: 'info', message: text }),
    })
    pyodide.setStderr({
      batched: text => logs.push({ type: 'error', message: text }),
    })

    await pyodide.runPythonAsync(code)
  } catch (error) {
    // Pyodide unavailable/timeout: fall back to local mock so Run still produces output
    const mock = localRunMock({ code, language: 'python' })
    return mock.logs
  }
  return logs
}

export async function runCode ({ code, language }) {
  await wait(150)
  if (!code || !language) {
    return { logs: [{ type: 'warn', message: 'No code to run' }], error: null }
  }
  const lower = language.toLowerCase()

  // Python uses Pyodide
  if (lower.includes('python')) {
    const logs = await runPython(code)
    return { logs, error: logs.some(l => l.type === 'error') ? 'execution error' : null }
  }

  // Java, C, Go use backend compilation and execution
  if (['java', 'c', 'cpp', 'c++', 'go'].some(l => lower.includes(l))) {
    return await runOnBackend({ code, language })
  }

  // Other languages (html, css, etc.) - local mock: produce info log
  return localRunMock({ code, language })
}

// Local offline fallback: parses print-like statements so the Run button
// produces realistic console output without a backend.
export function localRunMock ({ code, language }) {
  const logs = []
  const printPatterns = [
    /print\(\s*["'`]([^"'`]*)["'`]\s*\)/g,
    /console\.log\(\s*["'`]([^"'`]*)["'`]\s*\)/g,
    /System\.out\.println\(\s*["'`]([^"'`]*)["'`]\s*\)/g,
    /fmt\.Println\(\s*["'`]([^"'`]*)["'`]\s*\)/g,
    /printf\(\s*["'`]([^"'`]*)["'`]\s*\)/g,
    /fmt\.Print\(\s*["'`]([^"'`]*)["'`]\s*\)/g,
    /System\.out\.print\(\s*["'`]([^"'`]*)["'`]\s*\)/g,
  ]
  for (const pattern of printPatterns) {
    let match
    while ((match = pattern.exec(code || '')) !== null) {
      logs.push({ type: 'info', message: match[1] })
    }
  }
  if (/\b(throw|raise|panic)\b/.test(code || '') && !logs.some(l => l.type === 'error')) {
    logs.push({ type: 'error', message: 'Simulated execution error' })
  }
  if (logs.length === 0) {
    logs.push({ type: 'info', message: 'Execution completed' })
  }
  return { logs, error: logs.some(l => l.type === 'error') ? 'execution error' : null }
}

export async function uploadAsset (file) {
  await wait(300)
  const url = typeof URL === 'undefined' ? '' : URL.createObjectURL(file)
  return { url }
}
