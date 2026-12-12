<template>
  <QualityAuditShell>
    <QualityAuditSplitPane>
      <template #list>
        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Evidence Center</v-card-title>
          <v-card-text>
            <v-text-field
              density="compact"
              hide-details
              :model-value="store.evidenceFilters.q"
              placeholder="Search by name/tag/source"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              @update:model-value="val => store.setEvidenceFilters({ q: val })"
            />
            <div class="qa-filters">
              <v-select
                density="compact"
                hide-details
                :items="['all', 'image', 'pdf', 'log']"
                label="Type"
                :model-value="store.evidenceFilters.type"
                variant="outlined"
                data-testid="qa-evidence-type-filter"
                @update:model-value="val => store.setEvidenceFilters({ type: val })"
              />
              <v-select
                density="compact"
                hide-details
                :items="store.evidenceTags"
                label="Tag"
                :model-value="store.evidenceFilters.tag"
                variant="outlined"
                @update:model-value="val => store.setEvidenceFilters({ tag: val })"
              />
            </div>
            <v-divider class="my-3" />
            <v-list density="compact" nav>
              <v-list-item
                v-for="ev in store.filteredEvidences"
                :key="ev.id"
                :active="ev.id === store.selectedEvidenceId"
                :data-testid="'qa-evidence-row-' + ev.id"
                rounded="lg"
                @click="store.selectEvidence(ev.id)"
              >
                <template #prepend>
                  <v-icon class="qa-ic" size="18">{{ iconOf(ev.type) }}</v-icon>
                </template>
                <v-list-item-title class="qa-list-title">{{ ev.name }}</v-list-item-title>
                <v-list-item-subtitle class="qa-list-sub">
                  {{ ev.uploadedAt }} · {{ (ev.tags || []).slice(0, 2).join(' / ') || 'No Tags' }}
                </v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Add Evidence (mock)</v-card-title>
          <v-card-text class="qa-upload">
            <v-text-field
              v-model="newName"
              density="compact"
              hide-details
              label="Name"
              variant="outlined"
            />
            <v-select
              v-model="newType"
              density="compact"
              hide-details
              :items="['image', 'pdf', 'log']"
              label="Type"
              variant="outlined"
            />
            <v-text-field
              v-model="newTags"
              density="compact"
              hide-details
              label="Tags (comma-separated)"
              variant="outlined"
            />
            <v-btn class="qa-btn qa-btn-primary" variant="flat" data-testid="qa-evidence-add-btn" @click="add()">Add</v-btn>
          </v-card-text>
        </v-card>
      </template>

      <QualityAuditEvidencePreview :evidence="store.selectedEvidence">
        <template #actions>
          <v-btn
            class="qa-btn"
            :disabled="!store.selectedEvidence || !store.selectedNc"
            variant="outlined"
            @click="linkToSelectedNc()"
          >
            Link to Current NC
          </v-btn>
          <v-btn class="qa-btn" :disabled="!store.selectedNc" variant="text" @click="router.push('/apps/quality-audit/nonconformity')">
            Open Current NC
          </v-btn>
        </template>
      </QualityAuditEvidencePreview>
    </QualityAuditSplitPane>
  </QualityAuditShell>
</template>

<script setup>
  import { ref } from 'vue'
  import { useRouter } from 'vue-router'
  import QualityAuditEvidencePreview from '@/apps/quality-audit/components/QualityAuditEvidencePreview.vue'
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import QualityAuditSplitPane from '@/apps/quality-audit/components/QualityAuditSplitPane.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const router = useRouter()
  const store = useQualityAuditStore()

  const newName = ref('field-photo.jpg')
  const newType = ref('image')
  const newTags = ref('field,review')

  function iconOf (type) {
    if (type === 'pdf') return 'mdi-file-pdf-box'
    if (type === 'log') return 'mdi-file-delimited-outline'
    return 'mdi-image-outline'
  }

  function add () {
    store.addEvidence({
      name: newName.value,
      type: newType.value,
      tags: String(newTags.value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      source: 'Local mock upload',
    })
  }

  function linkToSelectedNc () {
    if (!store.selectedEvidence || !store.selectedNc) return
    store.linkEvidenceToNc(store.selectedEvidence.id, store.selectedNc.id)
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

.qa-filters {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.qa-upload {
  display: grid;
  gap: 10px;
}

.qa-btn {
  border-radius: 12px;
}

.qa-btn-primary {
  background: linear-gradient(135deg, rgba(10, 108, 255, 0.94), rgba(0, 179, 255, 0.92));
  color: #fff;
}
</style>
