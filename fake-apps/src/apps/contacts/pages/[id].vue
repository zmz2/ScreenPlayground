<template>
  <RouterView v-if="isEditRoute" />
  <v-container v-else class="py-6 contacts-detail-page" data-testid="contacts-detail-page" style="max-width: 1100px">
    <section class="page-head mb-4">
      <div class="d-flex align-center flex-wrap gap-2">
        <v-btn data-testid="contacts-detail-back-list" prepend-icon="mdi-arrow-left" variant="text" @click="goBack">
          Back to Contact List
        </v-btn>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" data-testid="contacts-detail-open-history" variant="text" @click="router.push('/apps/contacts/history')">
          Recent Activity
        </v-btn>
        <v-btn color="primary" data-testid="contacts-detail-open-edit" variant="tonal" @click="openEdit('followup')">
          Edit / Follow-up
        </v-btn>
      </div>
    </section>

    <v-skeleton-loader v-if="loading" type="article" />
    <ContactEmptyState v-else-if="loadError" :subtitle="loadError" title="Loading Failed">
      <v-btn variant="text" @click="goBack">Back to Contacts</v-btn>
    </ContactEmptyState>

    <template v-else-if="contact">
      <v-row dense>
        <v-col cols="12" md="8">
          <v-card class="pa-4 mb-4" elevation="2">
            <div class="d-flex align-center justify-space-between flex-wrap gap-3">
              <div class="d-flex align-center gap-3">
                <ContactAvatar :avatar="contact.avatar" :name="contact.name.full" :size="64" />
                <div>
                  <div class="text-h6 font-weight-bold">{{ contact.name.full }}</div>
                  <div class="text-body-2 text-medium-emphasis">{{ contact.title || 'Title not filled' }}</div>
                  <div class="text-body-2 text-medium-emphasis">{{ contact.company || 'Company not filled' }}</div>
                </div>
              </div>
              <div class="d-flex align-center gap-2">
                <v-chip
                  v-for="tag in heroTags"
                  :key="tag.id"
                  :color="tag.color"
                  size="small"
                  variant="tonal"
                >
                  {{ tag.name }}
                </v-chip>
              </div>
            </div>
          </v-card>

          <v-card class="pa-4 mb-4" elevation="1">
            <div class="text-subtitle-1 font-weight-medium mb-3">Contact Methods</div>
            <v-table density="compact">
              <tbody>
                <tr v-for="phone in contact.phones" :key="phone.id">
                  <td class="text-medium-emphasis" style="width: 120px">{{ labelMap[phone.label] || 'Phone' }}</td>
                  <td>{{ phone.number }}</td>
                  <td class="text-right">
                    <v-chip v-if="phone.primary" color="primary" size="x-small" variant="tonal">Primary</v-chip>
                  </td>
                </tr>
                <tr v-for="email in contact.emails" :key="email.id">
                  <td class="text-medium-emphasis">{{ emailLabelMap[email.label] || 'Email' }}</td>
                  <td>{{ email.email }}</td>
                  <td class="text-right">
                    <v-chip v-if="email.primary" color="primary" size="x-small" variant="tonal">Primary</v-chip>
                  </td>
                </tr>
                <tr v-if="contact.im?.ScreenChat">
                  <td class="text-medium-emphasis">ScreenChat</td>
                  <td>{{ contact.im.ScreenChat }}</td>
                  <td />
                </tr>
                <tr v-if="contact.im?.slack">
                  <td class="text-medium-emphasis">Slack</td>
                  <td>{{ contact.im.slack }}</td>
                  <td />
                </tr>
              </tbody>
            </v-table>
          </v-card>

          <v-card class="pa-4" elevation="1">
            <div class="text-subtitle-1 font-weight-medium mb-2">Notes</div>
            <div class="text-body-2 text-medium-emphasis">
              {{ contact.notes || 'No notes yet. Suggest adding key discussion points in edit page.' }}
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" md="4">
          <v-card class="pa-4 mb-4" elevation="1">
            <div class="text-subtitle-1 font-weight-medium mb-2">Follow-up Rhythm</div>
            <div class="text-body-2">{{ nextActionLine }}</div>
            <v-btn
              block
              class="mt-3"
              color="primary"
              variant="tonal"
              @click="openEdit('followup')"
            >
              Record a Follow-up
            </v-btn>
          </v-card>

          <v-card class="pa-4" elevation="1">
            <div class="text-subtitle-1 font-weight-medium mb-2">Recent Activity</div>
            <ul class="history-list">
              <li v-for="event in recentHistory" :key="event.id">
                <div class="text-body-2 font-weight-medium">{{ event.title }}</div>
                <div class="text-caption text-medium-emphasis">{{ event.detail }}</div>
              </li>
              <li v-if="recentHistory.length === 0" class="text-caption text-medium-emphasis">
                No activity records yet.
              </li>
            </ul>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <template v-else>
      <ContactEmptyState subtitle="Please go back and select again." title="Contact Not Found">
        <v-btn variant="text" @click="goBack">Back to Contacts</v-btn>
      </ContactEmptyState>
    </template>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import ContactAvatar from '@/apps/contacts/components/ContactAvatar.vue'
  import ContactEmptyState from '@/apps/contacts/components/ContactEmptyState.vue'
  import { useContactsStore } from '@/apps/contacts/stores/contacts'
  import { useTagsStore } from '@/apps/contacts/stores/tags'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const route = useRoute()
  const store = useContactsStore()
  const tagsStore = useTagsStore()

  const loading = ref(false)
  const loadError = ref('')
  const isEditRoute = computed(() => String(route.path || '').endsWith('/edit'))

  const contact = computed(() => store.contactById(route.params.id))
  const heroTags = computed(() => {
    if (contact.value?.tags?.length) return contact.value.tags.slice(0, 4)
    return tagsStore.tags.slice(0, 3)
  })

  const recentHistory = computed(() => {
    if (!contact.value) return []
    const events = [
      { id: 'recent', title: 'Last contact', detail: formatRelativeDate(contact.value.recentContactAt) },
      { id: 'updated', title: 'Profile updated', detail: formatDate(contact.value.updatedAt) },
      { id: 'created', title: 'Added to contacts', detail: formatDate(contact.value.createdAt) },
    ]
    if (contact.value.birthday) {
      events.push({ id: 'birthday', title: 'Birthday', detail: formatDate(contact.value.birthday) })
    }
    return events
  })

  const nextActionLine = computed(() => {
    if (!contact.value) return 'Contact information is incomplete.'
    const days = daysSince(contact.value.recentContactAt)
    if (days <= 3) return `Contacted ${contact.value.name.full} within 3 days. Good time to add communication conclusions.`
    if (days <= 14) return `${contact.value.name.full} is still within the follow-up window this week.`
    return `${contact.value.name.full} has not been contacted for a while. Consider scheduling a follow-up.`
  })

  const labelMap = {
    mobile: 'Mobile',
    work: 'Work',
    home: 'Home',
  }

  const emailLabelMap = {
    work: 'Work',
    personal: 'Personal',
  }

  onMounted(async () => {
    if (tagsStore.tags.length === 0) {
      await tagsStore.init()
    }
    if (!contact.value) {
      loading.value = true
      loadError.value = ''
      try {
        const result = await store.fetchContact(route.params.id)
        if (!result) {
          loadError.value = 'Contact not found'
        }
      } catch (error) {
        loadError.value = error.message || 'Failed to load contact'
      } finally {
        loading.value = false
      }
    }
  })

  function goBack () {
    const query = {}
    if (store.search) query.search = store.search
    if (store.sort && store.sort !== 'recent') query.sort = store.sort
    if (store.favoriteOnly) query.favorite = '1'
    if (store.recentOnly) query.recent = '1'
    router.push({ path: '/apps/contacts', query })
  }

  function openEdit (mode = 'profile') {
    if (!contact.value) return
    eventBus.emit('apps:contacts:navigate_to_edit', { id: contact.value.id, mode })
    router.push(`/apps/contacts/${contact.value.id}/edit?mode=${mode}`)
  }

  function formatDate (value) {
    if (!value) return 'None'
    try {
      return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value))
    } catch {
      return String(value)
    }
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

  function daysSince (value) {
    if (!value) return Number.POSITIVE_INFINITY
    const diffMs = Date.now() - new Date(value)
    return Math.floor(diffMs / (1000 * 60 * 60 * 24))
  }
</script>

<style scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.history-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-list li {
  border-bottom: 1px dashed rgba(0, 0, 0, 0.12);
  padding-bottom: 10px;
}

.history-list li:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

@media (max-width: 960px) {
  .page-head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
