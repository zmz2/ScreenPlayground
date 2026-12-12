import { faker } from '@faker-js/faker'
import { generateChatDataset } from '@/apps/screenchat/data/generateChatDataset'
import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

let dataset = null
const CURRENT_USER = 'Me'
const SESSION_STORAGE_KEY = 'screenchat:mockSession:v1'

const FAILURE_RATE = 0
const NETWORK_DELAY = [180, 420]
const USE_OLLAMA = true
const OLLAMA_MODEL = 'llama3.2:3b'
const OLLAMA_ENDPOINT = 'http://localhost:11434/api/generate'
const OLLAMA_TIMEOUT = 10_000
let useOllama = true

if (typeof localStorage !== 'undefined') {
  const saved = localStorage.getItem('screenchat:useLLM')
  if (saved !== null) {
    useOllama = saved === '1'
  }
}

export function setUseOllama (flag) {
  useOllama = !!flag
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('screenchat:useLLM', useOllama ? '1' : '0')
  }
}

function cloneValue (value) {
  return JSON.parse(JSON.stringify(value ?? null))
}

function readStoredSession () {
  if (typeof localStorage === 'undefined') {
    return null
  }
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return null
    }
    if (!Array.isArray(parsed.conversations)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeStoredSession () {
  if (typeof localStorage === 'undefined' || !dataset) {
    return
  }
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(cloneValue(dataset)))
  } catch {
    // ignore quota / serialization failures in mock mode
  }
}

function hydrateConversationState () {
  const stored = readStoredSession()
  if (!stored) {
    return false
  }
  dataset = cloneValue(stored)
  return true
}

function ensureDataset () {
  if (!dataset) {
    if (!hydrateConversationState()) {
      dataset = generateChatDataset()
      writeStoredSession()
    }
    return
  }
  hydrateConversationState()
}

export function resetScreenchatMockSession () {
  dataset = generateChatDataset()
  writeStoredSession()
}

export function restoreScreenchatMockSession (snapshot = {}) {
  ensureDataset()
  const next = cloneValue(snapshot) || {}
  const nextConversations = Array.isArray(next.conversations)
    ? next.conversations.map(item => {
        const normalized = {
          ...cloneValue(item),
          contact: cloneValue(item.contact || {}),
          messages: Array.isArray(item.messages) ? item.messages.map(message => cloneValue(message)) : [],
          context: cloneValue(item.context || {}),
        }
        normalized.searchText = buildSearchText(normalized)
        return normalized
      })
    : cloneValue(dataset.conversations || [])

  dataset = {
    ...dataset,
    sessionMeta: {
      ...dataset.sessionMeta,
      sessionTag: String(next.sessionTag || dataset.sessionMeta?.sessionTag || ''),
      laneLabel: String(next.laneLabel || dataset.sessionMeta?.laneLabel || ''),
      localModeMessage: String(next.localModeMessage || dataset.sessionMeta?.localModeMessage || ''),
      deskNote: String(next.deskNote || dataset.sessionMeta?.deskNote || ''),
    },
    conversations: nextConversations,
    moments: Array.isArray(next.moments) ? next.moments.map(item => cloneValue(item)) : cloneValue(dataset.moments || []),
    officialAccounts: Array.isArray(next.officialAccounts)
      ? next.officialAccounts.map(item => cloneValue(item))
      : cloneValue(dataset.officialAccounts || []),
    miniPrograms: Array.isArray(next.miniPrograms)
      ? next.miniPrograms.map(item => cloneValue(item))
      : cloneValue(dataset.miniPrograms || []),
  }

  writeStoredSession()
  return cloneValue(dataset)
}

function randomDelay () {
  const [min, max] = NETWORK_DELAY
  return randomInt(min, max)
}

function maybeFail () {
  if (sessionRng() < FAILURE_RATE) {
    throw new Error('Please try again later')
  }
}

function buildSearchText (conversation) {
  return [
    conversation.contact.name,
    conversation.contact.alias,
    conversation.contact.signature,
    conversation.lastMessage,
    conversation.contact.company,
    conversation.contact.title,
    conversation.topic,
    ...(conversation.messages || []).map(message => message.content),
  ]
    .join(' ')
    .toLowerCase()
}

function decorateConversation (conversation) {
  return {
    ...conversation,
    contact: { ...conversation.contact },
    messages: conversation.messages.map(message => ({ ...message })),
    context: { ...conversation.context },
  }
}

