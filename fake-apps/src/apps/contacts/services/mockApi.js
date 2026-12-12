import { faker } from '@faker-js/faker'
import { generateContactsDataset } from '@/apps/contacts/data/generateContacts'
import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
let dataset = null

// Stable seed derived from session for faker
let fakerSeed = null
function getFakerSeed () {
  if (fakerSeed === null) {
    fakerSeed = Math.floor(sessionRng() * 1_000_000)
  }
  return fakerSeed
}

const FAILURE_RATE = 0.08
const NETWORK_DELAY = [240, 520]

function uuid () {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `contact_${randomInt(10_000_000, 99_999_999, sessionRng).toString(16)}${Date.now()}`
}

function ensureDataset () {
  if (!dataset) {
    faker.seed(getFakerSeed())
    dataset = generateContactsDataset()
  }
}

function randomDelay () {
  const [min, max] = NETWORK_DELAY
  return randomInt(min, max, sessionRng)
}

function maybeFail () {
  if (sessionRng() < FAILURE_RATE) {
    throw new Error('Failed to load data, please try again later')
  }
}

function normalizeSearch (value) {
  return (value || '').trim().toLowerCase()
}

function cloneContact (contact) {
  return {
    ...contact,
    name: { ...contact.name },
    phones: contact.phones.map(item => ({ ...item })),
    emails: contact.emails.map(item => ({ ...item })),
    im: { ...contact.im },
    address: { ...contact.address },
    tags: contact.tags.map(tag => ({ ...tag })),
    tagIds: [...contact.tagIds],
  }
}

function applyFilters (list, options) {
  const search = normalizeSearch(options.search)
  const selectedTags = options.tags || []
  let filtered = list

  if (search) {
    filtered = filtered.filter(contact => contact.searchText.includes(search))
  }

  if (selectedTags.length > 0) {
    filtered = filtered.filter(contact =>
      selectedTags.every(tagId => contact.tagIds.includes(tagId)),
    )
  }

  if (options.favoriteOnly) {
    filtered = filtered.filter(contact => contact.favorite)
  }

  if (options.recentOnly) {
    const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 30
    filtered = filtered.filter(contact => {
      const recent = new Date(contact.recentContactAt).getTime()
      return recent >= cutoff
    })
  }

  return filtered
}

function applySort (list, sort) {
  const sorted = [...list]
  const compareByName = (a, b) =>
    a.name.full.localeCompare(b.name.full, 'en-US-u-co-pinyin')
  const compareByCompany = (a, b) =>
    (a.company || '').localeCompare(b.company || '', 'en-US-u-co-pinyin')

  switch (sort) {
    case 'nameAsc': {
      sorted.sort(compareByName)
      break
    }
    case 'nameDesc': {
      sorted.sort((a, b) => compareByName(b, a))
      break
    }
    case 'company': {
      sorted.sort((a, b) => {
        const compare = compareByCompany(a, b)
        if (compare === 0) {
          return compareByName(a, b)
        }
        return compare
      })
      break
    }
    case 'createdDesc': {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      break
    }
    case 'recent':
    default: {
      sorted.sort(
        (a, b) =>
          new Date(b.recentContactAt).getTime()
            - new Date(a.recentContactAt).getTime(),
      )
      break
    }
  }

  return sorted
}

function decorateContact (contact) {
  const result = cloneContact(contact)
  result.searchText = contact.searchText
  return result
}

function decorateList (list) {
  return list.map(decorateContact)
}

export async function fetchContacts (options = {}) {
  ensureDataset()
  const normalizedOptions = {
    search: '',
    tags: [],
    favoriteOnly: false,
    sort: 'recent',
    recentOnly: false,
    ...options,
  }

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        maybeFail()
        const filtered = applyFilters(dataset.contacts, normalizedOptions)
        const sorted = applySort(filtered, normalizedOptions.sort)
        resolve({
          contacts: decorateList(sorted),
          total: sorted.length,
        })
      } catch (error) {
        reject(error)
      }
    }, randomDelay())
  })
}

export async function fetchContactById (id) {
  ensureDataset()
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        maybeFail()
        const contact = dataset.contacts.find(item => item.id === id)
        resolve(contact ? decorateContact(contact) : null)
      } catch (error) {
        reject(error)
      }
    }, randomDelay())
  })
}

function computeSearchText (contact) {
  contact.searchText = [
    contact.name.full,
    contact.name.pinyin,
    contact.company,
    contact.title,
    contact.phones.map(item => item.number).join(' '),
    contact.emails.map(item => item.email).join(' '),
  ]
    .join(' ')
    .toLowerCase()
}

