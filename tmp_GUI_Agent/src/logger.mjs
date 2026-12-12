import fs from 'node:fs/promises'

export class JsonlLogger {
  constructor(filePath) {
    this.filePaths = Array.isArray(filePath) ? filePath : [filePath]
    this.seq = 0
  }

  async init() {
    await Promise.all(this.filePaths.map(file => fs.writeFile(file, '', 'utf8')))
  }

  async log(type, payload = {}) {
    const row = {
      seq: this.seq,
      ts: new Date().toISOString(),
      type,
      ...payload,
    }
    this.seq += 1
    const line = `${JSON.stringify(row)}\n`
    await Promise.all(this.filePaths.map(file => fs.appendFile(file, line, 'utf8')))
  }
}
