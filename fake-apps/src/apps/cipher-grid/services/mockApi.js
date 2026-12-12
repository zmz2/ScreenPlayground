import { chance, createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const STORAGE_KEY = 'cipher-grid-session-v4'

export const CIPHER_GRID_DEFAULT_PIN = '246810'

function wait (ms = 110) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function clone (value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // fall through for reactive proxies
    }
  }
  return JSON.parse(JSON.stringify(value))
}

function hashPin (value) {
  const text = String(value || '')
  let hash = 0
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) - hash + text.charCodeAt(index)) >>> 0
  }
  return `h${hash.toString(16).padStart(8, '0')}`
}

const titlePool = [
  'Apple Account',
  'Travel Insurance Platform',
  'Cloud Backup Space',
  'Brokerage Cash Account',
  'Company SSO',
  'Production Portal',
  'Design Asset Library',
  'Emergency Contact',
]
const notePool = [
  'View only after unlocking.',
  'Authenticator and backup email linked.',
  'Password rotated recently.',
  'Whitelist-only device login enabled.',
  'Recommend re-verifying 2FA before month-end.',
]
const vaultTagPool = ['North Tower Session', 'Silent Session', 'Cold Storage Session', 'Sync Session', 'Graphite Session']
const vaultTonePool = ['Frost White', 'Iron Blue', 'Graphite', 'Silver Mist', 'Lead Gray']
const storagePool = ['Secure Folder A-1', 'Encrypted Volume V3', 'Cold Backup Drawer B-12', 'Vault Mirror C-2', 'Isolated Vault-A']
const twoFactorPool = ['Authenticator', 'Hardware Key', 'Backup Email', 'SMS Backup']
const securityTierPool = ['High Strength', 'Needs Rotation', 'Shared Warning', 'Long-Unverified']
const sessionRng = createSessionRng()
let cachedInitialState = null

function randomPassword (length = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
  return Array.from({ length }, () => chars[Math.floor(sessionRng() * chars.length)]).join('')
}

function recentIso (daysAgo = 0) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  date.setHours(randomInt(6, 22, sessionRng), randomInt(0, 59, sessionRng), 0, 0)
  return date.toISOString()
}

function buildInitialState () {
  const sessionTag = `${pickByRng(vaultTagPool, sessionRng)}-${pickByRng(vaultTonePool, sessionRng)}-${randomInt(12, 98, sessionRng)}`
  const vaultLocation = pickByRng(storagePool, sessionRng) || 'Secure Folder A-1'
  const state = clone(seedState)
  state.entries = state.entries.map((entry, index) => ({
    ...entry,
    title: pickByRng(titlePool, sessionRng) || entry.title,
    username: `${String(entry.username || 'cipher').split('@')[0]}${randomInt(1, 99, sessionRng)}${entry.username.includes('@') ? '@vaultmail.pro' : ''}`,
    password: randomPassword(randomInt(12, 16, sessionRng)),
    notes: pickByRng(notePool, sessionRng) || entry.notes,
    updatedAt: recentIso(randomInt(0, 12, sessionRng)),
    createdAt: recentIso(randomInt(16, 60, sessionRng)),
    lastOpenedAt: recentIso(randomInt(0, 5, sessionRng)),
    lastCopiedAt: chance(0.55, sessionRng) ? recentIso(randomInt(0, 8, sessionRng)) : '',
    copyCount: randomInt(0, 6, sessionRng),
    favorite: chance(0.35, sessionRng),
    rotationWindowDays: pickByRng([14, 21, 30, 45], sessionRng) || 30,
    storageSlot: `${vaultLocation} / ${String.fromCharCode(65 + (index % 5))}-${randomInt(1, 18, sessionRng)}`,
    twoFactorMode: pickByRng(twoFactorPool, sessionRng) || 'Authenticator',
    securityTier: pickByRng(securityTierPool, sessionRng) || 'High Strength',
  }))
  state.selectedGroupId = pickByRng(['personal', 'finance', 'work', 'secure-notes'], sessionRng) || 'finance'
  state.sessionMeta = {
    sessionTag,
    vaultLocation,
    lastSyncAt: recentIso(randomInt(0, 3, sessionRng)),
    offlineReplica: `vault://${slugPart(sessionTag)}/${randomInt(100, 999, sessionRng)}`,
  }
  state.generator = {
    ...state.generator,
    length: randomInt(14, 22, sessionRng),
    includeUpper: true,
    includeLower: true,
    includeNumbers: true,
    includeSymbols: chance(0.55, sessionRng),
  }
  state.sync = {
    status: 'idle',
  }
  return state
}

function slugPart (text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u4E00-\u9FA5]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildInitialState()
  }
  return clone(cachedInitialState)
}