function toDatasetContact (payload) {
  const now = new Date()
  const id = payload.id || uuid()
  const tags = payload.tags || []
  const phones = payload.phones || []
  const emails = payload.emails || []
  const companyDomain
    = payload.companyDomain
      || (payload.company ? `${payload.company.replace(/\s+/g, '').toLowerCase()}.com` : '')
  const base = {
    id,
    avatar:
      payload.avatar
      || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(payload.name.full)}`,
    name: { ...payload.name },
    company: payload.company,
    companyDomain,
    title: payload.title || '',
    phones: phones.map((phone, index) => ({
      id: phone.id || `phone_${index}_${Date.now()}`,
      label: phone.label,
      number: phone.number,
      primary: phone.primary ?? index === 0,
    })),
    emails: emails.map((email, index) => ({
      id: email.id || `email_${index}_${Date.now()}`,
      label: email.label,
      email: email.email,
      primary: email.primary ?? index === 0,
    })),
    im: {
      ScreenChat: payload.im?.ScreenChat || '',
      slack: payload.im?.slack || '',
    },
    address: {
      country: payload.address?.country || '',
      province: payload.address?.province || '',
      city: payload.address?.city || '',
      street: payload.address?.street || '',
      postalCode: payload.address?.postalCode || '',
    },
    website: payload.website || '',
    birthday: payload.birthday || '',
    tags: tags.map(tag => ({ ...tag })),
    tagIds: tags.map(tag => tag.id),
    notes: payload.notes || '',
    favorite: payload.favorite ?? false,
    recentContactAt: payload.recentContactAt || now.toISOString(),
    createdAt: payload.createdAt || now.toISOString(),
    updatedAt: now.toISOString(),
  }
  computeSearchText(base)
  return base
}

function resolveTags (tagIds) {
  ensureDataset()
  return tagIds.map(tagId => {
    const tag = dataset.tags.find(item => item.id === tagId)
    return tag ? { ...tag } : { id: tagId, name: tagId, color: '#9E9E9E' }
  })
}

export async function createContact (payload) {
  ensureDataset()
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        maybeFail()
        const now = new Date()
        const name = payload.name
        const prepared = toDatasetContact({
          ...payload,
          id: uuid(),
          name,
          tags: resolveTags(payload.tagIds || []),
          createdAt: now.toISOString(),
          recentContactAt: now.toISOString(),
        })
        dataset.contacts.unshift(prepared)
        resolve(decorateContact(prepared))
      } catch (error) {
        reject(error)
      }
    }, randomDelay())
  })
}

export async function updateContact (id, payload) {
  ensureDataset()
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        maybeFail()
        const index = dataset.contacts.findIndex(item => item.id === id)
        if (index === -1) {
          throw new Error('Contact does not exist')
        }
        const original = dataset.contacts[index]
        const updated = toDatasetContact({
          ...original,
          ...payload,
          id,
          name: payload.name || original.name,
          tags: resolveTags(payload.tagIds || original.tagIds),
          favorite: payload.favorite ?? original.favorite,
          createdAt: original.createdAt,
          recentContactAt: payload.recentContactAt || original.recentContactAt,
        })
        dataset.contacts.splice(index, 1, updated)
        resolve(decorateContact(updated))
      } catch (error) {
        reject(error)
      }
    }, randomDelay())
  })
}

export async function toggleFavorite (id) {
  ensureDataset()
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const contact = dataset.contacts.find(item => item.id === id)
        if (!contact) {
          throw new Error('Contact does not exist')
        }
        contact.favorite = !contact.favorite
        contact.updatedAt = new Date().toISOString()
        resolve({ id, favorite: contact.favorite })
      } catch (error) {
        reject(error)
      }
    }, randomDelay())
  })
}

export async function regenerateData () {
  faker.seed(getFakerSeed())
  dataset = generateContactsDataset()
  return {
    contacts: decorateList(dataset.contacts),
    tags: dataset.tags.map(tag => ({ ...tag })),
    companies: dataset.companies.map(company => ({ ...company })),
  }
}

export async function fetchTags () {
  ensureDataset()
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ tags: dataset.tags.map(tag => ({ ...tag })) })
    }, randomDelay())
  })
}

export async function fetchCompanies () {
  ensureDataset()
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ companies: dataset.companies.map(company => ({ ...company })) })
    }, randomDelay())
  })
}
