import { chance, createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const STORAGE_KEY = 'fakeapps:fengjian:v1'

const seedState = {
  accounts: [
    {
      id: 'acc-private',
      email: 'me@private-mail.local',
      displayName: 'Private Email',
      imapHost: 'imap.private-mail.local',
      imapPort: 993,
      imapSecurity: 'SSL/TLS',
      smtpHost: 'smtp.private-mail.local',
      smtpPort: 465,
      smtpSecurity: 'SSL/TLS',
      username: 'me@private-mail.local',
      passwordEncrypted: 'enc::c2VjcmV0LXBhc3MtMDE=',
      signature: 'Best regards,\n',
      syncPolicy: {
        wifiOnly: true,
        mode: 'manual',
        intervalMinutes: 30,
        days: 30,
      },
      isDefault: true,
      lastSyncAt: '2026-03-04T08:05:00.000Z',
    },
    {
      id: 'acc-work',
      email: 'analyst@local-work.mail',
      displayName: 'Work Email',
      imapHost: 'imap.local-work.mail',
      imapPort: 993,
      imapSecurity: 'SSL/TLS',
      smtpHost: 'smtp.local-work.mail',
      smtpPort: 465,
      smtpSecurity: 'SSL/TLS',
      username: 'analyst@local-work.mail',
      passwordEncrypted: 'enc::d29yay1wYXNzLTAx',
      signature: 'Sent from Fengjian\nSecure communication, protect privacy',
      syncPolicy: {
        wifiOnly: false,
        mode: 'interval',
        intervalMinutes: 15,
        days: 90,
      },
      isDefault: false,
      lastSyncAt: '2026-03-04T07:48:00.000Z',
    },
  ],
  folders: [
    { id: 'fd-inbox-private', accountId: 'acc-private', name: 'Inbox', path: 'INBOX', type: 'inbox', subscribed: true },
    { id: 'fd-sent-private', accountId: 'acc-private', name: 'Sent', path: 'Sent', type: 'sent', subscribed: true },
    { id: 'fd-draft-private', accountId: 'acc-private', name: 'Drafts', path: 'Drafts', type: 'draft', subscribed: true },
    { id: 'fd-trash-private', accountId: 'acc-private', name: 'Trash', path: 'Trash', type: 'trash', subscribed: true },
    { id: 'fd-archive-private', accountId: 'acc-private', name: 'Archive', path: 'Archive', type: 'archive', subscribed: true },
    { id: 'fd-custom-travel', accountId: 'acc-private', name: 'Travel', path: 'Custom/Travel', type: 'custom', subscribed: true },

    { id: 'fd-inbox-work', accountId: 'acc-work', name: 'Inbox', path: 'INBOX', type: 'inbox', subscribed: true },
    { id: 'fd-sent-work', accountId: 'acc-work', name: 'Sent', path: 'Sent', type: 'sent', subscribed: true },
    { id: 'fd-draft-work', accountId: 'acc-work', name: 'Drafts', path: 'Drafts', type: 'draft', subscribed: true },
    { id: 'fd-trash-work', accountId: 'acc-work', name: 'Trash', path: 'Trash', type: 'trash', subscribed: true },
    { id: 'fd-archive-work', accountId: 'acc-work', name: 'Archive', path: 'Archive', type: 'archive', subscribed: true },
    { id: 'fd-custom-legal', accountId: 'acc-work', name: 'Legal', path: 'Custom/Legal', type: 'custom', subscribed: true },
  ],
  tags: [
    { id: 'tag-urgent', name: 'Urgent', color: '#d14f4f' },
    { id: 'tag-finance', name: 'Finance', color: '#4f7fd1' },
    { id: 'tag-project', name: 'Project A', color: '#8c6bd9' },
    { id: 'tag-family', name: 'Family', color: '#2e9967' },
  ],
  rules: [
    {
      id: 'rule-1',
      name: 'From finance domain',
      conditions: [
        { field: 'from', operator: 'contains', value: '@finance.local' },
      ],
      targetFolder: 'Custom/Legal',
      targetTag: 'tag-finance',
    },
    {
      id: 'rule-2',
      name: 'Subject contains invoice',
      conditions: [
        { field: 'subject', operator: 'contains', value: 'invoice' },
      ],
      targetFolder: '',
      targetTag: 'tag-finance',
    },
  ],
  mails: [
    {
      id: 'mail-001',
      accountId: 'acc-private',
      uid: 'UID-001',
      subject: 'March Family Gathering Plan',
      from: 'mom@example.local',
      toList: ['me@private-mail.local'],
      ccList: [],
      bccList: [],
      date: '2026-03-03T20:15:00.000Z',
      bodyHtml: '<p>Weekend dinner location confirmed, see menu attachment.</p>',
      bodyText: 'Weekend dinner location confirmed, see menu attachment.',
      preview: 'Weekend dinner location confirmed, see menu attachment.',
      isRead: false,
      isStarred: true,
      hasAttachment: true,
      threadId: 'th-family-01',
      folderPath: 'INBOX',
      tags: ['tag-family'],
      isBurnAfterRead: false,
      conversationSubject: 'March Family Gathering Plan',
    },
    {
      id: 'mail-002',
      accountId: 'acc-private',
      uid: 'UID-002',
      subject: 'Re: March Family Gathering Plan',
      from: 'me@private-mail.local',
      toList: ['mom@example.local'],
      ccList: [],
      bccList: [],
      date: '2026-03-03T21:02:00.000Z',
      bodyHtml: '<p>Got it, I will bring dessert.</p>',
      bodyText: 'Got it, I will bring dessert.',
      preview: 'Got it, I will bring dessert.',
      isRead: true,
      isStarred: false,
      hasAttachment: false,
      threadId: 'th-family-01',
      folderPath: 'Sent',
      tags: ['tag-family'],
      isBurnAfterRead: false,
      conversationSubject: 'March Family Gathering Plan',
    },
    {
      id: 'mail-003',
      accountId: 'acc-private',
      uid: 'UID-003',
      subject: 'Flight Confirmation',
      from: 'booking@trip.local',
      toList: ['me@private-mail.local'],
      ccList: [],
      bccList: [],
      date: '2026-03-02T11:18:00.000Z',
      bodyHtml: '<p>Your itinerary is confirmed, e-ticket attached.</p>',
      bodyText: 'Your itinerary is confirmed, e-ticket attached.',
      preview: 'Your itinerary is confirmed, e-ticket attached.',
      isRead: true,
      isStarred: false,
      hasAttachment: true,
      threadId: 'th-trip-01',
      folderPath: 'Custom/Travel',
      tags: [],
      isBurnAfterRead: false,
      conversationSubject: 'Flight Confirmation',
    },
    {
      id: 'mail-004',
      accountId: 'acc-work',
      uid: 'UID-004',
      subject: 'Project A Weekly Report (Reply Required)',
      from: 'pm@local-work.mail',
      toList: ['analyst@local-work.mail'],
      ccList: ['team@local-work.mail'],
      bccList: [],
      date: '2026-03-04T08:16:00.000Z',
      bodyHtml: '<p>Please add risk items before 18:00 today.</p>',
      bodyText: 'Please add risk items before 18:00 today.',
      preview: 'Please add risk items before 18:00 today.',
      isRead: false,
      isStarred: true,
      hasAttachment: false,
      threadId: 'th-projectA-07',
      folderPath: 'INBOX',
      tags: ['tag-urgent', 'tag-project'],
      isBurnAfterRead: false,
      conversationSubject: 'Project A Weekly Report (Reply Required)',
    },
    {
      id: 'mail-005',
      accountId: 'acc-work',
      uid: 'UID-005',
      subject: 'Invoice Title Update Notice',
      from: 'billing@finance.local',
      toList: ['analyst@local-work.mail'],
      ccList: [],
      bccList: [],
      date: '2026-03-01T10:32:00.000Z',
      bodyHtml: '<p>Attachment contains this month invoice details, please verify.</p>',
      bodyText: 'Attachment contains this month invoice details, please verify.',
      preview: 'Attachment contains this month invoice details, please verify.',
      isRead: true,
      isStarred: false,
      hasAttachment: true,
      threadId: 'th-finance-03',
      folderPath: 'INBOX',
      tags: ['tag-finance'],
      isBurnAfterRead: false,
      conversationSubject: 'Invoice Title Update Notice',
    },
    {
      id: 'mail-006',
      accountId: 'acc-work',
      uid: 'UID-006',
      subject: 'Meeting Minutes 2026-03-03',
      from: 'assistant@local-work.mail',
      toList: ['analyst@local-work.mail'],
      ccList: ['pm@local-work.mail'],
      bccList: [],
      date: '2026-03-03T19:40:00.000Z',
      bodyHtml: '<p>Minutes in PDF attachment, key items highlighted.</p>',
      bodyText: 'Minutes in PDF attachment, key items highlighted.',
      preview: 'Minutes in PDF attachment, key items highlighted.',
      isRead: false,
      isStarred: false,
      hasAttachment: true,
      threadId: 'th-minutes-02',
      folderPath: 'INBOX',
      tags: ['tag-project'],
      isBurnAfterRead: false,
      conversationSubject: 'Meeting Minutes 2026-03-03',
    },
    {
      id: 'mail-007',
      accountId: 'acc-work',
      uid: 'UID-007',
      subject: 'Contract Terms Revision Suggestion',
      from: 'legal@local-work.mail',
      toList: ['analyst@local-work.mail'],
      ccList: [],
      bccList: [],
      date: '2026-02-28T13:20:00.000Z',
      bodyHtml: '<p>Please provide revision feedback by Wednesday.</p>',
      bodyText: 'Please provide revision feedback by Wednesday.',
      preview: 'Please provide revision feedback by Wednesday.',
      isRead: true,
      isStarred: true,
      hasAttachment: false,
      threadId: 'th-legal-01',
      folderPath: 'Custom/Legal',
      tags: [],
      isBurnAfterRead: false,
      conversationSubject: 'Contract Terms Revision Suggestion',
    },
    {
      id: 'mail-008',
      accountId: 'acc-private',
      uid: 'UID-008',
      subject: 'Burn After Reading Demo Mail',
      from: 'explore@fengjian.local',
      toList: ['me@private-mail.local'],
      ccList: [],
      bccList: [],
      date: '2026-03-04T07:20:00.000Z',
      bodyHtml: '<p>This is a burn-after-read reminder email.</p>',
      bodyText: 'This is a burn-after-read reminder email.',
      preview: 'This is a burn-after-read reminder email.',
      isRead: false,
      isStarred: false,
      hasAttachment: false,
      threadId: 'th-burn-mail',
      folderPath: 'INBOX',
      tags: [],
      isBurnAfterRead: true,
      conversationSubject: 'Burn After Reading Demo Mail',
    },
  ],
  attachments: [
    {
      id: 'att-001',
      mailId: 'mail-001',
      fileName: 'Menu.png',
      fileSize: 482_120,
      mimeType: 'image/png',
      localPath: 'local://attachments/menu.png',
    },
    {
      id: 'att-002',
      mailId: 'mail-003',
      fileName: 'ticket.pdf',
      fileSize: 1_280_450,
      mimeType: 'application/pdf',
      localPath: 'local://attachments/ticket.pdf',
    },
    {
      id: 'att-003',
      mailId: 'mail-005',
      fileName: 'invoice-list.xlsx',
      fileSize: 345_678,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      localPath: 'local://attachments/invoice-list.xlsx',
    },
    {
      id: 'att-004',
      mailId: 'mail-006',
      fileName: 'minutes-0303.pdf',
      fileSize: 892_234,
      mimeType: 'application/pdf',
      localPath: 'local://attachments/minutes-0303.pdf',
    },
  ],
  drafts: [
    {
      id: 'draft-001',
      accountId: 'acc-work',
      toList: ['pm@local-work.mail'],
      ccList: [],
      bccList: [],
      subject: 'Project A Risk Supplement (Draft)',
      body: 'Here are the risk items I added:\n1. Supply chain volatility\n2. Acceptance milestone delays',
      bodyMode: 'plain',
      attachments: [],
      scheduleAt: '',
      createdAt: '2026-03-04T08:10:00.000Z',
      updatedAt: '2026-03-04T08:12:00.000Z',
      minimized: true,
    },
  ],
  sendQueue: [
    {
      id: 'queue-001',
      accountId: 'acc-private',
      draftId: 'draft-queued-001',
      toList: ['friend@example.local'],
      subject: 'Sending Reminder',
      body: 'No network connection, this email will be queued for sending.',
      attachments: [],
      scheduleAt: '',
      queuedAt: '2026-03-04T07:10:00.000Z',
      status: 'pending',
    },
  ],
  settings: {
    lockEnabled: true,
    lockHash: 'hash::6c6f63616c70617373',
    unlockHint: 'Default password: localpass',
    themeMode: 'auto',
    autoLockSeconds: 90,
    exploreMode: true,
    lastUnlockAt: '',
  },
  securityLogs: [
    {
      id: 'sec-001',
      action: 'app_lock',
      at: '2026-03-04T06:40:00.000Z',
      detail: 'Auto lock',
    },
  ],
}

const mailSubjectPool = [
  'Weekly Report Supplement',
  'Travel Itinerary Confirmation',
  'Contract Revision Reminder',
  'Project A Risk Receipt',
  'Invoice Archive Notice',
  'Family Gathering Plan',
  'Budget Review Result',
]
const previewPool = [
  'Attachments and body updated synchronously, please check.',
  'This update only includes core item summary.',
  'Please confirm if any additions by end of day today.',
  'Email thread has generated a new processing task.',
  'For countersignature, please reply directly to email thread.',
]
const sessionRng = createSessionRng()
let cachedInitialState = null

function sleep (ms = 90) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function clone (value) {
  return JSON.parse(JSON.stringify(value))
}

function recentIso (hoursAgo = 1) {
  return new Date(Date.now() - hoursAgo * 3_600_000 - randomInt(0, 45, sessionRng) * 60_000).toISOString()
}

function buildInitialState () {
  const state = clone(seedState)
  state.accounts = state.accounts.map((account, index) => ({
    ...account,
    syncPolicy: {
      ...account.syncPolicy,
      mode: pickByRng(['manual', 'interval', 'on-open'], sessionRng) || account.syncPolicy.mode,
      intervalMinutes: Math.max(10, account.syncPolicy.intervalMinutes + randomInt(-10, 20, sessionRng)),
      days: Math.max(14, account.syncPolicy.days + randomInt(-15, 15, sessionRng)),
    },
    lastSyncAt: recentIso(index * 2 + 1),
  }))
  state.mails = state.mails.map((mail, index) => {
    const subject = pickByRng(mailSubjectPool, sessionRng) || mail.subject
    const preview = pickByRng(previewPool, sessionRng) || mail.preview
    return {
      ...mail,
      subject: `${subject} · ${randomInt(10, 99, sessionRng)}`,
      preview,
      bodyText: preview,
      bodyHtml: `<p>${preview}</p>`,
      date: recentIso(index * 3 + 1),
      isRead: chance(0.55, sessionRng),
      isStarred: chance(0.35, sessionRng),
      hasAttachment: chance(0.5, sessionRng),
      folderPath: mail.folderPath,
      tags: chance(0.5, sessionRng) ? mail.tags : [],
      isBurnAfterRead: mail.isBurnAfterRead,
      conversationSubject: subject,
    }
  })
  state.drafts = state.drafts.map((draft, index) => ({
    ...draft,
    subject: `${draft.subject} ${randomInt(1, 6, sessionRng)}`,
    updatedAt: recentIso(index + 1),
    minimized: chance(0.5, sessionRng),
  }))
  state.sendQueue = state.sendQueue.map((item, index) => ({
    ...item,
    queuedAt: recentIso(index + 2),
    status: pickByRng(['pending', 'scheduled'], sessionRng) || item.status,
  }))
  state.securityLogs = state.securityLogs.map((log, index) => ({
    ...log,
    at: recentIso(index + 4),
    detail: pickByRng(['Auto lock', 'Account switch', 'Draft restored', 'Sync policy changed'], sessionRng) || log.detail,
  }))
  state.settings = {
    ...state.settings,
    themeMode: pickByRng(['auto', 'light', 'dark'], sessionRng) || state.settings.themeMode,
    autoLockSeconds: Math.max(30, state.settings.autoLockSeconds + randomInt(-20, 45, sessionRng)),
  }
  return state
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildInitialState()
  }
  return clone(cachedInitialState)
}

