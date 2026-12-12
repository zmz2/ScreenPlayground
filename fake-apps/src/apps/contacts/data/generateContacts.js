import { faker } from '@faker-js/faker'

const TAG_LIBRARY = [
  { id: 'tag_client', name: 'Client', color: '#4CAF50' },
  { id: 'tag_supplier', name: 'Supplier', color: '#FF9800' },
  { id: 'tag_internal', name: 'Internal', color: '#2196F3' },
  { id: 'tag_vip', name: 'VIP', color: '#AB47BC' },
  { id: 'tag_follow', name: 'Pending', color: '#FF7043' },
  { id: 'tag_partner', name: 'Partner', color: '#26A69A' },
]

const PHONE_LABELS = ['mobile', 'work', 'home']
const EMAIL_LABELS = ['work', 'personal']

function createPhone (label = 'mobile') {
  const number = label === 'mobile'
    ? faker.phone.number('+86 1##########')
    : faker.phone.number('+86 0##-########')
  return {
    id: faker.string.nanoid(8),
    label,
    number,
    primary: label === 'mobile',
  }
}

function createEmail (label = 'work', firstName, lastName, companyDomain) {
  return {
    id: faker.string.nanoid(8),
    label,
    email: faker.internet.email({
      firstName,
      lastName,
      provider: companyDomain.replace(/.*@/, ''),
    }).toLowerCase(),
    primary: label === 'work',
  }
}

function buildName () {
  const firstName = faker.person.firstName()
  const lastName = faker.person.lastName()
  const full = `${firstName} ${lastName}`
  const initial = (lastName || firstName).charAt(0).toUpperCase() || '#'
  return {
    first: firstName,
    last: lastName,
    full,
    initial,
    pinyin: `${firstName} ${lastName}`.toLowerCase(),
  }
}

function createContact (tags, companies) {
  const name = buildName()
  const company = faker.helpers.arrayElement(companies)
  const jobTitle = faker.person.jobTitle()
  const tagCount = faker.number.int({ min: 1, max: 3 })
  const selectedTags = faker.helpers.arrayElements(tags, tagCount)
  const phones = faker.helpers
    .arrayElements(PHONE_LABELS, faker.number.int({ min: 1, max: 2 }))
    .map((label, index) => ({
      ...createPhone(label),
      primary: index === 0,
    }))
  const emails = faker.helpers
    .arrayElements(EMAIL_LABELS, faker.number.int({ min: 1, max: 2 }))
    .map((label, index) => ({
      ...createEmail(label, name.first, name.last, company.domain),
      primary: index === 0,
    }))

  const createdAt = faker.date.past({ years: 1 })
  const recentContactAt = faker.date.recent({ days: 120 })
  const updatedAt = faker.date.recent({ days: 10 })

  const contact = {
    id: faker.string.uuid(),
    avatar: faker.image.avatar(),
    name,
    company: company.name,
    companyDomain: company.domain,
    title: jobTitle,
    phones,
    emails,
    im: {
      ScreenChat: faker.internet.username({ lastName: name.last }).slice(0, 16),
      slack: faker.internet.username({ firstName: name.first }).slice(0, 16),
    },
    address: {
      country: faker.location.country(),
      province: faker.location.state(),
      city: faker.location.city(),
      street: faker.location.streetAddress(),
      postalCode: faker.location.zipCode(),
    },
    website: faker.internet.url(),
    birthday: faker.date.birthdate({ min: 1970, max: 2000, mode: 'year' }).toISOString(),
    tags: selectedTags.map(tag => ({ ...tag })),
    tagIds: selectedTags.map(tag => tag.id),
    notes: faker.lorem.sentences({ min: 1, max: 2 }),
    favorite: faker.datatype.boolean({ probability: 0.25 }),
    recentContactAt: recentContactAt.toISOString(),
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }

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

  return contact
}

function createCompanyPool () {
  const count = faker.number.int({ min: 40, max: 60 })
  return Array.from({ length: count }).map(() => ({
    id: faker.string.nanoid(6),
    name: faker.company.name(),
    domain: faker.internet.domainName(),
  }))
}

export function generateContactsDataset () {
  faker.seed(Date.now())
  const tags = TAG_LIBRARY.map(tag => ({ ...tag }))
  const companies = createCompanyPool()
  const contactCount = faker.number.int({ min: 120, max: 200 })
  const contacts = Array.from({ length: contactCount }).map(() =>
    createContact(tags, companies),
  )

  return {
    tags,
    companies,
    contacts,
  }
}
