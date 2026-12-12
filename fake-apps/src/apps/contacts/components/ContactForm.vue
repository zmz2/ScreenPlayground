<template>
  <v-form ref="formRef" @submit.prevent="handleSubmit">
    <v-sheet class="pa-4" color="surface" rounded="lg">
      <div class="text-subtitle-1 font-weight-medium mb-4">Basic Information</div>
      <v-text-field
        v-model="form.fullName"
        data-testid="contact-form-name"
        label="Full Name"
        required
        :rules="[rules.required]"
      />
      <v-text-field v-model="form.company" data-testid="contact-form-company" label="Company" />
      <v-text-field v-model="form.title" data-testid="contact-form-title" label="Position" />
      <v-combobox
        v-model="form.tagIds"
        chips
        closable-chips
        data-testid="contact-form-tags"
        :disabled="tagItems.length === 0 && tagsLoading"
        :hint="tagHint"
        :items="tagItems"
        label="Tags"
        multiple
        persistent-hint
      />
      <v-switch v-model="form.favorite" color="amber-darken-2" data-testid="contact-form-favorite" label="Favorite" />

      <v-divider class="my-6" />

      <div class="text-subtitle-1 font-weight-medium mb-4">Contact Information</div>
      <div class="mb-6">
        <div class="text-body-2 text-medium-emphasis mb-2">Phone</div>
        <div v-for="(phone, index) in form.phones" :key="phone.localId" class="d-flex gap-3 align-center mb-3">
          <v-select
            v-model="phone.label"
            class="flex-0"
            :data-testid="`contact-form-phone-label-${index}`"
            density="comfortable"
            :items="phoneLabelOptions"
            label="Type"
            style="max-width: 120px"
          />
          <v-text-field
            v-model="phone.number"
            class="flex-1"
            :data-testid="`contact-form-phone-${index}`"
            label="Number"
            placeholder="+86 13800000000"
            :rules="[rules.phone]"
          />
          <v-btn
            :class="{ 'text-primary': phone.primary }"
            color="primary"
            icon
            :title="phone.primary ? 'Primary' : 'Set as Primary'"
            variant="text"
            @click="setPrimaryPhone(index)"
          >
            <v-icon :icon="phone.primary ? 'mdi-star' : 'mdi-star-outline'" />
          </v-btn>
          <v-btn
            color="error"
            :disabled="form.phones.length === 1"
            icon="mdi-close"
            variant="text"
            @click="removePhone(index)"
          />
        </div>
        <v-btn prepend-icon="mdi-plus" variant="text" @click="addPhone">Add Phone</v-btn>
      </div>

      <div class="mb-6">
        <div class="text-body-2 text-medium-emphasis mb-2">Email</div>
        <div v-for="(email, index) in form.emails" :key="email.localId" class="d-flex gap-3 align-center mb-3">
          <v-select
            v-model="email.label"
            class="flex-0"
            :data-testid="`contact-form-email-label-${index}`"
            density="comfortable"
            :items="emailLabelOptions"
            label="Type"
            style="max-width: 120px"
          />
          <v-text-field
            v-model="email.email"
            class="flex-1"
            :data-testid="`contact-form-email-${index}`"
            label="Email Address"
            placeholder="name@example.com"
            :rules="[rules.email]"
          />
          <v-btn
            :class="{ 'text-primary': email.primary }"
            color="primary"
            icon
            :title="email.primary ? 'Primary' : 'Set as Primary'"
            variant="text"
            @click="setPrimaryEmail(index)"
          >
            <v-icon :icon="email.primary ? 'mdi-email-star' : 'mdi-email-outline'" />
          </v-btn>
          <v-btn
            color="error"
            :disabled="form.emails.length === 1"
            icon="mdi-close"
            variant="text"
            @click="removeEmail(index)"
          />
        </div>
        <v-btn prepend-icon="mdi-plus" variant="text" @click="addEmail">Add Email</v-btn>
      </div>

      <v-divider class="my-6" />

      <div class="text-subtitle-1 font-weight-medium mb-4">More Information</div>
      <v-row>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.im.ScreenChat" label="ScreenChat" />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.im.slack" label="Slack" />
        </v-col>
      </v-row>
      <v-row>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.website" label="Website" :rules="[rules.url]" />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.birthday" label="Birthday" :max="today" type="date" />
        </v-col>
      </v-row>
      <v-row>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.address.country" label="Country" />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.address.province" label="Province" />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.address.city" label="City" />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.address.street" label="Street" />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field v-model="form.address.postalCode" label="Postal Code" />
        </v-col>
      </v-row>

      <v-textarea
        v-model="form.notes"
        :counter="500"
        label="Notes"
        maxlength="500"
        rows="4"
      />

      <v-alert v-if="errorMessage" class="mt-4" type="error">{{ errorMessage }}</v-alert>

      <div class="d-flex justify-end gap-4 mt-6">
        <v-btn variant="text" @click="$emit('cancel')">Cancel</v-btn>
        <v-btn color="primary" data-testid="contact-form-submit" :loading="loading" type="submit">{{ submitText }}</v-btn>
      </div>
    </v-sheet>
  </v-form>