function toText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function toNumber (value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function toDateText (value, fallback = '') {
  const text = toText(value, fallback)
  if (!text) {
    return ''
  }
  const parsed = new Date(text)
  if (Number.isNaN(parsed.getTime())) {
    return fallback
  }
  return parsed.toISOString()
}

function makeId (prefix = 'id') {
  return `${prefix}-${Date.now()}-${randomInt(0, 0xff_ff_ff, sessionRng).toString(16).padStart(6, '0')}`
}

function normalizeList (value = []) {
  return Array.isArray(value) ? value.map(item => toText(item)).filter(Boolean) : []
}

function normalizeAccount (input = {}) {
  return {
    id: toText(input.id, makeId('acc')),
    email: toText(input.email, ''),
    displayName: toText(input.displayName, ''),
    imapHost: toText(input.imapHost, ''),
    imapPort: Math.max(0, toNumber(input.imapPort, 993)),
    imapSecurity: toText(input.imapSecurity, 'SSL/TLS'),
    smtpHost: toText(input.smtpHost, ''),
    smtpPort: Math.max(0, toNumber(input.smtpPort, 465)),
    smtpSecurity: toText(input.smtpSecurity, 'SSL/TLS'),
    username: toText(input.username, ''),
    passwordEncrypted: toText(input.passwordEncrypted, ''),
    signature: toText(input.signature, ''),
    syncPolicy: {
      wifiOnly: Boolean(input?.syncPolicy?.wifiOnly),
      mode: ['manual', 'interval', 'on-open'].includes(input?.syncPolicy?.mode)
        ? input.syncPolicy.mode
        : 'manual',
      intervalMinutes: Math.max(5, toNumber(input?.syncPolicy?.intervalMinutes, 30)),
      days: Math.max(7, toNumber(input?.syncPolicy?.days, 30)),
    },
    isDefault: Boolean(input.isDefault),
    lastSyncAt: toDateText(input.lastSyncAt, ''),
  }
}

function normalizeFolder (input = {}) {
  return {
    id: toText(input.id, makeId('fd')),
    accountId: toText(input.accountId, ''),
    name: toText(input.name, 'Unnamed Folder'),
    path: toText(input.path, 'Custom/Unnamed'),
    type: toText(input.type, 'custom'),
    subscribed: input.subscribed !== false,
  }
}

function normalizeTag (input = {}) {
  return {
    id: toText(input.id, makeId('tag')),
    name: toText(input.name, 'Tag'),
    color: toText(input.color, '#4f7fd1'),
  }
}

function normalizeRule (input = {}) {
  return {
    id: toText(input.id, makeId('rule')),
    name: toText(input.name, 'Unnamed Rule'),
    conditions: Array.isArray(input.conditions)
      ? input.conditions.map(condition => ({
          field: toText(condition.field, 'subject'),
          operator: toText(condition.operator, 'contains'),
          value: toText(condition.value, ''),
        }))
      : [],
    targetFolder: toText(input.targetFolder, ''),
    targetTag: toText(input.targetTag, ''),
  }
}

function normalizeMail (input = {}) {
  return {
    id: toText(input.id, makeId('mail')),
    accountId: toText(input.accountId, ''),
    uid: toText(input.uid, makeId('uid')),
    subject: toText(input.subject, '(No Subject)'),
    from: toText(input.from, ''),
    toList: normalizeList(input.toList),
    ccList: normalizeList(input.ccList),
    bccList: normalizeList(input.bccList),
    date: toDateText(input.date, new Date().toISOString()),
    bodyHtml: toText(input.bodyHtml, ''),
    bodyText: toText(input.bodyText, ''),
    preview: toText(input.preview, input.bodyText || ''),
    isRead: Boolean(input.isRead),
    isStarred: Boolean(input.isStarred),
    hasAttachment: Boolean(input.hasAttachment),
    threadId: toText(input.threadId, ''),
    folderPath: toText(input.folderPath, 'INBOX'),
    tags: normalizeList(input.tags),
    isBurnAfterRead: Boolean(input.isBurnAfterRead),
    conversationSubject: toText(input.conversationSubject, toText(input.subject, '(No Subject)')),
  }
}

function normalizeAttachment (input = {}) {
  return {
    id: toText(input.id, makeId('att')),
    mailId: toText(input.mailId, ''),
    fileName: toText(input.fileName, 'Attachment'),
    fileSize: Math.max(0, toNumber(input.fileSize, 0)),
    mimeType: toText(input.mimeType, 'application/octet-stream'),
    localPath: toText(input.localPath, ''),
  }
}

function normalizeDraft (input = {}) {
  return {
    id: toText(input.id, makeId('draft')),
    accountId: toText(input.accountId, ''),
    toList: normalizeList(input.toList),
    ccList: normalizeList(input.ccList),
    bccList: normalizeList(input.bccList),
    subject: toText(input.subject, ''),
    body: toText(input.body, ''),
    bodyMode: input.bodyMode === 'rich' ? 'rich' : 'plain',
    attachments: Array.isArray(input.attachments)
      ? input.attachments.map(item => ({
          id: toText(item.id, makeId('att-draft')),
          fileName: toText(item.fileName, 'Attachment'),
          fileSize: Math.max(0, toNumber(item.fileSize, 0)),
          mimeType: toText(item.mimeType, 'application/octet-stream'),
          localPath: toText(item.localPath, ''),
        }))
      : [],
    scheduleAt: toDateText(input.scheduleAt, ''),
    createdAt: toDateText(input.createdAt, new Date().toISOString()),
    updatedAt: toDateText(input.updatedAt, new Date().toISOString()),
    minimized: Boolean(input.minimized),
  }
}

function normalizeQueueItem (input = {}) {
  return {
    id: toText(input.id, makeId('queue')),
    accountId: toText(input.accountId, ''),
    draftId: toText(input.draftId, ''),
    toList: normalizeList(input.toList),
    subject: toText(input.subject, ''),
    body: toText(input.body, ''),
    attachments: Array.isArray(input.attachments)
      ? input.attachments.map(item => ({
          id: toText(item.id, makeId('att-queue')),
          fileName: toText(item.fileName, 'Attachment'),
          fileSize: Math.max(0, toNumber(item.fileSize, 0)),
          mimeType: toText(item.mimeType, 'application/octet-stream'),
          localPath: toText(item.localPath, ''),
        }))
      : [],
    scheduleAt: toDateText(input.scheduleAt, ''),
    queuedAt: toDateText(input.queuedAt, new Date().toISOString()),
    status: ['pending', 'scheduled', 'sent'].includes(input.status) ? input.status : 'pending',
  }
}

function normalizeSecurityLog (input = {}) {
  return {
    id: toText(input.id, makeId('sec')),
    action: toText(input.action, 'unknown'),
    at: toDateText(input.at, new Date().toISOString()),
    detail: toText(input.detail, ''),
  }
}

function normalizeSettings (input = {}) {
  return {
    lockEnabled: input.lockEnabled !== false,
    lockHash: toText(input.lockHash, ''),
    unlockHint: toText(input.unlockHint, ''),
    themeMode: ['auto', 'light', 'dark'].includes(input.themeMode) ? input.themeMode : 'auto',
    autoLockSeconds: Math.max(10, toNumber(input.autoLockSeconds, 90)),
    exploreMode: Boolean(input.exploreMode),
    lastUnlockAt: toDateText(input.lastUnlockAt, ''),
  }
}

function normalizeState (input = {}) {
  return {
    accounts: Array.isArray(input.accounts)
      ? input.accounts.map(item => normalizeAccount(item))
      : seedState.accounts.map(item => normalizeAccount(item)),
    folders: Array.isArray(input.folders)
      ? input.folders.map(item => normalizeFolder(item))
      : seedState.folders.map(item => normalizeFolder(item)),
    tags: Array.isArray(input.tags)
      ? input.tags.map(item => normalizeTag(item))
      : seedState.tags.map(item => normalizeTag(item)),
    rules: Array.isArray(input.rules)
      ? input.rules.map(item => normalizeRule(item))
      : seedState.rules.map(item => normalizeRule(item)),
    mails: Array.isArray(input.mails)
      ? input.mails.map(item => normalizeMail(item))
      : seedState.mails.map(item => normalizeMail(item)),
    attachments: Array.isArray(input.attachments)
      ? input.attachments.map(item => normalizeAttachment(item))
      : seedState.attachments.map(item => normalizeAttachment(item)),
    drafts: Array.isArray(input.drafts)
      ? input.drafts.map(item => normalizeDraft(item))
      : seedState.drafts.map(item => normalizeDraft(item)),
    sendQueue: Array.isArray(input.sendQueue)
      ? input.sendQueue.map(item => normalizeQueueItem(item))
      : seedState.sendQueue.map(item => normalizeQueueItem(item)),
    settings: normalizeSettings(input.settings || seedState.settings),
    securityLogs: Array.isArray(input.securityLogs)
      ? input.securityLogs.map(item => normalizeSecurityLog(item))
      : seedState.securityLogs.map(item => normalizeSecurityLog(item)),
  }
}

function getStorage () {
  try {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  } catch {
    return null
  }
}

export function getDemoFengjianState () {
  return clone(normalizeState(getInitialState()))
}

export async function fetchFengjianState (latency = 110) {
  await sleep(latency)
  const storage = getStorage()
  if (!storage) {
    return getDemoFengjianState()
  }

  const raw = storage.getItem(STORAGE_KEY)
  if (!raw) {
    const demo = getDemoFengjianState()
    storage.setItem(STORAGE_KEY, JSON.stringify(demo))
    return clone(demo)
  }

  try {
    const parsed = JSON.parse(raw)
    const normalized = normalizeState(parsed)
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized))
    return clone(normalized)
  } catch {
    const demo = getDemoFengjianState()
    storage.setItem(STORAGE_KEY, JSON.stringify(demo))
    return clone(demo)
  }
}

export async function persistFengjianState (payload = {}, latency = 80) {
  await sleep(latency)
  const normalized = normalizeState(payload)
  const storage = getStorage()
  if (storage) {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized))
  }
  return clone(normalized)
}