const seedState = {
  masterHash: hashPin(CIPHER_GRID_DEFAULT_PIN),
  security: {
    failedAttempts: 0,
    lockUntil: '',
  },
  groups: [
    { id: 'personal', name: 'Personal', parentId: '', order: 10 },
    { id: 'finance', name: 'Finance', parentId: '', order: 20 },
    { id: 'finance-banking', name: 'Bank Accounts', parentId: 'finance', order: 21 },
    { id: 'finance-invest', name: 'Investment', parentId: 'finance', order: 22 },
    { id: 'work', name: 'Work', parentId: '', order: 30 },
    { id: 'secure-notes', name: 'Secure Notes', parentId: '', order: 40 },
  ],
  entries: [
    {
      id: 'cred-001',
      groupId: 'personal',
      title: 'Apple Account',
      username: 'lane.cipher@icloud.com',
      password: 'Y8t!k31Qn4Bf',
      notes: 'Unlocks only with local Face ID.',
      updatedAt: '2026-02-28T09:00:00.000Z',
      createdAt: '2026-02-02T09:00:00.000Z',
    },
    {
      id: 'cred-002',
      groupId: 'personal',
      title: 'Gaming Console',
      username: 'lanecore',
      password: 'M0n0#Grid$29',
      notes: 'Two-step verification bound to authenticator.',
      updatedAt: '2026-02-27T11:20:00.000Z',
      createdAt: '2026-02-04T11:20:00.000Z',
    },
    {
      id: 'cred-003',
      groupId: 'personal',
      title: 'Photo Backup Space',
      username: 'lane.photo',
      password: 'aP7$eM5!oQ2',
      notes: 'Archive lifecycle enabled.',
      updatedAt: '2026-02-25T08:20:00.000Z',
      createdAt: '2026-02-01T08:20:00.000Z',
    },
    {
      id: 'cred-004',
      groupId: 'personal',
      title: 'Travel Insurance Platform',
      username: 'lane.travel',
      password: 'N2#xA7!kP4d',
      notes: 'Use only for claims.',
      updatedAt: '2026-02-24T18:48:00.000Z',
      createdAt: '2026-01-28T18:48:00.000Z',
    },
    {
      id: 'cred-005',
      groupId: 'finance-banking',
      title: 'Main Bank Card',
      username: 'lane.bank',
      password: 'B9@rK3!fP2w',
      notes: 'Hardware token required for transfers.',
      updatedAt: '2026-02-28T10:36:00.000Z',
      createdAt: '2026-01-24T10:36:00.000Z',
    },
    {
      id: 'cred-006',
      groupId: 'finance-banking',
      title: 'Brokerage Cash Account',
      username: 'lane.cash',
      password: 'Q6!pT2$wA8k',
      notes: 'Whitelist-only for withdrawals.',
      updatedAt: '2026-02-27T14:16:00.000Z',
      createdAt: '2026-01-19T14:16:00.000Z',
    },
    {
      id: 'cred-007',
      groupId: 'finance-invest',
      title: 'Retirement Account',
      username: 'lane.retire',
      password: 'R7#nP3!mK5x',
      notes: 'Mobile read-only credentials.',
      updatedAt: '2026-02-23T10:01:00.000Z',
      createdAt: '2026-01-14T10:01:00.000Z',
    },
    {
      id: 'cred-008',
      groupId: 'finance-invest',
      title: 'Hardware Wallet',
      username: 'lane.hardware',
      password: 'H8$zQ1!vN6a',
      notes: 'Recovery phrase stored in two separate locations.',
      updatedAt: '2026-02-19T20:17:00.000Z',
      createdAt: '2026-01-05T20:17:00.000Z',
    },
    {
      id: 'cred-009',
      groupId: 'work',
      title: 'Company SSO',
      username: 'lane.h',
      password: 'S4!oP9#dL2q',
      notes: 'Rotated every 14 days.',
      updatedAt: '2026-02-27T09:50:00.000Z',
      createdAt: '2026-01-16T09:50:00.000Z',
    },
    {
      id: 'cred-010',
      groupId: 'work',
      title: 'Production Portal',
      username: 'lane.prod',
      password: 'P1!cX7@tW9k',
      notes: 'Emergency access requires approval.',
      updatedAt: '2026-02-21T12:12:00.000Z',
      createdAt: '2026-01-09T12:12:00.000Z',
    },
    {
      id: 'cred-011',
      groupId: 'secure-notes',
      title: 'Emergency Contact',
      username: '138-0013-8000',
      password: 'Emergency Password',
      notes: 'For emergency use only, on record.',
      updatedAt: '2026-02-22T06:40:00.000Z',
      createdAt: '2026-01-01T06:40:00.000Z',
    },
  ],
  selectedGroupId: 'finance',
  generator: {
    length: 18,
    includeUpper: true,
    includeLower: true,
    includeNumbers: true,
    includeSymbols: false,
  },
}

function readStorage () {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return null
  }
  const raw = window.sessionStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeStorage (value) {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return
  }
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

export async function fetchCipherGridState () {
  await wait(150)
  const local = readStorage()
  if (local) {
    return clone(local)
  }
  const seeded = getInitialState()
  writeStorage(seeded)
  return seeded
}

