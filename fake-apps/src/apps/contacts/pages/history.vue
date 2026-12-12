<template>
  <v-container class="py-6 contacts-history-page" data-testid="contacts-history-page" style="max-width: 1100px">
    <section class="page-head mb-4">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Recent Activity</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">View by interaction time in reverse order. Quick access to corresponding contacts.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/contacts')">Contact List</v-btn>
        <v-btn color="primary" variant="tonal" @click="router.push('/apps/contacts/new')">Create New Contact</v-btn>
      </div>
    </section>

    <v-card class="pa-4 mb-4" elevation="1">
      <v-row dense>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="search"
            data-testid="contacts-history-search"
            density="comfortable"
            hide-details
            label="Search by name / company"
            prepend-inner-icon="mdi-magnify"
            @keydown.enter.prevent="refreshList"
          />
        </v-col>
        <v-col class="d-flex align-center justify-end" cols="12" md="6">
          <v-switch
            v-model="favoriteOnly"
            color="amber-darken-2"
            hide-details
            label="Favorites only"
            @update:model-value="refreshList"
          />
        </v-col>
      </v-row>
    </v-card>

    <v-alert v-if="error" border="start" class="mb-4" type="error">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" class="mb-4" color="primary" indeterminate />

    <v-card elevation="1">
      <v-table density="comfortable">
        <thead>
          <tr>
            <th>Contact</th>
            <th>Company / Title</th>
            <th>Recent Activity</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(contact, index) in historyContacts" :key="contact.id">
            <td>
              <div class="font-weight-medium">{{ contact.name.full }}</div>
              <div class="text-caption text-medium-emphasis">{{ contact.favorite ? 'Favorited' : 'Regular Contact' }}</div>
            </td>
            <td>{{ contact.company || 'Company not provided' }} · {{ contact.title || 'Title not provided' }}</td>
            <td>{{ formatRelativeDate(contact.recentContactAt) }}</td>
            <td>
              <div class="d-flex flex-wrap gap-1">
                <v-btn
                  color="secondary"
                  :data-testid="index === 0 ? 'contacts-history-open-first' : undefined"
                  size="x-small"
                  variant="text"
                  @click="router.push(`/apps/contacts/${contact.id}`)"
                >
                  Details
                </v-btn>
                <v-btn color="primary" size="x-small" variant="text" @click="router.push(`/apps/contacts/${contact.id}/edit?mode=followup`)">
                  Follow Up
                </v-btn>
              </div>
            </td>
          </tr>
          <tr v-if="historyContacts.length === 0">
            <td colspan="4">
              <ContactEmptyState subtitle="No activity records to display yet." />
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
  </v-container>
</template>

<script setup>
  import { storeToRefs } from 'pinia'
  import { computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import ContactEmptyState from '@/apps/contacts/components/ContactEmptyState.vue'
  import { useContactsStore } from '@/apps/contacts/stores/contacts'
  import { useTagsStore } from '@/apps/contacts/stores/tags'

  const router = useRouter()
  const contactsStore = useContactsStore()
  const tagsStore = useTagsStore()

  const { contacts, loading, error } = storeToRefs(contactsStore)
  const search = computed({
    get: () => contactsStore.search,
    set: value => contactsStore.setSearch(value),
  })
  const favoriteOnly = computed({
    get: () => contactsStore.favoriteOnly,
    set: value => contactsStore.setFavoriteOnly(value),
  })

  const historyContacts = computed(() => {
    return [...contacts.value].sort((a, b) => {
      return new Date(b.recentContactAt).getTime() - new Date(a.recentContactAt).getTime()
    })
  })

  onMounted(async () => {
    if (tagsStore.tags.length === 0) {
      await tagsStore.init()
    }
    contactsStore.setSort('recent')
    contactsStore.setRecentOnly(false)
    await contactsStore.fetchList()
  })

  function refreshList () {
    contactsStore.setSort('recent')
    contactsStore.fetchList()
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
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

@media (max-width: 960px) {
  .page-head {
    flex-direction: column;
  }
}
</style>