function decorateList (list) {
  return list.map(decorateConversation)
}

function applyFilters (list, options) {
  const search = (options.search || '').trim().toLowerCase()
  let filtered = list

  if (search) {
    filtered = filtered.filter(item => item.searchText?.includes(search))
  }

  if (options.unreadOnly) {
    filtered = filtered.filter(item => item.unreadCount > 0)
  }

  if (options.pinnedOnly) {
    filtered = filtered.filter(item => item.pinned)
  }

  return filtered
}

function sortConversations (list) {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1
    }
    return (
      new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    )
  })
}

function withLatency (task, options = {}) {
  const normalized = {
    unstable: true,
    ...options,
  }
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        if (normalized.unstable) {
          maybeFail()
        }
        resolve(task())
      } catch (error) {
        reject(error)
      }
    }, randomDelay())
  })
}

function createMessage (sender, content, timestamp = Date.now()) {
  return {
    id: faker.string.nanoid(10),
    sender,
    content,
    timestamp: new Date(timestamp).toISOString(),
    type: 'text',
    status: sender === 'me' ? 'sent' : 'sent',
    favorite: false,
  }
}

function delay (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function callOllama (prompt) {
  if (!useOllama) {
    return null
  }
  const endpoints = [OLLAMA_ENDPOINT, 'http://127.0.0.1:11434/api/generate']
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT)
  try {
    for (const endpoint of endpoints) {
      let attempts = 0
      while (attempts < 2) {
        attempts += 1
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: OLLAMA_MODEL,
              prompt,
              stream: false,
              temperature: 0.7,
              num_predict: 80,
            }),
            signal: controller.signal,
          })
          if (res.status >= 500) {
            await delay(800)
            continue
          }
          if (!res.ok) {
            break
          }
          const data = await res.json()
          const text = (data?.response || '').trim()
          if (text) {
            return text
          }
        } catch {
          await delay(400)
        }
      }
      try {} catch {
        // try next endpoint
      }
    }
    return null
  } finally {
    clearTimeout(timeout)
  }
}

function buildPrompt (conversation, userMessage) {
  const history = conversation.messages
    .slice(-6)
    .map(msg => `${msg.sender === 'me' ? 'Me' : conversation.contact.name}: ${msg.content}`)
    .join('\n')
  const system = [
    'You are playing the role of the user\'s acquaintance. Keep replies casual and natural in English, under 40 characters.',
    'Topics cover work, travel, life, shopping, family, studies, etc.',
    'Do not use rigid templates or repeat words from the previous sentence.',
  ].join(' ')
  return `${system}\nConversation history:\n${history}\nContact just said: ${userMessage}\nYour reply:`
}

async function generateLLMReply (conversation, userMessage) {
  const prompt = buildPrompt(conversation, userMessage)
  const reply = await callOllama(prompt)
  return reply || buildAutoReply(conversation)
}

function buildAutoReply (conversation) {
  const contact = conversation.contact
  const context = conversation.context || {}
  const replies = [
    `Got it, noted {topic}. I'll follow up on ${context.nextStep || 'next steps'}.`,
    `Received, let me check the details of ${context.deliverable || 'the document'}.`,
    `Flagging risk: ${context.risk || 'schedule risk'}, let's figure it out.`,
    `I'm on my way, ${contact.name.slice(0, 1)} will get back to you once at desk.`,
    `I'll send you the draft before ${context.meetingTime || '20:30'} tonight.`,
    `👌`,
    `Let me set up a meeting with the relevant people, see you at ${context.location || 'the meeting room'}.`,
  ]
  const template = faker.helpers.arrayElement(replies)
  const merged = template
    .replace(/\{topic\}/g, context.topic || conversation.topic || 'this')
    .replace(/\{nextStep\}/g, context.nextStep || 'next steps')
    .replace(/\{deliverable\}/g, context.deliverable || 'document')
    .replace(/\{risk\}/g, context.risk || 'schedule risk')
    .replace(/\{location\}/g, context.location || 'meeting room')
  return merged
}

function createAttachmentMessage (type, content = '') {
  const now = Date.now()
  return {
    id: faker.string.nanoid(10),
    sender: 'me',
    type,
    content,
    timestamp: new Date(now).toISOString(),
    status: 'sent',
  }
}

function decorateMoment (moment) {
  return {
    ...moment,
    author: { ...moment.author },
    photos: moment.photos.map(photo => ({ ...photo })),
    comments: moment.comments.map(comment => ({ ...comment })),
    likes: [...moment.likes],
  }
}

