<template>
  <v-container class="py-6 contacts-edit-page" data-testid="contacts-edit-page" style="max-width: 900px">
    <section class="d-flex justify-space-between align-center flex-wrap gap-2 mb-4">
      <v-btn data-testid="contacts-edit-back-detail" prepend-icon="mdi-arrow-left" variant="text" @click="goBack">
        Back to Contact Detail
      </v-btn>
      <v-btn color="secondary" variant="text" @click="router.push('/apps/contacts/history')">Recent Activity</v-btn>
    </section>

    <v-alert v-if="error" border="start" class="mb-4" type="error">{{ error }}</v-alert>
    <v-skeleton-loader v-if="loadingContact" type="article" />

    <template v-else-if="contact">
      <v-card class="pa-4 mb-4" elevation="1">
        <div class="text-subtitle-1 font-weight-medium mb-2">Record a Follow-up</div>
        <div class="text-body-2 text-medium-emphasis mb-3">
          Quickly note the outcome of this communication and refresh the "Recent Activity" time.
        </div>
        <v-textarea
          v-model="followupNote"
          auto-grow
          data-testid="contacts-followup-input"
          density="comfortable"
          label="Follow-up Record"
          placeholder="e.g.: Scheduled a call for next Tuesday to discuss project timeline."
          rows="4"
        />
        <div class="d-flex flex-wrap gap-2">
          <v-btn
            color="primary"
            data-testid="contacts-followup-save"
            :loading="savingFollowup"
            variant="tonal"
            @click="saveFollowup"
          >
            Save Follow-up
          </v-btn>
          <v-btn color="secondary" variant="text" @click="toggleProfileForm">
            {{ showProfileForm ? 'Collapse Full Profile Edit' : 'Expand Full Profile Edit' }}
          </v-btn>
        </div>
        <v-alert
          v-if="followupStatus"
          class="mt-3"
          data-testid="contacts-followup-status"
          type="success"
          variant="tonal"
        >
          {{ followupStatus }}
        </v-alert>
      </v-card>

      <v-expand-transition>
        <v-card v-if="showProfileForm" class="pa-4" elevation="1">
          <div class="text-subtitle-1 font-weight-medium mb-2">Full Profile Edit</div>
          <div class="text-body-2 text-medium-emphasis mb-4">
            Update all contact information changes here.
          </div>
          <ContactForm
            :initial-value="contact"
            :loading="savingProfile"
            submit-text="Save Profile"
            @cancel="goBack"
            @submit="onSubmitProfile"
          />
        </v-card>
      </v-expand-transition>
    </template>

    <ContactEmptyState v-else subtitle="Please go back and select again." title="Contact Not Found">
      <v-btn variant="text" @click="router.push('/apps/contacts')">Back to Contacts</v-btn>
    </ContactEmptyState>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import ContactEmptyState from '@/apps/contacts/components/ContactEmptyState.vue'
  import ContactForm from '@/apps/contacts/components/ContactForm.vue'
  import { useContactsStore } from '@/apps/contacts/stores/contacts'
  import { useTagsStore } from '@/apps/contacts/stores/tags'

  const router = useRouter()
  const route = useRoute()
  const contactsStore = useContactsStore()
  const tagsStore = useTagsStore()

  const contact = ref(null)
  const loadingContact = ref(true)
  const savingProfile = ref(false)
  const savingFollowup = ref(false)
  const followupStatus = ref('')
  const followupNote = ref('')
  const error = ref('')
  const showProfileForm = ref(route.query.mode !== 'followup')

  const currentTimestampText = computed(() => {
    return new Intl.DateTimeFormat('en-US', {
      hour12: false,
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date())
  })

  onMounted(async () => {
    if (tagsStore.tags.length === 0) {
      await tagsStore.init()
    }
    try {
      loadingContact.value = true
      const existing = contactsStore.contactById(route.params.id)
      contact.value = existing || await contactsStore.fetchContact(route.params.id)
      if (!contact.value) {
        error.value = 'Contact does not exist or has been deleted'
        return
      }
      followupNote.value = `Follow-up Time: ${currentTimestampText.value}\nDiscussion Summary:`
    } catch (error_) {
      error.value = error_.message || 'Failed to load contact'
    } finally {
      loadingContact.value = false
    }
  })

  function goBack () {
    if (contact.value?.id) {
      router.push(`/apps/contacts/${contact.value.id}`)
      return
    }
    router.push('/apps/contacts')
  }

  function toggleProfileForm () {
    showProfileForm.value = !showProfileForm.value
  }

  async function saveFollowup () {
    if (!contact.value || !followupNote.value.trim()) return
    savingFollowup.value = true
    error.value = ''
    followupStatus.value = ''
    try {
      const existingNotes = String(contact.value.notes || '').trim()
      const newEntry = `[Follow-up ${currentTimestampText.value}] ${followupNote.value.trim()}`
      const mergedNotes = existingNotes ? `${newEntry}\n\n${existingNotes}` : newEntry
      const updated = await contactsStore.updateContact(contact.value.id, {
        notes: mergedNotes,
        recentContactAt: new Date().toISOString(),
      })
      contact.value = updated
      followupStatus.value = 'Follow-up record saved and recent activity time updated.'
    } catch (error_) {
      error.value = error_.message || 'Failed to save follow-up'
    } finally {
      savingFollowup.value = false
    }
  }

  async function onSubmitProfile (payload) {
    if (!contact.value) return
    savingProfile.value = true
    error.value = ''
    try {
      const updated = await contactsStore.updateContact(contact.value.id, payload)
      contact.value = updated
      router.push(`/apps/contacts/${updated.id}`)
    } catch (error_) {
      error.value = error_.message || 'Failed to save profile'
    } finally {
      savingProfile.value = false
    }
  }
</script>
