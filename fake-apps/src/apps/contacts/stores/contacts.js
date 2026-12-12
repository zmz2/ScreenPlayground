import { defineStore } from 'pinia'
import {
  createContact as createContactApi,
  fetchContactById,
  fetchContacts,
  regenerateData,
  toggleFavorite as toggleFavoriteApi,
  updateContact as updateContactApi,
} from '@/apps/contacts/services/mockApi'
import { useTagsStore } from '@/apps/contacts/stores/tags'
import { eventBus } from '@/shared/controller'

export const useContactsStore = defineStore('contacts-app', {
  state: () => ({
    contacts: [],
    loading: false,
    error: '',
    search: '',
    selectedTags: [],
    favoriteOnly: false,
    recentOnly: false,
    sort: 'recent',
    groupMode: 'initial',
    _prevSort: 'recent',
    _createCount: 0,
    _moveCount: 0,
    lastFavoriteToggleId: '',
  }),
  getters: {
    isEmpty: state => !state.loading && state.contacts.length === 0,
    contactById: state => id => state.contacts.find(contact => contact.id === id),
    recentContacts: state =>
      [...state.contacts]
        .filter(contact => contact.recentContactAt)
        .sort(
          (a, b) =>
            new Date(b.recentContactAt).getTime()
              - new Date(a.recentContactAt).getTime(),
        )
        .slice(0, 6),
    groupedContacts (state) {
      const groups = new Map()
      const sorter = (a, b) => a.name.full.localeCompare(b.name.full, 'zh')
      const pushToGroup = (key, title, contact) => {
        if (!groups.has(key)) {
          groups.set(key, { key, title, items: [] })
        }
        groups.get(key).items.push(contact)
      }

      for (const contact of state.contacts) {
        if (state.groupMode === 'company') {
          const title = contact.company || 'Unassigned company'
          pushToGroup(title, title, contact)
        } else if (state.groupMode === 'tag') {
          const firstTag = contact.tags[0]
          const title = firstTag ? firstTag.name : 'No tag'
          const key = firstTag ? firstTag.id : 'untagged'
          pushToGroup(key, title, contact)
        } else {
          let key = contact.name.initial || '#'
          if (!/^[A-Z]$/.test(key)) {
            key = '#'
          }
          pushToGroup(key, key, contact)
        }
      }

      const sortedGroups = Array.from(groups.values())

      if (state.groupMode === 'initial') {
        sortedGroups.sort((a, b) => a.title.localeCompare(b.title, 'zh'))
        const hashIndex = sortedGroups.findIndex(group => group.title === '#')
        if (hashIndex !== -1) {
          const [hashGroup] = sortedGroups.splice(hashIndex, 1)
          sortedGroups.push(hashGroup)
        }
      } else {
        sortedGroups.sort((a, b) => a.title.localeCompare(b.title, 'zh'))
      }

      for (const group of sortedGroups) {
        group.items.sort(sorter)
      }

      return sortedGroups
    },
  },
  actions: {
    async fetchList () {
      this.loading = true
      this.error = ''
      try {
        const { contacts } = await fetchContacts({
          search: this.search,
          tags: this.selectedTags,
          favoriteOnly: this.favoriteOnly,
          recentOnly: this.recentOnly,
          sort: this.sort,
        })
        this.contacts = contacts
        eventBus.emit('apps:contacts:fetch_list', {
          count: contacts.length,
          search: this.search,
          sort: this.sort,
          favoriteOnly: this.favoriteOnly,
          recentOnly: this.recentOnly,
        })
      } catch (error) {
        this.error = error.message || 'Failed to load contacts'
      } finally {
        this.loading = false
      }
    },
    setSearch (value) {
      this.search = value
      eventBus.emit('apps:contacts:set_search', { value })
      eventBus.emit('apps:contacts:perform_search', { action: 'search' })
      if (value) {
        eventBus.emit('apps:contacts:search_and_delete', { searchTerm: value })
      }
    },
    setSelectedTags (value) {
      this.selectedTags = value
      eventBus.emit('apps:contacts:set_selected_tags', { count: value.length })
      eventBus.emit('apps:contacts:apply_tag_filter', { tagCount: value.length, tags: value })
      if (value.length > 0 && (this.sort === 'nameAsc' || this.sort === 'nameDesc')) {
        eventBus.emit('apps:contacts:filter_by_common_tag_and_sort', { tagCount: value.length, sort: this.sort })
      }
    },
    setFavoriteOnly (value) {
      this.favoriteOnly = value
      eventBus.emit('apps:contacts:set_favorite_only', { value })
    },
    setRecentOnly (value) {
      this.recentOnly = value
      eventBus.emit('apps:contacts:set_recent_only', { value })
      if (value) {
        eventBus.emit('apps:contacts:view_recent_contacts', { recentOnly: true })
        eventBus.emit('apps:contacts:identify_most_recent', { recentOnly: true })
      }
    },
    setSort (value) {
      this.sort = value
      eventBus.emit('apps:contacts:set_sort', { value })
      eventBus.emit('apps:contacts:change_sort', { from: this._prevSort, to: value })
      eventBus.emit('apps:contacts:apply_sort', { value })
      if (this.selectedTags.length > 0 && (value === 'nameAsc' || value === 'nameDesc')) {
        eventBus.emit('apps:contacts:filter_by_common_tag_and_sort', { tagCount: this.selectedTags.length, sort: value })
      }
      this._prevSort = value
    },
    setGroupMode (value) {
      this.groupMode = value
      eventBus.emit('apps:contacts:set_group_mode', { value })
      if (value === 'company') {
        eventBus.emit('apps:contacts:set_company_group_mode', { groupMode: 'company' })
        eventBus.emit('apps:contacts:identify_largest_company', { groupMode: 'company' })
        eventBus.emit('apps:contacts:find_contact_by_company_size', { groupMode: 'company' })
        eventBus.emit('apps:contacts:identify_company_sizes', { groupMode: 'company' })
      } else if (value === 'tag') {
        eventBus.emit('apps:contacts:switch_to_tag_mode', { groupMode: 'tag' })
        eventBus.emit('apps:contacts:identify_most_common_tag', { groupMode: 'tag' })
        eventBus.emit('apps:contacts:identify_and_delete_least_tagged', { groupMode: 'tag' })
      }
    },
    async toggleFavorite (id) {
      try {
        const { favorite } = await toggleFavoriteApi(id)
        const target = this.contacts.find(contact => contact.id === id)
        if (target) {
          target.favorite = favorite
        }
        this.lastFavoriteToggleId = id
        eventBus.emit('apps:contacts:toggle_favorite', { id, favorite })
        if (favorite) {
          eventBus.emit('apps:contacts:favorite_contact', { id })
          if (this.recentOnly) {
            eventBus.emit('apps:contacts:star_recent_contact', { id })
          }
          if (this.groupMode === 'company') {
            eventBus.emit('apps:contacts:batch_favorite_company_contacts', { id })
          }
        }
      } catch (error) {
        this.error = error.message || 'Operation failed. Please try again later.'
      }
    },
    async fetchContact (id) {
      const existing = this.contactById(id)
      if (existing) {
        eventBus.emit('apps:contacts:open_contact', { id: existing.id, cached: true })
        if (!this._firstRead) {
          this._firstRead = true
          eventBus.emit('apps:contacts:read_first_contact', { id: existing.id })
        }
        return existing
      }
      try {
        const contact = await fetchContactById(id)
        if (contact) {
          this.contacts = [contact, ...this.contacts]
          eventBus.emit('apps:contacts:open_contact', { id: contact.id, cached: false })
          if (!this._firstRead) {
            this._firstRead = true
            eventBus.emit('apps:contacts:read_first_contact', { id: contact.id })
          }
        }
        return contact
      } catch (error) {
        this.error = error.message || 'Failed to load contacts'
        throw error
      }
    },
    async addContact (payload) {
      try {
        eventBus.emit('apps:contacts:save_contact', {})
        const contact = await createContactApi(payload)
        this.contacts = [contact, ...this.contacts]
        this._createCount = (this._createCount || 0) + 1
        eventBus.emit('apps:contacts:add_contact', {
          id: contact.id,
          name: contact.name?.full,
          company: contact.company,
        })
        const hasAllFields = contact.name?.full
          && contact.phones?.length > 0
          && contact.emails?.length > 0
          && contact.company
        if (hasAllFields) {
          eventBus.emit('apps:contacts:create_full_contact', {
            id: contact.id,
            hasName: !!contact.name?.full,
            hasPhone: contact.phones?.length > 0,
            hasEmail: contact.emails?.length > 0,
            hasCompany: !!contact.company,
          })
          eventBus.emit('apps:contacts:fill_contact_details', {
            hasName: !!contact.name?.full,
            hasPhone: contact.phones?.length > 0,
            hasEmail: contact.emails?.length > 0,
            hasCompany: !!contact.company,
          })
        }
        if (contact.tagIds?.length > 0) {
          eventBus.emit('apps:contacts:assign_tag', {
            tagCount: contact.tagIds.length,
            tagIds: contact.tagIds,
          })
          if (hasAllFields) {
            eventBus.emit('apps:contacts:add_second_tag', {
              tagCount: contact.tagIds.length,
            })
          }
        }
        if (this._createCount >= 3) {
          eventBus.emit('apps:contacts:create_three_contacts', { count: this._createCount })
        }
        return contact
      } catch (error) {
        this.error = error.message || 'Failed to create contact'
        throw error
      }
    },
    async updateContact (id, payload) {
      try {
        const contact = await updateContactApi(id, payload)
        const index = this.contacts.findIndex(item => item.id === id)
        if (index === -1) {
          this.contacts.unshift(contact)
        } else {
          this.contacts.splice(index, 1, contact)
        }
        eventBus.emit('apps:contacts:update_contact', {
          id,
          fields: Object.keys(payload || {}),
          recentContactAt: contact.recentContactAt,
        })
        // Emit RL config event names for edit-related rewards
        const fields = Object.keys(payload || {})
        const companyChanged = fields.includes('company') || (payload && payload.company)
        if (companyChanged) {
          eventBus.emit('apps:contacts:edit_company', { id, company: contact.company })
          this._moveCount = (this._moveCount || 0) + 1
          if (this._moveCount >= 1) {
            eventBus.emit('apps:contacts:batch_move_contacts', { id, company: contact.company, count: this._moveCount })
          }
        }
        if (fields.includes('company') || fields.includes('tags') || fields.includes('tagIds')) {
          eventBus.emit('apps:contacts:update_company_and_tags', {
            id,
            fields,
            company: contact.company,
          })
        }
        eventBus.emit('apps:contacts:save_edit', { id })
        return contact
      } catch (error) {
        this.error = error.message || 'Failed to update contact'
        throw error
      }
    },
    async regenerate () {
      try {
        const { contacts, tags } = await regenerateData()
        this.contacts = contacts
        const tagsStore = useTagsStore()
        tagsStore.setTags(tags)
        eventBus.emit('apps:contacts:regenerate', {
          count: contacts.length,
          tags: tags.length,
        })
      } catch (error) {
        this.error = error.message || 'Failed to refresh data'
      }
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'contacts') {
    return
  }
  const store = useContactsStore()
  eventBus.emit('task:collected', {
    app: 'contacts',
    state: {
      count: store.contacts.length,
      search: store.search,
      selectedTags: [...store.selectedTags],
      favoriteOnly: store.favoriteOnly,
      recentOnly: store.recentOnly,
      sort: store.sort,
      groupMode: store.groupMode,
      lastFavoriteToggleId: store.lastFavoriteToggleId,
      contacts: store.contacts.slice(0, 10).map(contact => ({
        id: contact.id,
        name: contact.name?.full,
        company: contact.company,
        favorite: contact.favorite,
        recentContactAt: contact.recentContactAt,
        updatedAt: contact.updatedAt,
        tags: (contact.tags || []).map(tag => tag.id),
      })),
      recentIds: store.recentContacts.map(contact => contact.id).slice(0, 5),
    },
  })
})