export async function fetchMoments () {
  ensureDataset()
  return withLatency(() => ({
    moments: dataset.moments.map(decorateMoment),
  }))
}

export async function fetchOfficialAccounts () {
  ensureDataset()
  return withLatency(() => ({
    officialAccounts: dataset.officialAccounts.map(item => ({
      ...item,
      latestArticles: item.latestArticles.map(article => ({ ...article })),
    })),
  }))
}

export async function fetchMiniPrograms () {
  ensureDataset()
  return withLatency(() => ({
    miniPrograms: dataset.miniPrograms.map(item => ({ ...item })),
  }))
}

export async function likeMoment (id) {
  ensureDataset()
  return withLatency(() => {
    const target = dataset.moments.find(item => item.id === id)
    if (!target) {
      throw new Error('Moment not found')
    }
    const index = target.likes.indexOf(CURRENT_USER)
    if (index === -1) {
      target.likes.push(CURRENT_USER)
    } else {
      target.likes.splice(index, 1)
    }
    writeStoredSession()
    return decorateMoment(target)
  })
}

export async function commentMoment (id, content) {
  ensureDataset()
  const text = (content || '').trim()
  if (!text) {
    throw new Error('Comment cannot be empty')
  }
  return withLatency(() => {
    const target = dataset.moments.find(item => item.id === id)
    if (!target) {
      throw new Error('Moment not found')
    }
    target.comments.push({
      id: faker.string.nanoid(8),
      author: CURRENT_USER,
      content: text,
    })
    writeStoredSession()
    return decorateMoment(target)
  })
}

