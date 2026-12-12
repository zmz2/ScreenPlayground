<template>
  <v-container class="py-6 contacts-list-page" data-testid="contacts-list-page" fluid style="max-width: 1180px">
    <section class="page-head mb-4">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Who to Contact Next</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">View recent interactions and favorites first, then add contact information.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/contacts/history')">Recent Activity</v-btn>
        <v-btn color="primary" data-testid="contacts-list-open-new" variant="tonal" @click="createNewContact">
          Create New Contact
        </v-btn>
      </div>
    </section>

    <v-card class="pa-4 mb-4" elevation="1">
      <v-row class="align-center" dense>
        <v-col cols="12" md="5">
          <v-text-field
            v-model="search"
            data-testid="contacts-list-search"
            density="comfortable"
            hide-details
            label="Search by name / company / tags"
            prepend-inner-icon="mdi-magnify"
            @keydown.enter.prevent="refreshList"
          />
        </v-col>
        <v-col cols="12" md="3">
          <v-select
            v-model="sort"
            data-testid="contacts-list-sort"
            density="comfortable"
            hide-details
            item-title="label"
            item-value="value"
            :items="sortOptions"
            label="Sort"
            @update:model-value="refreshList"
          />
        </v-col>
        <v-col class="d-flex flex-wrap gap-2 justify-end" cols="12" md="4">
          <v-btn color="secondary" variant="text" @click="resetFilters">Reset Filters</v-btn>
          <v-btn color="primary" variant="tonal" @click="showRecentOnly">Recent Activity Only</v-btn>
        </v-col>
        <v-col class="d-flex align-center gap-4" cols="12" md="4">
          <v-switch
            v-model="favoriteOnly"
            color="amber-darken-2"
            data-testid="contacts-list-favorite-only"
            hide-details
            inset
            label="Favorites Only"
            @update:model-value="refreshList"
          />
          <v-switch
            v-model="recentOnly"
            color="primary"
            data-testid="contacts-list-recent-only"
            hide-details
            inset
            label="Last 30 Days"
            @update:model-value="refreshList"
          />
        </v-col>
        <v-col cols="12" md="3">
          <v-select
            v-model="groupMode"
            data-testid="contacts-list-group-mode"
            density="comfortable"
            hide-details
            item-title="label"
            item-value="value"
            :items="groupModeOptions"
            label="Group By"
          />
        </v-col>
        <v-col cols="12" md="3">
          <v-combobox
            v-model="selectedTagsModel"
            chips
            closable-chips
            data-testid="contacts-list-tag-filter"
            density="comfortable"
            hide-details
            item-title="name"
            item-value="id"
            :items="tagItems"
            label="Filter by Tag"
            multiple
            @update:model-value="onTagFilterChange"
          />
        </v-col>
      </v-row>
    </v-card>

    <v-alert v-if="error" border="start" class="mb-4" type="error">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" class="mb-4" color="primary" indeterminate />

    <v-row dense>
      <v-col cols="12" md="8">
        <v-sheet class="pa-3 list-shell" data-testid="contacts-list-shell" elevation="2">
          <template v-if="paginatedContacts.length > 0">
            <v-list density="comfortable">
              <v-list-item
                v-for="(contact, index) in paginatedContacts"
                :key="contact.id"
                :data-testid="index === 0 ? 'contacts-list-item-first' : undefined"
              >
                <template #prepend>
                  <ContactAvatar :avatar="contact.avatar" :name="contact.name.full" />
                </template>
                <v-list-item-title>{{ contact.name.full }}</v-list-item-title>
                <v-list-item-subtitle>
                  {{ contact.company || 'Company not provided' }} · {{ contact.title || 'Title not provided' }}
                </v-list-item-subtitle>
                <template #append>
                  <div class="d-flex align-center gap-1">
                    <v-btn
                      color="amber-darken-2"
                      :icon="contact.favorite ? 'mdi-star' : 'mdi-star-outline'"
                      variant="text"
                      @click.stop="contactsStore.toggleFavorite(contact.id)"
                    />
                    <v-btn
                      color="secondary"
                      :data-testid="index === 0 ? 'contacts-list-open-first' : undefined"
                      size="small"
                      variant="text"
                      @click="openContact(contact.id)"
                    >
                      Details
                    </v-btn>
                  </div>
                </template>
              </v-list-item>
            </v-list>
          </template>
          <ContactEmptyState v-else subtitle="No matching contacts. Try adjusting filters.">
            <v-btn color="primary" variant="tonal" @click="router.push('/apps/contacts/new')">Create New Contact</v-btn>
          </ContactEmptyState>
        </v-sheet>

        <div class="d-flex align-center justify-space-between mt-3">
          <div class="text-caption text-medium-emphasis">
            Showing {{ pageStart }} - {{ pageEnd }} / {{ totalContacts }} contacts
          </div>
          <v-pagination v-model="currentPage" data-testid="contacts-list-pagination" density="comfortable" :length="totalPages" />
        </div>
      </v-col>

      <v-col cols="12" md="4">
        <v-sheet class="pa-4 side-shell" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-3">Priority Contacts</div>
          <template v-if="heroContact">
            <div class="text-body-1 font-weight-medium" data-testid="contacts-list-next-name">{{ heroContact.name.full }}</div>
            <div class="text-caption text-medium-emphasis mb-3">
              {{ heroContact.company || 'Company not provided' }} · {{ formatRelativeDate(heroContact.recentContactAt) }}
            </div>
            <v-btn
              block
              color="primary"
              data-testid="contacts-list-open-next"
              variant="tonal"
              @click="openContact(heroContact.id)"
            >
              Open Contact Details
            </v-btn>
          </template>
          <div v-else class="text-caption text-medium-emphasis">No activity records to continue with.</div>

          <v-divider class="my-4" />
          <div class="text-subtitle-2 font-weight-medium mb-2">Recent Activity</div>
          <v-list density="compact">
            <v-list-item
              v-for="(contact, index) in recentContacts.slice(0, 5)"
              :key="contact.id"
            >
              <v-list-item-title>{{ contact.name.full }}</v-list-item-title>
              <v-list-item-subtitle>{{ formatRelativeDate(contact.recentContactAt) }}</v-list-item-subtitle>
              <template #append>
                <v-btn
                  color="secondary"
                  :data-testid="index === 0 ? 'contacts-list-open-recent-first' : undefined"
                  size="x-small"
                  variant="text"
                  @click="openContact(contact.id)"
                >
                  Open
                </v-btn>
              </template>
            </v-list-item>
            <v-list-item v-if="recentContacts.length === 0">
              <v-list-item-subtitle>Recent activity will appear here.</v-list-item-subtitle>
            </v-list-item>
          </v-list>
        </v-sheet>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { storeToRefs } from 'pinia'
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import ContactAvatar from '@/apps/contacts/components/ContactAvatar.vue'
  import ContactEmptyState from '@/apps/contacts/components/ContactEmptyState.vue'
  import { useContactsStore } from '@/apps/contacts/stores/contacts'
  import { useTagsStore } from '@/apps/contacts/stores/tags'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const route = useRoute()
  const contactsStore = useContactsStore()
  const tagsStore = useTagsStore()

  const { contacts, recentContacts, loading, error } = storeToRefs(contactsStore)

  const perPage = ref(10)
  const currentPage = ref(1)
  const search = computed({
    get: () => contactsStore.search,
    set: value => contactsStore.setSearch(value),
  })
  const sort = computed({
    get: () => contactsStore.sort,
    set: value => contactsStore.setSort(value),
  })
  const favoriteOnly = computed({
    get: () => contactsStore.favoriteOnly,
    set: value => contactsStore.setFavoriteOnly(value),
  })
  const recentOnly = computed({
    get: () => contactsStore.recentOnly,
    set: value => contactsStore.setRecentOnly(value),
  })
  const groupMode = computed({
    get: () => contactsStore.groupMode,
    set: value => contactsStore.setGroupMode(value),
  })

  const groupModeOptions = [
    { label: 'None', value: 'initial' },
    { label: 'Company', value: 'company' },
    { label: 'Tag', value: 'tag' },
  ]

  const tagItems = computed(() =>
    tagsStore.tags.map(tag => ({ title: tag.name, value: tag.id, name: tag.name, id: tag.id })),
  )

  const selectedTagsModel = computed({
    get: () => {
      const ids = contactsStore.selectedTags || []
      return ids.map(id => {
        const tag = tagsStore.tags.find(t => t.id === id)
        return tag ? { id: tag.id, name: tag.name } : { id, name: id }
      })
    },
    set: value => {
      const ids = (value || []).map(item => item?.id || item).filter(Boolean)
      contactsStore.setSelectedTags(ids)
    },
  })

  function onTagFilterChange () {
    refreshList()
  }

  const heroContact = computed(() => recentContacts.value[0] || contacts.value[0] || null)

  const sortOptions = [
    { label: 'Recent Activity First', value: 'recent' },
    { label: 'Name A-Z', value: 'nameAsc' },
    { label: 'Name Z-A', value: 'nameDesc' },
    { label: 'Company', value: 'company' },
    { label: 'Recently Created', value: 'createdDesc' },
  ]

  const totalContacts = computed(() => contacts.value.length)
  const totalPages = computed(() => Math.max(1, Math.ceil(totalContacts.value / perPage.value)))
  const pageStart = computed(() => (totalContacts.value ? (currentPage.value - 1) * perPage.value + 1 : 0))
  const pageEnd = computed(() => Math.min(totalContacts.value, currentPage.value * perPage.value))
  const paginatedContacts = computed(() => {
    const start = (currentPage.value - 1) * perPage.value
    return contacts.value.slice(start, start + perPage.value)
  })

  watch(
    () => contacts.value.length,
    () => {
      if (currentPage.value > totalPages.value) {
        currentPage.value = totalPages.value
      }
    },
  )

  onMounted(async () => {
    if (tagsStore.tags.length === 0) {
      await tagsStore.init()
    }
    // Restore search state from URL query params
    if (route.query.search) contactsStore.setSearch(String(route.query.search))
    if (route.query.sort) contactsStore.setSort(String(route.query.sort))
    if (route.query.favorite) contactsStore.setFavoriteOnly(true)
    if (route.query.recent) contactsStore.setRecentOnly(true)
    await contactsStore.fetchList()
  })

  function refreshList () {
    currentPage.value = 1
    contactsStore.fetchList()
  }

  function showRecentOnly () {
    recentOnly.value = true
    refreshList()
  }

  function resetFilters () {
    search.value = ''
    favoriteOnly.value = false
    recentOnly.value = false
    sort.value = 'recent'
    groupMode.value = 'initial'
    contactsStore.setSelectedTags([])
    refreshList()
  }

  function openContact (id = '') {
    if (!id) return
    eventBus.emit('apps:contacts:navigate_to_detail', { id })
    router.push(`/apps/contacts/${id}`)
  }

  function createNewContact () {
    eventBus.emit('apps:contacts:navigate_to_new_contact', {})
    router.push('/apps/contacts/new')
  }

  function formatRelativeDate (value) {
    if (!value) return 'No activity'
    const date = new Date(value)
    const now = new Date()
    const diffMs = now - date
    const minute = 1000 * 60
    const hour = minute * 60
    const day = hour * 24
    if (diffMs < minute) return 'Just now'
    if (diffMs < hour) return `${Math.round(diffMs / minute)} minutes ago`
    if (diffMs < day) return `${Math.round(diffMs / hour)} hours ago`
    try {
      return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
    } catch {
      return date.toLocaleDateString()
    }
  }
</script>

<style scoped>
.contacts-list-page {
  min-height: 100%;
}

.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
}

.list-shell :deep(.v-list-item) {
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.list-shell :deep(.v-list-item:last-child) {
  border-bottom: none;
}

@media (max-width: 960px) {
  .page-head {
    flex-direction: column;
  }
}
</style>