</template>

<script setup>
  import { computed, reactive, ref, watch } from 'vue'
  import { useTagsStore } from '@/apps/contacts/stores/tags'

  const props = defineProps({
    initialValue: {
      type: Object,
      default: () => ({}),
    },
    loading: {
      type: Boolean,
      default: false,
    },
    submitText: {
      type: String,
      default: 'Save',
    },
  })

  const emit = defineEmits(['submit', 'cancel'])

  const formRef = ref(null)
  const errorMessage = ref('')
  const today = new Date().toISOString().slice(0, 10)

  const tagsStore = useTagsStore()

  const form = reactive(createEmptyForm())

  const tagItems = computed(() =>
    tagsStore.tags.map(tag => ({ title: tag.name, value: tag.id, color: tag.color })),
  )
  const tagsLoading = computed(() => tagsStore.loading)
  const tagHint = computed(() =>
    form.tagIds.length >= 5 ? 'Maximum 5 tags' : 'Select tags (max 5)',
  )

  const phoneLabelOptions = [
    { title: 'Mobile', value: 'mobile' },
    { title: 'Work', value: 'work' },
    { title: 'Home', value: 'home' },
  ]

  const emailLabelOptions = [
    { title: 'Work', value: 'work' },
    { title: 'Personal', value: 'personal' },
  ]

  const rules = {
    required: value => (!!value && !!value.trim()) || 'This field is required',
    email: value => {
      if (!value) return true
      return /.+@.+\..+/.test(value) || 'Invalid email format'
    },
    phone: value => {
      if (!value) return true
      return /^[0-9]{11}$/.test(value) || 'Phone number must be 11 digits'
    },
    url: value => {
      if (!value) return true
      try {
        new URL(value)
        return true
      } catch {
        return 'Please enter a valid URL'
      }
    },
  }

  function createEmptyForm () {
    return {
      fullName: '',
      company: '',
      title: '',
      phones: [createPhone({ primary: true })],
      emails: [createEmail({ primary: true })],
      tagIds: [],
      favorite: false,
      im: { ScreenChat: '', slack: '' },
      website: '',
      birthday: '',
      address: {
        country: '',
        province: '',
        city: '',
        street: '',
        postalCode: '',
      },
      notes: '',
    }
  }

  function createPhone (phone = {}) {
    return {
      localId: phone.localId || `phone-${Math.random().toString(16).slice(2)}`,
      label: phone.label || 'mobile',
      number: phone.number || '',
      primary: phone.primary ?? false,
    }
  }

  function createEmail (email = {}) {
    return {
      localId: email.localId || `email-${Math.random().toString(16).slice(2)}`,
      label: email.label || 'work',
      email: email.email || '',
      primary: email.primary ?? false,
    }
  }

  watch(
    () => props.initialValue,
    value => {
      const base = createEmptyForm()
      if (value && Object.keys(value).length > 0) {
        base.fullName = value.name?.full || ''
        base.company = value.company || ''
        base.title = value.title || ''
        base.phones = (value.phones || []).map(phone =>
          createPhone({ ...phone, localId: phone.id || phone.localId }),
        )
        if (base.phones.length === 0) base.phones = [createPhone({ primary: true })]
        base.emails = (value.emails || []).map(email =>
          createEmail({ ...email, localId: email.id || email.localId }),
        )
        if (base.emails.length === 0) base.emails = [createEmail({ primary: true })]
        base.tagIds = value.tagIds ? [...value.tagIds] : []
        base.favorite = !!value.favorite
        base.im = { ...base.im, ...value.im }
        base.website = value.website || ''
        base.birthday = value.birthday ? value.birthday.slice(0, 10) : ''
        base.address = { ...base.address, ...value.address }
        base.notes = value.notes || ''
      }

      Object.assign(form, base)
    },
    { immediate: true, deep: true },
  )

  function addPhone () {
    if (form.phones.length >= 4) return
    form.phones.push(createPhone())
  }

  function removePhone (index) {
    if (form.phones.length === 1) return
    form.phones.splice(index, 1)
    if (!form.phones.some(phone => phone.primary)) {
      form.phones[0].primary = true
    }
  }

  function setPrimaryPhone (index) {
    for (const [idx, phone] of form.phones.entries()) {
      phone.primary = idx === index
    }
  }

  function addEmail () {
    if (form.emails.length >= 4) return
    form.emails.push(createEmail())
  }

  function removeEmail (index) {
    if (form.emails.length === 1) return
    form.emails.splice(index, 1)
    if (!form.emails.some(email => email.primary)) {
      form.emails[0].primary = true
    }
  }

  function setPrimaryEmail (index) {
    for (const [idx, email] of form.emails.entries()) {
      email.primary = idx === index
    }
  }

  function buildName (fullName) {
    const trimmed = (fullName || '').trim()
    const [first = '', ...rest] = trimmed.split(/\s+/)
    const last = rest.join(' ')
    const initial = trimmed.charAt(0).toUpperCase() || '#'
    const pinyin = trimmed.toLowerCase()
    return {
      full: trimmed,
      first,
      last,
      initial,
      pinyin,
    }
  }

  function sanitizeList (list, key) {
    return list
      .filter(item => item[key])
      .map(item => ({
        ...item,
        id: item.id || item.localId,
      }))
  }

  async function handleSubmit () {
    if (form.tagIds.length > 5) return
    const result = await formRef.value?.validate()
    if (!result?.valid) {
      return
    }
    if (!form.fullName.trim()) {
      return
    }

    const phones = sanitizeList(form.phones, 'number')
    const emails = sanitizeList(form.emails, 'email')

    // Validate: at least one contact method must be filled in
    if (phones.length === 0 && emails.length === 0) {
      // Show error message
      errorMessage.value = 'Please add at least one phone or email'
      return
    }

    if (!phones.some(phone => phone.primary) && phones.length > 0) {
      phones[0].primary = true
    }

    if (!emails.some(email => email.primary) && emails.length > 0) {
      emails[0].primary = true
    }

    const payload = {
      name: buildName(form.fullName),
      company: form.company,
      title: form.title,
      phones,
      emails,
      tagIds: form.tagIds.slice(0, 5),
      favorite: form.favorite,
      im: { ...form.im },
      website: form.website,
      birthday: form.birthday || '',
      address: { ...form.address },
      notes: form.notes,
    }

    emit('submit', payload)
  }

</script>

<style scoped>
.gap-3 {
  gap: 12px;
}
</style>