export async function persistCipherGridState (state) {
  await wait(80)
  const safeState = clone(state)
  writeStorage(safeState)
  return { ok: true, updatedAt: new Date().toISOString() }
}

export function hashCipherGridPin (value) {
  return hashPin(value)
}

const noteCategories = ['Finance', 'Medical', 'Personal', 'Work']
const secureNotes = [
  { id: 'sn-001', title: 'Backup Funds', category: 'Finance', content: 'Backup account ending in 8823, emergency contact Manager Zhang', updatedAt: '2026-03-15' },
  { id: 'sn-002', title: 'Physical Exam Notes', category: 'Medical', content: 'Annual exam shows high blood pressure, follow-up needed', updatedAt: '2026-03-10' },
  { id: 'sn-003', title: 'Home WiFi Password', category: 'Personal', content: 'HomeNet#2026!', updatedAt: '2026-03-01' },
  { id: 'sn-004', title: 'Server SSH Key Notes', category: 'Work', content: 'Prod Server: ssh-rsa AAAA... backed up to encrypted USB drive', updatedAt: '2026-02-28' },
  { id: 'sn-005', title: 'Insurance Policy Number', category: 'Finance', content: 'Critical illness policy: INS-2026-448821', updatedAt: '2026-02-20' },
  { id: 'sn-006', title: 'Allergy Medication List', category: 'Medical', content: 'Penicillin allergy, avoid amoxicillin', updatedAt: '2026-01-15' },
]

const passwordStrengthData = [
  { id: 'ps-001', title: 'Apple Account', groupName: 'Personal', strength: 'strong', score: 92, strengthLabel: 'Strong', passwordLength: 16, updatedAt: '2026-02-28' },
  { id: 'ps-002', title: 'Travel Insurance Platform', groupName: 'Personal', strength: 'strong', score: 88, strengthLabel: 'Strong', passwordLength: 14, updatedAt: '2026-02-24' },
  { id: 'ps-003', title: 'Main Bank Card', groupName: 'Finance', strength: 'medium', score: 65, strengthLabel: 'Medium', passwordLength: 12, updatedAt: '2026-02-28' },
  { id: 'ps-004', title: 'Company SSO', groupName: 'Work', strength: 'strong', score: 95, strengthLabel: 'Strong', passwordLength: 18, updatedAt: '2026-02-27' },
  { id: 'ps-005', title: 'Production Portal', groupName: 'Work', strength: 'strong', score: 90, strengthLabel: 'Strong', passwordLength: 16, updatedAt: '2026-02-21' },
  { id: 'ps-006', title: 'Hardware Wallet', groupName: 'Finance', strength: 'weak', score: 25, strengthLabel: 'Weak', passwordLength: 8, updatedAt: '2026-02-19' },
  { id: 'ps-007', title: 'Emergency Contact', groupName: 'Secure Notes', strength: 'weak', score: 20, strengthLabel: 'Weak', passwordLength: 6, updatedAt: '2026-02-22' },
  { id: 'ps-008', title: 'Brokerage Cash Account', groupName: 'Finance', strength: 'medium', score: 70, strengthLabel: 'Medium', passwordLength: 14, updatedAt: '2026-02-27' },
]

const securityAuditData = {
  score: 68,
  issues: [
    { type: 'reused', title: 'Reused Passwords', description: 'The following accounts use the same or similar passwords. Immediate rotation recommended.', severity: 'critical', count: 3, action: 'Rotate passwords now' },
    { type: 'weak', title: 'Weak Password Detection', description: 'Passwords shorter than 8 characters or missing special characters risk brute-force attacks.', severity: 'critical', count: 2, action: 'Strengthen passwords' },
    { type: 'old', title: 'Long-Unchanged Passwords', description: 'Passwords unchanged for over 90 days. Regular rotation reduces leak risk.', severity: 'warning', count: 4, action: 'Plan password rotation' },
    { type: 'compromised', title: 'Suspected Breached Passwords', description: 'The following passwords have appeared in public data breaches.', severity: 'warning', count: 1, action: 'Change passwords now' },
  ],
  recommendations: [
    'Enable two-factor authentication on all accounts',
    'Use password generator to create 16+ character passwords with special characters',
    'Rotate important account passwords every 90 days',
    'Avoid using the same password across different websites',
    'Regularly check for password breach status',
  ],
}

export async function fetchSecureNotes () {
  await wait()
  return clone(secureNotes)
}

export async function createSecureNote (data) {
  await wait()
  const note = { id: `sn-${Date.now()}`, ...data, updatedAt: new Date().toISOString().split('T')[0] }
  secureNotes.unshift(note)
  return clone(note)
}

export async function deleteSecureNote (id) {
  await wait()
  const idx = secureNotes.findIndex(n => n.id === id)
  if (idx !== -1) {
    secureNotes.splice(idx, 1)
  }
  return { ok: true }
}

export async function fetchPasswordStrengthList () {
  await wait()
  return clone(passwordStrengthData)
}

export async function fetchSecurityAudit () {
  await wait(200)
  return clone(securityAuditData)
}
