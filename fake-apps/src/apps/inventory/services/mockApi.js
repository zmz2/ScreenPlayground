import { chance, createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

function wait (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function withLatency (payload) {
  const delay = 200 + randomInt(0, 199, sessionRng)
  await wait(delay)
  return payload
}

function makeId (prefix = 'item') {
  return `${prefix}-${Date.now()}-${randomInt(0, 999_999, sessionRng).toString(16)}`
}

const itemPool = [
  { name: 'A4 Paper Box', category: 'Office', supplier: 'Liancai' },
  { name: 'Coffee Beans', category: 'Food', supplier: 'Coffee Shop' },
  { name: 'Power Bank', category: 'Digital', supplier: 'Digital Warehouse' },
  { name: 'Storage Box', category: 'Home', supplier: 'Home Collection' },
  { name: 'Label Paper', category: 'Office', supplier: 'SpeedMatch' },
  { name: 'Nut Gift Box', category: 'Food', supplier: 'FreshSelect' },
  { name: 'HDMI Cable', category: 'Digital', supplier: 'Cable Center' },
  { name: 'Cleaning Wipes', category: 'Home', supplier: 'Daily Supplier' },
]
const sessionRng = createSessionRng()
let cachedSnapshot = null

function buildSessionItems () {
  const now = Date.now()
  const selected = shuffleByRng(itemPool, sessionRng).slice(0, randomInt(4, 6, sessionRng))
  return selected.map((item, index) => {
    const threshold = randomInt(3, 8, sessionRng)
    const stock = Math.max(0, threshold + randomInt(-3, 6, sessionRng))
    return {
      id: makeId(`seed-${index + 1}`),
      name: item.name,
      category: item.category,
      stock,
      threshold,
      supplier: item.supplier,
      expiry: item.category === 'Food' || chance(0.25, sessionRng)
        ? now + randomInt(2, 18, sessionRng) * 86_400_000
        : null,
      velocity: randomInt(1, 3, sessionRng),
      leadTime: randomInt(2, 7, sessionRng),
    }
  })
}

function getSessionItems () {
  if (!cachedSnapshot) {
    cachedSnapshot = { items: buildSessionItems() }
  }
  return JSON.parse(JSON.stringify(cachedSnapshot))
}

export async function fetchInventory () {
  return withLatency(getSessionItems())
}

export async function createPurchaseOrder (payload = {}) {
  const qty = Math.max(1, Number(payload.qty || 1))
  if (!payload.itemId) {
    throw new Error('missing-item')
  }
  return withLatency({
    id: makeId('po'),
    itemId: payload.itemId,
    qty,
    status: 'draft',
    createdAt: Date.now(),
  })
}
