<template>
  <v-container class="py-6 contacts-new-page" data-testid="contacts-new-page" style="max-width: 800px">
    <section class="d-flex justify-space-between align-center flex-wrap gap-2 mb-4">
      <v-btn prepend-icon="mdi-arrow-left" variant="text" @click="goBack">Back to Contact List</v-btn>
      <v-btn color="secondary" variant="text" @click="router.push('/apps/contacts/history')">Recent Activity</v-btn>
    </section>

    <v-card class="pa-4" elevation="1">
      <div class="text-h6 font-weight-bold mb-1">Create New Contact</div>
      <div class="text-body-2 text-medium-emphasis mb-4">Complete name and contact info first. Other fields can be added later.</div>
      <v-alert v-if="error" border="start" class="mb-4" type="error">{{ error }}</v-alert>
      <ContactForm :loading="loading" submit-text="Save and Go to Details" @cancel="goBack" @submit="onSubmit" />
    </v-card>
  </v-container>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import ContactForm from '@/apps/contacts/components/ContactForm.vue'
  import { useContactsStore } from '@/apps/contacts/stores/contacts'
  import { useTagsStore } from '@/apps/contacts/stores/tags'

  const router = useRouter()
  const contactsStore = useContactsStore()
  const tagsStore = useTagsStore()

  const loading = ref(false)
  const error = ref('')

  onMounted(() => {
    if (tagsStore.tags.length === 0) {
      tagsStore.init()
    }
  })

  async function onSubmit (payload) {
    loading.value = true
    error.value = ''
    try {
      const contact = await contactsStore.addContact(payload)
      router.push(`/apps/contacts/${contact.id}`)
    } catch (error_) {
      error.value = error_.message || 'Failed to create contact'
    } finally {
      loading.value = false
    }
  }

  function goBack () {
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push('/apps/contacts')
    }
  }
</script>
