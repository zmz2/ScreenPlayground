import { taskDocPairs } from '@/apps/editor/data/pairs'
import { referenceDocs } from '@/apps/editor/data/references'
import { seedDocs } from '@/apps/editor/data/seedDocs'
import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let cachedDoc = null
let cachedPairedTask = null

const wait = (ms = 260) => new Promise(resolve => setTimeout(resolve, ms))

function clone (value) {
  if (Array.isArray(value)) {
    return value.map(item => clone(item))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]))
  }
  return value
}

export async function fetchReferences () {
  await wait()
  return {
    references: referenceDocs.map(item => ({ ...item })),
  }
}

export async function fetchReferenceById (id) {
  await wait(200)
  const found = referenceDocs.find(item => item.id === id)
  return found ? { ...found } : null
}

function buildDoc () {
  const seed = pickByRng(seedDocs, sessionRng)
  return {
    id: seed.id || `doc_${Date.now()}`,
    title: seed.title || '',
    content: seed.content || '',
    updatedAt: Date.now(),
  }
}

function buildPairedTask () {
  const pair = pickByRng(taskDocPairs, sessionRng)
  const reference = referenceDocs.find(item => item.id === pair.referenceId)
  let doc = {
    id: `doc_${Date.now()}`,
    title: '',
    content: '',
    updatedAt: Date.now(),
  }
  if (pair.seedId) {
    const seed = seedDocs.find(item => item.id === pair.seedId)
    if (seed) {
      doc = {
        id: seed.id,
        title: seed.title || '',
        content: seed.content || '',
        updatedAt: Date.now(),
      }
    }
  }
  return { reference: reference ? { ...reference } : null, doc }
}

export async function fetchDoc () {
  await wait(180)
  if (!cachedDoc) {
    cachedDoc = buildDoc()
  }
  return clone(cachedDoc)
}

export async function fetchPairedTask () {
  await wait(200)
  if (!cachedPairedTask) {
    cachedPairedTask = buildPairedTask()
  }
  return clone(cachedPairedTask)
}

export async function uploadImage (file) {
  await wait(320)
  const blobUrl = typeof URL === 'undefined' ? '' : URL.createObjectURL(file)
  return {
    url: blobUrl || 'https://placehold.co/640x360/png',
  }
}
