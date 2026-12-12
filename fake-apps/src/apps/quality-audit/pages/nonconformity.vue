<template>
  <QualityAuditShell>
    <QualityAuditSplitPane>
      <template #list>
        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Nonconformities</v-card-title>
          <v-card-text>
            <v-text-field
              v-model="q"
              density="compact"
              hide-details
              placeholder="Search code/title/owner"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
            />
            <v-divider class="my-3" />
            <v-list density="compact" nav>
              <v-list-item
                v-for="nc in filteredNc"
                :key="nc.id"
                :active="nc.id === store.selectedNcId"
                :data-testid="'qa-nc-row-' + nc.id"
                rounded="lg"
                @click="store.selectNc(nc.id)"
              >
                <template #prepend>
                  <v-icon class="qa-ic" size="18">mdi-alert-octagon-outline</v-icon>
                </template>
                <v-list-item-title class="qa-list-title">{{ nc.code }}</v-list-item-title>
                <v-list-item-subtitle class="qa-list-sub">
                  {{ nc.title }} · {{ nc.owner }} · {{ nc.severity }}
                </v-list-item-subtitle>
                <template #append>
                  <QualityAuditStatusChip :value="nc.status" />
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Status Control</v-card-title>
          <v-card-text class="qa-step-actions">
            <v-btn class="qa-btn" :disabled="!store.selectedNc" variant="outlined" data-testid="qa-nc-rewind" @click="handleRewind">
              Rewind
            </v-btn>
            <v-btn class="qa-btn qa-btn-primary" :disabled="!store.selectedNc" variant="flat" data-testid="qa-nc-advance" @click="handleAdvance">
              Advance
            </v-btn>
            <v-btn class="qa-btn" :disabled="!store.selectedNc" variant="text" data-testid="qa-nc-close" @click="handleClose">
              Close
            </v-btn>
          </v-card-text>
        </v-card>
      </template>

      <v-card class="qa-card" variant="outlined">
        <v-card-title class="qa-card-title">
          NC Registration
          <v-spacer />
          <QualityAuditStatusChip :value="store.selectedNc?.status || ''" />
        </v-card-title>
        <v-card-text v-if="store.selectedNc">
          <v-form ref="formRef" class="qa-form">
            <div class="qa-form-grid">
              <v-text-field
                v-model="draft.code"
                density="compact"
                label="Code"
                readonly
                variant="outlined"
              />
              <v-select
                v-model="draft.severity"
                density="compact"
                :items="['Critical', 'Major', 'Minor']"
                label="Severity"
                variant="outlined"
              />
              <v-text-field
                v-model="draft.owner"
                density="compact"
                label="Owner"
                :rules="[req]"
                variant="outlined"
              />
              <v-text-field
                v-model="draft.dueDate"
                density="compact"
                label="Due Date"
                :rules="[req]"
                type="date"
                variant="outlined"
              />
              <v-text-field v-model="draft.clause" density="compact" label="Clause/Reference" variant="outlined" />
              <v-select
                v-model="draft.disposition"
                density="compact"
                :items="['Corrective Action', 'Concession', 'Return/Reject']"
                label="Disposition"
                variant="outlined"
              />
              <v-text-field
                v-model="draft.title"
                class="qa-span-2"
                density="compact"
                label="Title"
                :rules="[req]"
                variant="outlined"
              />
              <v-textarea
                v-model="draft.description"
                class="qa-span-2"
                density="compact"
                label="Problem Description"
                rows="3"
                variant="outlined"
              />
            </div>

            <div class="qa-form-actions">
              <v-btn class="qa-btn" variant="outlined" @click="saveNc()">Save</v-btn>
              <v-btn class="qa-btn qa-btn-primary" variant="flat" @click="saveAndSubmit()">Save & Submit</v-btn>
              <v-btn class="qa-btn" variant="text" @click="router.push('/apps/quality-audit/corrective-action')">Go to CA</v-btn>
            </div>
          </v-form>

          <v-divider class="my-4" />

          <div class="qa-panels">
            <v-card class="qa-subcard" variant="outlined">
              <v-card-title class="qa-subtitle">
                Status Timeline
                <v-spacer />
                <v-btn size="small" variant="text" @click="handleAddTimeline">Add Entry</v-btn>
              </v-card-title>
              <v-card-text>
                <QualityAuditTimeline :items="store.selectedNc.timeline || []" />
              </v-card-text>
            </v-card>

            <v-card class="qa-subcard" variant="outlined">
              <v-card-title class="qa-subtitle">Evidence Links</v-card-title>
              <v-card-text>
                <div class="qa-evidence">
                  <v-chip
                    v-for="evId in (store.selectedNc.evidenceIds || [])"
                    :key="evId"
                    class="mr-2 mb-2"
                    color="primary"
                    label
                    size="small"
                    variant="tonal"
                    @click="openEvidence(evId)"
                  >
                    {{ evId }}
                  </v-chip>
                  <p v-if="(store.selectedNc.evidenceIds || []).length === 0" class="qa-muted">No evidence yet. Consider linking from Evidence Center.</p>
                </div>
                <v-btn class="qa-btn" variant="outlined" @click="router.push('/apps/quality-audit/evidence-archive')">Open Evidence Center</v-btn>
              </v-card-text>
            </v-card>
          </div>
        </v-card-text>
        <v-card-text v-else>
          <QualityAuditEmptyState body="Please select from the list or generate from Inspection page." title="No NC Selected" />
        </v-card-text>
      </v-card>
    </QualityAuditSplitPane>
  </QualityAuditShell>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import QualityAuditEmptyState from '@/apps/quality-audit/components/QualityAuditEmptyState.vue'
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import QualityAuditSplitPane from '@/apps/quality-audit/components/QualityAuditSplitPane.vue'
  import QualityAuditStatusChip from '@/apps/quality-audit/components/QualityAuditStatusChip.vue'
  import QualityAuditTimeline from '@/apps/quality-audit/components/QualityAuditTimeline.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const router = useRouter()
  const store = useQualityAuditStore()

  const q = ref('')
  const formRef = ref(null)
  const draft = ref(createDraft())

  const filteredNc = computed(() => {
    const query = String(q.value || '').trim().toLowerCase()
    if (!query) return store.nonconformities
    return store.nonconformities.filter(nc => {
      const hay = [nc.code, nc.title, nc.owner, nc.severity, nc.status].join(' ').toLowerCase()
      return hay.includes(query)
    })
  })

  watch(
    () => store.selectedNcId,
    () => {
      draft.value = createDraft()
    },
    { immediate: true },
  )

  function createDraft () {
    const nc = store.selectedNc
    return {
      id: nc?.id || '',
      code: nc?.code || '',
      title: nc?.title || '',
      severity: nc?.severity || 'Minor',
      status: nc?.status || 'Draft',
      owner: nc?.owner || '',
      dueDate: nc?.dueDate || '',
      clause: nc?.clause || '',
      description: nc?.description || '',
      disposition: nc?.disposition || 'Corrective Action',
    }
  }

  function req (v) {
    return Boolean(String(v || '').trim()) || 'Required'
  }

  function handleRewind () {
    const result = store.rewindNcStatus(store.selectedNc.id)
    if (result === undefined) {
      store.actionFeed.unshift({ id: 'err-' + Date.now(), title: 'Operation Failed', detail: 'NC not found' })
    }
  }

  function handleAdvance () {
    const result = store.advanceNcStatus(store.selectedNc.id)
    if (result === undefined) {
      store.actionFeed.unshift({ id: 'err-' + Date.now(), title: 'Operation Failed', detail: 'Cannot advance. Check status or prerequisites.' })
    }
  }

  function handleClose () {
    const result = store.closeNc(store.selectedNc.id)
    if (result === undefined) {
      store.actionFeed.unshift({ id: 'err-' + Date.now(), title: 'Operation Failed', detail: 'NC not found' })
    }
  }

  function handleAddTimeline () {
    const nc = store.selectedNc
    if (!nc) return
    const result = store.pushNcTimeline(nc.id, 'Note', 'Manual entry')
    if (result === undefined) {
      store.actionFeed.unshift({ id: 'err-' + Date.now(), title: 'Operation Failed', detail: 'NC not found' })
    }
  }

  function saveNc () {
    const nc = store.selectedNc
    if (!nc) return
    const result = store.patchNc(nc.id, {
      title: draft.value.title,
      severity: draft.value.severity,
      owner: draft.value.owner,
      dueDate: draft.value.dueDate,
      clause: draft.value.clause,
      description: draft.value.description,
      disposition: draft.value.disposition,
    })
    if (result === undefined) {
      store.actionFeed.unshift({ id: 'err-' + Date.now(), title: 'Save Failed', detail: 'NC not found' })
      return
    }
    store.pushNcTimeline(nc.id, 'Saved', 'Registration info updated.')
  }

  async function saveAndSubmit () {
    saveNc()
    const ok = await formRef.value?.validate?.()
    if (ok?.valid === false) return
    const nc = store.selectedNc
    if (!nc) return
    if (nc.status === 'Draft') {
      const patchResult = store.patchNc(nc.id, { status: 'Submitted' })
      if (patchResult === undefined) {
        store.actionFeed.unshift({ id: 'err-' + Date.now(), title: 'Submit Failed', detail: 'NC not found' })
        return
      }
      store.pushNcTimeline(nc.id, 'Submitted', 'Registration completed and submitted to owner.')
    }
  }

  function openEvidence (evId) {
    store.selectEvidence(evId)
    router.push('/apps/quality-audit/evidence-archive')
  }
</script>

<style scoped>
.qa-card {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.18);
  background: rgba(255, 255, 255, 0.92);
}

.qa-card-title {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-ic {
  color: rgba(10, 108, 255, 0.8);
}

.qa-list-title {
  font-weight: 750;
}

.qa-list-sub {
  color: rgba(10, 31, 55, 0.62);
}

.qa-step-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.qa-btn {
  border-radius: 12px;
}

.qa-btn-primary {
  background: linear-gradient(135deg, rgba(10, 108, 255, 0.94), rgba(0, 179, 255, 0.92));
  color: #fff;
}

.qa-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.qa-span-2 {
  grid-column: 1 / -1;
}

.qa-form-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.qa-panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.qa-subcard {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.14);
  background: rgba(245, 250, 255, 0.9);
}

.qa-subtitle {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-muted {
  margin: 0 0 10px;
  color: rgba(10, 31, 55, 0.62);
}

@media (max-width: 1100px) {
  .qa-panels {
    grid-template-columns: 1fr;
  }
}
</style>