export async function createMoment (payload) {
  ensureDataset()
  return withLatency(() => {
    const photos = (payload.photos || []).map(photo => ({
      ...photo,
      id: faker.string.nanoid(8),
    }))
    const moment = {
      id: faker.string.uuid(),
      author: {
        id: 'me',
        name: CURRENT_USER,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(CURRENT_USER)}`,
      },
      content: payload.content || '',
      photos,
      likes: [],
      comments: [],
      createdAt: new Date().toISOString(),
    }
    dataset.moments.unshift(moment)
    writeStoredSession()
    return decorateMoment(moment)
  })
}

export async function listContacts () {
  ensureDataset()
  return withLatency(() => ({
    contacts: dataset.conversations
      .filter(item => !item.isGroup)
      .map(item => ({ ...item.contact })),
  }))
}

export async function openRedPacket (conversationId, messageId) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === conversationId)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    const message = conversation.messages.find(m => m.id === messageId)
    if (!message) {
      throw new Error('Message not found')
    }
    if (message.type !== 'redpacket') {
      throw new Error('Not a red packet message')
    }
    message.meta = { ...message.meta, status: 'Received' }
    message.status = 'read'
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function fetchConversations (options = {}) {
  ensureDataset()
  const normalized = {
    search: '',
    unreadOnly: false,
    pinnedOnly: false,
    ...options,
  }

  return withLatency(() => {
    const filtered = applyFilters(dataset.conversations, normalized)
    const sorted = sortConversations(filtered)
    return {
      conversations: decorateList(sorted),
      total: sorted.length,
      sessionMeta: cloneValue(dataset.sessionMeta || {}),
    }
  }, { unstable: false })
}

export async function fetchConversationById (id) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    return conversation ? decorateConversation(conversation) : null
  }, { unstable: false })
}

export async function markConversationRead (id) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.unreadCount = 0
    for (const message of conversation.messages) {
      if (message.sender === 'me') {
        message.status = 'read'
      }
    }
    writeStoredSession()
    return { id, unreadCount: 0 }
  })
}

export async function togglePinned (id) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.pinned = !conversation.pinned
    writeStoredSession()
    return { id, pinned: conversation.pinned }
  })
}

export async function setBackground (id, background) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.background = background
    writeStoredSession()
    return { id, background }
  })
}

export async function setFontSize (id, fontSize) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.fontSize = fontSize
    writeStoredSession()
    return { id, fontSize }
  })
}

export async function toggleSpecialCare (id) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.specialCare = !conversation.specialCare
    writeStoredSession()
    return { id, specialCare: conversation.specialCare }
  })
}

export async function toggleBlocked (id) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.blocked = !conversation.blocked
    writeStoredSession()
    return { id, blocked: conversation.blocked }
  })
}

export async function deleteConversation (id) {
  ensureDataset()
  return withLatency(() => {
    const index = dataset.conversations.findIndex(item => item.id === id)
    if (index === -1) {
      throw new Error('Conversation not found')
    }
    const [removed] = dataset.conversations.splice(index, 1)
    writeStoredSession()
    return decorateConversation(removed)
  })
}

export async function clearConversation (id) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === id)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.messages = []
    conversation.lastMessage = ''
    conversation.lastMessageAt = null
    conversation.unreadCount = 0
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function sendMessage (conversationId, content) {
  ensureDataset()
  const text = (content || '').trim()
  if (!text) {
    throw new Error('Message content cannot be empty')
  }

  return withLatency(async () => {
    const conversation = dataset.conversations.find(
      item => item.id === conversationId,
    )
    if (!conversation) {
      throw new Error('Conversation not found')
    }

    const outgoing = createMessage('me', text)
    outgoing.status = 'sent'
    conversation.messages.push(outgoing)
    conversation.lastMessage = outgoing.content
    conversation.lastMessageAt = outgoing.timestamp
    conversation.unreadCount = 0
    conversation.searchText = buildSearchText(conversation)

    if (!conversation.blocked && sessionRng() < 0.65) {
      const replyDelay = faker.number.int({ min: 1, max: 5 }) * 60 * 1000
      const replyText = await generateLLMReply(conversation, text)
      const reply = createMessage('contact', replyText, Date.now() + replyDelay)
      conversation.messages.push(reply)
      conversation.lastMessage = reply.content
      conversation.lastMessageAt = reply.timestamp
      conversation.unreadCount += 1
      conversation.searchText = buildSearchText(conversation)
    }

    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function sendAttachment (conversationId, type, payload = {}) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === conversationId)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    const defaults = {
      image: { name: 'Image', url: `https://picsum.photos/seed/${conversationId}-${Date.now()}/360/240` },
      file: { name: 'File', size: '1.2 MB' },
      video: { name: 'Video', duration: '00:20' },
      payment: { amount: '88.00', note: 'Transfer', status: 'Pending' },
      redpacket: { note: 'Best wishes', status: 'Unopened' },
      article: { title: 'Shared Article', summary: 'Featured content', cover: `https://picsum.photos/seed/${Date.now()}/480/320` },
    }
    const message = {
      id: faker.string.nanoid(10),
      sender: 'me',
      type,
      content: payload.content || '',
      meta: { ...defaults[type], ...payload.meta },
      timestamp: new Date().toISOString(),
      status: 'sent',
      favorite: false,
    }
    conversation.messages.push(message)
    conversation.lastMessage = message.content || `[${type}]`
    conversation.lastMessageAt = message.timestamp
    conversation.unreadCount = 0
    conversation.searchText = buildSearchText(conversation)
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function forwardMessage (sourceConversationId, messageId, targetConversationId) {
  ensureDataset()
  return withLatency(() => {
    const source = dataset.conversations.find(item => item.id === sourceConversationId)
    const target = dataset.conversations.find(item => item.id === targetConversationId)
    if (!source || !target) {
      throw new Error('Conversation not found')
    }
    const original = source.messages.find(m => m.id === messageId)
    if (!original) {
      throw new Error('Message not found')
    }
    const forwarded = {
      ...original,
      id: faker.string.nanoid(10),
      sender: 'me',
      forwardedFrom: source.contact.name,
      timestamp: new Date().toISOString(),
      status: 'sent',
    }
    target.messages.push(forwarded)
    target.lastMessage = forwarded.content || `[${forwarded.type || 'message'}]`
    target.lastMessageAt = forwarded.timestamp
    target.unreadCount = 0
    target.searchText = buildSearchText(target)
    writeStoredSession()
    return decorateConversation(target)
  })
}

export async function recallMessage (conversationId, messageId) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === conversationId)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    const message = conversation.messages.find(m => m.id === messageId)
    if (!message) {
      throw new Error('Message not found')
    }
    message.type = 'system'
    message.content = 'You recalled a message'
    message.status = 'sent'
    message.favorite = false
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

function buildNewContact () {
  const fullName = faker.person.fullName()
  return {
    id: faker.string.uuid(),
    name: fullName,
    alias: faker.internet.username({ firstName: fullName.split(' ')[0] }),
    avatar: faker.image.avatar(),
    city: faker.location.city(),
    company: faker.company.name(),
    title: faker.person.jobTitle(),
    status: 'Online',
    signature: faker.lorem.sentence(),
    lastOnlineAt: new Date().toISOString(),
  }
}

export async function addNewContact () {
  ensureDataset()
  return withLatency(() => {
    const contact = buildNewContact()
    const conversation = {
      id: contact.id,
      contactId: contact.id,
      contact,
      messages: [],
      lastMessage: '',
      lastMessageAt: null,
      unreadCount: 0,
      pinned: false,
      specialCare: false,
      blocked: false,
      topic: 'New Contact',
      context: {},
      searchText: contact.name.toLowerCase(),
      background: 'default',
      fontSize: 'medium',
    }
    dataset.conversations.unshift(conversation)
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function removeContact (id) {
  ensureDataset()
  return withLatency(() => {
    const index = dataset.conversations.findIndex(item => item.id === id)
    if (index === -1) {
      throw new Error('Contact not found')
    }
    const [removed] = dataset.conversations.splice(index, 1)
    writeStoredSession()
    return decorateConversation(removed)
  })
}

export async function createGroupConversation (name, memberIds = []) {
  ensureDataset()
  return withLatency(() => {
    const pool = dataset.conversations.filter(item => !item.isGroup).map(item => item.contact)
    const members = memberIds.length > 0
      ? pool.filter(contact => memberIds.includes(contact.id))
      : faker.helpers
          .arrayElements(pool, Math.min(3, pool.length))
    const contact = {
      id: faker.string.uuid(),
      name: name || `Group ${faker.word.adjective()} ${faker.word.noun()}`,
      alias: '',
      avatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(name || '')}`,
      city: '',
      company: '',
      title: 'Group',
      status: 'Online',
      signature: '',
      lastOnlineAt: new Date().toISOString(),
    }
    const conversation = {
      id: contact.id,
      contactId: contact.id,
      contact,
      messages: [],
      lastMessage: '',
      lastMessageAt: null,
      unreadCount: 0,
      pinned: false,
      specialCare: false,
      blocked: false,
      topic: 'Group Chat',
      context: { members },
      isGroup: true,
      background: 'default',
      fontSize: 'medium',
      searchText: contact.name.toLowerCase(),
    }
    dataset.conversations.unshift(conversation)
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function addGroupMember (conversationId, memberIds = []) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === conversationId)
    if (!conversation || !conversation.isGroup) {
      throw new Error('Group chat not found')
    }
    conversation.context = conversation.context || {}
    conversation.context.members = conversation.context.members || []
    const existingIds = new Set(conversation.context.members.map(m => m.id))
    const pool = dataset.conversations.filter(item => !item.isGroup).map(item => item.contact)
    const candidates = memberIds.length > 0
      ? pool.filter(c => memberIds.includes(c.id))
      : [faker.helpers.arrayElement(pool)]
    for (const candidate of candidates) {
      if (candidate && !existingIds.has(candidate.id)) {
        conversation.context.members.push({ ...candidate })
      }
    }
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function deleteMessage (conversationId, messageId) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === conversationId)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    conversation.messages = conversation.messages.filter(m => m.id !== messageId)
    const last = conversation.messages.at(-1)
    conversation.lastMessage = last ? last.content || `[${last.type || 'message'}]` : ''
    conversation.lastMessageAt = last ? last.timestamp : null
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function toggleMessageFavorite (conversationId, messageId) {
  ensureDataset()
  return withLatency(() => {
    const conversation = dataset.conversations.find(item => item.id === conversationId)
    if (!conversation) {
      throw new Error('Conversation not found')
    }
    const message = conversation.messages.find(m => m.id === messageId)
    if (!message) {
      throw new Error('Message not found')
    }
    message.favorite = !message.favorite
    writeStoredSession()
    return decorateConversation(conversation)
  })
}

export async function receiveRandomMessage () {
  ensureDataset()
  return withLatency(async () => {
    if (dataset.conversations.length === 0) {
      throw new Error('No conversations')
    }
    const target = faker.helpers.arrayElement(dataset.conversations)
    if (!target) {
      throw new Error('No conversations')
    }
    const incoming = createMessage('contact', await generateLLMReply(target, ''))
    incoming.status = 'sent'
    target.messages.push(incoming)
    target.lastMessage = incoming.content
    target.lastMessageAt = incoming.timestamp
    target.unreadCount += 1
    target.searchText = buildSearchText(target)
    writeStoredSession()
    return decorateConversation(target)
  })
}
